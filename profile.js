'use strict';
// Pflanzenspezifische Ansicht; Bilder und Tagebuch bleiben vorhandene Einträge.
const profileUI={tab:'overview',photoLimit:12,historyLimit:30,historyFilter:'',historySearch:'',diaryDay:'',diaryOffset:-8,back:'plants'};
const profileTabs=[['overview','Übersicht','home'],['diary','Tagebuch','calendar'],['photos','Fotos','photo'],['history','Verlauf','note'],['details','Daten','plant']];
function profilePlant(){return data.plants.find(p=>p.id===profileId);}
function profileEntries(p){return data.entries.filter(e=>e.plant===p.id&&calVisibleEntry(e)).sort((a,b)=>gallerySort(b,a));}
function profilePhotos(p){return profileEntries(p).filter(e=>e.photo||e.photoPath);}
function profileCover(p){const photos=profilePhotos(p);return photos.find(e=>e.id===p.coverPhotoId)||photos[0];}
function profileAge(p){const n=Math.round((Date.parse(plantUntil(p))-Date.parse(p.start))/86400000)+1;return Number.isFinite(n)&&n>=1?n:null;}
function profileDate(d){return d?de(d):'–';}
function profileLast(es,type){return es.find(e=>e.type===type&&e.date<=today());}
function profileOpen(id){const p=data.plants.find(x=>x.id===id);if(!p)return;Object.assign(profileUI,{tab:'overview',photoLimit:12,historyLimit:30,historyFilter:'',historySearch:'',diaryDay:today(),diaryOffset:-8,back:page==='Home'&&tent&&!profileId?'tent':'plants'});profileId=id;tent=p.tent;selected=[id];page='Home';day=today();offset=-8;render();window.scrollTo(0,0);}
function profileTab(tab){if(!profileTabs.some(x=>x[0]===tab))return;if(profileUI.tab==='diary'){profileUI.diaryDay=day;profileUI.diaryOffset=offset;}profileUI.tab=tab;if(tab==='diary'){day=profileUI.diaryDay||today();offset=profileUI.diaryOffset;}else{day=today();offset=-8;}render();}
function profileHero(p){
 const cover=profileCover(p), age=profileAge(p);
 return `<div class="pp-hero ${cover?'has-cover':''} ${profileUI.tab==='overview'?'':'pp-hero-small'}">${cover?galleryImage(cover,'pp-cover'):'<div class="pp-blank">'+plantGlyph(p)+'</div>'}
 <div class="pp-shade"></div><div class="pp-hero-top"><button data-act="pback" aria-label="Zurück">${glyph('left')}</button><button data-act="plant:${E(p.id)}" aria-label="Pflanze bearbeiten">${glyph('edit')}</button></div>
 <div class="pp-hero-bottom"><div><div class="pp-tent">${glyph('tent')} ${E(tentName(p.tent))}</div><h2>${E(p.name)}</h2><div class="pp-chips"><span>${E(phaseLabel(p))}</span>${age?'<span>Tag '+age+'</span>':''}${p.pot?'<span>'+E(p.pot)+'</span>':''}</div></div><button class="pp-cover-action" data-act="ptab:photos" aria-label="Titelbild ändern">${glyph('photo')}</button></div></div>
 <div class="pp-tabs" role="group" aria-label="Pflanzenprofil Bereiche">${profileTabs.map(([k,n,i])=>`<button data-act="ptab:${k}" aria-pressed="${profileUI.tab===k}" class="${profileUI.tab===k?'active':''}">${i==='plant'?plantGlyph(p):glyph(i)}<span>${n}</span></button>`).join('')}</div>`;
}
function profilePlan(p){const n=calBloomDays(p),plan=calBloomPlan(p);if(!n)return '';const title=`<b>Hersteller-Blüte · ${n} Tage</b>`;return plan?`<button class="card phase-plan-summary phase-plan-link" data-act="stichtag:${E(p.id)}"><span>${title}<small>Voraussichtlich bis ${E(de(plan.end))} · im Kalender zeigen</small></span>${glyph('chevron')}</button>`:`<div class="card phase-plan-summary">${title}<small>Blütebeginn noch nicht eingetragen</small></div>`;}
function profileLastCard(cls,icon,label,e){return `<div class="pp-last-${cls}">${glyph(icon)}<span><small>${label}</small><b>${e?E(agoLabel(e.date)):'Noch nie'}</b>${e&&calDayDiff(today(),e.date)>0?`<small>${E(de(e.date))}</small>`:''}</span></div>`;}
function profileOverview(p,es){
 // Most used first: log, last care, then facts and reference values.
 const photos=profilePhotos(p), todays=es.filter(e=>e.date===today());
 return `${p.archived?`<div class="card archive-note"><div><b>Im Archiv</b><small>${p.archivedAt?'Seit '+E(de(p.archivedAt))+' · ':''}Alle Einträge und Fotos sind erhalten.</small></div>${button('Zurückholen','plantrestore:'+p.id,'pp-small')}</div>`:`<section class="pp-section">${actions()}${todays.length?`<section class="dailyentries">${todays.map(entry).join('')}</section>`:''}</section>`}
 <section class="pp-section"><div class="row"><h3>Zuletzt</h3>${button('Ganzer Verlauf','ptab:history','pp-textbutton')}</div><div class="pp-last">${profileLastCard('water','water','Wasser',profileLast(es,'Wasser'))}${profileLastCard('nutrients','nutrient','Nährstoffe',profileLast(es,'Nährstoffe'))}</div></section>
 <div class="pp-summary"><div><small>Startdatum</small><b>${E(profileDate(p.start))}</b></div><div><small>Phase seit</small><b>${E(profileDate(calPhaseAt(p,plantUntil(p))?.start))}</b></div><button data-act="ptab:photos"><small>Fotos</small><b>${photos.length} ${glyph('chevron')}</b></button></div>
 <button class="wide phase-editor-button" data-act="phaseedit:${E(p.id)}">${glyph('phase')}<span>Phasen bearbeiten</span>${glyph('chevron')}</button>${profilePlan(p)}
 ${p.archived?'':`<div class="card pp-climate">${referenceCard(p,today())}</div>`}
 ${photos.length?`<section class="pp-section"><div class="row"><h3>Neueste Fotos</h3>${button('Alle Fotos','ptab:photos','pp-textbutton')}</div><div class="pp-preview">${photos.slice(0,3).map(e=>`<button class="pp-preview-photo" data-act="pview:${E(e.id)}">${galleryImage(e)}<small>${E(de(e.date))}</small></button>`).join('')}</div></section>`:''}`;
}
function profilePhotosView(p){const photos=profilePhotos(p), chosen=profileCover(p);return `<div class="pp-section"><div class="row"><h3>${photos.length} ${photos.length===1?'Foto':'Fotos'}</h3>${button('+ Foto','log:Foto','primary pp-small')}</div><div class="pp-photo-actions">${button('Galerie & Vergleich','galleryprofile:'+p.id)}${p.coverPhotoId?button('Neuestes als Titelbild','pcover:auto'):''}</div>${photos.length?`<div class="pp-photo-grid">${photos.slice(0,profileUI.photoLimit).map(e=>`<article><button class="pp-preview-photo" data-act="pview:${E(e.id)}">${galleryImage(e)}<small>${E(de(e.date))}</small></button><button class="pp-cover-choice ${e.id===chosen?.id?'active':''}" data-act="pcover:${E(e.id)}" aria-pressed="${e.id===chosen?.id}">${e.id===chosen?.id?'✓ Titelbild':'Als Titelbild'}</button></article>`).join('')}</div>`:'<div class="card gallery-empty">'+glyph('photo')+'<h3>Noch keine Fotos</h3><p>Füge ein Foto hinzu. Es erscheint automatisch als Titelbild.</p></div>'}
 ${photos.length>profileUI.photoLimit?button('Weitere Fotos','pmore:photos','wide'):''}</div>`;}
// Search in notes, type, phase name and date as shown. Every word has to occur.
const searchText=s=>String(s??'').normalize('NFC').toLocaleLowerCase('de');
function profileHistoryRows(es){
 const words=searchText(profileUI.historySearch).split(/\s+/).filter(Boolean);
 return es.filter(e=>{if(profileUI.historyFilter&&e.type!==profileUI.historyFilter)return false;if(!words.length)return true;const text=searchText([e.type,e.type==='Phase'?calPhaseName(e.note):e.note,de(e.date)].join(' '));return words.every(w=>text.includes(w));});
}
const profileHistoryCount=n=>n+(n===1?' Eintrag':' Einträge');
function profileHistoryList(rows){
 const groups=new Map();for(const e of rows.slice(0,profileUI.historyLimit)){const d=e.date||'';if(!groups.has(d))groups.set(d,[]);groups.get(d).push(e);}
 const none=profileUI.historySearch.trim()?`Nichts gefunden für „${E(profileUI.historySearch.trim())}“${profileUI.historyFilter?' bei '+E(profileUI.historyFilter):''}.`:'Keine Einträge vorhanden.';
 return (Array.from(groups,([d,items])=>`<div class="pp-history-day"><h3>${E(profileDate(d))}</h3>${items.map(entry).join('')}</div>`).join('')||`<p class="muted">${none}</p>`)+(rows.length>profileUI.historyLimit?button('Weitere Einträge','pmore:history','wide'):'');
}
function profileHistory(p,es){const options=[['','Alle Einträge'],...Array.from(new Set(es.map(e=>e.type))).sort().map(t=>[t,t])],rows=profileHistoryRows(es);return `<section class="pp-section"><div class="row"><h3>Verlauf</h3><small id="pp-history-count" aria-live="polite">${profileHistoryCount(rows.length)}</small></div><div class="pp-history-tools"><label>Suche<input id="pp-history-search" type="search" value="${E(profileUI.historySearch)}" placeholder="Text oder Datum" autocomplete="off" enterkeyhint="search"></label><label>Eintragsart<select id="pp-history-filter">${options.map(([k,n])=>`<option value="${E(k)}" ${k===profileUI.historyFilter?'selected':''}>${E(n)}</option>`).join('')}</select></label></div><div id="pp-history-list">${profileHistoryList(rows)}</div></section>`;}
// Only the list is redrawn while typing, so the field keeps focus and the keyboard stays open.
function profileSearch(value){
 const p=profilePlant(),list=$('#pp-history-list');if(!p||!list||value===profileUI.historySearch)return;
 profileUI.historySearch=value;profileUI.historyLimit=30;const rows=profileHistoryRows(profileEntries(p));
 list.innerHTML=profileHistoryList(rows);$('#pp-history-count').textContent=profileHistoryCount(rows.length);hydrate();
}
function profileDetails(p){const rows=[['Name / Sorte',p.name],['Zelt',tentName(p.tent)],['Startdatum',profileDate(p.start)],['Substrat',p.medium],['Topfgröße',p.pot],['Phase',calPhaseName(calPhaseAt(p,today())?.phase)],['Beginn der Phase',profileDate(phaseStart(p))]];return `<div class="card pp-details"><div class="row"><h3>Stammdaten</h3>${iconbtn('edit','plant:'+p.id,'Stammdaten bearbeiten')}</div>${rows.map(([k,v])=>`<div><small>${E(k)}</small><b>${E(v||'–')}</b></div>`).join('')}</div><button class="wide phase-editor-button" data-act="phaseedit:${E(p.id)}">${glyph('phase')}<span>Phasen bearbeiten</span>${glyph('chevron')}</button>${profilePlan(p)}<section class="pp-section plant-manage"><h3>Pflanze verwalten</h3>${p.archived?button('Aus dem Archiv zurückholen','plantrestore:'+p.id,'wide'):button('Archivieren','plantarchive:'+p.id,'wide')+'<small>Für abgeerntete Pflanzen. Alle Daten bleiben erhalten.</small>'}${button('Endgültig löschen','plantdelete:'+p.id,'wide danger')}</section>`;}
function profileRender(p){const es=profileEntries(p);let body='';switch(profileUI.tab){case 'diary':body=`<div class="pp-section">${calendar('<div class="card pp-climate">'+referenceCard(p,day)+'</div>')}</div>`;break;case 'photos':body=profilePhotosView(p);break;case 'history':body=profileHistory(p,es);break;case 'details':body=profileDetails(p);break;default:body=profileOverview(p,es);}return `<div class="pp">${profileHero(p)}${body}</div>`;}
function profileHydrate(){const root=main().querySelector('.pp');if(!root)return;const gen=galleryGeneration;for(const img of root.querySelectorAll('img[data-gphoto]'))galleryLoad(img,'grid',gen);}
async function profileAct(k,v){const p=profilePlant();if(!p)return;
 if(k==='ptab')profileTab(v);
 else if(k==='pback'){if(profileUI.back==='tent'){profileId='';selected=[];tent=p.tent;page='Home';render();}else await act('nav:Pflanzen');window.scrollTo(0,0);}
 else if(k==='pview'){const ids=profilePhotos(p).map(e=>e.id);if(ids.includes(v)){gallery.viewIds=ids;galleryView(v,false);}}
 else if(k==='pcover'){if(v==='auto'){delete p.coverPhotoId;changed();}else if(profilePhotos(p).some(e=>e.id===v)){p.coverPhotoId=v;changed();}}
 else if(k==='pmore'){if(v==='photos')profileUI.photoLimit+=12;else if(v==='history')profileUI.historyLimit+=30;render();}
}
document.addEventListener('change',ev=>{if(ev.target.id==='pp-history-filter'){profileUI.historyFilter=ev.target.value;profileUI.historyLimit=30;render();}});
document.addEventListener('input',ev=>{if(ev.target.id==='pp-history-search')profileSearch(ev.target.value);});
document.addEventListener('keydown',ev=>{if(ev.target.id==='pp-history-search'&&ev.key==='Enter')ev.target.blur();});
