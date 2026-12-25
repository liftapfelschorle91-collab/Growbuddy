'use strict';
const URLBASE='https://ehjnqrojvqzspslvfgit.supabase.co', KEY='sb_publishable_ik_1duiP5co3801BLYZNNA_pTzdlOvy';
const $=s=>document.querySelector(s), E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), id=()=>crypto.randomUUID(), date=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`, today=()=>date(), euro=n=>Number(n).toLocaleString('de-DE',{style:'currency',currency:'EUR'}), num=x=>Number(String(x).replace(',','.')), colors={Wasser:'#419dff',Nährstoffe:'#f45c5c',Foto:'#82cf86',Notiz:'#eac35d',Phase:'#c88aef',Messung:'#79c8c0'};
const de=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(2,4):String(d||'');
const phaseStart=p=>calPhaseAt(p,today())?.start||'';
const phaseDay=p=>calPhaseAt(p,today())?.days||null;
const phaseLabel=p=>calPhaseDayLabel(p,plantUntil(p));
// Archived plants stop counting on the day they were archived.
const plantUntil=p=>p.archived&&p.archivedAt?p.archivedAt:today();
const agoLabel=d=>{const n=calDayDiff(today(),d);return n===0?'Heute':n===1?'Gestern':n>1?'Vor '+n+' Tagen':de(d)};
const fresh=()=>({version:2,tents:[{id:'large',name:'Großes Zelt',equipment:'Mars Hydro 300 W · AC Infinity'},{id:'small',name:'Kleines Zelt',equipment:'Mars Hydro 150 W · 60 × 60 cm'}],plants:[],entries:[],meters:[],expenses:[],devices:[],inventory:[],reports:[],refs:[],rate:.332,expert:false});
let profileId=''; let db, data=fresh(), session=null, page='Home', tent='', selected=[], day=today(), offset=-8, remoteVersion=null, dirty=false, busy=false, loaded=false, msg='', accountKey='', timer;const phases=['Keimung','Wachstum','Blüte','Trocknung'];
function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open('growbuddy-v2',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}function dbGet(k){return new Promise((ok,no)=>{const r=db.transaction('state').objectStore('state').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}function dbPut(k,v){return new Promise((ok,no)=>{const t=db.transaction('state','readwrite');t.objectStore('state').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}
function status(s){msg=s;if(cloudConflict&&[conflictText,'Synchronisiert …','Lokal geändert · Cloud ausstehend'].includes(s))$('#status').innerHTML=button(conflictText,'safeconflict','status-conflict');else $('#status').textContent=s;$('#status').dataset.ok=String(s==='Cloud aktuell'||s==='Cloud gespeichert')}async function api(path,opts={},auth=true){const headers={apikey:KEY,...(auth&&session?{Authorization:'Bearer '+session.access_token}:{}),...opts.headers};if(opts.body&&typeof opts.body==='string')headers['Content-Type']='application/json';const r=await fetch(URLBASE+path,{...opts,headers});const text=await r.text();let result;try{result=JSON.parse(text)}catch{result=text}if(!r.ok)throw Error(result?.message||result?.msg||result?.error_description||`HTTP ${r.status}`);return result}
async function refresh(){if(!session||session.expires_at>=Date.now()/1000+60)return;if(safeRefreshPromise)return safeRefreshPromise;safeRefreshPromise=(async()=>{const current=session,s=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:current.refresh_token})},false);if(session===current){session=s;await dbPut('session',s)}})();try{await safeRefreshPromise}finally{safeRefreshPromise=null}}
async function local(){return safeLocalWrite()}let revision=0;
// App left open past midnight: a view on "today" follows the new date; a deliberately chosen other day stays.
let dayStamp=today();
function dayRollover(){
 const now=today();if(now===dayStamp)return false;
 if(day===dayStamp)day=now;else offset-=calDayDiff(now,dayStamp);
 if(profileUI.diaryDay===dayStamp)profileUI.diaryDay=now;else profileUI.diaryOffset-=calDayDiff(now,dayStamp);
 dayStamp=now;return true;
}
function dayRefresh(){if(dayRollover()&&session&&loaded)render();}
function changed(){const pos=$('.calendar')?.scrollLeft;revision++;dirty=true;status('Lokal geändert · Cloud ausstehend');local().catch(e=>status('Lokaler Speicherfehler: '+e.message));render();if(pos!=null&&$('.calendar'))$('.calendar').scrollLeft=pos;clearTimeout(timer);timer=setTimeout(sync,700)}
async function sync(){
 if(!session||!loaded||busy||safeBusy||cloudChecking)return;busy=true;const syncRevision=revision;status('Synchronisiert …');safeSyncError='';
 try{await refresh();const uid=session.user.id;const rows=await api('/rest/v1/growbuddy_data?user_id=eq.'+encodeURIComponent(uid)+'&select=data,updated_at');if(!Array.isArray(rows))throw Error('Cloud-Antwort ungültig.');const row=rows[0];if(row)safeDataCheck(row.data);
 if(!row&&remoteVersion!==null)throw Error('Cloud-Datensatz fehlt. Lokaler Stand geschützt. Bitte Datensicherung prüfen.');
 if(dirty){
   if(row&&row.updated_at!==remoteVersion&&(safeMeta.sentStamps||[]).includes(Date.parse(row.updated_at)))remoteVersion=row.updated_at; // our own write whose answer got lost
   if((row?.updated_at??null)!==remoteVersion){cloudConflict=true;throw Error('Cloud-Konflikt. Lokaler Stand bleibt erhalten; bitte unter „Cloud & Backup“ lösen.');}
   const snapshot=structuredClone(data);safeDataCheck(snapshot);if(row)await safeDaily(row);
   for(const e of snapshot.entries){
     if(e.photo&&e.photoPath){if(!safePrivatePath(e.photoPath,uid))throw Error('Ungültiger Fotopfad');delete e.photo;}
     else if(e.photo&&e.photo.startsWith('data:image/')){const blob=await (await fetch(e.photo)).blob();const path=uid+'/'+id()+'.jpg';await api('/storage/v1/object/growbuddy-photos/'+path,{method:'POST',headers:{'Content-Type':blob.type||'image/jpeg','x-upsert':'false'},body:blob});e.photoPath=path;
       // Remember each finished upload at once, so an interrupted sync does not send it again.
       const live=data.entries.find(x=>x.id===e.id);if(live&&live.photo===e.photo){live.photoPath=path;await local().catch(()=>{});}
       delete e.photo;}
     else if(e.photoPath&&!safePrivatePath(e.photoPath,uid))throw Error('Ungültiger Fotopfad');
   }
   const stamp=safeISO(),payload={data:snapshot,updated_at:stamp};let result;safeMeta.sentStamps=[...(safeMeta.sentStamps||[]),Date.parse(stamp)].slice(-5);await local();if(row){result=await api('/rest/v1/growbuddy_data?user_id=eq.'+encodeURIComponent(uid)+'&updated_at=eq.'+encodeURIComponent(remoteVersion),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)})}else{result=await api('/rest/v1/growbuddy_data',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({...payload,user_id:uid})})}
   if(!result?.length){cloudConflict=true;throw Error('Cloud-Konflikt. Lokaler Stand bleibt erhalten; bitte unter „Cloud & Backup“ lösen.');}remoteVersion=result[0].updated_at;cloudConflict=false;delete safeMeta.sentStamps;
   for(const e of data.entries){const saved=snapshot.entries.find(x=>x.id===e.id);if(saved?.photoPath&&e.photo)e.photoPath=saved.photoPath;}
   dirty=revision!==syncRevision;safeMeta.lastSyncAt=safeISO();if(!row)await safeDaily(result[0]);await local();safeReady=true;status(dirty?'Änderungen ausstehend':'Cloud gespeichert');
 }else{
   if(row&&row.updated_at!==remoteVersion){if(safeLastData)safeCheckpoint('Vor Cloud-Aktualisierung',data);data={...fresh(),...row.data};remoteVersion=row.updated_at;safeReady=true;render();}
   cloudConflict=false;if(row)await safeDaily(row);safeMeta.lastSyncAt=safeISO();await local();safeReady=true;render();status(dirty?'Änderungen ausstehend':row?'Cloud aktuell':'Cloud erreichbar · noch keine Daten');
 }
 }catch(e){safeSyncError=e.message||'Cloud nicht erreichbar';status(navigator.onLine===false?'Offline · Cloud ausstehend':cloudConflict&&safeSyncError.startsWith('Cloud-Konflikt')?conflictText:safeSyncError);console.warn(e);if(!safeReady)render();}
 finally{busy=false;if(!safeSyncError)photoTidy().catch(console.warn);if(dirty&&revision!==syncRevision){clearTimeout(timer);timer=setTimeout(sync,1000)}}
}
const glyphs={"home": "M3 10 12 3 21 10V21H14V14H10V21H3Z", "calendar": "M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M7 14H9M13 14H15M7 18H9M13 18H15", "wallet": "M3 5H21V20H3ZM3 9H21M16 14H21", "menu": "M4 6H20M4 12H20M4 18H20", "tent": "M3 21V5L12 2 21 5V21ZM8 21V9L12 7 16 9V21M12 7V21", "chevron": "M9 6L15 12 9 18", "left": "M15 6L9 12 15 18", "edit": "M4 16L16 4 20 8 8 20H4ZM14 6L18 10", "trash": "M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17", "water": "M12 2C8 8 5 11 5 15A7 7 0 0 0 19 15C19 11 16 8 12 2Z", "nutrient": "M9 3H15M10 3V10L4 19Q3 21 6 21H18Q21 21 20 19L14 10V3M7 15H17", "photo": "M3 6H8L10 3H14L16 6H21V21H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13", "note": "M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13", "phase": "M12 10C5 6 9 1 12 4C15 1 19 6 12 10ZM14 12C18 5 23 9 20 12C23 15 18 19 14 12ZM12 14C19 18 15 23 12 20C9 23 5 18 12 14ZM10 12C6 19 1 15 4 12C1 9 6 5 10 12Z", "measure": "M3 12H7L10 5 14 19 17 12H21", "bolt": "M13 2L4 14H11L10 22 20 10H13Z", "thermo": "M9 14V5A3 3 0 0 1 15 5V14A5 5 0 1 1 9 14Z", "box": "M3 7L12 3 21 7V20H3ZM3 7H21M9 11H15", "backup": "M4 15V21H20V15M12 3V16M7 11L12 16 17 11", "sync": "M20 8A8 8 0 0 0 5 6L3 9M3 4V9H8M4 16A8 8 0 0 0 19 18L21 15M21 20V15H16", "settings": "M9 3H15L16 7 20 9V15L16 17 15 21H9L8 17 4 15V9L8 7ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12", "logout": "M10 3H4V21H10M9 12H21M16 7L21 12 16 17"};
// The plant symbol is the picture leaf.png (see style.css), all others are line icons.
const glyph=k=>k==='plant'?'<span class="glyph glyph-leaf" aria-hidden="true"></span>':`<span class="glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${glyphs[k]||glyphs.note}"/></svg></span>`;
// The symbol of a plant follows its present phase (archived: its last day). Wachstum and undocumented show the leaf.
const phaseGlyphs={'Keimung':'glyph-sprout','Blüte':'glyph-bud','Trocknung':'glyph-dry'};
const plantGlyph=p=>`<span class="glyph glyph-leaf ${phaseGlyphs[calPhaseAt(p,plantUntil(p))?.phase]||''}" aria-hidden="true"></span>`;
const iconbtn=(k,a,label,cls="")=>`<button type="button" class="iconbutton ${cls}" data-act="${E(a)}" title="${E(label)}" aria-label="${E(label)}">${glyph(k)}</button>`;
const shortcut=(k,label,a)=>`<button class="shortcut" data-act="${E(a)}">${glyph(k)}<span>${E(label)}</span></button>`;
const eventIcon=t=>({Wasser:"water",Nährstoffe:"nutrient",Foto:"photo",Notiz:"note",Phase:"phase",Messung:"measure"}[t]||"note");
const main=()=>$('#main'), modal=$('#modal');
function dialog(title,html,fn,submitLabel='Speichern',submitClass='primary'){modal.innerHTML=`<form><div class="row"><h2>${E(title)}</h2><button type="button" id="close" aria-label="Schließen">✕</button></div>${html}<button class="${submitClass}" type="submit">${E(submitLabel)}</button></form>`;modal.querySelector('#close').onclick=()=>modal.close();modal.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const submit=ev.target.querySelector('button[type=submit]');if(submit.disabled)return;submit.disabled=true;try{await fn(new FormData(ev.target));modal.close()}catch(e){alert(e.message);submit.disabled=false}};modal.showModal()}
const field=(key,label,value='',type='text',extra='')=>`<label>${E(label)}<input name="${key}" type="${type}" value="${E(value)}" ${extra}></label>`;
const select=(key,label,options,value='')=>`<label>${E(label)}<select name="${key}">${options.map(([k,v])=>`<option value="${E(k)}" ${k===value?'selected':''}>${E(v)}</option>`).join('')}</select></label>`;
const noteField=()=>'<label>Notiz (optional)<textarea name="note" rows="3"></textarea></label>';
const button=(text,action,cls='')=>`<button type="button" class="${cls}" data-act="${E(action)}">${E(text)}</button>`;
const plants=()=>data.plants.filter(p=>!p.archived&&(!tent||p.tent===tent));const nameOf=i=>data.plants.find(p=>p.id===i)?.name||'Allgemein';const tentName=i=>data.tents.find(t=>t.id===i)?.name||'Alle Zelte';
// Entries follow their plant into its present tent and stay visible where they were recorded.
const entryInTent=e=>!tent||e.tent===tent||data.plants.find(p=>p.id===e.plant)?.tent===tent;
function filtered(){return data.entries.filter(e=>calVisibleEntry(e)&&(profileId?e.plant===profileId:!data.plants.find(p=>p.id===e.plant)?.archived&&entryInTent(e)&&(!selected.length||selected.includes(e.plant))))}
function entry(e){return `<article class="compactentry" style="--entry-color:${colors[e.type]||'#759b77'}"><div class="entrymark">${glyph(eventIcon(e.type))}</div><div class="entrybody"><div class="row"><b>${E(e.type)}</b><small>${E(de(e.date))} ${E(e.time||'')}</small></div><small>${E(nameOf(e.plant))} · ${E(tentName(e.tent))}</small>${e.note?`<p>${E(e.note)}</p>`:''}${e.photo||e.photoPath?`<button class="thumb" data-act="viewphoto:${E(e.id)}" aria-label="Foto vergrößern"><img ${e.photo?`src="${E(e.photo)}"`:`data-photo="${E(e.photoPath)}"`} alt="Tagebuchfoto"></button>`:''}</div><div class="entrytools">${iconbtn('edit','edit:'+e.id,'Bearbeiten')}${iconbtn('trash','delete:'+e.id,'Löschen','danger')}</div></article>`}
const urls=new Set();async function hydrate(){for(const img of document.querySelectorAll('img[data-photo]')){if(!img.isConnected)continue;try{const blob=await photoBlob(img.dataset.photo);if(img.isConnected){const u=URL.createObjectURL(blob);urls.add(u);img.src=u}}catch{img.alt='Foto offline oder nicht verfügbar'}}}
function calendar(extra=''){return calendarRender(extra)}
function choosePlants(){return `<div class="card"><div class="row"><b>Pflanzen</b>${plants().length>1?button(selected.length===plants().length?'Auswahl aufheben':'Alle auswählen','all','pp-textbutton'):''}${button('+ Pflanze','plant','pp-small')}</div>${plants().map(p=>`<div class="pp-plant-pick"><input class="check" type="checkbox" data-plant="${E(p.id)}" aria-label="${E(p.name)} für gemeinsame Einträge auswählen" ${selected.includes(p.id)?'checked':''}><button data-act="profile:${E(p.id)}" class="pp-plant-link">${plantGlyph(p)}<span><b>${E(p.name)}</b><small>${E(phaseLabel(p))}</small></span>${glyph('chevron')}</button></div>`).join('')||'<p class="muted">Noch keine Pflanze angelegt.</p>'}</div>`}
function actions(){if(profilePlant()?.archived)return '';const ids=targets(),enabled=ids.length>0||plants().length>0;return `<p class="actiondate">Eintragen für <b>${day===today()?'heute, ':''}${E(de(day))}</b>${profileId?'':ids.length===1?' · '+E(nameOf(ids[0])):ids.length>1?' · '+ids.length+' Pflanzen':!enabled?' · Lege zuerst eine Pflanze an':''}</p><div class="quick compactquick">${[['water','Wasser','water'],['nutrient','Nährstoffe','nutrient'],['photo','Foto','photo'],['note','Notiz','note'],['phase','Phase','phase'],...(data.expert?[['measure','Messung','']]:[])].map(([icon,t,c])=>`<button class="${c}" data-act="log:${t}" ${enabled?'':'disabled'}><span class="actionicon">${glyph(icon)}</span><span>${t}</span></button>`).join('')}</div>`}
const climateNames=['Keimung','Sämling','Vegi','Frühblüte','Mittelblüte','Spätblüte','Trocknung'];
function climateRows(){return (Array.isArray(data.refs)?data.refs:[]).filter(r=>r&&typeof r==='object')}
const suppliedClimate={
'Sämling':{temp:'24–27',night:'20–22',rh:'65–75',vpd:'0,4–0,8'},
'Vegi':{temp:'24–29',night:'19–22',rh:'55–65',vpd:'0,8–1,2'},
'Frühblüte':{temp:'23–28',night:'18–21',rh:'45–55',vpd:'1,0–1,3',from:'1'},
'Spätblüte':{temp:'20–26',night:'16–19',rh:'35–45',vpd:'1,2–1,6',from:'22'},
'Trocknung':{temp:'18–20',night:'18–20',rh:'55–60',hint:'Komplett dunkel'}
};
function climateProfile(name){const saved=climateRows().filter(r=>r.phase===name||(name==='Vegi'&&r.phase==='Wachstum')).at(-1);const preset=suppliedClimate[name];return saved||{phase:name,...preset,...(preset?{source:'Eigene Nutzervorgabe (nicht wissenschaftlich geprüft)'}:{})}}
function climateFor(p,when){
 const state=calPhaseAt(p,when);if(!state)return {name:'Keine Phase dokumentiert',days:null,r:{}};
 const phase=state.phase,days=state.days;
 let name=phase==='Wachstum'?'Vegi':phase==='Keimung'&&!climateRows().some(r=>r.phase==='Keimung')?'Sämling':phase;
 if(phase==='Blüte'){name='Frühblüte'; const candidates=['Frühblüte','Mittelblüte','Spätblüte'].map(n=>({name:n,from:Number(climateProfile(n).from)})).filter(x=>Number.isInteger(x.from)&&x.from>=1&&x.from<=days).sort((a,b)=>a.from-b.from); name=candidates.at(-1)?.name||'Frühblüte';}
 return {name,days,r:climateProfile(name)};
}
function climateValue(v,unit){const t=String(v??'').trim();return t?E(t)+' '+unit:'–'}
function referenceCard(p,when=day){const {name,days,r}=climateFor(p,when);return `<section class="climatepanel"><div class="row"><b>Klima <small>· Referenzwerte</small></b>${iconbtn('settings','refs','Klimaprofile bearbeiten')}</div><div class="climatesub">${E(name)}${days?' · Tag '+days:''} · ${E(de(when))}</div><div class="climatetiles">${[['thermo','Temperatur',r.temp,'°C','ctemp'],['water','Luftfeuchte',r.rh,'%','crh'],(name==='Trocknung'?['note','Hinweis',r.hint,'','cvpd']:['measure','VPD',r.vpd,'kPa','cvpd'])].map(([i,label,value,unit,c])=>`<div class="climatetile ${c}">${glyph(i)}<strong>${climateValue(value,unit)}</strong><small>${label}</small></div>`).join('')}</div>${r.night?`<small>Nacht: ${climateValue(r.night,'°C')}</small>`:''}${r.source?`<small class="climatesource">Quelle: ${E(r.source)}</small>`:''}<small>Eigene Sollwerte · keine Live-Messung</small></section>`}
function cleanClimate(r){if(!r||!climateNames.includes(r.phase))throw Error('Unbekanntes Profil');const out={phase:r.phase};for(const k of ['temp','night','rh','vpd','hint','source']){const v=String(r[k]??'').trim();if(v.length>(k==='source'?500:60))throw Error('Feld zu lang: '+k);out[k]=v}const f=String(r.from??'').trim();if(f&&(!/^\d+$/.test(f)||Number(f)<1))throw Error('Phasentag muss eine positive ganze Zahl sein');out.from=f;return out}
function storeClimate(rows){const clean=rows.map(cleanClimate);const merged=climateRows().filter(r=>!clean.some(n=>n.phase===r.phase));data.refs=[...merged,...clean];changed()}
function climateEditor(name){const r=climateProfile(name);dialog('Klimaprofil · '+name,field('temp','Temperatur tagsüber (°C)',r.temp)+field('night','Temperatur nachts (°C)',r.night)+field('rh','Luftfeuchtigkeit (%)',r.rh)+(name==='Trocknung'?field('hint','Hinweis',r.hint):field('vpd','VPD (kPa)',r.vpd))+(['Frühblüte','Mittelblüte','Spätblüte'].includes(name)?field('from','Gültig ab Phasentag (eigene Festlegung)',r.from,'number','min="1" step="1"'):'')+field('source','Quelle (optional)',r.source),f=>storeClimate([{...Object.fromEntries(f),phase:name}]))}
function climateMenu(){modal.innerHTML='<div class="row"><h2>Klimaprofile</h2>'+button('✕','close')+'</div><p class="muted">Eigene Referenzwerte zentral verwalten. Vorgaben aus deiner eigenen Tabelle; gespeicherte Profile haben Vorrang. Keine wissenschaftliche Prüfung.</p>'+climateNames.map(n=>{const r=climateProfile(n);return `<button class="climateeditrow" data-act="climateedit:${E(n)}"><span><b>${E(n)}</b><small>${r.from?'Ab Tag '+E(r.from)+' · ':''}${E([r.temp,r.rh,r.vpd].filter(Boolean).join(' / ')||'Noch nicht hinterlegt')}</small></span>${glyph('edit')}</button>`}).join('')+'<hr>'+button('JSON-Vorlage herunterladen','climatetemplate')+'<label>Eigene Klimatabelle importieren (JSON)<input id="climateimport" type="file" accept=".json,application/json"></label><small>Import ersetzt nur die enthaltenen Klimaprofile.</small>';modal.showModal();$('#climateimport').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const rows=JSON.parse(await file.text());if(!Array.isArray(rows)||!rows.length)throw Error('JSON-Liste mit Profilen erforderlich');const clean=rows.map(cleanClimate);if(new Set(clean.map(x=>x.phase)).size!==clean.length)throw Error('Doppelte Profile im Import');if(confirm('Diese '+clean.length+' Klimaprofile übernehmen?')){modal.close();storeClimate(clean)}}catch(err){alert(err.message)}}}
// Costs of a tent, optionally only records dated within a period. Undated records count only without a period.
const costIn=(x,t,from,to)=>(!t||x.tent===t)&&(!from||x.date>=from)&&(!to||(x.date&&x.date<=to));
function totals(t,from='',to=''){const ms=data.meters.filter(x=>costIn(x,t,from,to)),ex=data.expenses.filter(x=>costIn(x,t,from,to));return {kwh:ms.reduce((a,x)=>a+x.kwh,0),power:ms.reduce((a,x)=>a+x.kwh*x.rate,0),other:ex.reduce((a,x)=>a+x.amount,0),meters:ms.length,expenses:ex.length}}
// Records are looked up again when saving: a sync may have replaced the data while the dialog was open.
function costItem(list,i){const x=data[list].find(y=>y.id===i);if(!x)throw Error('Eintrag nicht gefunden. Er wurde inzwischen geändert oder gelöscht.');return x}
function costSave(list,i,values){if(i)Object.assign(costItem(list,i),values);else data[list].push({id:id(),...values});changed()}
function costNumber(f,key,label){const n=num(f.get(key));if(!String(f.get(key)??'').trim()||!Number.isFinite(n)||n<0)throw Error('Bitte einen gültigen Wert eingeben: '+label);return n}
const costTools=(edit,remove,label)=>`<span class="cost-tools">${iconbtn('edit',edit,label+' bearbeiten')}${iconbtn('trash',remove,label+' löschen','danger')}</span>`;
// Newest reading by date; on the same day the one entered last.
function meterLast(t){const x=data.meters.filter(x=>x.tent===t).reduce((a,x)=>!a||String(x.date||'')>=String(a.date||'')?x:a,null);return String(x?.end||0)}
function meterEditor(i){
 const x=i?costItem('meters',i):null;
 dialog(x?'Ablesung bearbeiten':'Strom erfassen',select('tent','Zelt',tentOptions(),x?x.tent:tent)+field('date','Datum',x?x.date:today(),'date','required')+field('start','Vorheriger Stand (kWh)',x?x.start??0:meterLast(tent||data.tents[0].id),'number','min="0" step="any" required')+field('end','Aktueller Stand (kWh) / Verbrauch',x?x.end??x.kwh:0,'number','min="0" step="any" required')+field('rate','Preis €/kWh',x?x.rate:data.rate,'number','min="0" step="any" required'),f=>{
  const start=costNumber(f,'start','Vorheriger Stand'),end=costNumber(f,'end','Aktueller Stand'),rate=costNumber(f,'rate','Preis');
  if(end<start)throw Error('Zählerstand kleiner als vorheriger Stand');
  costSave('meters',i,{tent:f.get('tent'),date:f.get('date'),start,end,kwh:end-start,rate});
 });
 if(x)return;
 const mt=modal.querySelector('[name=tent]'),ms=modal.querySelector('[name=start]');let auto=ms.value;mt.onchange=()=>{if(ms.value===auto)ms.value=auto=meterLast(mt.value)};
}
function expenseEditor(i){
 const x=i?costItem('expenses',i):null;
 dialog(x?'Ausgabe bearbeiten':'Ausgabe',select('tent','Zelt',tentOptions(),x?x.tent:tent)+field('date','Datum',x?x.date:today(),'date','required')+field('name','Bezeichnung',x?.name,'text','required')+field('amount','Betrag €',x?x.amount:'','number','min="0" step="any" required'),f=>costSave('expenses',i,{tent:f.get('tent'),date:f.get('date'),name:f.get('name'),amount:costNumber(f,'amount','Betrag')}));
}
// Default period: from the day after the last report of this tent, otherwise from the first recorded cost.
function reportFrom(t){
 const last=data.reports.filter(r=>(r.tent||'')===t).map(r=>r.to||r.date).filter(calValidDate).sort().at(-1);
 const first=[...data.meters,...data.expenses].filter(x=>costIn(x,t)&&calValidDate(x.date)).map(x=>x.date).sort()[0];
 const from=last?calShift(last,1):first||today();return from>today()?today():from;
}
function reportEditor(i){
 const x=i?costItem('reports',i):null,t0=x?x.tent||'':tent,period=!x||Boolean(x.from&&x.to),from0=x?x.from||'':reportFrom(t0),to0=x?x.to||'':today();
 const sum=(t,from,to)=>{const s=totals(t,from,to);return (s.power+s.other).toFixed(2)};
 dialog(x?'Bericht bearbeiten':'Abschlussbericht',select('tent','Zelt',[['','Alle Zelte'],...tentOptions()],t0)+`<div class="period-fields">${field('from','Kosten von',from0,'date',period?'required':'')}${field('to','bis',to0,'date',period?'required':'')}</div>`+field('grams','Trockengewicht (g)',x?x.grams:'','number','min="0.01" step="any" required')+field('total','Gesamtkosten (€)',x?x.total:sum(t0,from0,to0),'number','min="0" step="any" required')+'<div class="report-hint"><small id="report-hint" aria-live="polite"></small><button type="button" id="report-take" class="pp-textbutton" hidden>Übernehmen</button></div>',f=>{
  const from=f.get('from')||'',to=f.get('to')||'';
  if(Boolean(from)!==Boolean(to))throw Error('Bitte Beginn und Ende des Zeitraums angeben.');
  if(from>to)throw Error('Das Ende des Zeitraums liegt vor dem Beginn.');
  const grams=costNumber(f,'grams','Trockengewicht');if(!grams)throw Error('Bitte ein Trockengewicht über 0 g eingeben.');
  costSave('reports',i,{...(x?{}:{date:today()}),tent:f.get('tent'),grams,total:costNumber(f,'total','Gesamtkosten'),...(from||x?.from?{from,to}:{})});
 });
 const el=n=>modal.querySelector(`[name=${n}]`),total=el('total'),hint=$('#report-hint'),take=$('#report-take');
 let auto=sum(t0,from0,to0),fromAuto=from0;
 const paint=()=>{
  const s=totals(el('tent').value,el('from').value,el('to').value),ranged=el('from').value||el('to').value,undated=ranged?[...data.meters,...data.expenses].filter(c=>costIn(c,el('tent').value)&&!c.date).length:0;
  hint.textContent=`${ranged?'Erfasst im Zeitraum':'Insgesamt erfasst'}: ${euro(s.power+s.other)} (${s.meters} ${s.meters===1?'Ablesung':'Ablesungen'}, ${s.expenses} ${s.expenses===1?'Ausgabe':'Ausgaben'})${undated?` · ${undated} ohne Datum nicht enthalten`:''}`;
  take.hidden=num(total.value)===num(auto);
 };
 // A total typed by hand stays; otherwise it follows tent and period.
 const update=()=>{const follow=num(total.value)===num(auto);auto=sum(el('tent').value,el('from').value,el('to').value);if(follow)total.value=auto;paint()};
 el('tent').onchange=()=>{if(!x&&el('from').value===fromAuto)el('from').value=fromAuto=reportFrom(el('tent').value);update()};
 el('from').onchange=el('to').onchange=update;total.oninput=paint;take.onclick=()=>{total.value=auto;paint()};paint();
}
// Inventory records have no id; the shown list is compared before a record is changed.
let inventoryShown=[];
function inventoryIndex(v){const i=Number(v);if(!data.inventory[i]||JSON.stringify(data.inventory[i])!==inventoryShown[i])throw Error('Das Inventar wurde inzwischen geändert. Bitte erneut öffnen.');return i}
function inventoryMenu(){
 inventoryShown=data.inventory.map(x=>JSON.stringify(x));
 dialog('Inventar',field('name','Produkt oder Gerät','','text','required')+field('note','Bestand / Notiz')+(data.inventory.length?`<div class="inventory-list">${data.inventory.map((x,i)=>`<div class="cost-row"><div><b>${E(x.name)}</b>${x.note?`<small>${E(x.note)}</small>`:''}</div>${costTools('invedit:'+i,'invdelete:'+i,'Inventar')}</div>`).join('')}</div>`:''),f=>{data.inventory.push(Object.fromEntries(f));changed()},'Hinzufügen');
}
function inventoryAct(k,v){
 const i=inventoryIndex(v),x=data.inventory[i];
 if(k==='invdelete'){if(!confirm('„'+x.name+'“ aus dem Inventar löschen?'))return;inventoryIndex(v);safeCheckpoint('Vor Löschen',data);data.inventory.splice(i,1);changed();modal.close();inventoryMenu();return}
 modal.close();
 dialog('Inventar bearbeiten',field('name','Produkt oder Gerät',x.name,'text','required')+field('note','Bestand / Notiz',x.note),f=>{Object.assign(data.inventory[inventoryIndex(v)],Object.fromEntries(f));changed();setTimeout(inventoryMenu,0)});
}
// Archived plants stay selectable, so an entry can also be moved to or from them.
function entryPlantOptions(e){const o=data.plants.slice().sort((a,b)=>Boolean(a.archived)-Boolean(b.archived)).map(p=>[p.id,p.name+' · '+tentName(p.tent)+(p.archived?' (Archiv)':'')]);return o.some(x=>x[0]===e.plant)?o:[[e.plant||'','Allgemein'],...o]}
// P02 – responsive presentation of existing navigation destinations.
// On phones these two are listed under "Mehr"; the desktop sidebar keeps all entries.
const navInMore=['Geräte','Kosten'];
function renderNavigation(){
 const active=profileId?'Pflanzen':page;
 const items=[['Home','Übersicht','Home','home'],['Pflanzen','Pflanzen','Pflanzen','plant'],['Kalender','Kalender','Kalender','calendar'],['Galerie','Galerie','Galerie','photo'],['Geräte','Geräte','Geräte','box'],['Kosten','Kosten','Kosten','wallet'],['Mehr','Mehr & Einstellungen','Mehr','settings']];
 const headerTitle=$('#page-title');
 if(headerTitle)headerTitle.textContent=profileId?'Pflanzenprofil':page==='Home'&&tent?tentName(tent):items.find(item=>item[0]===active)?.[1]||'Übersicht';
 $('#nav').innerHTML='<div class="sidebar-brand" aria-hidden="true"><img src="icon192.png" alt=""><span>GrowBuddy</span></div>'+items.map(([id,label,short,icon])=>`<button type="button" data-act="nav:${id}" class="nav-item${active===id?' active':''}${id==='Mehr'?' nav-bottom'+(navInMore.includes(active)?' nav-parent':''):navInMore.includes(id)?' nav-wide':''}" aria-label="${E(label)}"${active===id?' aria-current="page"':''}><span class="navicon">${glyph(icon)}</span><span class="nav-label">${E(label)}</span><span class="nav-label-mobile" aria-hidden="true">${E(short)}</span></button>`).join('')+'<div class="sidebar-version" aria-hidden="true">Version 4.30</div>';
}
// Home: deliberately only the existing tents. Decorative original equipment symbol.
function homeTentSymbol(small=false){
 return `<svg class="home-tent-art${small?' home-tent-art-small':''}" viewBox="0 0 160 160" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <path d="M17 141 117 141 145 129 47 129Z" fill="#111315" opacity=".8"/>
  <path d="M20 24 46 10 140 10 116 24Z" fill="#44494f" stroke="#626970" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M116 24 140 10 140 130 116 145Z" fill="#272b30" stroke="#525961" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M20 24H116V145H20Z" fill="#33383e" stroke="#626970" stroke-width="1.5" stroke-linejoin="round"/>
  <rect x="28" y="34" width="79" height="101" rx="8" fill="#191c20" stroke="#98cb76" stroke-width="2.5"/>
  <path d="M35 42 100 42 100 126 35 126Z" fill="#252a2f"/>
  <path d="M35 42 42 48V122L35 126Z" fill="#535960"/>
  <path d="M35 126 42 119H100V126Z" fill="#474e55"/>
  <path d="M68 45V52M50 53H86" stroke="#9ca5ad" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="45" y="54" width="46" height="7" rx="2" fill="#b7c1bf" stroke="#747e85" stroke-width=".9"/>
  <path d="M51 61H85" stroke="#d7e5d4" stroke-width="1.5" stroke-linecap="round"/>
  <rect x="44" y="40" width="19" height="9" rx="3" fill="#626a70" stroke="#9da5ab" stroke-width=".7"/>
  <path d="M63 44H74V40" stroke="#7b848b" stroke-width="4" fill="none" stroke-linejoin="round"/>
  <circle cx="87" cy="84" r="10" fill="#353c43" stroke="#69747e" stroke-width="1.1"/>
  <path d="M87 77Q93 78 89 83Q95 86 90 91Q85 95 85 88Q79 90 79 84Q79 79 85 82Z" fill="#6b747c"/>
  <circle cx="87" cy="84" r="2" fill="#202327"/>
  <path d="M39 121H96" stroke="#7c868f" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M109 46V54" stroke="#98cb76" stroke-width="2" stroke-linecap="round"/>
  <rect x="105" y="48" width="5.5" height="7" rx="1.4" fill="#98cb76"/>
  <path d="M122 40 135 33V52L122 59Z" fill="#15181a" stroke="#5d666e" stroke-width=".8" stroke-linejoin="round"/>
  <path d="M124 44 133 39M124 48 133 43M124 52 133 47" stroke="#5d666e" stroke-width=".8"/>
  <path d="M123 80 134 74V117L123 123Z" fill="#30353a" stroke="#98cb76" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M23 140H113" stroke="#51575c" stroke-width="1.2"/>
 </svg>`;
}
function homeBackupReminder(){
 return (data.plants.length||data.entries.length)&&(!safeMeta.lastExportAt||Date.now()-Date.parse(safeMeta.lastExportAt)>7*86400000)?'<button class="wide safety-reminder" data-act="backup">'+glyph('backup')+'<span><b>Vollsicherung empfohlen</b><small>Fotos und Daten zusätzlich in Drive sichern.</small></span>'+glyph('chevron')+'</button>':'';
}
function dashboardRender(){
 const cards=data.tents.map(t=>{
   const count=data.plants.filter(p=>p.tent===t.id&&!p.archived).length;
   return `<button type="button" class="home-tent-card" data-act="tent:${E(t.id)}"><span class="home-tent-picture">${homeTentSymbol(t.id==='small')}</span><span class="home-tent-caption"><span class="home-tent-name">${E(t.name)}</span><span class="home-tent-count">${count} ${count===1?'Pflanze':'Pflanzen'}</span></span><span class="home-tent-chevron">${glyph('chevron')}</span></button>`;
 }).join('');
 return `<section class="tent-home"><h2>Meine Zelte</h2><div class="home-tent-grid">${cards||'<p class="muted">Noch keine Zelte angelegt.</p>'}</div></section>`;
}

// Back button (Android / browser): history holds one entry per level below the start page.
// Entries are only added while going deeper; going back always leads one level up.
let navDepth=Number(history.state?.gbLevel)||0,navMuted=false,navPending=0;
if('scrollRestoration'in history)history.scrollRestoration='manual';
function navParent(){
 if(!session||!loaded)return null;
 if(profileId)return profileUI.tab!=='overview'?'ptab:overview':'pback';
 if(page==='Galerie'){if(data.plants.some(p=>p.id===gallery.fromProfile))return 'gbackprofile:'+gallery.fromProfile;if(data.tents.some(t=>t.id===gallery.fromTent))return 'tent:'+gallery.fromTent;}
 if(page==='Home')return tent?'home':null;
 if(navInMore.includes(page)&&matchMedia('(max-width: 899px)').matches)return 'nav:Mehr';
 return 'nav:Home';
}
function navLevel(){
 const up=navParent();if(!up)return 0;
 if(up==='ptab:overview')return 3;if(up==='pback'||up==='nav:Mehr')return 2;
 return up.startsWith('gbackprofile')?4:up.startsWith('tent:')?2:1;
}
function navSync(){
 if(navMuted||navPending)return;const level=navLevel();
 while(navDepth<level)history.pushState({gbLevel:++navDepth},'');
 if(navDepth>level){const steps=level-navDepth;navDepth=level;navPending=setTimeout(()=>{navPending=0;navSync();},600);history.go(steps);}
}
// Returns true if an open dialog took the back press.
function navCloseDialog(){
 const d=[...document.querySelectorAll('dialog[open]')].at(-1);if(!d)return false;
 if(!(d.id==='modal'&&safeBusy)&&!(d.id==='update-dialog'&&updateState.applying)){if(d.id==='gallery-dialog')galleryClose();else d.close();}
 return true;
}
window.addEventListener('popstate',e=>{
 const level=Number(e.state?.gbLevel)||0;
 if(navPending){clearTimeout(navPending);navPending=0;navDepth=level;navSync();return;}
 if(level===navDepth)return;
 if(level>navDepth||navCloseDialog()){history.go(navDepth-level);return;}
 navDepth=level;navMuted=true;
 try{for(let i=0;i<5&&navLevel()>level;i++)act(navParent()).catch(err=>alert(err.message));}finally{navMuted=false;}
 navSync();window.scrollTo(0,0);
});
function render(){navSync();galleryGridReset();for(const u of urls)URL.revokeObjectURL(u);urls.clear();if(!session){$('#nav').innerHTML='';main().innerHTML=`<div class="card login"><div class="eyebrow">Privates Tagebuch</div><h2>Willkommen zurück</h2><form id="login">${field('email','E-Mail','','email','required autocomplete="username"')}${field('password','Passwort','','password','required autocomplete="current-password"')}<button class="primary">Anmelden</button></form><p class="muted">Melde dich mit deinem in Supabase angelegten Konto an.</p></div>`;$('#login').onsubmit=login;return}if(!loaded||!safeReady){$('#nav').innerHTML='';main().innerHTML='<div class="card"><h2>Daten werden geladen</h2><p>Beim ersten Start wird der Cloud-Stand abgerufen. Ohne bestätigten Abruf werden keine neuen Daten angelegt.</p>'+button('Erneut versuchen','sync','primary')+'</div>';return}renderNavigation();let html='';if(page==='Geräte'){html=deviceRender()}else if(page==='Galerie'){html=galleryRender()}else if(page==='Home'&&profileId&&data.plants.some(p=>p.id===profileId)){const p=data.plants.find(p=>p.id===profileId);tent=p.tent;selected=[p.id];html=profileRender(p)}else if(page==='Home'&&!tent){html=dashboardRender()}else if(page==='Home'||page==='Kalender'){html=`<div class="row page-head">${page==='Kalender'?'':iconbtn('left','home','Zurück zu den Zelten')}<h2>${page==='Kalender'?'Kalender':E(tentName(tent))}</h2>${page==='Kalender'?'':button('Fotos','galleryopen:'+tent,'pp-small')}</div>${page==='Kalender'?calendarFilters():choosePlants()}${calendar()}`}else if(page==='Pflanzen'){html='<div class="row"><h2>Meine Pflanzen</h2>'+button('+ Pflanze','plant','primary')+'</div>'+data.tents.map(t=>`<h3 class="tentlabel">${E(t.name)}</h3>${data.plants.filter(p=>p.tent===t.id&&!p.archived).map(p=>`<div class="plantcard"><button class="plantopen" data-act="profile:${E(p.id)}"><span class="tileicon">${plantGlyph(p)}</span><span class="planttext"><b>${E(p.name)}</b><small class="${p.phase==='Blüte'?'flowering':''}">${E(phaseLabel(p))}</small></span><span class="chev">${glyph('chevron')}</span></button>${iconbtn('edit','plant:'+p.id,'Pflanze bearbeiten')}</div>`).join('')||'<small>Noch keine Pflanzen.</small>'}`).join('')+plantArchive()}else if(page==='Kosten'){const t=totals(tent);html=`<h2>Kosten</h2>${select('filter','Zelt',[['','Alle Zelte'],...data.tents.map(t=>[t.id,t.name])],tent)}<div class="grid"><div class="card"><small>Gemessen</small><div class="metric">${t.kwh.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})} kWh</div></div><div class="card"><small>Gesamt</small><div class="metric">${euro(t.power+t.other)}</div></div></div><div class="grid">${button('Zählerstand / kWh','meter','primary')}${shortcut('wallet','Ausgabe','expense')}${shortcut('measure','Geräterechnung','calc')}${shortcut('note','Abschlussbericht','report')}</div><h3>Ablesungen</h3>${data.meters.filter(x=>!tent||x.tent===tent).map(x=>`<div class="card cost-row"><div><b>${x.kwh.toLocaleString('de-DE')} kWh · ${euro(x.kwh*x.rate)}</b><small>${E(de(x.date))} · ${E(tentName(x.tent))}</small></div>${costTools('meter:'+x.id,'rm:meters:'+x.id,'Ablesung')}</div>`).join('')}<h3>Ausgaben</h3>${data.expenses.filter(x=>!tent||x.tent===tent).map(x=>`<div class="card cost-row"><div><b>${E(x.name)} · ${euro(x.amount)}</b><small>${E(de(x.date))} · ${E(tentName(x.tent))}</small></div>${costTools('expense:'+x.id,'rm:expenses:'+x.id,'Ausgabe')}</div>`).join('')}<h3>Abschlussberichte</h3>${data.reports.map(x=>`<div class="card cost-row"><div><b>${euro(x.total/x.grams)}/g · ${x.grams.toLocaleString('de-DE')} g · ${euro(x.total)}</b><small>${x.from?E(de(x.from)+' – '+de(x.to)):E(de(x.date))} · ${E(tentName(x.tent))}</small></div>${costTools('report:'+x.id,'rm:reports:'+x.id,'Bericht')}</div>`).join('')}`}else{html=`<h2>Mehr</h2>${homeBackupReminder()}${moreGroup('Verwalten',[['wallet','Kosten','Strom, Ausgaben, Preis pro Gramm','nav:Kosten'],['box','Geräte','Apps deiner Geräte öffnen','nav:Geräte'],['thermo','Klima-Ratgeber','Eigene Referenzwerte je Phase','refs'],['note','Inventar','Produkte und Bestand','inventory']])}${moreGroup('Daten',[['backup','Cloud & Backup','Sichern und wiederherstellen','backup'],['sync','Synchronisieren','Mit der Cloud abgleichen','sync']])}${moreGroup('App',[['settings','Einstellungen','Strompreis, Expertenmodus','settings'],['sync','App-Updates','Nach neuer Version suchen','appupdate'],['logout','Abmelden','','logout']])}<p><small>GrowBuddy 4.30 · ${E(session.user.email||'')}</small></p>`}main().innerHTML=html;const filter=main().querySelector('[name=filter]');if(filter)filter.onchange=()=>{tent=filter.value;selected=[];render()};hydrate();if(page==='Galerie')galleryHydrate();if(profileId)profileHydrate();calendarHydrate()}
async function login(ev){ev.preventDefault();const f=new FormData(ev.target);try{status('Anmeldung …');session=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:f.get('email'),password:f.get('password')})},false);await dbPut('session',session);await loadAccount()}catch(e){status('Anmeldung fehlgeschlagen');alert(e.message)}}
async function loadAccount(){accountKey='user:'+session.user.id;const cached=await dbGet(accountKey);safeReset(cached);data={...fresh(),...cached?.data};dirty=cached?.dirty||false;remoteVersion=cached?.remoteVersion||null;loaded=true;render();await sync()}
function event(type,ids,extra={}){const now=new Date();for(const plant of ids){const p=data.plants.find(p=>p.id===plant);data.entries.unshift({id:id(),plant,tent:p?.tent||tent,date:day,time:now.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}),type,...extra})}changed()}
function targets(){return selected.length?selected:plants().length===1?[plants()[0].id]:[]}
function requireTargets(){const a=targets();if(!a.length)throw Error('Bitte zuerst eine Pflanze auswählen.');return a}
function imageData(file){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{URL.revokeObjectURL(u);const scale=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.78))};im.onerror=()=>{URL.revokeObjectURL(u);no(Error('Bild kann nicht gelesen werden'))};im.src=u})}
function download(name,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function backup(){const snap=structuredClone(data);for(const e of snap.entries){if(!e.photo&&e.photoPath){const blob=await photoBlob(e.photoPath);e.photo=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)})}if(e.type==='Foto'&&!e.photo)throw Error('Backup abgebrochen: Foto fehlt');delete e.photoPath}download('GrowBuddy-'+today()+'.json',JSON.stringify(snap),'application/json')}
const tentOptions=()=>data.tents.map(t=>[t.id,t.name]);

function cloudCanonical(v){if(Array.isArray(v))return v.map(cloudCanonical);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,cloudCanonical(v[k])]));return v}
function cloudEqual(a,b){return JSON.stringify(cloudCanonical(a))===JSON.stringify(cloudCanonical(b))}
function cloudNormalize(d){const copy=structuredClone(d);for(const e of copy.entries||[])if(e.photoPath)delete e.photo;return copy}
function cloudGroups(d){const a=k=>Array.isArray(d?.[k])?d[k]:[];return [['Pflanzen',a('plants')],['Zelte',a('tents')],['Tagebucheinträge',a('entries').map(e=>{const x={...e};if(x.photoPath)delete x.photo;return x})],['Klimaprofile',a('refs')],['Stromzähler',a('meters')],['Ausgaben',a('expenses')],['Inventar',a('inventory')],['Geräte',a('devices')],['Berichte',a('reports')]]}
function cloudStamp(t){return t?new Date(t).toLocaleString('de-DE',{timeZone:'Europe/Berlin',dateStyle:'short',timeStyle:'short'}):'–'}
async function cloudMenu(){return safeMenu()}
let cloudChecking=false;
async function verifyCloud(){if(cloudChecking)return;const output=$('#cloudcheck');if(!output)return;if(!session||!loaded||busy){output.textContent='Noch nicht prüfbar: Anmeldung oder Synchronisierung läuft.';return}cloudChecking=true;const startRevision=revision, uid=session.user.id;const localSnap=structuredClone(data);const pending=dirty;output.textContent='Cloud-Daten werden abgerufen …';try{await refresh();const rows=await api('/rest/v1/growbuddy_data?user_id=eq.'+encodeURIComponent(uid)+'&select=data,updated_at');const row=rows[0];if(!row){output.textContent='Kein Cloud-Datensatz vorhanden. Lokale Daten bleiben unverändert.';return}const remote=row.data;if(!remote||!Array.isArray(remote.entries))throw Error('Unerwartete Datenbankstruktur');const localGroups=cloudGroups(localSnap),remoteGroups=cloudGroups(remote);const localPhotos=localSnap.entries.filter(e=>e.type==='Foto'||e.photo||e.photoPath),remotePhotos=remote.entries.filter(e=>e.type==='Foto'||e.photo||e.photoPath);const results=[];let bytes=0;const checked=new Map();for(const e of remotePhotos){if(!modal.open||!output.isConnected)return;output.textContent=`Fotos werden geprüft: ${results.length+1} / ${remotePhotos.length}`;let ok=false,reason='';try{if(!e.photoPath||!e.photoPath.startsWith(uid+'/'))throw Error('Kein gültiger privater Fotopfad');if(!checked.has(e.photoPath)){const blob=await safeGetBlob(e.photoPath);if(!blob.size||!blob.type.startsWith('image/'))throw Error('Keine gültige Bilddatei');checked.set(e.photoPath,blob.size);bytes+=blob.size}ok=true}catch(err){reason=err.message}results.push({id:e.id,ok,reason,date:e.date})}const after=await api('/rest/v1/growbuddy_data?user_id=eq.'+encodeURIComponent(uid)+'&select=updated_at');const stable=revision===startRevision&&!busy&&session?.user?.id===uid&&after[0]?.updated_at===row.updated_at;const same=cloudEqual(cloudNormalize(localSnap),cloudNormalize(remote));const good=results.filter(x=>x.ok).length;const complete=stable&&!pending&&same&&good===remotePhotos.length&&localPhotos.length===remotePhotos.length;if(complete){safeMeta.verifiedAt=safeISO();await local();}output.innerHTML=`<div class="cloudresult ${complete?'verified':'attention'}"><b>${complete?'✓ Daten und Fotos bestätigt':stable?'Abweichungen oder offene Prüfung':'Daten während Prüfung geändert'}</b><small>Cloud-Stand: ${E(cloudStamp(row.updated_at))}</small><small>Geprüft: ${E(cloudStamp(new Date().toISOString()))}</small>${pending?'<small>Lokale Änderungen stehen aus.</small>':''}</div><table class="cloudtable"><thead><tr><th>Bereich</th><th>Handy</th><th>Cloud</th><th></th></tr></thead><tbody>${localGroups.map(([label,arr],i)=>`<tr><td>${E(label)}</td><td>${arr.length}</td><td>${remoteGroups[i][1].length}</td><td>${cloudEqual(arr,remoteGroups[i][1])?'✓':'≠'}</td></tr>`).join('')}<tr><td>Fotos lesbar</td><td>${localPhotos.length}</td><td>${good}/${remotePhotos.length}</td><td>${good===remotePhotos.length&&localPhotos.length===remotePhotos.length?'✓':'!'}</td></tr></tbody></table><p><b>${(bytes/1048576).toLocaleString('de-DE',{maximumFractionDigits:2})} MB</b> geprüfte, referenzierte Cloud-Fotos.<br><small>Keine vollständige Speicherquotenmessung. Nicht referenzierte Dateien werden nicht erfasst.</small></p><p class="muted">Gesamter Dateninhalt: ${same?'identisch (ohne lokale Bildkopien)':'abweichend'}. Fotoprüfung bestätigt lesbare Dateien, keinen bytegenauen Vergleich mit lokalen Kopien.</p>${results.filter(x=>!x.ok).map(x=>`<p class="cloudfailure">Foto ${E(de(x.date))}: ${E(x.reason)}</p>`).join('')}`;}catch(err){output.textContent='Prüfung fehlgeschlagen: '+err.message}finally{cloudChecking=false}}

const moreGroup=(title,items)=>`<section class="more-group"><h3>${E(title)}</h3><div class="more-list">${items.map(([icon,label,hint,a])=>`<button data-act="${E(a)}">${glyph(icon)}<span><b>${E(label)}</b>${hint?`<small>${E(hint)}</small>`:''}</span>${glyph('chevron')}</button>`).join('')}</div></section>`;
// No plant ticked: ask instead of blocking the buttons. The selection itself stays unchanged.
function logChoose(a){
 const list=plants();
 dialog('Für welche Pflanze?',list.map(p=>`<label class="log-choice"><input class="check" type="checkbox" name="ids" value="${E(p.id)}"><span><b>${E(p.name)}</b><small>${E(tentName(p.tent))} · ${E(phaseLabel(p))}</small></span></label>`).join(''),f=>{
  const ids=f.getAll('ids').filter(i=>data.plants.some(p=>p.id===i));if(!ids.length)throw Error('Bitte mindestens eine Pflanze antippen.');
  // Runs after this dialog has closed, because photo, note and phase open their own one.
  setTimeout(()=>act(a,ids).catch(e=>alert(e.message)),0);
 },'Weiter');
}
// Archive: a flag on the plant record. Entries, phases and photos are not touched.
function plantArchive(){
 const list=data.plants.filter(p=>p.archived);if(!list.length)return '';
 return `<details class="plant-archive"><summary>Archiv <small>${list.length} ${list.length===1?'Pflanze':'Pflanzen'}</small></summary>${list.map(p=>`<div class="plantcard"><button class="plantopen" data-act="profile:${E(p.id)}"><span class="tileicon">${plantGlyph(p)}</span><span class="planttext"><b>${E(p.name)}</b><small class="muted">${E(tentName(p.tent))}${p.archivedAt?' · archiviert am '+E(de(p.archivedAt)):''}</small></span></button>${button('Zurückholen','plantrestore:'+p.id,'pp-small')}</div>`).join('')}</details>`;
}
function plantLeave(){profileId='';page='Pflanzen';tent='';selected=[];window.scrollTo(0,0);}
function plantManage(k,v){
 const p=data.plants.find(x=>x.id===v);if(!p)throw Error('Pflanze nicht gefunden.');
 if(k==='plantrestore'){delete p.archived;delete p.archivedAt;changed();return;}
 if(k==='plantarchive'){dialog('Pflanze archivieren',`<p><b>${E(p.name)}</b> verschwindet aus Zelt, Pflanzenliste und Kalender.</p><p class="muted">Tagebuch, Phasen und Fotos bleiben erhalten. Unter „Pflanzen“ › „Archiv“ kannst du sie jederzeit zurückholen.</p>`,()=>{p.archived=true;p.archivedAt=today();plantLeave();changed();},'Archivieren');return;}
 const es=data.entries.filter(e=>e.plant===p.id),photos=es.filter(e=>e.photo||e.photoPath).length;
 dialog('Pflanze endgültig löschen',`<p><b>${E(p.name)}</b> wird gelöscht, zusammen mit <b>${es.length} ${es.length===1?'Eintrag':'Einträgen'}</b>, davon <b>${photos} ${photos===1?'Foto':'Fotos'}</b>.</p><p class="muted">Kosten des Zelts bleiben erhalten. Vorher wird ein lokaler Sicherungsstand angelegt (Mehr › Cloud & Backup).${p.archived?'':' Möchtest du die Daten behalten, nutze stattdessen „Archivieren“.'}</p><label class="log-choice"><input class="check" type="checkbox" name="sure" required><span><b>Ja, endgültig löschen</b></span></label>`,()=>{
  const live=data.plants.find(x=>x.id===v);if(!live)throw Error('Pflanze nicht gefunden.');
  safeCheckpoint('Vor Löschen: '+live.name,data);
  data.plants=data.plants.filter(x=>x.id!==v);data.entries=data.entries.filter(e=>e.plant!==v);
  if(gallery.plant===v)gallery.plant='';if(gallery.fromProfile===v)gallery.fromProfile='';
  plantLeave();changed();
 },'Endgültig löschen','danger-fill');
}
async function act(a,logIds){dayRollover();const [k,v,w]=a.split(':');if(['plantarchive','plantrestore','plantdelete'].includes(k)){plantManage(k,v);return}if(k==='appupdate'){updateOpen();return}if(k==='phaseedit'){calPhaseEditor(data.plants.find(x=>x.id===v));return}if(k.startsWith('safe')){try{await safeAct(k,v)}catch(e){safeOutput(e.message);alert(e.message)}return}if(['devicefilter','deviceadd','deviceedit','devicedelete'].includes(k)){deviceAct(k,v);return}if(k==='galleryopen'){galleryOpen(v,'','',v);return}if(k==='stichtag'){const plan=calBloomPlan(data.plants.find(x=>x.id===v));if(plan&&profileId===v){profileTab('diary');calJump(plan.end);window.scrollTo(0,0)}return}if(k==='galleryprofile'){const p=data.plants.find(x=>x.id===v);if(p)galleryOpen('',p.id,p.id);return}if(k==='gbackprofile'){profileOpen(v);profileTab('photos');return}if(['ptab','pback','pview','pcover','pmore'].includes(k)){await profileAct(k,v);return}if(['gtent','gsort','gmore','gselect','gclear','gpick','gview','gstep','gclose','gcompare','gmode','gdownload','gadd'].includes(k)){await galleryAct(k,v);return}if(k==='nav'){if(v==='Galerie'){galleryOpen();return}profileId='';selected=[];tent='';page=v;if(v==='Geräte')deviceFilter='';if(v==='Kalender'){day=today();offset=-8;calUI.tracksExpanded=false}if(v==='Home'){tent='';selected=[]}render()}else if(k==='home'){profileId='';page='Home';tent='';selected=[];render()}else if(k==='tent'){profileId='';tent=v;page='Home';selected=[];day=today();offset=-8;calUI.tracksExpanded=false;render()}else if(k==='profile'){profileOpen(v)}else if(k==='all'){const all=plants().map(p=>p.id);selected=selected.length===all.length?[]:all;render()}else if(k==='day'){calJump(v,false)}else if(k==='prev'||k==='next'){calNavigate(k==='prev'?-10:10)}else if(k==='today'){offset=-8;day=today();render()}else if(k==='caltracks'){calUI.tracksExpanded=!calUI.tracksExpanded;render()}else if(k==='calall'){selected=[];render()}else if(k==='calplant'){if(plants().some(p=>p.id===v)){selected=selected.includes(v)?selected.filter(i=>i!==v):[...selected,v];render()}}else if(k==='plant'){const p=data.plants.find(x=>x.id===v)||{};dialog(v?'Pflanze bearbeiten':'Pflanze hinzufügen',field('name','Name / Sorte',p.name,'text','required')+select('tent','Zelt',tentOptions(),p.tent||tent)+field('start','Startdatum',p.start||today(),'date','required')+field('medium','Erde / Substrat',p.medium)+field('pot','Topfgröße',p.pot)+(v?'':select('phase','Phase',phases.map(x=>[x,calPhaseName(x)]),phases[0])+field('phaseStart','Beginn der Phase',p.start||today(),'date','required'))+field('bloomDays','Hersteller · Blütedauer in Tagen',calBloomDays(p)||'','number','min="1" max="999" step="1" inputmode="numeric"')+(v?'<p class="muted">Alle Phasendaten im Pflanzenprofil unter „Phasen bearbeiten“.</p>':''),f=>{const n={...p,...Object.fromEntries(f),id:p.id||id()};calSavePlant(p,n,Boolean(v))})}else if(k==='log'){if(!logIds&&!targets().length&&plants().length){logChoose(a);return}const ids=logIds||requireTargets();if(v==='Wasser'||v==='Nährstoffe'){event(v,ids);return}if(v==='Foto'){dialog('Foto hinzufügen',photoPicker('photo')+field('date','Aufnahmedatum',day,'date','required')+noteField(),async f=>{const file=photoPicked(modal)[0];if(!file)throw Error('Bitte zuerst ein Foto aufnehmen oder auswählen.');const photo=await imageData(file);event(v,ids,{photo,date:f.get('date'),note:f.get('note')})});photoPickerBind(modal)}else if(v==='Phase'){dialog('Phase dokumentieren',select('phase','Phase',phases.map(x=>[x,calPhaseStyles[x].label]),ids.length===1?calPhaseAt(data.plants.find(p=>p.id===ids[0]),day)?.phase:'')+field('date','Beginn der Phase',day,'date','required max="'+today()+'"'),f=>calRecordPhase(ids,f.get('phase'),f.get('date')))}else dialog(v,noteField(),f=>event(v,ids,{note:f.get('note')}))}else if(k==='viewphoto'){const e=data.entries.find(x=>x.id===v);if(!e)throw Error('Foto nicht gefunden');let u=e.photo;if(!u&&e.photoPath){u=URL.createObjectURL(await photoBlob(e.photoPath));urls.add(u)}if(!u)throw Error('Foto nicht verfügbar');modal.innerHTML=`<div class="row"><b>${E(de(e.date))}</b>${button('✕','close')}</div><img class="fullphoto" src="${E(u)}" alt="Tagebuchfoto">`;modal.showModal()}else if(k==='edit'){const e=data.entries.find(x=>x.id===v);if(!e)throw Error('Eintrag nicht gefunden.');dialog('Eintrag bearbeiten',select('plant','Pflanze',entryPlantOptions(e),e.plant||'')+field('date','Datum',e.date,'date','required')+field('time','Uhrzeit',e.time,'time')+(e.type==='Phase'?select('note','Phase',phases.map(x=>[x,calPhaseStyles[x].label]),e.note):`<label>Notiz<textarea name="note">${E(e.note)}</textarea></label>`),f=>calEditEntry(data.entries.find(x=>x.id===v),f))}else if(k==='delete'){if(confirm('Eintrag wirklich löschen?')){safeCheckpoint('Vor Löschen',data);calDeleteEntry(data.entries.find(x=>x.id===v))}}else if(k==='meter'){meterEditor(v)}else if(k==='expense'){expenseEditor(v)}else if(k==='calc'){dialog('Gerätekosten',field('w','Watt',150,'number','min="0"')+field('h','Stunden pro Tag',8,'number','min="0" max="24" step="any"')+field('rate','€/kWh',data.rate,'number','min="0" step="any"'),f=>{const c=num(f.get('w'))/1000*num(f.get('h'))*num(f.get('rate'));alert(`Pro Tag ${euro(c)}\nPro 30 Tage ${euro(c*30)}`)})}else if(k==='report'){reportEditor(v)}else if(k==='rm'){if(confirm('Eintrag löschen?')){safeCheckpoint('Vor Löschen',data);data[v]=data[v].filter(x=>x.id!==w);changed()}}else if(k==='refs'){climateMenu()}else if(k==='climateedit'){modal.close();climateEditor(v)}else if(k==='climatetemplate'){download('GrowBuddy-Klimaprofile.json',JSON.stringify(climateNames.map(phase=>cleanClimate(climateProfile(phase))),null,2),'application/json')}else if(k==='inventory'){inventoryMenu()}else if(k==='invedit'||k==='invdelete'){inventoryAct(k,v)}else if(k==='settings'){dialog('Einstellungen',field('rate','Strompreis €/kWh',data.rate,'number','min="0" step="any" required')+`<label><input class="check" type="checkbox" name="expert" ${data.expert?'checked':''}>Expertenmodus</label>`,f=>{data.rate=num(f.get('rate'));data.expert=f.has('expert');changed()})}else if(k==='backup'){await cloudMenu()}else if(k==='cloudcheck'){if(safeBusy)throw Error('Bitte laufende Sicherung abschließen.');await verifyCloud()}else if(k==='cloudsync'){if(cloudChecking||busy||safeBusy)throw Error('Prüfung oder Synchronisierung läuft');await sync();await verifyCloud()}else if(k==='export'){await cloudMenu()}else if(k==='csv'){const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';download('GrowBuddy-'+today()+'.csv','\ufeff'+[['Datum','Uhrzeit','Typ','Pflanze','Zelt','Notiz'],...data.entries.map(e=>[de(e.date),e.time,e.type,nameOf(e.plant),tentName(e.tent),e.note])].map(r=>r.map(q).join(';')).join('\n'),'text/csv')}else if(k==='close'){if(safeBusy)throw Error('Bitte laufende Datensicherung abschließen.');modal.close();}else if(k==='sync')await sync();else if(k==='logout'){if(busy||cloudChecking||safeBusy)throw Error('Synchronisierung oder Cloud-Prüfung läuft gerade.');if(dirty&&!confirm('Nicht synchronisierte Daten vorhanden. Trotzdem abmelden?'))return;await local();await dbPut('session',null);await photoStoreClear();galleryReset();safeReset(null);session=null;loaded=false;data=fresh();profileId='';page='Home';tent='';selected=[];status('Abgemeldet');render()}}
modal.addEventListener('cancel',e=>{if(safeBusy)e.preventDefault()});document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){e.preventDefault();act(b.dataset.act).catch(e=>alert(e.message))}});document.addEventListener('change',e=>{if(e.target.dataset.plant){const i=e.target.dataset.plant;selected=e.target.checked?[...new Set([...selected,i])]:selected.filter(x=>x!==i);render()}});window.addEventListener('online',sync);setInterval(()=>{if(!document.hidden)dayRefresh();if(!document.hidden&&session&&loaded&&(dirty||!safeReady||safeSyncError))sync()},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){dayRefresh();sync()}});(async()=>{try{db=await openDB();session=await dbGet('session');if(session)await loadAccount();else{status('Nicht angemeldet');render()}updateStart().catch(console.warn)}catch(e){status(e.message);render()}})();
