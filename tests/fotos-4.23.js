// Aufruf über tests/run.sh. Testdaten und nachgebildete Cloud, kein Zugriff auf echte Daten.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const S=process.argv[2];let root=S+'/neu',fails=0;
const ok=(n,c,x='')=>{if(!c)fails++;console.log((c?'OK   ':'FAIL ')+n+(x!==''?' · '+x:''))};
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png'};
http.createServer((q,r)=>{let p=new URL(q.url,'http://x').pathname.replace('/Growbuddy/','')||'index.html';const f=path.join(root,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(+process.argv[3]);
const D=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const de=d=>d.slice(8)+'.'+d.slice(5,7)+'.'+d.slice(2,4);
const ph=(id,plant,date,note,x={})=>({id,plant,tent:'large',date,time:'10:00',type:'Phase',note,...x});
const data={version:2,tents:[{id:'large',name:'Großes Zelt',equipment:'x'},{id:'small',name:'Kleines Zelt',equipment:'y'}],
plants:[{id:'p1',name:'Alpha',tent:'large',start:D(-90),phase:'Blüte',phaseStart:D(-26),phaseTracked:true,bloomDays:30,pot:'11 L',medium:'Erde'},{id:'p2',name:'Beta',tent:'large',start:D(-80),phase:'Blüte',phaseStart:D(-20),phaseTracked:true,bloomDays:27},{id:'p3',name:'Gamma',tent:'small',start:D(-15),phase:'Wachstum',phaseStart:D(-15)}],
entries:[ph('a','p1',D(-90),'Keimung'),ph('b','p1',D(-70),'Wachstum'),ph('c','p1',D(-26),'Blüte'),ph('old','p1',D(-5),'Trocknung',{phaseSuperseded:true}),ph('d','p2',D(-20),'Blüte'),
{id:'w',plant:'p1',tent:'large',date:D(-1),time:'09:00',type:'Wasser'},{id:'n',plant:'p1',tent:'large',date:D(3),time:'09:00',type:'Notiz',note:'Test'},{id:'f',plant:'p1',tent:'large',date:D(-2),time:'09:00',type:'Foto',photoPath:'u1/f.jpg'},{id:'f2',plant:'p2',tent:'large',date:D(-3),time:'09:00',type:'Foto',photoPath:'u1/f2.jpg'}],
meters:[{id:'m',tent:'large',date:D(-3),start:0,end:100,kwh:100,rate:.332}],expenses:[{id:'e',tent:'large',date:D(-3),name:'Dünger',amount:20}],devices:[],inventory:[],reports:[{id:'r',date:D(-3),tent:'large',grams:50,total:100}],refs:[],rate:.332,expert:false};
let mode='ok',lists=0,gets=0,ups=0,failAt=0;let row={data:structuredClone(data),updated_at:'2026-01-01T00:00:00+00:00'},writes=[];const files={};
const img=fs.readFileSync(S+'/neu/icon192.png');
(async()=>{
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Europe/Berlin'});
await c.route(u=>u.hostname!=='localhost',async r=>{const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 const j=x=>r.fulfill({status:200,headers:H,contentType:'application/json',body:JSON.stringify(x)});
 if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H});
 if(u.pathname.startsWith('/auth'))return j({access_token:'t',refresh_token:'r',expires_at:Date.now()/1000+36000,user:{id:'u1',email:'test@example.com'}});
 if(u.pathname.startsWith('/rest')){if(q.method()==='PATCH'){const x=JSON.parse(q.postData());writes.push(x);row={data:x.data,updated_at:x.updated_at};return j([row])}return j([row])}
 if(u.pathname.includes('/object/list')){if(JSON.parse(q.postData()).prefix!=='u1')return j([]);lists++;return j(mode==='leer'?[]:Object.entries(files).filter(([k])=>!k.includes('/backups/')).map(([k,v])=>({name:k.slice(3),metadata:{size:v.length+(mode==='falsch'?1:0)}})))}
 if(u.pathname.includes('/object/authenticated/')){gets++;const k=decodeURIComponent(u.pathname.split('growbuddy-photos/')[1]);if(files[k])return r.fulfill({status:200,headers:H,contentType:'application/json',body:files[k]});return r.fulfill({status:200,headers:H,contentType:'image/png',body:img})}
 if(q.method()==='POST'){if(!u.pathname.includes('backups')){ups++;if(failAt&&ups===failAt){return r.abort()}}files[u.pathname.split('growbuddy-photos/')[1]]=q.postDataBuffer();return j({})}
 if(q.method()==='DELETE'){ok('kein DELETE an Cloud',false);}
 return r.abort()});
const before0=row.data.entries.map(e=>e.id);const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('dialog '+d.message());d.accept()});
const act=async a=>{const n=p.locator('[data-act="'+a+'"]:visible').first();if(/^nav:(Kosten|Geräte)$/.test(a)&&!await n.count())await p.locator('#nav [data-act="nav:Mehr"]').click();return p.locator('[data-act="'+a+'"]:visible').first().click()};
const idle=()=>p.waitForFunction(()=>!busy&&!dirty&&safeReady&&!cloudChecking);
await p.goto('http://localhost:'+process.argv[3]+'/Growbuddy/');
await p.fill('[name=email]','test@example.com');await p.fill('[name=password]','x');await p.click('#login button');await p.waitForSelector('.home-tent-card');await idle();

const L=(f,a)=>p.evaluate(f,a),stored=()=>L(async()=>(await (await caches.open('growbuddy-photos-v1')).keys()).length),shown=async()=>{await p.waitForFunction(()=>{const n=[...document.querySelectorAll('#main img[data-gphoto]')].find(x=>!x.naturalWidth);n?.parentElement.scrollIntoView({block:'center'});const i=[...document.querySelectorAll('#main img[data-photo],#main img[data-gphoto]')].filter(x=>x.getClientRects().length||x.dataset.gphoto);return i.length&&i.every(x=>x.naturalWidth>0)},null,{timeout:8000});await p.evaluate(()=>window.scrollTo(0,0))};
const reload=async()=>{await p.reload();await p.waitForSelector('.home-tent-card')};
// Nur einmal laden
gets=0;await act('nav:Pflanzen');await act('profile:p1');await act('ptab:history');await shown();ok('Erstes Anzeigen laedt genau einmal',gets===1,gets);
for(const t of ['photos','overview','history','photos','history']){await act('ptab:'+t);await shown()}await act('viewphoto:f');await p.waitForSelector('.fullphoto');await act('close');ok('Wechseln und Vergroessern laedt nichts nach',gets===1,gets);
await act('nav:Galerie');await shown();ok('Galerie laedt nur das neue Foto',gets===2,gets);await reload();await idle();await act('nav:Galerie');await shown();ok('Nach Neustart kein erneutes Laden',gets===2,gets);
// Vollsicherung aus Speicher, Cloud-Pruefung echt
await act('nav:Mehr');await act('backup');await p.waitForSelector('.safety-overview');await act('safeprepare');await p.waitForFunction(()=>!!safePrepared);ok('Vollsicherung vollstaendig ohne erneutes Laden',gets===2&&await L(async()=>(await safeDecode(await safePrepared.file.text())).data.entries.filter(e=>e.photo).length)===2);
await act('cloudcheck');await p.waitForSelector('.cloudresult');ok('Cloud-Pruefung liest wirklich aus der Cloud',gets===4&&await p.locator('.cloudresult.verified').count()===1,gets);await act('close');
// Upload: Kopie nur nach Bestaetigung verschieben
const add=async(c)=>{await L(c=>{const k=document.createElement('canvas');k.width=k.height=60;const x=k.getContext('2d');x.fillStyle=c;x.fillRect(0,0,60,60);event('Foto',['p1'],{photo:k.toDataURL('image/jpeg'),note:c});window.__orig=data.entries[0].photo},c);await idle();await p.waitForFunction(()=>!photoTidying);return L(()=>({...data.entries[0]}))};
mode='falsch';let e=await add('red');ok('Groesse weicht ab: Kopie bleibt',!!e.photo&&!!e.photoPath);mode='leer';e=await add('blue');ok('Cloud listet Datei nicht: Kopie bleibt',!!e.photo&&!!e.photoPath);
const l0=lists;await L(()=>sync());await idle();await p.waitForTimeout(150);ok('Unbestaetigte Fotos fragen nicht staendig nach',lists===l0);
await L(()=>safeCheckpoint('Test',data));mode='ok';e=await add('green');ok('Bestaetigt: Kopie aus Datensatz verschoben',!e.photo&&!!e.photoPath);gets=0;
ok('Foto bytegleich im Speicher',await L(async path=>{const b=await photoBlob(path);const r=await fetch(window.__orig).then(x=>x.blob());return safeBytesToB64(new Uint8Array(await b.arrayBuffer()))===safeBytesToB64(new Uint8Array(await r.arrayBuffer()))},e.photoPath)&&gets===0);
const w=writes.length;await reload();await idle();await p.waitForFunction(()=>!photoTidying&&!data.entries.some(e=>e.photo));ok('Nach Neustart alte Kopien nachgeholt, auch in Sicherungsstaenden',await L(async()=>{const c=await dbGet(accountKey);return !JSON.stringify(c).includes('data:image')&&c.checkpoints.length>0}));
ok('Cloud dafuer nicht beschrieben, Stand identisch',writes.length===w&&!await L(()=>dirty)&&await L(d=>cloudEqual(cloudNormalize(data),cloudNormalize(d)),row.data));
ok('Alle Fotos und Pfade erhalten',row.data.entries.filter(e=>e.type==='Foto'&&e.photoPath).length===5&&before0.every(i=>row.data.entries.some(e=>e.id===i)));
await act('nav:Mehr');await act('backup');await p.waitForSelector('.safety-overview');await act('safeprepare');await p.waitForFunction(()=>!!safePrepared);ok('Vollsicherung enthaelt alle 5 Fotos',await L(async()=>(await safeDecode(await safePrepared.file.text())).data.entries.filter(e=>e.photo).length)===5);await act('close');
// Offline
await p.waitForFunction(()=>navigator.serviceWorker.ready.then(()=>true));await reload();await idle();await c.setOffline(true);await reload();await act('nav:Galerie');await shown();ok('Offline: Galerie zeigt gespeicherte Fotos',await p.locator('.gallery-tile img').evaluateAll(a=>a.length===5&&a.every(i=>i.naturalWidth>0)));await p.screenshot({path:S+'/shots/f_offline.png'});await c.setOffline(false);await L(()=>sync());await idle();
// Grenze und Ausfall
ok('Hoechstens 300 Bilder, neueste bleiben',await L(async()=>{const b=new Blob(['x'],{type:'image/png'}),c=await caches.open(PHOTO_STORE);for(let i=0;i<304;i++)await c.put(photoKey('u1/t'+i),new Response(b));await photoStorePut('u1/neu',b);const k=(await c.keys()).map(x=>x.url);return k.length===300&&k.at(-1).endsWith('u1/neu')}));
await L(async()=>{await photoStoreClear();galleryCache.clear();window.__o=caches.open;caches.open=()=>Promise.reject(Error('voll'))});gets=0;await act('nav:Galerie');await shown();ok('Ohne Foto-Speicher weiter ladbar',gets===5,gets);e=await add('black');ok('Foto-Speicher voll: Kopie bleibt im Datensatz',!!e.photo);await L(()=>{delete caches.open});
await act('nav:Galerie');ok('Fremder Pfad wird abgelehnt',await L(()=>photoBlob('u2/x.jpg').then(()=>false,()=>true)));
await L(async()=>{await photoStorePut('u1/f.jpg',new Blob(['x'],{type:'image/png'}))});await act('nav:Mehr');await act('logout');await p.waitForSelector('#login');ok('Abmelden leert Foto-Speicher',await stored()===0);
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
