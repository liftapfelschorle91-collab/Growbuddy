'use strict';
// The installed program and the user's IndexedDB data are separate.
const APP_RELEASE='4.12';
const updateState={registration:null,candidate:null,checking:false,applying:false,started:false,error:'',lastCheck:'',dismissed:'',reloadTarget:'',watched:new WeakSet()};
function updateCompare(a,b){const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);if(!x.every(Number.isFinite)||!y.every(Number.isFinite))return 0;for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return Math.sign(d);}return 0;}
function updateAsk(worker,kind='GET_RELEASE',payload={},timeout=3500){
 if(!worker)return Promise.resolve(null);
 return new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(null);},timeout);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data);};try{worker.postMessage({kind,...payload},[channel.port2]);}catch(e){clearTimeout(timer);channel.port1.close();reject(e);}});
}
function updateInfo(r){return r&&r.kind==='RELEASE'&&/^\d+\.\d+(?:\.\d+)?$/.test(r.version)&&Array.isArray(r.notes)?r:null;}
function updateCandidate(r,worker,active=false){return r?{...r,worker,active}:null;}
async function updateInspect(){
 const reg=updateState.registration;if(!reg)return null;let next=null;
 if(reg.waiting){const r=updateInfo(await updateAsk(reg.waiting));if(r&&updateCompare(r.version,APP_RELEASE)>=0)next=updateCandidate(r,reg.waiting,false);}
 if(!next&&navigator.serviceWorker?.controller){const r=updateInfo(await updateAsk(navigator.serviceWorker.controller));if(r&&updateCompare(r.version,APP_RELEASE)>0)next=updateCandidate(r,navigator.serviceWorker.controller,true);}
 updateState.candidate=next;updatePaint();return next;
}
function updatePaint(){
 const banner=document.querySelector('#update-banner'),c=updateState.candidate;if(banner){banner.hidden=!c||updateState.dismissed===c.version;if(c)banner.innerHTML='<button id="update-banner-open" class="update-banner-open"><span class="update-badge-icon">'+glyph('sync')+'</span><span><b>'+E(c.version===APP_RELEASE?'Installation abschließen':'GrowBuddy '+c.version+' verfügbar')+'</b><small>Geprüft und bereit zur Installation</small></span><span>'+glyph('chevron')+'</span></button>';const b=banner.querySelector('#update-banner-open');if(b)b.onclick=updateOpen;}
 const dialog=document.querySelector('#update-dialog');if(dialog?.open&&!updateState.applying)updateRenderDialog();
}
function updateStatusText(){if(updateState.applying)return 'Daten werden geprüft …';if(updateState.checking)return 'Suche nach neuer Version …';if(updateState.error)return updateState.error;if(updateState.candidate)return 'Neue Version vollständig geladen.';if(!updateState.registration)return 'Update-Dienst nicht verfügbar.';return 'Keine neuere bereitstehende Version gefunden.';}
function updateRenderDialog(){
 const d=document.querySelector('#update-dialog');if(!d)return;const c=updateState.candidate;
 d.innerHTML='<div class="row"><h2>App-Updates</h2><button id="up-close" class="iconbutton" aria-label="Schließen" '+(updateState.applying?'disabled':'')+'>✕</button></div><div class="update-version-card"><div><small>Installierte Programmversion</small><b>GrowBuddy '+E(APP_RELEASE)+'</b></div>'+(c?'<span class="update-pill">'+E(c.version)+' bereit</span>':'')+'</div><p class="update-status" role="status">'+E(updateStatusText())+'</p>'+(c?'<h3>Änderungen in '+E(c.version)+'</h3><ul class="update-notes">'+c.notes.map(x=>'<li>'+E(x)+'</li>').join('')+'</ul><div class="update-protection">'+glyph('backup')+'<span><b>Deine Daten bleiben erhalten</b><small>Vor dem Neustart werden lokale Speicherung und Cloud-Synchronisierung geprüft. Bei Konflikten bleibt die bisherige Ansicht geöffnet.</small></span></div><div class="cloudbuttons"><button id="up-apply" class="primary" '+(updateState.applying||updateState.checking?'disabled':'')+'>'+(updateState.applying?'Wird vorbereitet …':c.version===APP_RELEASE?'Installation abschließen':'Jetzt aktualisieren')+'</button><button id="up-later" '+(updateState.applying?'disabled':'')+'>Später</button></div>':'<button id="up-check" class="primary" '+(updateState.checking||updateState.applying?'disabled':'')+'>Nach Updates suchen</button>')+(updateState.lastCheck?'<p class="muted"><small>Letzte Prüfung: '+E(cloudStamp(updateState.lastCheck))+'</small></p>':'');
 for(const [id,fn] of [['up-close',()=>{if(!updateState.applying)d.close()}],['up-later',()=>{if(!updateState.applying){updateState.dismissed=c.version;d.close();updatePaint()}}],['up-check',()=>updateCheck(true)],['up-apply',updateApply]]){const el=d.querySelector('#'+id);if(el)el.onclick=fn;}
}
function updateOpen(){const d=document.querySelector('#update-dialog');if(!d||document.querySelector('#modal')?.open||document.querySelector('#gallery-dialog')?.open)return;updateState.error='';updateState.dismissed='';updateRenderDialog();if(!d.open)d.showModal();if(!updateState.registration)updateStart().catch(console.warn);else updateCheck(true);}
function updateWatch(worker){if(!worker||updateState.watched.has(worker))return;updateState.watched.add(worker);worker.addEventListener('statechange',()=>{if(worker.state==='installed'||worker.state==='activated')updateInspect().catch(e=>{updateState.error='Update-Vorbereitung fehlgeschlagen: '+e.message;updatePaint()});if(worker.state==='redundant'&&!updateState.registration?.waiting){updateState.error='Neue Programmdateien noch nicht vollständig verfügbar. Bisherige Version bleibt aktiv.';updatePaint();}});}
async function updateCheck(manual=false){
 if(updateState.checking||updateState.applying)return;updateState.checking=true;if(manual)updateState.error='';updatePaint();
 try{if(!updateState.registration)throw Error('Dieser Browser unterstützt keine automatische Aktualisierung.');if(navigator.onLine===false)throw Error('Offline – bitte später erneut prüfen.');await updateInspect();await updateState.registration.update();updateState.error='';updateWatch(updateState.registration.installing);await updateInspect();updateState.lastCheck=new Date().toISOString();}
 catch(e){updateState.error='Update-Prüfung: '+(e.message||'nicht erreichbar');}
 finally{updateState.checking=false;updatePaint();}
}
// Called only while a modal blocks ordinary editing. An active sync or restore is never interrupted.
async function updateProtect(){
 if(busy||safeBusy||cloudChecking)throw Error('Eine Synchronisierung oder Datensicherung läuft. Bitte anschließend erneut versuchen.');
 if(!session)return true;
 if(!loaded||!safeReady)throw Error('Der Datenstand ist noch nicht bestätigt.');
 if(navigator.onLine===false)throw Error('Offline. Bitte zuerst mit der Cloud synchronisieren.');
 await sync();
 if(dirty||busy||safeBusy||cloudChecking||safeSyncError||safeLocalError||!safeReady)throw Error('Daten nicht vollständig bestätigt. Bitte Cloud & Datensicherung prüfen. '+(safeSyncError||safeLocalError||''));
 await local();await safeQueue;
 if(dirty||safeLocalError||busy)throw Error('Lokale Änderungen sind noch nicht gesichert.');
 return true;
}
async function updateReloadWhenActive(target){
 const end=Date.now()+15000;
 while(Date.now()<end){const active=updateInfo(await updateAsk(navigator.serviceWorker.controller,'GET_RELEASE',{},1200));if(active?.version===target){location.reload();return true;}await new Promise(r=>setTimeout(r,200));}
 throw Error('Die neue Version ist noch nicht aktiv. Bitte erneut versuchen.');
}
async function updateApply(){
 if(updateState.applying||updateState.checking)return;const c=updateState.candidate;if(!c)return;
 updateState.applying=true;updateState.error='';updateRenderDialog();
 try{await updateProtect();const target=c.version;updateState.reloadTarget=target;
 const waiting=updateState.registration?.waiting;
 if(waiting){const r=updateInfo(await updateAsk(waiting));if(r?.version!==target)throw Error('Der bereitstehende Programmstand hat sich geändert. Bitte erneut prüfen.');waiting.postMessage({kind:'ACTIVATE_RELEASE',version:target});}
 await updateReloadWhenActive(target);
 }catch(e){updateState.reloadTarget='';updateState.error=e.message||'Aktualisierung abgebrochen.';updateState.applying=false;try{await updateInspect()}catch{}updateRenderDialog();}
}
async function updateStart(){
 if(updateState.started)return;updateState.started=true;const d=document.querySelector('#update-dialog');d?.addEventListener('cancel',e=>{if(updateState.applying)e.preventDefault()});
 if(!('serviceWorker'in navigator)){updateState.error='Automatische Updates werden von diesem Browser nicht unterstützt.';return;}
 try{const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});updateState.registration=reg;reg.addEventListener('updatefound',()=>updateWatch(reg.installing));updateWatch(reg.installing);navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!updateState.applying)updateInspect().catch(console.warn);});await updateInspect();await updateCheck();window.addEventListener('online',()=>updateCheck());document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateState.dismissed='';updateCheck();}});setInterval(()=>{if(!document.hidden)updateCheck();},5*60000);}
 catch(e){updateState.started=false;updateState.error='Update-Dienst konnte nicht gestartet werden: '+e.message;updatePaint();}
}
