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
let gets=0,ups=0,failAt=0;let row={data:structuredClone(data),updated_at:'2026-01-01T00:00:00+00:00'},writes=[];const files={};
const img=fs.readFileSync(S+'/neu/icon192.png');
(async()=>{
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Europe/Berlin'});
await c.route(u=>u.hostname!=='localhost',async r=>{const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 const j=x=>r.fulfill({status:200,headers:H,contentType:'application/json',body:JSON.stringify(x)});
 if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H});
 if(u.pathname.startsWith('/auth'))return j({access_token:'t',refresh_token:'r',expires_at:Date.now()/1000+36000,user:{id:'u1',email:'test@example.com'}});
 if(u.pathname.startsWith('/rest')){if(q.method()==='PATCH'){const x=JSON.parse(q.postData());writes.push(x);row={data:x.data,updated_at:x.updated_at};return j([row])}return j([row])}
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


const shift=(n)=>p.evaluate(n=>{const R=window.__R||(window.__R=Date),o=n*864e5;window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+o)}static now(){return R.now()+o}}},n);
const vis=()=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
const last=t=>p.evaluate(t=>data.entries.find(e=>e.type===t).date,t);
const count=()=>p.evaluate(()=>data.entries.length);
// 3 Zaehler
await act('nav:Kosten');await act('meter');await p.selectOption('#modal [name=tent]','small');ok('Zaehler: kleines Zelt ohne Ablesung -> 0',await p.inputValue('#modal [name=start]')==='0',await p.inputValue('#modal [name=start]'));
await p.selectOption('#modal [name=tent]','large');ok('Zaehler: zurueck auf gross -> 100',await p.inputValue('#modal [name=start]')==='100');
await p.fill('#modal [name=start]','55');await p.selectOption('#modal [name=tent]','small');ok('Zaehler: eigene Eingabe bleibt',await p.inputValue('#modal [name=start]')==='55');
await p.fill('#modal [name=end]','50');await p.click('#modal [type=submit]');await p.waitForTimeout(100);ok('Fehlermeldung, Dialog bleibt offen',errs.splice(0).join().includes('kleiner')&&await p.evaluate(()=>modal.open));
await p.fill('#modal [name=end]','60');await p.click('#modal [type=submit]');await idle();ok('Nach Fehler erneut speicherbar, 5 kWh kleines Zelt',await p.evaluate(()=>{const m=data.meters.at(-1);return data.meters.length===2&&m.kwh===5&&m.tent==='small'}));
// 2 Doppeltippen
await act('nav:Pflanzen');await act('profile:p1');let n0=await count();await act('log:Foto');await p.setInputFiles('#modal [name=photo]',S+'/neu/icon512.png');await p.evaluate(()=>{const b=document.querySelector('#modal [type=submit]');b.click();b.click()});await p.waitForTimeout(600);await idle();ok('Foto doppelt getippt -> 1 Eintrag',await count()-n0===1,await count()-n0);
n0=await count();await act('log:Notiz');await p.evaluate(()=>{const b=document.querySelector('#modal [type=submit]');b.click();b.click()});await p.waitForTimeout(200);await idle();await act('log:Notiz');await p.click('#modal [type=submit]');await idle();ok('Notiz doppelt getippt -> 1, naechste Notiz geht',await count()-n0===2,await count()-n0);
// 4 Upload-Abbruch, dazwischen App-Neustart
await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=5;for(let i=0;i<3;i++){c.getContext('2d').fillRect(0,0,i,i);data.entries.unshift({id:'neu'+i,plant:'p1',tent:'large',date:today(),time:'10:00',type:'Foto',photo:c.toDataURL('image/jpeg')})}});
n0=await count();ups=0;failAt=3;await p.evaluate(()=>{changed();return sync()});await p.waitForFunction(()=>!busy);failAt=0;ok('Abbruch: noch nicht in Cloud-Datensatz',!row.data.entries.some(e=>e.id==='neu0'));
await p.reload();await p.waitForSelector('.home-tent-card');await p.evaluate(()=>sync());await idle();ok('Abbruch beim 3. Foto + Neustart -> 4 Uploads',ups===4,ups);
{const c=row.data.entries.filter(e=>/^neu/.test(e.id));ok('3 Fotos in Cloud, eigene Pfade, Dateien da',c.length===3&&new Set(c.map(e=>e.photoPath)).size===3&&c.every(e=>files[e.photoPath]?.length&&!e.photo));ok('Kein Eintrag verloren/doppelt',await count()===n0&&row.data.entries.length===n0);}
ok('Alle urspruenglichen Eintraege da',before0.every(i=>row.data.entries.some(e=>e.id===i)));
// 1 Tageswechsel
const t0=D(0),t1=D(1),t2=D(2),t3=D(3);
await act('nav:Pflanzen');await act('profile:p1');await shift(1);await vis();await p.waitForTimeout(300);
ok('Ueber Nacht: Anzeige neuer Tag',(await p.locator('.actiondate').textContent()).includes(de(t1)),await p.locator('.actiondate').textContent());
await act('log:Wasser');await idle();ok('Ueber Nacht: Wasser am neuen Tag',await last('Wasser')===t1,await last('Wasser'));
await act('ptab:diary');await p.evaluate(d=>calJump(d,false),D(-3));const w=await p.evaluate(()=>calRange()[0]);await shift(2);await vis();await p.waitForTimeout(300);await act('log:Wasser');await idle();ok('Bewusst gewaehlter Tag bleibt',await last('Wasser')===D(-3),await last('Wasser'));ok('Kalenderausschnitt bleibt stehen',await p.evaluate(()=>calRange()[0])===w);
await act('today');await shift(3);await act('log:Naehrstoffe'.replace('ae','ä'));await idle();ok('Tippen ohne Rueckkehr-Ereignis: neuer Tag',await last('Nährstoffe')===t3,await last('Nährstoffe'));
await act('nav:Kalender');await shift(4);await p.waitForTimeout(16500);ok('App durchgehend im Vordergrund: Kalender springt mit',await p.evaluate(()=>day===today()&&!!document.querySelector('.cal-day.active.is-today')));
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
