'use strict';
// Galerie ist eine Ansicht auf vorhandene Tagebucheinträge, kein zweiter Datenspeicher.
const gallery={tent:'',plant:'',month:'',order:'new',limit:36,picks:[],selecting:false,viewIds:[],viewId:'',compareMode:'side',fromProfile:'',fromTent:''};
const galleryCache=new Map(), galleryPending=new Map(), galleryGridUrls=new Set(), galleryModalUrls=new Set();
let galleryGeneration=0, galleryModalGeneration=0, galleryObserver=null;
function galleryPhotos(){return data.entries.filter(e=>e&&e.id&&(e.photo||e.photoPath));}
function gallerySort(a,b){return String(a.date||'').localeCompare(String(b.date||''))||String(a.time||'').localeCompare(String(b.time||''))||String(a.id).localeCompare(String(b.id));}
function galleryResults(){return galleryPhotos().filter(e=>(!gallery.tent||e.tent===gallery.tent)&&(!gallery.plant||(gallery.plant==='__general__'?!e.plant:e.plant===gallery.plant))&&(!gallery.month||String(e.date||'').startsWith(gallery.month))).sort((a,b)=>gallery.order==='old'?gallerySort(a,b):gallerySort(b,a));}
function galleryMonth(v){return /^\d{4}-\d{2}$/.test(v)?new Date(v+'-01T12:00:00').toLocaleDateString('de-DE',{month:'long',year:'numeric'}):v;}
function galleryRelease(set){for(const u of set)URL.revokeObjectURL(u);set.clear();}
function galleryGridReset(){galleryGeneration++;galleryObserver?.disconnect();galleryObserver=null;galleryRelease(galleryGridUrls);}
function galleryReset(){galleryGridReset();galleryCache.clear();galleryPending.clear();gallery.picks=[];gallery.selecting=false;gallery.tent='';gallery.plant='';gallery.month='';gallery.order='new';gallery.limit=36;gallery.viewIds=[];gallery.viewId='';gallery.fromProfile='';gallery.fromTent='';galleryClose();}
function galleryOpen(t='',p='',fromProfile='',fromTent=''){gallery.fromProfile=fromProfile;gallery.fromTent=fromTent;profileId='';selected=[];tent='';page='Galerie';gallery.tent=t;gallery.plant=p;gallery.month='';gallery.limit=36;gallery.picks=[];gallery.selecting=false;render();window.scrollTo(0,0);}
function galleryImage(e,cls=''){return `<div class="gallery-image ${cls}"><span class="gallery-placeholder" aria-hidden="true">${glyph('photo')}</span><img data-gphoto="${E(e.id)}" alt="${E('Foto · '+nameOf(e.plant)+' · '+de(e.date))}" decoding="async" hidden><span class="gallery-error" hidden>Foto nicht verfügbar</span></div>`;}
function galleryChoice(k,label,opts,value){return `<label class="gallery-filter">${E(label)}<select data-gallery-filter="${k}">${opts.map(([id,n])=>`<option value="${E(id)}" ${id===value?'selected':''}>${E(n)}</option>`).join('')}</select></label>`;}
function galleryCard(e){const picked=gallery.picks.indexOf(e.id);return `<article class="gallery-tile ${picked>=0?'picked':''}"><button class="gallery-open" data-act="${gallery.selecting?'gpick':'gview'}:${E(e.id)}" aria-label="${E(nameOf(e.plant)+' · '+de(e.date)+(gallery.selecting?' auswählen':' ansehen'))}">${galleryImage(e)}<div class="gallery-caption"><b>${E(nameOf(e.plant))}</b><small>${E(tentName(e.tent))}${e.time?' · '+E(e.time):''}</small></div></button><button class="gallery-tick" data-act="gpick:${E(e.id)}" aria-label="${picked>=0?'Aus Vergleich entfernen':'Für Vergleich auswählen'}" aria-pressed="${picked>=0}">${picked>=0?picked+1:'+'}</button></article>`;}
function galleryRender(){
 const all=galleryPhotos();gallery.picks=gallery.picks.filter(id=>all.some(e=>e.id===id));const scope=all.filter(e=>!gallery.tent||e.tent===gallery.tent);
 const plantsForGallery=data.plants.filter(p=>!gallery.tent||p.tent===gallery.tent||scope.some(e=>e.plant===p.id));
 const known=new Set(plantsForGallery.map(p=>p.id));const plantOptions=[['','Alle Pflanzen'],...plantsForGallery.map(p=>[p.id,p.name+(p.archived?' (Archiv)':'')]),...Array.from(new Set(scope.map(e=>e.plant).filter(p=>p&&!known.has(p)))).map(p=>[p,nameOf(p)]),...(scope.some(e=>!e.plant)?[['__general__','Zelt allgemein']]:[])];
 const months=Array.from(new Set(scope.filter(e=>!gallery.plant||(gallery.plant==='__general__'?!e.plant:e.plant===gallery.plant)).map(e=>String(e.date||'').slice(0,7)).filter(v=>/^\d{4}-\d{2}$/.test(v)))).sort().reverse();
 const rows=galleryResults(), visible=rows.slice(0,gallery.limit);const groups=new Map();for(const e of visible){const d=e.date||'';if(!groups.has(d))groups.set(d,[]);groups.get(d).push(e);}
 const picks=gallery.picks.map(i=>all.find(e=>e.id===i)).filter(Boolean);
 return `<section class="gallery">${gallery.fromProfile&&data.plants.some(p=>p.id===gallery.fromProfile)?button('‹ Zurück zum Profil','gbackprofile:'+gallery.fromProfile,'pp-textbutton'):data.tents.some(t=>t.id===gallery.fromTent)?button('‹ '+tentName(gallery.fromTent),'tent:'+gallery.fromTent,'pp-textbutton'):''}<div class="gallery-heading"><div><h2>Fotogalerie</h2><p class="muted">${rows.length} ${rows.length===1?'Foto':'Fotos'}${gallery.tent?' · '+E(tentName(gallery.tent)):''}</p></div><button class="primary gallery-add" data-act="gadd">${glyph('photo')} <span>Foto hinzufügen</span></button></div>
 <div class="gallery-tents" role="group" aria-label="Zelt auswählen">${[['','Alle Zelte'],...tentOptions()].map(([id,n])=>`<button data-act="gtent:${E(id)}" class="${gallery.tent===id?'active':''}" aria-pressed="${gallery.tent===id}">${E(n)} <small>${all.filter(e=>!id||e.tent===id).length}</small></button>`).join('')}</div>
 <div class="gallery-filters">${galleryChoice('plant','Pflanze',plantOptions,gallery.plant)}${galleryChoice('month','Zeitraum',[['','Alle Monate'],...months.map(m=>[m,galleryMonth(m)])],gallery.month)}</div>
 <div class="gallery-toolbar"><button data-act="gsort" aria-label="Chronologische Reihenfolge ändern">${gallery.order==='new'?'↓ Neueste zuerst':'↑ Älteste zuerst'}</button><button class="${gallery.selecting?'active':''}" data-act="gselect" aria-pressed="${gallery.selecting}">${glyph('measure')} Vergleichen</button></div>
 ${picks.length||gallery.selecting?`<div class="gallery-selection"><div><b>${picks.length}/2 ausgewählt</b><small>${picks.length===2?'Bereit zum Vergleichen':'Wähle zwei Bilder aus – auch aus anderen Filtern.'}</small></div><div class="gallery-selected-pics">${picks.map(e=>`<button data-act="gpick:${E(e.id)}" aria-label="Auswahl entfernen: ${E(de(e.date))}">${galleryImage(e)}<span>×</span></button>`).join('')}</div><div class="gallery-selection-actions"><button data-act="gclear">Auswahl leeren</button><button class="primary" data-act="gcompare" ${picks.length!==2?'disabled':''}>Vergleich öffnen</button></div></div>`:''}
 ${groups.size?Array.from(groups,([d,es])=>`<section class="gallery-day"><h3>${E(de(d)||'Ohne Datum')} <small>${es.length} ${es.length===1?'Foto':'Fotos'}</small></h3><div class="gallery-grid">${es.map(galleryCard).join('')}</div></section>`).join(''):'<div class="card gallery-empty">'+glyph('photo')+'<h3>Keine Fotos in dieser Ansicht</h3><p class="muted">Ändere die Filter oder füge ein Foto hinzu.</p></div>'}
 ${rows.length>visible.length?`<button class="gallery-more" data-act="gmore">Weitere Fotos anzeigen · ${visible.length} von ${rows.length}</button>`:''}</section>`;
}
// Photo files never change under their path, so one download per device is enough.
// The store only holds copies of files that exist in the cloud. Without it everything still works online.
const PHOTO_STORE='growbuddy-photos-v1',PHOTO_STORE_MAX=300,photoPending=new Map(),photoUnconfirmed=new Set();
const photoKey=path=>URLBASE+'/local-photo/'+path;
async function photoStoreGet(path){try{const hit=await (await caches.open(PHOTO_STORE)).match(photoKey(path));const b=hit?await hit.blob():null;return b?.size?b:null;}catch{return null;}}
async function photoStorePut(path,blob){
 try{const c=await caches.open(PHOTO_STORE);await c.put(photoKey(path),new Response(blob,{headers:{'Content-Type':blob.type}}));
  const keys=await c.keys();for(const k of keys.slice(0,Math.max(0,keys.length-PHOTO_STORE_MAX)))await c.delete(k);return true;
 }catch{return false;}
}
async function photoStoreClear(){photoUnconfirmed.clear();try{await caches.delete(PHOTO_STORE);}catch{}}
async function photoBlob(path){
 const uid=session?.user?.id;if(!safePrivatePath(path,uid))throw Error('Ungültiger privater Speicherpfad.');
 if(photoPending.has(path))return photoPending.get(path);
 const promise=(async()=>{const stored=await photoStoreGet(path);if(stored)return stored;const b=await safeGetBlob(path);if(b.size&&b.type.startsWith('image/')&&session?.user?.id===uid)await photoStorePut(path,b);return b;})().finally(()=>photoPending.delete(path));
 photoPending.set(path,promise);return promise;
}
// Sizes of the given files as listed by the cloud, newest first.
async function photoCloudSizes(uid,paths){
 const open=new Set(paths),sizes=new Map();
 for(let page=0;page<20&&open.size;page++){
  const rows=await api('/storage/v1/object/list/growbuddy-photos',{method:'POST',body:JSON.stringify({prefix:uid,limit:100,offset:page*100,sortBy:{column:'created_at',order:'desc'}})});if(!Array.isArray(rows))break;
  for(const r of rows){const path=uid+'/'+r.name;if(open.delete(path))sizes.set(path,Number(r.metadata?.size));}
  if(rows.length<100)break;
 }
 return sizes;
}
// After the upload the text copy inside the diary record is moved to the photo store in full quality.
// Only for files the cloud lists with exactly the same size; anything else keeps its copy.
let photoTidying=false;
async function photoTidy(){
 if(photoTidying||!session||!loaded)return;const uid=session.user.id;
 const list=data.entries.filter(e=>e.photo&&e.photoPath&&!photoUnconfirmed.has(e.photoPath)&&safePrivatePath(e.photoPath,uid)).map(e=>({path:e.photoPath,photo:e.photo}));if(!list.length)return;
 photoTidying=true;
 try{
  await refresh();const sizes=await photoCloudSizes(uid,list.map(x=>x.path)),moved=new Map();
  for(const x of list){const blob=await (await fetch(x.photo)).blob();if(session?.user?.id!==uid)return;if(blob.size&&sizes.get(x.path)===blob.size&&await photoStorePut(x.path,blob))moved.set(x.path,x.photo);else photoUnconfirmed.add(x.path);}
  if(!moved.size||session?.user?.id!==uid||!loaded)return;
  for(const d of [data,...safeHistory.map(h=>h.data)])for(const e of d.entries)if(e.photo&&moved.get(e.photoPath)===e.photo)delete e.photo;
  await local();
 }finally{photoTidying=false;}
}
async function galleryBlob(e){
 if(!e)throw Error('Foto nicht gefunden');
 if(e.photo){if(!String(e.photo).startsWith('data:image/'))throw Error('Ungültiges Foto');return (await fetch(e.photo)).blob();}
 if(!e.photoPath||!session)throw Error('Foto nicht verfügbar');
 const uid=session.user.id,key=uid+'|'+e.photoPath;
 if(galleryCache.has(key)){const b=galleryCache.get(key);galleryCache.delete(key);galleryCache.set(key,b);return b;}
 if(galleryPending.has(key))return galleryPending.get(key);
 const promise=photoBlob(e.photoPath).then(b=>{if(session?.user.id===uid){galleryCache.set(key,b);let bytes=Array.from(galleryCache.values()).reduce((s,x)=>s+x.size,0);while(galleryCache.size>48||bytes>32*1024*1024){const k=galleryCache.keys().next().value;bytes-=galleryCache.get(k).size;galleryCache.delete(k);}}return b;}).finally(()=>{if(galleryPending.get(key)===promise)galleryPending.delete(key);});
 galleryPending.set(key,promise);return promise;
}
async function galleryLoad(img,scope,gen){
 if(img.dataset.loading)return;img.dataset.loading='1';
 const e=galleryPhotos().find(x=>x.id===img.dataset.gphoto), valid=()=>img.isConnected&&(scope==='modal'?gen===galleryModalGeneration:gen===galleryGeneration);
 try{const blob=await galleryBlob(e);if(!valid())return;const u=URL.createObjectURL(blob);(scope==='modal'?galleryModalUrls:galleryGridUrls).add(u);img.onerror=()=>{if(valid()){img.hidden=true;img.parentElement.querySelector('.gallery-error').hidden=false;}};img.src=u;img.hidden=false;}catch{if(valid())img.parentElement.querySelector('.gallery-error').hidden=false;}
}
function galleryHydrate(){
 const root=main().querySelector('.gallery');if(!root)return;
 const gen=galleryGeneration;
 if('IntersectionObserver'in window){galleryObserver=new IntersectionObserver(items=>{for(const item of items)if(item.isIntersecting){galleryObserver?.unobserve(item.target);galleryLoad(item.target.querySelector('img[data-gphoto]'),'grid',gen);}},{rootMargin:'240px'});for(const img of root.querySelectorAll('img[data-gphoto]'))galleryObserver.observe(img.parentElement);}
 else for(const img of root.querySelectorAll('img[data-gphoto]'))galleryLoad(img,'grid',gen);
}
function galleryDialog(){let d=document.querySelector('#gallery-dialog');if(!d){d=document.createElement('dialog');d.id='gallery-dialog';d.className='gallery-dialog';d.setAttribute('aria-label','Fotogalerie');d.addEventListener('close',()=>{galleryModalGeneration++;galleryRelease(galleryModalUrls);d.innerHTML='';});document.body.appendChild(d);}return d;}
function galleryClose(){const d=document.querySelector('#gallery-dialog');if(d?.open)d.close();galleryModalGeneration++;galleryRelease(galleryModalUrls);}
function galleryShow(html){const d=galleryDialog();galleryModalGeneration++;galleryRelease(galleryModalUrls);d.innerHTML=html;if(!d.open)d.showModal();const gen=galleryModalGeneration;for(const img of d.querySelectorAll('img[data-gphoto]'))galleryLoad(img,'modal',gen);return d;}
function galleryMeta(e){return `<div class="gallery-meta"><b>${E(nameOf(e.plant))}</b><small>${E(de(e.date))}${e.time?' · '+E(e.time):''} · ${E(tentName(e.tent))}</small>${e.note?`<p>${E(e.note)}</p>`:''}</div>`;}
function galleryView(id,initial=true){if(initial)gallery.viewIds=galleryResults().map(e=>e.id);const list=gallery.viewIds.filter(id=>galleryPhotos().some(e=>e.id===id));const i=list.indexOf(id),e=galleryPhotos().find(x=>x.id===id);if(!e||i<0)return;gallery.viewId=id;
 const d=galleryShow(`<div class="gallery-modal-head"><b>Foto ${i+1} von ${list.length}</b><button data-act="gclose" aria-label="Schließen">✕</button></div><div class="gallery-view-stage">${galleryImage(e,'gallery-full')}</div><div class="gallery-view-controls"><button data-act="gstep:prev" ${i===0?'disabled':''} aria-label="Vorheriges Foto">‹</button>${button('Herunterladen','gdownload:'+e.id)}<button data-act="gstep:next" ${i===list.length-1?'disabled':''} aria-label="Nächstes Foto">›</button></div>${galleryMeta(e)}`);
 let start=null;const stage=d.querySelector('.gallery-view-stage');stage.addEventListener('touchstart',ev=>{start=[ev.changedTouches[0].clientX,ev.changedTouches[0].clientY];},{passive:true});stage.addEventListener('touchend',ev=>{if(!start)return;const x=ev.changedTouches[0].clientX-start[0],y=ev.changedTouches[0].clientY-start[1];if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y)*1.5)galleryStep(x<0?'next':'prev');start=null;},{passive:true});
}
function galleryStep(dir){const ids=gallery.viewIds.filter(id=>galleryPhotos().some(e=>e.id===id)), i=ids.indexOf(gallery.viewId), next=ids[i+(dir==='next'?1:-1)];if(i>=0&&next)galleryView(next,false);}
function galleryCompare(mode='side'){
 const es=gallery.picks.map(id=>galleryPhotos().find(e=>e.id===id)).filter(Boolean).sort(gallerySort);if(es.length!==2)throw Error('Bitte zwei Fotos auswählen.');gallery.viewId='';gallery.compareMode=mode;const [a,b]=es;const days=Math.abs(Math.round((Date.parse(b.date)-Date.parse(a.date))/86400000));const delta=Number.isFinite(days)?days===0?'Gleicher Aufnahmetag':days+' '+(days===1?'Tag':'Tage')+' Abstand':'';
 const d=galleryShow(`<div class="gallery-modal-head"><b>Bildervergleich</b><button data-act="gclose" aria-label="Schließen">✕</button></div><div class="gallery-compare-tabs"><button data-act="gmode:side" class="${mode==='side'?'active':''}" aria-pressed="${mode==='side'}">Nebeneinander</button><button data-act="gmode:slider" class="${mode==='slider'?'active':''}" aria-pressed="${mode==='slider'}">Schieberegler</button></div><p class="gallery-delta">${E(delta)}</p>
 ${mode==='side'?`<div class="gallery-compare-pics"><div><span class="gallery-compare-label">Älter</span>${galleryImage(a,'gallery-full')}</div><div><span class="gallery-compare-label">Neuer</span>${galleryImage(b,'gallery-full')}</div></div>`:`<div class="gallery-slider" style="--split:50%">${galleryImage(a,'gallery-full')}${galleryImage(b,'gallery-full gallery-overlay')}<div class="gallery-slider-line"></div><span class="gallery-left-label">Älter</span><span class="gallery-right-label">Neuer</span></div><label class="gallery-slider-label">Vergleich verschieben<input type="range" min="0" max="100" value="50" aria-label="Trennlinie verschieben"></label>`}
 <div class="gallery-compare-pics gallery-compare-meta">${galleryMeta(a)}${galleryMeta(b)}</div><div class="gallery-compare-pics">${button('Foto 1 speichern','gdownload:'+a.id)}${button('Foto 2 speichern','gdownload:'+b.id)}</div>`);
 const range=d.querySelector('input[type=range]');if(range)range.addEventListener('input',()=>d.querySelector('.gallery-slider').style.setProperty('--split',range.value+'%'));
}
async function galleryDownload(id){const e=galleryPhotos().find(x=>x.id===id);const b=await galleryBlob(e);const name=(nameOf(e.plant)+'_'+e.date+'_'+e.id.slice(0,8)).replace(/[^\p{L}\p{N}._-]/gu,'_');const ext={'image/png':'png','image/webp':'webp','image/gif':'gif'}[b.type]||'jpg';const u=URL.createObjectURL(b);const link=document.createElement('a');link.href=u;link.download=name+'.'+ext;link.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
// Camera or existing pictures. "capture" opens the camera app of the phone; the picture goes straight to GrowBuddy.
function photoPicker(name,multiple=false){return `<div class="photo-pick"><label class="photo-source photo-camera">${glyph('photo')}<span>Kamera</span><input type="file" data-pick="camera" accept="image/*" capture="environment"></label><label class="photo-source">${glyph('box')}<span>Aus Galerie</span><input type="file" data-pick="gallery" name="${name}" accept="image/*" ${multiple?'multiple':''}></label></div><div class="photo-preview" role="status" hidden></div>`;}
function photoPicked(root){return Array.from(root.querySelectorAll('input[data-pick]')).flatMap(i=>Array.from(i.files)).filter(f=>f.size);}
function photoPickerBind(root){
 const inputs=Array.from(root.querySelectorAll('input[data-pick]')),box=root.querySelector('.photo-preview'),dateField=root.querySelector('input[name=date]'),initial=dateField?.value;
 for(const input of inputs)input.addEventListener('change',()=>{
  // The latest choice counts. A picture taken now belongs to today unless the date was set by hand.
  if(input.files.length)for(const other of inputs)if(other!==input)other.value='';
  if(dateField){if(input.dataset.pick==='camera'&&input.files.length&&dateField.value===initial)dateField.value=today();}
  const files=photoPicked(root);box.innerHTML='';box.hidden=!files.length;if(!files.length)return;
  const img=document.createElement('img'),u=URL.createObjectURL(files[0]);img.alt='Vorschau';img.onload=()=>URL.revokeObjectURL(u);img.onerror=()=>{URL.revokeObjectURL(u);img.remove();};img.src=u;
  const text=document.createElement('span');text.textContent=files.length===1?'Foto bereit. Zum Behalten unten speichern.':files.length+' Fotos bereit. Zum Behalten unten speichern.';box.append(img,text);
 });
}
function galleryAdd(){
 gallery.viewId='';const d=galleryDialog(), uid=session.user.id;
 galleryShow(`<form id="gallery-upload"><div class="gallery-modal-head"><b>Fotos hinzufügen</b><button type="button" data-act="gclose" aria-label="Schließen">✕</button></div>${photoPicker('photos',true)}<label>Zelt<select name="tent" required>${tentOptions().map(([i,n])=>`<option value="${E(i)}" ${i===gallery.tent?'selected':''}>${E(n)}</option>`).join('')}</select></label><label>Zuordnung<select name="plant"></select></label>${field('date','Aufnahmedatum',today(),'date','required')}${noteField()}<p class="muted">Bis zu 20 Fotos aus der Galerie. Das gewählte Datum gilt für alle.</p><p id="gallery-upload-status" role="status"></p><button class="primary" type="submit">Fotos speichern</button></form>`);
 const form=d.querySelector('form'), ts=form.elements.tent, ps=form.elements.plant;
 function choices(){ps.innerHTML='<option value="">Zelt allgemein</option>'+data.plants.filter(p=>p.tent===ts.value&&(!p.archived||p.id===gallery.plant)).map(p=>`<option value="${E(p.id)}">${E(p.name)}</option>`).join('');if(Array.from(ps.options).some(o=>o.value===gallery.plant))ps.value=gallery.plant;}
 choices();ts.addEventListener('change',choices);photoPickerBind(form);form.querySelector('.photo-pick').addEventListener('change',()=>{form.querySelector('#gallery-upload-status').textContent='';});
 form.addEventListener('submit',async ev=>{ev.preventDefault();const f=new FormData(form), files=photoPicked(form), submit=form.querySelector('button[type=submit]'), info=form.querySelector('#gallery-upload-status');if(submit.disabled)return;if(!files.length||files.length>20){info.textContent=files.length?'Bitte höchstens 20 Fotos auswählen.':'Bitte zuerst ein Foto aufnehmen oder auswählen.';return;}submit.disabled=true;
 try{const photos=[];for(let i=0;i<files.length;i++){info.textContent='Verarbeite Foto '+(i+1)+' von '+files.length+' …';photos.push(await imageData(files[i]));}if(!form.isConnected||!d.open||session?.user.id!==uid)return;const t=f.get('tent'),p=f.get('plant');if(!data.tents.some(x=>x.id===t)||(p&&!data.plants.some(x=>x.id===p&&x.tent===t)))throw Error('Zuordnung nicht mehr verfügbar.');const time=new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});data.entries.unshift(...photos.map(photo=>({id:id(),plant:p,tent:t,date:f.get('date'),time,type:'Foto',photo,note:f.get('note')})));gallery.tent=t;gallery.plant=p||'__general__';gallery.month='';gallery.order='new';gallery.limit=36;galleryClose();changed();}catch(e){if(form.isConnected){info.textContent=e.message;submit.disabled=false;}}});
}
async function galleryAct(k,v){
 if(k==='gtent'){gallery.tent=v;gallery.plant='';gallery.month='';gallery.limit=36;render();}
 else if(k==='gsort'){gallery.order=gallery.order==='new'?'old':'new';gallery.limit=36;render();}
 else if(k==='gmore'){gallery.limit+=36;render();}
 else if(k==='gselect'){gallery.selecting=!gallery.selecting;render();}
 else if(k==='gclear'){gallery.picks=[];gallery.selecting=false;render();}
 else if(k==='gpick'){if(gallery.picks.includes(v))gallery.picks=gallery.picks.filter(x=>x!==v);else if(gallery.picks.length<2&&galleryPhotos().some(e=>e.id===v)){gallery.picks.push(v);gallery.selecting=true;}else{alert('Bitte zuerst eines der zwei ausgewählten Bilder abwählen.');return;}render();}
 else if(k==='gview')galleryView(v);
 else if(k==='gstep')galleryStep(v);
 else if(k==='gclose')galleryClose();
 else if(k==='gcompare')galleryCompare();
 else if(k==='gmode')galleryCompare(v);
 else if(k==='gdownload')await galleryDownload(v);
 else if(k==='gadd')galleryAdd();
}
document.addEventListener('change',ev=>{const k=ev.target.dataset.galleryFilter;if(!k)return;gallery[k]=ev.target.value;if(k==='plant')gallery.month='';gallery.limit=36;render();});
document.addEventListener('keydown',ev=>{if(!document.querySelector('#gallery-dialog')?.open||!gallery.viewId||ev.target.matches('input,select,textarea'))return;if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();galleryStep(ev.key==='ArrowLeft'?'prev':'next');}});
