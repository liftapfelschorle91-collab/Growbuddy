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
let lose=0,dead=0,gets=0,ups=0,failAt=0;let row={data:structuredClone(data),updated_at:'2026-01-01T00:00:00+00:00'},writes=[];const files={};
const img=fs.readFileSync(S+'/neu/icon192.png');
(async()=>{
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Europe/Berlin'});
await c.route(u=>u.hostname!=='localhost',async r=>{const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 const j=x=>r.fulfill({status:200,headers:H,contentType:'application/json',body:JSON.stringify(x)});
 if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H});
 if(u.pathname.startsWith('/auth'))return j({access_token:'t',refresh_token:'r',expires_at:Date.now()/1000+36000,user:{id:'u1',email:'test@example.com'}});
 if(u.pathname.startsWith('/rest')){if(q.method()==='PATCH'){const x=JSON.parse(q.postData());writes.push(x);row={data:x.data,updated_at:x.updated_at.replace('Z','+00:00')};if(lose){lose--;return r.abort()}return j([row])}if(dead)return r.abort();return j([row])}
 if(u.pathname.includes('/object/list'))return j([]);
 if(u.pathname.includes('/object/authenticated/')){gets++;const k=decodeURIComponent(u.pathname.split('growbuddy-photos/')[1]);if(files[k])return r.fulfill({status:200,headers:H,contentType:'application/json',body:files[k]});return r.fulfill({status:200,headers:H,contentType:'image/png',body:img})}
 if(q.method()==='POST'){if(!u.pathname.includes('backups')){ups++;if(failAt&&ups===failAt){return r.abort()}}files[u.pathname.split('growbuddy-photos/')[1]]=q.postDataBuffer();return j({})}
 if(q.method()==='DELETE'){ok('kein DELETE an Cloud',false);}
 return r.abort()});
const before0=row.data.entries.map(e=>e.id);const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('dialog '+d.message());d.accept()});
const act=async a=>{const n=p.locator('[data-act="'+a+'"]:visible').first();if(/^nav:(Kosten|Geräte)$/.test(a)&&!await n.count())await p.locator('#nav [data-act="nav:Mehr"]').click();return p.locator('[data-act="'+a+'"]:visible').first().click()};
const idle=()=>p.waitForFunction(()=>!busy&&!dirty&&safeReady&&!cloudChecking);
await p.goto('http://localhost:'+process.argv[3]+'/Growbuddy/');
await p.fill('[name=email]','test@example.com');await p.fill('[name=password]','x');await p.click('#login button');await p.waitForSelector('.home-tent-card');await idle();

const conflict=()=>p.waitForSelector('.status-conflict'),sync=()=>p.evaluate(()=>sync()),L=f=>p.evaluate(f),shot=n=>p.screenshot({path:S+'/shots/c_'+n+'.png'});
let k=0;const foreign=()=>{const d=structuredClone(row.data);d.entries.unshift({id:'x'+(++k),plant:'p2',tent:'large',date:D(0),time:'08:00',type:'Notiz',note:'Tablet '+k});row={data:d,updated_at:'2027-02-0'+k+'T00:00:00+00:00'}};
const water=async()=>{await L(()=>{event('Wasser',['p1'])})};
// Falscher Alarm: Antwort verloren
lose=1;await water();await p.waitForFunction(()=>!!safeSyncError&&!busy);const wn=writes.length;ok('Antwort verloren: noch kein Konflikt angezeigt',await p.locator('.status-conflict').count()===0);
await L(()=>{event('Notiz',['p1'],{note:'danach'})});await idle();ok('Eigene Speicherung erkannt, spaetere Aenderung gespeichert',writes.length===wn+1&&row.data.entries[0].note==='danach'&&row.data.entries.filter(e=>e.type==='Wasser').length===2&&!await L(()=>cloudConflict));
ok('Gemerkte Zeitstempel nur lokal, danach geloescht',await L(()=>safeMeta.sentStamps===undefined)&&!JSON.stringify(row.data).includes('sentStamps'));
lose=1;await water();await p.waitForFunction(()=>!!safeSyncError&&!busy);await p.reload();await p.waitForSelector('.home-tent-card');await idle();ok('Auch nach Neustart erkannt',!await L(()=>cloudConflict));
// Echter Konflikt
foreign();let w0=writes.length;const cloud=JSON.stringify(row);await water();await conflict();ok('Echter Konflikt erkannt, Cloud nicht beschrieben',writes.length===w0&&JSON.stringify(row)===cloud);
ok('Startseite weiter genau 2 Karten',await p.locator('.home-tent-card').count()===2);await shot('kopf');
const mine=await L(()=>JSON.stringify(data));await p.click('.status-conflict');await p.waitForSelector('.conflict-mine');const t=await p.locator('#modal').innerText();ok('Vergleich nennt eigenen Eintrag und Unterschiede',t.includes('1 Eintrag nur hier')&&t.includes('Wasser · Alpha')&&t.includes('Unterschiede: Tagebucheinträge'));await shot('vergleich');
await p.click('#close');ok('Schliessen aendert nichts',await L(()=>JSON.stringify(data))===mine&&await L(()=>dirty&&cloudConflict));
await sync();await p.reload();await p.waitForSelector('.home-tent-card');await conflict();ok('Nach Neustart weiter Konflikt, lokaler Stand da',await L(()=>JSON.stringify(data))===mine);
// Aenderung waehrend Fenster offen
await p.click('.status-conflict');await p.waitForSelector('.conflict-mine');foreign();await p.click('#modal [type=submit]');await p.waitForFunction(()=>!document.querySelector('#modal [type=submit]').disabled);ok('Cloud zwischendurch geaendert: Abbruch, nichts ersetzt',errs.splice(0).join().includes('inzwischen geändert')&&await L(()=>JSON.stringify(data))===mine);await p.click('#close');
await p.click('.status-conflict');await p.waitForSelector('.conflict-mine');dead=1;await p.click('#modal [type=submit]');await p.waitForFunction(()=>!document.querySelector('#modal [type=submit]').disabled);ok('Cloud nicht erreichbar: nichts ersetzt',errs.splice(0).join().includes('nicht erreichbar')&&await L(()=>JSON.stringify(data)+dirty)===mine+'true');dead=0;await p.click('#close');await sync();
// Sicherung scheitert
await L(()=>{window.__c=safeCheckpoint;safeCheckpoint=()=>{}});await p.click('.status-conflict');await p.waitForSelector('.conflict-mine');await p.click('#modal [type=submit]');await p.waitForFunction(()=>!document.querySelector('#modal [type=submit]').disabled);ok('Ohne Sicherungsstand wird nichts ersetzt',errs.splice(0).join().includes('nichts ersetzt')&&await L(()=>JSON.stringify(data))===mine);await L(()=>{safeCheckpoint=window.__c});await p.click('#close');
// Uebernehmen ueber Cloud & Backup
await act('nav:Mehr');await act('backup');await p.waitForSelector('.safety-overview');ok('Hinweis unter Cloud & Backup',await p.locator('.conflict-box').count()===1);await shot('backup');await p.click('.conflict-box button');await p.waitForSelector('.conflict-mine');w0=writes.length;const c2=JSON.stringify(row);
await p.evaluate(()=>{const b=document.querySelector('#modal [type=submit]');b.click();b.click()});await p.waitForFunction(()=>!modal.open);await idle();ok('Uebernommen: lokal = Cloud, Cloud nur gelesen',await p.evaluate(d=>cloudEqual(d,data),row.data)&&JSON.stringify(row)===c2&&writes.length===w0);
ok('Status wieder aktuell',await p.locator('.status-conflict').count()===0&&await L(()=>document.querySelector('#status').dataset.ok)==='true');ok('Bisheriger Stand gesichert',await p.evaluate(m=>safeHistory.some(h=>h.reason==='Vor Cloud-Übernahme'&&JSON.stringify(h.data)===m),mine));
await water();await idle();ok('Danach normales Speichern',writes.length===w0+1&&row.data.entries.some(e=>e.note==='Tablet 2'));
await p.reload();await p.waitForSelector('.home-tent-card');await idle();await act('nav:Mehr');await act('backup');await p.waitForSelector('.safety-overview');ok('Kein Konflikthinweis mehr',await p.locator('.conflict-box').count()===0);
const i=await L(()=>safeHistory.findIndex(h=>h.reason==='Vor Cloud-Übernahme'));await act('safelocal:'+i);await p.waitForSelector('[data-act=saferestore]');await act('saferestore');await p.waitForFunction(()=>!modal.open);await idle();errs.splice(0);ok('Alter Stand wiederherstellbar',row.data.entries.length===JSON.parse(mine).entries.length&&!row.data.entries.some(e=>e.note==='Tablet 2'));
// Breiten
foreign();await water();await conflict();for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});await p.waitForTimeout(50);const a=await L(()=>document.documentElement.scrollWidth<=innerWidth);await p.click('.status-conflict');await p.waitForSelector('.conflict-mine');ok('Breite '+w+' ohne Ueberlauf',a&&await L(()=>modal.scrollWidth<=modal.clientWidth));await p.click('#close')}
ok('Alle alten Eintraege und Fotopfade da',before0.every(i=>row.data.entries.some(e=>e.id===i))&&row.data.entries.filter(e=>e.type==='Foto').every(e=>e.photoPath));
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
