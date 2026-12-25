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



const txt=()=>p.locator('#main').innerText(),sub=()=>p.click('#modal [type=submit]'),es=pl=>row.data.entries.filter(e=>e.plant===pl).length;
const neonless=async()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
const beta0=JSON.stringify(row.data.entries.filter(e=>e.plant==='p2').map(e=>e.id).sort());
// Auswahl-Nachfrage
await act('tent:large');await act('log:Wasser');ok('Ohne Auswahl: Nachfrage mit 2 Pflanzen',await p.locator('.log-choice').count()===2);await p.screenshot({path:S+'/shots/neu_wahl.png'});
let n=es('p1')+es('p2');await sub();await p.waitForTimeout(100);ok('Nichts gewaehlt -> Hinweis, kein Eintrag',errs.splice(0).join().includes('mindestens')&&await p.evaluate(()=>modal.open));
await p.locator('.log-choice').nth(1).click();await sub();await p.waitForTimeout(100);await idle();ok('Wasser nur fuer Beta, heute',es('p1')+es('p2')===n+1&&row.data.entries[0].plant==='p2'&&row.data.entries[0].type==='Wasser'&&row.data.entries[0].date===D(0));ok('Kalenderauswahl unveraendert',await p.evaluate(()=>selected.length===0));
await act('log:Notiz');await p.locator('.log-choice').nth(0).click();await p.locator('.log-choice').nth(1).click();await sub();await p.fill('#modal [name=note]','beide');await sub();await idle();ok('Notiz ueber Nachfrage fuer beide',row.data.entries.filter(e=>e.note==='beide').map(e=>e.plant).sort().join()==='p1,p2');
await act('log:Foto');await p.locator('.log-choice').nth(0).click();await sub();await p.setInputFiles('#modal [name=photo]',S+'/neu/icon512.png');await sub();await p.waitForTimeout(500);await idle();ok('Foto ueber Nachfrage',row.data.entries[0].type==='Foto'&&row.data.entries[0].plant==='p1'&&!!row.data.entries[0].photoPath);
await act('all');await act('log:Nährstoffe');await idle();ok('Alle auswaehlen wirkt weiter',row.data.entries.slice(0,2).every(e=>e.type==='Nährstoffe'));await act('home');
await act('tent:small');await act('log:Wasser');await idle();ok('Einzelne Pflanze: keine Nachfrage',row.data.entries[0].plant==='p3');
// Archiv
await act('nav:Pflanzen');await act('profile:p2');ok('Zuletzt: Heute',(await p.locator('.pp-last').innerText()).includes('Heute'));await act('ptab:details');const eb=JSON.stringify(row.data.entries.filter(e=>e.plant==='p2'));const pb=JSON.stringify(row.data.plants.find(x=>x.id==='p2'));await act('plantarchive:p2');await p.screenshot({path:S+'/shots/neu_archfrage.png'});await p.click('#close');ok('Abbrechen archiviert nicht',await p.evaluate(()=>!data.plants.some(x=>x.archived)));
await act('plantarchive:p2');await sub();await idle();ok('Archiviert: in Cloud markiert, Eintraege identisch',row.data.plants.find(x=>x.id==='p2').archived===true&&JSON.stringify(row.data.entries.filter(e=>e.plant==='p2'))===eb);
ok('Pflanzenliste ohne Beta, Archiv mit 1',!(await p.locator('#main .plantcard:visible').allInnerTexts()).join().includes('Beta')&&(await p.locator('.plant-archive summary').innerText()).includes('1 Pflanze'));
await p.click('.plant-archive summary');await p.screenshot({path:S+'/shots/neu_archiv.png'});
await act('nav:Home');ok('Startseite 1/1',(await p.locator('.home-tent-count').allTextContents()).join()==='1 Pflanze,1 Pflanze');await act('tent:large');ok('Zelt ohne Beta (auch Kalendereintraege)',!(await txt()).includes('Beta'));await act('nav:Kalender');ok('Kalender ohne Beta',!(await txt()).includes('Beta'));
await act('nav:Galerie');ok('Galerie behaelt Fotos, Kennzeichnung Archiv',(await p.locator('.gallery-tile').allInnerTexts()).join().includes('Beta')&&(await p.locator('[data-gallery-filter=plant]').innerText()).includes('Beta (Archiv)'));
await act('nav:Pflanzen');await p.click('.plant-archive summary');await act('profile:p2');ok('Archivprofil: Hinweis, keine Eintrag-Knoepfe',await p.locator('.archive-note').count()===1&&await p.locator('[data-act^="log:"]').count()===0);await p.screenshot({path:S+'/shots/neu_archprofil.png'});
await act('ptab:diary');ok('Archiv-Tagebuch lesbar',await p.locator('.cal-shell').count()===1);await act('ptab:overview');ok('Zaehlung steht am Archivtag',await p.evaluate(()=>{const q=data.plants.find(x=>x.id==='p2'),o=q.archivedAt;q.archivedAt=calShift(today(),-3);const r=phaseLabel(q);q.archivedAt=o;return r})==='Tag 18 Blüte');
await act('plantrestore:p2');await idle();ok('Zurueckgeholt: Datensatz exakt wie vorher',JSON.stringify(row.data.plants.find(x=>x.id==='p2'))===pb);
// Loeschen
const costs=JSON.stringify([row.data.meters,row.data.expenses,row.data.reports]),a1=JSON.stringify(row.data.entries.filter(e=>e.plant!=='p2')),nf=Object.keys(files).length;
await act('ptab:details');await act('plantdelete:p2');const cnt=await p.locator('#modal').innerText();ok('Anzahl in Rueckfrage stimmt',cnt.includes(es('p2')+' Einträgen')&&cnt.includes('1 Foto'),cnt.replace(/\n+/g,' ').slice(0,110));await p.screenshot({path:S+'/shots/neu_loeschfrage.png'});
await sub();await p.waitForTimeout(150);ok('Ohne Haekchen kein Loeschen',await p.evaluate(()=>data.plants.length===3&&modal.open));
await p.check('#modal [name=sure]');await sub();await idle();ok('Beta samt Eintraegen weg, Rest identisch',!row.data.plants.some(x=>x.id==='p2')&&JSON.stringify(row.data.entries)===a1);ok('Kosten unveraendert',JSON.stringify([row.data.meters,row.data.expenses,row.data.reports])===costs);
ok('Lokaler Sicherungsstand',await p.evaluate(()=>safeHistory[0].reason==='Vor Löschen: Beta'));
await p.reload();await p.waitForSelector('.home-tent-card');await idle();await act('nav:Mehr');await act('backup');await act('safelocal:0');await p.waitForSelector('[data-act=saferestore]');await act('saferestore');await p.waitForFunction(()=>!modal.open);await idle();errs.splice(0);
ok('Aus Sicherungsstand wiederhergestellt, inkl. Foto',row.data.plants.some(x=>x.id==='p2')&&row.data.entries.filter(e=>e.plant==='p2').length===JSON.parse(eb).length&&row.data.entries.filter(e=>e.plant==='p2'&&e.photoPath).length===1);
// Erreichbarkeit aller Funktionen
await act('nav:Mehr');const need=['nav:Kosten','nav:Geräte','refs','inventory','backup','sync','settings','appupdate','logout'];ok('Mehr: alle 9 Ziele',(await p.locator('.more-list [data-act]').evaluateAll(e=>e.map(x=>x.dataset.act))).join()===need.join());
ok('Handy 5 Menuepunkte',await p.locator('#nav button:visible').count()===5);
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});let good=true;for(const s of ['Home','Pflanzen','Kalender','Galerie','Mehr','Kosten','Geräte']){await act('nav:'+s);good=good&&await neonless()}await act('nav:Pflanzen');await act('profile:p1');for(const t of ['details','history','photos','diary','overview']){await act('ptab:'+t);good=good&&await neonless()}ok('Breite '+w+' ohne Ueberlauf',good);if(w===1280)ok('Desktop 7 Menuepunkte',await p.locator('#nav button:visible').count()===7);if(w!==390)await p.screenshot({path:S+'/shots/neu_w'+w+'.png'})}
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
