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



const st=()=>p.evaluate(()=>[page,tent,profileId,profileId?profileUI.tab:'',navDepth,history.state?.gbLevel||0].join('|'));
const back=async()=>{await p.evaluate(()=>history.back());await p.waitForTimeout(120);return st()};
const at=async(n,w)=>{await p.waitForTimeout(80);const g=await st();ok(n,g===w,g===w?'':g+' statt '+w)};
const bk=async(n,w)=>{const g=await back();ok(n,g===w,g===w?'':g+' statt '+w)};
await at('Start Ebene 0','Home||||0|0');
await act('tent:large');await at('Zelt Ebene 1','Home|large|||1|1');await act('profile:p1');await at('Profil Ebene 2','Home|large|p1|overview|2|2');await act('ptab:photos');await act('ptab:history');await at('Tab-Wechsel nur eine Ebene','Home|large|p1|history|3|3');
await bk('Zurueck: Verlauf -> Uebersicht','Home|large|p1|overview|2|2');await bk('Zurueck: Profil -> Zelt','Home|large|||1|1');await bk('Zurueck: Zelt -> Start','Home||||0|0');
await act('nav:Pflanzen');await act('profile:p1');await bk('Profil -> Pflanzenliste','Pflanzen||||1|1');await bk('Liste -> Start','Home||||0|0');
await act('nav:Kosten');await at('Kosten Ebene 2','Kosten||||2|2');await bk('Kosten -> Mehr','Mehr||||1|1');await bk('Mehr -> Start','Home||||0|0');
await act('tent:large');await act('galleryopen:large');await at('Zeltfotos','Galerie||||2|2');await bk('Zeltfotos -> Zelt','Home|large|||1|1');
await act('profile:p1');await act('ptab:photos');await act('galleryprofile:p1');await at('Galerie aus Profil','Galerie||||4|4');await bk('-> Profil Fotos','Home|large|p1|photos|3|3');
await act('nav:Home');await at('Tipp auf Home raeumt Verlauf auf','Home||||0|0');
// schnelle Wechsel
await act('nav:Pflanzen');await act('profile:p1');await act('ptab:details');await p.evaluate(()=>{act('nav:Home');act('tent:large');act('profile:p2')});await p.waitForTimeout(300);await at('Schnelle Wechsel bleiben synchron','Home|large|p2|overview|2|2');await bk('danach zurueck','Home|large|||1|1');
// doppelt zurueck
await act('profile:p1');await act('ptab:diary');await p.evaluate(()=>{history.back();setTimeout(()=>history.back(),30)});await p.waitForTimeout(300);await at('Zweimal schnell zurueck','Home|large|||1|1');
// Dialoge
const nE=await p.evaluate(()=>data.entries.length);await act('profile:p1');await act('log:Notiz');await p.fill('#modal [name=note]','weg');await back();await p.waitForTimeout(150);ok('Zurueck schliesst Fenster, Ansicht bleibt',!await p.evaluate(()=>modal.open)&&await st()==='Home|large|p1|overview|2|2'&&await p.evaluate(()=>data.entries.length)===nE,await st());
await act('ptab:photos');await act('pview:f');await back();await p.waitForTimeout(150);ok('Zurueck schliesst Foto',!await p.evaluate(()=>document.querySelector('#gallery-dialog').open)&&(await st()).endsWith('photos|3|3'));
await act('nav:Mehr');await act('backup');await p.waitForSelector('#modal[open]');await p.evaluate(()=>{safeBusy=true});await back();await p.waitForTimeout(150);ok('Laufende Sicherung bleibt offen',await p.evaluate(()=>modal.open));await p.evaluate(()=>{safeBusy=false});await back();await p.waitForTimeout(150);ok('danach schliessbar',!await p.evaluate(()=>modal.open)&&await st()==='Mehr||||1|1',await st());
await p.evaluate(()=>history.back());await p.waitForTimeout(100);await p.evaluate(()=>history.forward());await p.waitForTimeout(200);await at('Browser-Vorwaerts bringt nichts durcheinander','Home||||0|0');
// Reload in der Tiefe
await act('nav:Pflanzen');await act('profile:p1');await p.reload();await p.waitForSelector('.home-tent-card');await idle();await p.waitForTimeout(200);await at('Neustart aus Profil: sauberer Start','Home||||0|0');
// Stichtag
await act('nav:Kalender');await act('calplant:p1');await p.evaluate(()=>{offset=-40;day=calShift(today(),-38);render()});await p.click('.cal-plan-label');ok('Kalender springt zum Stichtag',await p.evaluate(()=>day)===D(3)&&await p.locator('.cal-day.active.cal-plan-end').count()===1);
await act('nav:Pflanzen');await act('profile:p2');await act('stichtag:p2');ok('Profil oeffnet Stichtag im Tagebuch',await p.evaluate(()=>day)===D(6)&&await p.locator('.cal-day.active.cal-plan-end').count()===1);await at('Ebene stimmt','Home|large|p2|diary|3|3');await p.screenshot({path:S+'/shots/420_stichtag.png'});await bk('zurueck','Home|large|p2|overview|2|2');ok('Uebersicht wieder auf heute',await p.evaluate(()=>day===today()));await p.locator('.phase-plan-link').scrollIntoViewIfNeeded();await p.evaluate(()=>scrollBy(0,250));await p.screenshot({path:S+'/shots/420_profil.png'});
// Loeschen/Archiv aus Tiefe, Abmelden
await act('ptab:details');await act('plantarchive:p2');await p.click('#modal [type=submit]');await idle();await at('Nach Archivieren','Pflanzen||||1|1');
ok('Adresse unveraendert',p.url().endsWith('/Growbuddy/'));ok('Datensatz sonst unveraendert',before0.every(i=>row.data.entries.some(e=>e.id===i))&&row.data.entries.length===before0.length);
await act('nav:Mehr');await act('logout');await p.waitForSelector('#login');await p.waitForTimeout(150);ok('Abgemeldet: Ebene 0',await p.evaluate(()=>navDepth===0&&!history.state?.gbLevel));
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
