'use strict';
// Backups are private; independent portable backups are never uploaded automatically.
let safeReady=true,safeLocalError='',safeSyncError='',safeMeta={},safeHistory=[],safeLastData=null,safeBusy=false,safePrepared=null,safeImported=null,safeRefreshPromise=null;
let safeQueue=Promise.resolve();
// Set while the cloud holds a state this device has not seen and local changes are pending.
let cloudConflict=false;const conflictText='Cloud-Konflikt · Lösen';
const safeArrays=['tents','plants','entries','meters','expenses','devices','inventory','reports','refs'];
const safeISO=()=>new Date().toISOString();
function safeDate(){return new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});}
function safeDataCheck(d,portable=false){
 if(!d||d.version!==2||!safeArrays.every(k=>Array.isArray(d[k])&&d[k].every(x=>x&&typeof x==='object'&&!Array.isArray(x))))throw Error('Ungültiger oder unvollständiger GrowBuddy-Datensatz.');
 for(const k of ['plants','tents','entries']){const ids=new Set();for(const e of d[k]){if(typeof e.id!=='string'||!e.id||ids.has(e.id))throw Error('Ungültige oder doppelte Eintrags-ID in '+k);ids.add(e.id);}}
 for(const e of d.entries){if(e.photo&&(!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(e.photo)))throw Error('Ungültiges Foto im Backup.');if(e.type==='Foto'&&!e.photo&&(!e.photoPath||portable))throw Error('Backup enthält mindestens ein fehlendes Foto.');if(portable&&e.photoPath&&!e.photo)throw Error('Backup enthält nur einen Fotopfad.');}
 return d;
}
function safePrivatePath(path,uid){return typeof path==='string'&&path.startsWith(uid+'/')&&path.split('/').every(x=>x&&x!=='.'&&x!=='..'&&!/[?#\\%]/.test(x));}
function safeCopy(d){return structuredClone(d);}
function safeReset(cached){safeMeta={...cached?.safety};safeHistory=Array.isArray(cached?.checkpoints)?cached.checkpoints:[];safeLastData=cached?.data?safeCopy(cached.data):null;safeLocalError='';safeSyncError='';safePrepared=null;safeImported=null;safeReady=!!cached;cloudConflict=false;}
// Large steps (plant deleted, state replaced) have their own places, so daily and small checkpoints cannot push them out.
const safeLarge=h=>/^Vor (Löschen: |Wiederherstellung$|Cloud-Übernahme$)/.test(h.reason||'');
function safeKeep(list){let small=0,large=0;return list.filter(h=>safeLarge(h)?++large<=5:++small<=3);}
function safeCheckpoint(reason,source=safeLastData){if(!source)return;const now=safeISO();safeHistory=safeKeep([{at:now,reason,data:safeCopy(source)},...safeHistory]);}
function safeLocalState(){
 if(safeLastData&&safeMeta.localDay!==safeDate()&&!cloudEqual(safeLastData,data)){safeCheckpoint('Vorheriger Tagesstand');safeMeta.localDay=safeDate();}
 const snap=safeCopy(data);safeLastData=snap;return {data:snap,dirty,remoteVersion,safety:{...safeMeta},checkpoints:safeCopy(safeHistory)};
}
async function safeLocalWrite(){
 if(!accountKey)return;const key=accountKey, state=safeLocalState();
 const task=safeQueue.catch(()=>{}).then(async()=>{try{await dbPut(key,state)}catch(e){
  // Storage full: give up the small checkpoints first, the large ones only if that is not enough.
  if(!state.checkpoints.length)throw e;
  const large=state.checkpoints.filter(safeLarge),store=async(list,checkpointWarning)=>{await dbPut(key,{...state,checkpoints:list,safety:{...state.safety,checkpointWarning}});if(accountKey===key){const kept=new Set(list.map(h=>h.at));safeHistory=safeHistory.filter(h=>kept.has(h.at));safeMeta.checkpointWarning=checkpointWarning;}};
  if(large.length&&large.length<state.checkpoints.length)try{return await store(large,'Der Speicher ist fast voll. Kleine lokale Sicherungsstände wurden entfernt.');}catch{}
  await store([],'Lokale Sicherungsstände konnten wegen Speicherplatzproblemen nicht gespeichert werden.');
 }});
 safeQueue=task;try{await task;safeLocalError='';}catch(e){safeLocalError=e.message||'Lokaler Speicher voll oder nicht erreichbar';throw e;}
}
function safeWarning(){return safeLocalError?'Lokaler Speicherfehler':safeSyncError?'Cloud nicht bestätigt':dirty?'Noch nicht in der Cloud':remoteVersion?'Cloud-Stand '+cloudStamp(remoteVersion):'Noch kein Cloud-Stand';}
async function safePersistent(){let supported=false,granted=false;try{supported=!!navigator.storage?.persisted;granted=supported&&await navigator.storage.persisted();}catch{}return {supported,granted};}
async function safeRequestPersist(){try{const ok=await navigator.storage?.persist?.();alert(ok?'Dauerhafter Browserspeicher aktiviert. Manuelles Löschen ist weiterhin möglich.':'Der Browser hat dauerhaften Speicher nicht freigegeben. Nutze weiterhin Cloud und externe Backups.');}catch(e){alert('Speicherfreigabe nicht möglich: '+e.message);}await safeMenu();}
async function safeGetBlob(path){await refresh();const uid=session?.user?.id;if(!safePrivatePath(path,uid))throw Error('Ungültiger privater Speicherpfad.');const res=await fetch(URLBASE+'/storage/v1/object/authenticated/growbuddy-photos/'+path.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:KEY,Authorization:'Bearer '+session.access_token}});if(!res.ok)throw Error('Datei nicht verfügbar (HTTP '+res.status+')');return res.blob();}
async function safeCloudList(){await refresh();const uid=session.user.id;const rows=await api('/storage/v1/object/list/growbuddy-photos',{method:'POST',body:JSON.stringify({prefix:uid+'/backups',limit:100,offset:0,sortBy:{column:'name',order:'desc'}})});if(!Array.isArray(rows))throw Error('Sicherungsliste nicht verfügbar.');return rows.filter(r=>typeof r.name==='string'&&/^[\w.-]+\.json$/.test(r.name));}
async function safeCloudSave(row,manual=false){
 if(!row?.data||!row.updated_at)return false;
 const uid=session.user.id,day=safeDate();
 if(!manual&&safeMeta.cloudBackupDay===day)return true;
 const key=manual?'manual-'+safeISO().replace(/[:.]/g,'-')+'-'+id()+'.json':'daily-'+day+'.json';
 const path=uid+'/backups/'+key;
 const snap={format:'growbuddy-cloud-checkpoint',version:1,at:safeISO(),remoteVersion:row.updated_at,data:cloudNormalize(row.data)};
 safeDataCheck(snap.data);
 // Existing objects are never overwritten. The same daily name is shared across devices.
 try{await api('/storage/v1/object/growbuddy-photos/'+path,{method:'POST',headers:{'Content-Type':'application/json','x-upsert':'false'},body:new Blob([JSON.stringify(snap)],{type:'application/json'})});}
 catch(e){if(!manual&&/already exists|duplicate|409/i.test(e.message)){/* read back below */}else throw e;}
 const readback=JSON.parse(await (await safeGetBlob(path)).text());
 if(readback.format!=='growbuddy-cloud-checkpoint'||!readback.at)throw Error('Cloud-Sicherung konnte nicht bestätigt werden.');safeDataCheck(readback.data);if(manual&&!cloudEqual(readback,snap))throw Error('Cloud-Sicherung stimmt nicht mit dem gesendeten Stand überein.');
 safeMeta.cloudBackupDay=day;safeMeta.cloudBackupAt=readback.at;safeMeta.cloudBackupError='';return true;
}
async function safeDaily(row){if(!row)return;try{await safeCloudSave(row);}catch(e){safeMeta.cloudBackupError=e.message||'Cloud-Sicherung fehlgeschlagen';}}
function safeBytesToB64(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);}
function safeB64ToBytes(s){const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return b;}
async function safeHash(s){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('');}
async function safeKey(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function safeEncode(d,password=''){
 const payload=JSON.stringify(d),plain=JSON.stringify({format:'growbuddy-backup',version:1,at:safeISO(),sha256:await safeHash(payload),payload});
 if(!password)return plain;
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await safeKey(password,salt);
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(plain));
 return JSON.stringify({format:'growbuddy-encrypted-backup',version:1,kdf:'PBKDF2-SHA256',iterations:600000,cipher:'AES-256-GCM',salt:safeBytesToB64(salt),iv:safeBytesToB64(iv),ciphertext:safeBytesToB64(new Uint8Array(encrypted))});
}
async function safeDecode(text,password=''){
 let x=JSON.parse(text);
 if(x.format==='growbuddy-encrypted-backup'){if(!password)throw Error('Dieses Backup ist verschlüsselt. Bitte Passwort eingeben.');if(x.version!==1||x.iterations!==600000||x.kdf!=='PBKDF2-SHA256'||x.cipher!=='AES-256-GCM')throw Error('Unbekanntes Verschlüsselungsformat.');try{const salt=safeB64ToBytes(x.salt),iv=safeB64ToBytes(x.iv);if(salt.length!==16||iv.length!==12)throw Error();const key=await safeKey(password,salt),raw=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,safeB64ToBytes(x.ciphertext));x=JSON.parse(new TextDecoder().decode(raw));}catch{throw Error('Passwort falsch oder verschlüsselte Datei beschädigt.');}}
 if(x.format==='growbuddy-backup'){if(x.version!==1||typeof x.payload!=='string'||await safeHash(x.payload)!==x.sha256)throw Error('Backup-Prüfsumme stimmt nicht. Datei möglicherweise beschädigt.');return {data:safeDataCheck(JSON.parse(x.payload),true),at:x.at,verified:true};}
 return {data:safeDataCheck(x,true),at:'',verified:false};
}
async function safeFull(source,progress=()=>{}){
 const snap=safeCopy(source);safeDataCheck(snap);const photos=snap.entries.filter(e=>e.photo||e.photoPath||e.type==='Foto');const cache=new Map();
 for(let i=0;i<photos.length;i++){const e=photos[i];progress(i+1,photos.length);
   if(!e.photo&&e.photoPath){if(!cache.has(e.photoPath)){const blob=await photoBlob(e.photoPath);if(!blob.size||!/^image\/(jpeg|png|webp|gif)$/i.test(blob.type))throw Error('Foto '+de(e.date)+' nicht lesbar. Vollsicherung abgebrochen.');const u=new Uint8Array(await blob.arrayBuffer());cache.set(e.photoPath,'data:'+blob.type+';base64,'+safeBytesToB64(u));}e.photo=cache.get(e.photoPath);}
   if(!e.photo)throw Error('Foto '+de(e.date)+' fehlt. Vollsicherung abgebrochen.');delete e.photoPath;
 }
 return safeDataCheck(snap,true);
}
function safeCounts(d){return d.plants.length+' Pflanzen · '+d.entries.length+' Einträge · '+d.entries.filter(e=>e.photo||e.photoPath||e.type==='Foto').length+' Fotos';}
function safeOutput(s){for(const el of document.querySelectorAll('.safety-output'))el.textContent=s;}
async function safePrepare(){
 if(safeBusy||busy||cloudChecking)throw Error('Bitte warte, bis die laufende Prüfung abgeschlossen ist.');safeBusy=true;
 try{const pass=$('#safe-password')?.value||'',confirmPass=$('#safe-password-repeat')?.value||'';if(pass&&(pass.length<12||pass!==confirmPass))throw Error('Backup-Passwort: mindestens 12 Zeichen und identische Wiederholung.');
 safePrepared=null;safePreparedButtons();const snap=safeCopy(data);safeOutput('Vollsicherung wird erstellt …');const full=await safeFull(snap,(i,n)=>safeOutput('Fotos werden gesichert: '+i+' / '+n));const text=await safeEncode(full,pass);const file=new File([text],'GrowBuddy-'+safeDate()+'-'+safeISO().slice(11,19).replace(/:/g,'')+(pass?'.encrypted':'')+'.json',{type:'application/json'});safePrepared={file,at:safeISO(),counts:safeCounts(full)};if($('#safe-password'))$('#safe-password').value='';if($('#safe-password-repeat'))$('#safe-password-repeat').value='';safeOutput('Datei bereit: '+safePrepared.counts+' · '+(file.size/1048576).toFixed(2)+' MB');safePreparedButtons();
 }finally{safeBusy=false;}
}
function safePreparedButtons(){const el=$('#safe-file-buttons');if(el)el.innerHTML=safePrepared?button('Datei herunterladen','safedownload','primary')+button('Teilen / Google Drive','safeshare'):'';}
async function safeDownload(){if(!safePrepared)throw Error('Bitte zuerst eine Sicherungsdatei erstellen.');const f=safePrepared.file;const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);safeMeta.lastExportAt=safePrepared.at;await local();safeOutput('Download angestoßen. Bitte in „Downloads“ prüfen und zusätzlich in Drive ablegen.');}
async function safeShare(){if(!safePrepared)throw Error('Bitte zuerst eine Sicherungsdatei erstellen.');const f=safePrepared.file;if(!navigator.share||!navigator.canShare?.({files:[f]})){alert('Dateifreigabe wird vom Browser nicht unterstützt. Lade die Datei herunter und lade sie in Google Drive hoch.');return;}try{await navigator.share({files:[f],title:'GrowBuddy Datensicherung'});safeMeta.lastExportAt=safePrepared.at;await local();safeOutput('Datei an die Freigabe übergeben. Bitte prüfen, ob sie in Drive gespeichert wurde.');}catch(e){if(e.name!=='AbortError')throw e;}}
async function safeReadImport(){if(safeBusy||busy||cloudChecking)throw Error('Bitte laufende Vorgänge abschließen.');const file=$('#safe-import')?.files?.[0];if(!file)throw Error('Bitte eine Datei auswählen.');safeBusy=true;try{safeImported=null;const btn=$('#safe-restore-button');if(btn)btn.innerHTML='';const decoded=await safeDecode(await file.text(),$('#safe-import-password')?.value||'');safeImported={...decoded,source:'Datei'};if($('#safe-import-password'))$('#safe-import-password').value='';safeOutput('Sicherung geprüft: '+safeCounts(decoded.data)+(decoded.at?' · '+cloudStamp(decoded.at):'')+(decoded.verified?' · Prüfsumme geprüft':' · altes Dateiformat ohne Prüfsumme'));const el=$('#safe-restore-button');if(el)el.innerHTML=button('Diese Sicherung wiederherstellen','saferestore','danger');}finally{safeBusy=false;}}
async function safeLoadCloudList(){if(safeBusy||busy||cloudChecking)throw Error('Bitte laufende Vorgänge abschließen.');safeBusy=true;try{const rows=await safeCloudList(),el=$('#safe-cloud-list');if(el)el.innerHTML=rows.length?rows.map(r=>'<div class="safety-row"><span>'+E(r.name)+'</span>'+button('Prüfen','safecloudpick:'+r.name)+'</div>').join(''):'Noch keine Sicherungsstände vorhanden.';}finally{safeBusy=false;}}
async function safePickCloud(name){if(safeBusy||busy||cloudChecking)throw Error('Bitte laufende Vorgänge abschließen.');if(!/^[\w.-]+\.json$/.test(name))throw Error('Ungültiger Dateiname.');safeBusy=true;try{safeImported=null;const btn=$('#safe-restore-button');if(btn)btn.innerHTML='';const x=JSON.parse(await (await safeGetBlob(session.user.id+'/backups/'+name)).text());if(x.format!=='growbuddy-cloud-checkpoint')throw Error('Ungültiger Cloud-Sicherungsstand.');const full=await safeFull(safeDataCheck(x.data),(i,n)=>safeOutput('Fotos prüfen: '+i+' / '+n));safeImported={data:full,source:'Cloud-Sicherungsstand',at:x.at};safeOutput('Stand geprüft: '+safeCounts(full)+' · '+cloudStamp(x.at));$('#safe-restore-button').innerHTML=button('Diesen Stand wiederherstellen','saferestore','danger');}finally{safeBusy=false;}}
async function safeManualCloud(){if(safeBusy||busy||cloudChecking||dirty)throw Error('Bitte erst synchronisieren und warten, bis alle Änderungen gespeichert sind.');safeBusy=true;try{await refresh();const rows=await api('/rest/v1/growbuddy_data?user_id=eq.'+encodeURIComponent(session.user.id)+'&select=data,updated_at');if(!rows[0]||rows[0].updated_at!==remoteVersion)throw Error('Cloud-Stand hat sich geändert. Bitte synchronisieren.');await safeCloudSave(rows[0],true);await local();safeOutput('Cloud-Sicherungsstand gespeichert und gelesen. Fotos bleiben als separate Dateien erhalten.');}finally{safeBusy=false;}}
async function safePickLocal(i){const snap=safeHistory[Number(i)];if(!snap)throw Error('Sicherungsstand nicht mehr vorhanden.');if(safeBusy||busy||cloudChecking)throw Error('Bitte laufende Vorgänge abschließen.');safeBusy=true;try{safeImported=null;const btn=$('#safe-restore-button');if(btn)btn.innerHTML='';const full=await safeFull(snap.data,(i,n)=>safeOutput('Fotos prüfen: '+i+' / '+n));safeImported={data:full,source:'Lokaler Sicherungsstand',at:snap.at};safeOutput('Stand geprüft: '+safeCounts(full)+' · '+cloudStamp(snap.at));$('#safe-restore-button').innerHTML=button('Diesen Stand wiederherstellen','saferestore','danger');}finally{safeBusy=false;}}
async function safeRestore(){
 if(!safeImported||safeBusy||busy||cloudChecking)throw Error('Bitte zuerst einen Sicherungsstand prüfen und laufende Vorgänge abschließen.');if(!confirm('Aktuellen Datenstand durch die geprüfte Sicherung ersetzen?'+(safeImported.at?' Alles, was du seit '+cloudStamp(safeImported.at)+' eingetragen hast, fehlt danach.':'')+' Der bisherige Stand wird vorher lokal und, wenn erreichbar, in der Cloud gesichert.'))return;
 safeBusy=true;const original=safeCopy(data),origDirty=dirty,origRemote=remoteVersion,restoreRevision=revision,restoreUid=session.user.id;let replaced=false;try{await refresh();const rows=await api('/rest/v1/growbuddy_data?user_id=eq.'+encodeURIComponent(session.user.id)+'&select=data,updated_at');const row=rows[0];
 // A confirmed restoration is the only explicit operation allowed to rebase a conflicting local copy.
 // Preserve the actual remote state before overwriting it; abort if that fails.
 if(row)await safeCloudSave(row,true);
 if(revision!==restoreRevision||session?.user?.id!==restoreUid)throw Error('Daten während der Vorbereitung geändert. Bitte erneut prüfen.');
 safeCheckpoint('Vor Wiederherstellung',original);await local();if(!safeHistory.some(x=>x.reason==='Vor Wiederherstellung'))throw Error('Lokaler Sicherungsstand konnte nicht gespeichert werden. Bitte zuerst eine externe Vollsicherung erstellen und Speicherplatz freigeben.');
 const next=safeCopy(safeImported.data);for(const e of next.entries)delete e.photoPath;if(revision!==restoreRevision||session?.user?.id!==restoreUid)throw Error('Daten während der Vorbereitung geändert.');data={...fresh(),...next};replaced=true;remoteVersion=row?.updated_at??null;dirty=true;revision++;await local();safeReady=true;safeImported=null;safeSyncError='';modal.close();profileId='';tent='';selected=[];page='Home';render();safeBusy=false;await sync();
 }catch(e){if(replaced){data=original;dirty=origDirty;remoteVersion=origRemote;try{await local();}catch{}}throw e;}finally{safeBusy=false;}}
// Conflict: compare both states, then take over the cloud state on request. The cloud is only read.
async function safeIdle(){for(let i=0;i<100&&(busy||cloudChecking);i++)await new Promise(r=>setTimeout(r,100));if(busy||cloudChecking||safeBusy)throw Error('Es läuft gerade ein anderer Vorgang. Bitte gleich noch einmal versuchen.');}
async function safeCloudRow(){
 let rows;try{await refresh();rows=await api('/rest/v1/growbuddy_data?user_id=eq.'+encodeURIComponent(session.user.id)+'&select=data,updated_at');}catch(e){throw Error('Die Cloud ist gerade nicht erreichbar. Es wurde nichts geändert.');}
 if(!rows?.[0])throw Error('Kein Cloud-Datensatz vorhanden. Es wurde nichts geändert.');safeDataCheck(rows[0].data);return rows[0];
}
function safeConflictView(row){
 const here=cloudNormalize(data),cloud=cloudNormalize(row.data),count=(d,k)=>k==='photos'?d.entries.filter(e=>e.photo||e.photoPath||e.type==='Foto').length:d[k].length;
 const known=new Map(cloud.entries.map(e=>[e.id,e])),mine=here.entries.filter(e=>!known.has(e.id)||!cloudEqual(e,known.get(e.id))).sort((a,b)=>gallerySort(b,a));
 const theirs=cloudGroups(cloud),areas=cloudGroups(here).filter(([,a],i)=>!cloudEqual(a,theirs[i][1])).map(x=>x[0]);
 return `<p>Auf einem anderen Gerät oder in einem anderen Tab wurde inzwischen gespeichert. Deshalb gibt es zwei verschiedene Stände.</p>
 <table class="cloudtable"><thead><tr><th></th><th>Dieses Gerät</th><th>Cloud</th></tr></thead><tbody>${[['Pflanzen','plants'],['Einträge','entries'],['Fotos','photos']].map(([n,k])=>`<tr><td>${n}</td><td>${count(here,k)}</td><td>${count(cloud,k)}</td></tr>`).join('')}</tbody></table>
 <p><small>Cloud gespeichert: ${E(cloudStamp(row.updated_at))}<br>Unterschiede: ${E(areas.join(', ')||'nur Einstellungen')}</small></p>
 ${mine.length?`<div class="conflict-mine"><b>${mine.length} ${mine.length===1?'Eintrag':'Einträge'} nur hier neu oder geändert</b>${mine.slice(0,4).map(e=>`<small>${E(de(e.date))} · ${E(e.type)} · ${E(nameOf(e.plant))}${e.note?' · '+E(String(e.note).slice(0,40)):''}</small>`).join('')}${mine.length>4?`<small>… und ${mine.length-4} weitere</small>`:''}</div>`:''}
 <p class="muted">Beim Übernehmen ersetzt der Cloud-Stand den Stand auf diesem Gerät. Der bisherige Stand wird vorher hier gesichert: „Cloud & Backup“ › „Lokale Sicherungsstände“.</p>`;
}
async function safeConflict(){
 await safeIdle();safeBusy=true;let row;try{row=await safeCloudRow();}finally{safeBusy=false;}
 if(row.updated_at===remoteVersion||!dirty){modal.close();await sync();return;}
 const shownRevision=revision,uid=session.user.id;modal.close();
 dialog('Cloud-Konflikt lösen',safeConflictView(row),()=>safeTakeCloud(row,shownRevision,uid),'Cloud-Stand übernehmen');
}
async function safeTakeCloud(shown,shownRevision,uid){
 await safeIdle();safeBusy=true;
 const reason='Vor Cloud-Übernahme',old={data,dirty,remoteVersion};let replaced=false;
 try{
  const row=await safeCloudRow();
  if(row.updated_at!==shown.updated_at||revision!==shownRevision||session?.user?.id!==uid)throw Error('Die Daten haben sich inzwischen geändert. Bitte schließen und erneut öffnen.');
  safeCheckpoint(reason,data);await local();
  if(safeHistory[0]?.reason!==reason&&safeHistory[1]?.reason!==reason)throw Error('Der bisherige Stand konnte nicht gesichert werden (Speicherplatz). Es wurde nichts ersetzt. Bitte zuerst eine Vollsicherung erstellen.');
  if(revision!==shownRevision||session?.user?.id!==uid)throw Error('Die Daten haben sich inzwischen geändert. Bitte schließen und erneut öffnen.');
  data={...fresh(),...safeCopy(row.data)};remoteVersion=row.updated_at;dirty=false;revision++;replaced=true;await local();
  cloudConflict=false;safeSyncError='';safeReady=true;delete safeMeta.sentStamps;profileId='';tent='';selected=[];page='Home';render();
 }catch(e){if(replaced){data=old.data;dirty=old.dirty;remoteVersion=old.remoteVersion;await local().catch(()=>{});}throw e;}
 finally{safeBusy=false;}
 await sync();
}
async function safeMenu(){
 const p=await safePersistent(),old=safeMeta.lastExportAt?cloudStamp(safeMeta.lastExportAt):'Noch keine Datei erstellt',verified=safeMeta.verifiedAt?cloudStamp(safeMeta.verifiedAt):'Noch nicht vollständig geprüft';
 modal.innerHTML='<div class="row"><h2>Datenschutz & Sicherung</h2>'+iconbtn('left','close','Schließen')+'</div>'+(cloudConflict?'<div class="conflict-box"><b>Cloud-Konflikt</b><small>Dieses Gerät und die Cloud haben verschiedene Stände. Änderungen werden bis zur Lösung nur hier gespeichert.</small>'+button('Konflikt lösen','safeconflict','primary')+'</div>':'')+'<div class="safety-overview"><div><b>Cloud-Synchronisierung</b><small>'+E(safeWarning())+'</small></div><div><b>Letzte vollständige Prüfung</b><small>'+E(verified)+'</small></div><div><b>Cloud-Sicherungsstand</b><small>'+E(safeMeta.cloudBackupAt?cloudStamp(safeMeta.cloudBackupAt):'Noch nicht bestätigt')+'</small>'+(safeMeta.cloudBackupError?'<small class="cloudfailure">'+E(safeMeta.cloudBackupError)+'</small>':'')+'</div><div><b>Letzte externe Datei</b><small>'+E(old)+'</small></div><div><b>Browserspeicher</b><small>'+E(p.granted?'Dauerhaft freigegeben':p.supported?'Nicht dauerhaft freigegeben':'Nicht prüfbar')+'</small></div></div><div class="cloudbuttons">'+button('Synchronisieren & prüfen','cloudsync','primary')+button('Cloud überprüfen','cloudcheck')+(p.granted?'':button('Browserspeicher schützen','safepersist'))+'</div><div id="cloudcheck" class="cloudcheck" aria-live="polite"></div>'+(safeMeta.checkpointWarning?'<p class="cloudfailure">'+E(safeMeta.checkpointWarning)+'</p>':'')+'<hr><h3>Vollsicherung inklusive Fotos</h3><p class="muted">Diese Datei funktioniert unabhängig von Browser und Supabase. Speichere sie zusätzlich in Google Drive oder auf einem anderen Gerät.</p><details class="safety-details"><summary>Optionales Backup-Passwort</summary>'+field('safe-pass','Passwort (mind. 12 Zeichen)','','password','id="safe-password" autocomplete="new-password"')+field('safe-pass-repeat','Passwort wiederholen','','password','id="safe-password-repeat" autocomplete="new-password"')+'<small>Ohne Passwort ist die Datei unverschlüsselt. Ein vergessenes Backup-Passwort kann nicht wiederhergestellt werden.</small></details><div class="cloudbuttons">'+button('Vollsicherung erstellen','safeprepare','primary')+'</div><div id="safe-file-buttons" class="cloudbuttons"></div><div class="safety-output" role="status"></div><hr><h3>Wiederherstellung</h3><label>Backup-Datei auswählen<input id="safe-import" type="file" accept=".json,application/json"></label>'+field('restore-pass','Backup-Passwort (falls verschlüsselt)','','password','id="safe-import-password" autocomplete="off"')+'<div class="cloudbuttons">'+button('Datei prüfen','safeimport')+button('Cloud-Sicherungsstand erstellen','safecloudcreate')+button('Cloud-Sicherungsstände anzeigen','safecloudlist')+'</div><div id="safe-cloud-list"></div>'+(safeHistory.length?'<h3>Lokale Sicherungsstände</h3><p class="muted">Auf diesem Gerät: die letzten 5 vor großen Änderungen und die letzten 3 sonstigen.</p>'+safeHistory.map((x,i)=>'<div class="safety-row"><span>'+E(cloudStamp(x.at))+' · '+E(x.reason)+(safeLarge(x)?'<small>Wird länger aufbewahrt</small>':'')+'</span>'+button('Prüfen','safelocal:'+i)+'</div>').join(''):'')+'<div id="safe-output" role="status" class="safety-output"></div><div id="safe-restore-button" class="cloudbuttons"></div><hr><small>Cloud-Sicherungsstände referenzieren gespeicherte Fotos; nur eine externe Vollsicherung schützt auch vor Verlust des gesamten Supabase-Projekts. Gelöschte Browserdaten sind grundsätzlich nicht wiederherstellbar, wenn sie nie synchronisiert oder exportiert wurden.</small>';
 if(!modal.open)modal.showModal();safePreparedButtons();
}
async function safeAct(k,v){switch(k){case 'safepersist':return safeRequestPersist();case 'safeprepare':return safePrepare();case 'safedownload':return safeDownload();case 'safeshare':return safeShare();case 'safeimport':return safeReadImport();case 'safecloudcreate':return safeManualCloud();case 'safecloudlist':return safeLoadCloudList();case 'safecloudpick':return safePickCloud(v);case 'safelocal':return safePickLocal(v);case 'saferestore':return safeRestore();case 'safeconflict':return safeConflict();}}
