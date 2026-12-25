// Aufruf über tests/run.sh. Testdaten und nachgebildete Cloud, kein Zugriff auf echte Daten.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const S=process.argv[2];let root=S+'/alt',fails=0;
const ok=(n,c,x='')=>{if(!c)fails++;console.log((c?'OK   ':'FAIL ')+n+(x!==''?' · '+x:''))};
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png'};
http.createServer((q,r)=>{let p=new URL(q.url,'http://x').pathname.replace('/Growbuddy/','')||'index.html';const f=path.join(root,p);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(+process.argv[3]);
const NEU=JSON.parse(fs.readFileSync(S+'/neu/version.json')).version;
const D=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const de=d=>d.slice(8)+'.'+d.slice(5,7)+'.'+d.slice(2,4);
const ph=(id,plant,date,note,x={})=>({id,plant,tent:'large',date,time:'10:00',type:'Phase',note,...x});
const data={version:2,tents:[{id:'large',name:'Großes Zelt',equipment:'x'},{id:'small',name:'Kleines Zelt',equipment:'y'}],
plants:[{id:'p1',name:'Alpha',tent:'large',start:D(-90),phase:'Blüte',phaseStart:D(-26),phaseTracked:true,bloomDays:30,pot:'11 L',medium:'Erde'},{id:'p2',name:'Beta',tent:'large',start:D(-80),phase:'Blüte',phaseStart:D(-20),phaseTracked:true,bloomDays:27},{id:'p3',name:'Gamma',tent:'small',start:D(-15),phase:'Wachstum',phaseStart:D(-15)}],
entries:[ph('a','p1',D(-90),'Keimung'),ph('b','p1',D(-70),'Wachstum'),ph('c','p1',D(-26),'Blüte'),ph('old','p1',D(-5),'Trocknung',{phaseSuperseded:true}),ph('d','p2',D(-20),'Blüte'),
{id:'w',plant:'p1',tent:'large',date:D(-1),time:'09:00',type:'Wasser'},{id:'n',plant:'p1',tent:'large',date:D(3),time:'09:00',type:'Notiz',note:'Test'},{id:'f',plant:'p1',tent:'large',date:D(-2),time:'09:00',type:'Foto',photoPath:'u1/f.jpg'},{id:'f2',plant:'p2',tent:'large',date:D(-3),time:'09:00',type:'Foto',photoPath:'u1/f2.jpg'}],
meters:[{id:'m',tent:'large',date:D(-3),start:0,end:100,kwh:100,rate:.332}],expenses:[{id:'e',tent:'large',date:D(-3),name:'Dünger',amount:20}],devices:[],inventory:[],reports:[{id:'r',date:D(-3),tent:'large',grams:50,total:100}],refs:[],rate:.332,expert:false};
let row={data:structuredClone(data),updated_at:'2026-01-01T00:00:00+00:00'},writes=[];const files={};
const img=fs.readFileSync(S+'/neu/icon192.png');
(async()=>{
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Europe/Berlin'});
await c.route(u=>u.hostname!=='localhost',async r=>{const q=r.request(),u=new URL(q.url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 const j=x=>r.fulfill({status:200,headers:H,contentType:'application/json',body:JSON.stringify(x)});
 if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H});
 if(u.pathname.startsWith('/auth'))return j({access_token:'t',refresh_token:'r',expires_at:Date.now()/1000+36000,user:{id:'u1',email:'test@example.com'}});
 if(u.pathname.startsWith('/rest')){if(q.method()==='PATCH'){const x=JSON.parse(q.postData());writes.push(x);row={data:x.data,updated_at:x.updated_at};return j([row])}return j([row])}
 if(u.pathname.includes('/object/list'))return j([]);
 if(u.pathname.includes('/object/authenticated/')){const k=decodeURIComponent(u.pathname.split('growbuddy-photos/')[1]);if(files[k])return r.fulfill({status:200,headers:H,contentType:'application/json',body:files[k]});return r.fulfill({status:200,headers:H,contentType:'image/png',body:img})}
 if(q.method()==='POST'){files[u.pathname.split('growbuddy-photos/')[1]]=q.postDataBuffer();return j({})}
 if(q.method()==='DELETE'){ok('kein DELETE an Cloud',false);}
 return r.abort()});
const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{errs.push('dialog '+d.message());d.accept()});
const act=async a=>{const n=p.locator('[data-act="'+a+'"]:visible').first();if(/^nav:(Kosten|Geräte)$/.test(a)&&!await n.count())await p.locator('#nav [data-act="nav:Mehr"]').click();return p.locator('[data-act="'+a+'"]:visible').first().click()};
const idle=()=>p.waitForFunction(()=>!busy&&!dirty&&safeReady&&!cloudChecking);
await p.goto('http://localhost:'+process.argv[3]+'/Growbuddy/');
await p.fill('[name=email]','test@example.com');await p.fill('[name=password]','x');await p.click('#login button');await p.waitForSelector('.home-tent-card');await idle();
await act('nav:Kalender');await act('calplant:p1');await act(`day:${D(1)}`);await p.screenshot({path:S+'/shots/c_v416.png'});
const before=await p.evaluate(()=>structuredClone(data));
// Update
await p.waitForFunction(()=>navigator.serviceWorker.ready.then(()=>true));await p.reload();await p.waitForSelector('.home-tent-card');await idle();
await p.waitForFunction(()=>!updateState.checking&&!!updateState.registration);
root=S+'/neu';await p.evaluate(()=>updateCheck(true));await p.waitForFunction(v=>updateState.candidate?.version===v,NEU,{timeout:20000});
ok('Update '+NEU+' erkannt (SHA-256 aller Dateien ok)',true);await p.click('#update-banner-open');await p.waitForFunction(()=>!updateState.checking);await p.screenshot({path:S+'/shots/c_update.png'});await p.click('#up-apply');
await p.waitForFunction(v=>typeof APP_RELEASE!=='undefined'&&APP_RELEASE===v,NEU,{timeout:20000});await p.waitForSelector('.home-tent-card');await idle();
ok('Nach Update '+NEU+' aktiv, noch angemeldet',await p.evaluate(()=>APP_RELEASE)===NEU);
ok('Datensatz nach Update identisch',await p.evaluate(x=>cloudEqual(x,data),before));
ok('Cloud-Datensatz nicht beschrieben',writes.length===0);
ok('Startseite: genau 2 Karten, 2/1 Pflanzen',(await p.locator('.home-tent-count').allTextContents()).join()==='2 Pflanzen,1 Pflanze');
// neon detection on computed styles
const neon=()=>p.evaluate(()=>{const N='rgb(156, 250, 25)',o=[];for(const el of document.querySelectorAll('#main *')){const s=getComputedStyle(el);if(!el.getClientRects().length)continue;const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(s.backgroundColor===N||s.boxShadow.includes(N)||(s.borderBottomColor===N&&parseFloat(s.borderBottomWidth))||(own&&s.color===N))o.push(el.dataset.act||el.className)}return o});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
await act('nav:Kalender');await act('calplant:p1');let n=await neon();
ok('Pflanze 1 (30 T.): neon nur Stichtag Tag 30 + Legende, noch außerhalb Fenster?',eq(n,[ 'cal-plan-legend'])||eq(n,['day:'+D(3),'cal-plan-legend']),n);
await act(`day:${D(1)}`);await p.evaluate(d=>calJump(d),D(1));n=await neon();ok('Fenster mit Stichtag: genau 1 Tag neon',eq(n,['day:'+D(3),'cal-plan-legend']),n);
ok('Herstellerangabe+Enddatum',(await p.locator('.cal-plan-label').textContent())===`Hersteller: 30 Tage · bis ${de(D(3))}`);
ok('Violetter Blütebalken vorhanden',await p.locator('.cal-segment').evaluateAll(e=>e.length===1&&e[0].textContent==='Blüte'&&getComputedStyle(e[0]).borderBottomColor==='rgb(210, 163, 244)'&&e[0].style.gridColumn.includes('span 10')));
await p.screenshot({path:S+'/shots/c_v417.png'});
await act(`day:${D(3)}`);await p.screenshot({path:S+'/shots/c_stichtag-ausgewaehlt.png'});ok('Ausgewählter Stichtag bleibt neon',(await neon()).includes('day:'+D(3)));
await p.evaluate(d=>calJump(d),D(4));ok('Nach Stichtag weiterhin Blüte, kein Trocknen',(await p.locator('.cal-phase-chip').textContent())==='Tag 31 Blüte');
await act('calall');n=await neon();ok('Alle Pflanzen: 1 Stichtag je Pflanze',eq(n,['day:'+D(3),'day:'+D(6),'cal-plan-legend']),n);await act('caltracks');n=await neon();ok('…auch mit aufgeklapptem Verlauf',eq(n,['day:'+D(3),'day:'+D(6),'cal-plan-legend']),n);await p.screenshot({path:S+'/shots/c_alle.png'});
await p.selectOption('[name=filter]','small');n=await neon();ok('Kleines Zelt ohne Herstellerplan: kein Stichtag',eq(n,['cal-plan-legend']),n);
// edits
await act('nav:Pflanzen');await act('profile:p1');await act('phaseedit:p1');
await p.fill('[name=bloomDays]','32');await p.click('#modal [type=submit]');await p.waitForSelector('#modal:not([open])',{state:'attached'});await idle();
ok('Profil zeigt neues Enddatum',(await p.locator('.phase-plan-summary').textContent()).includes(de(D(5))));
{const col=()=>p.locator('.phase-plan-summary').evaluate(e=>getComputedStyle(e.querySelector('b')).color);ok('Profil Übersicht violett, kein Neon',await col()==='rgb(209, 168, 239)'&&(await neon()).length===0);await p.screenshot({path:S+'/shots/c_profil417.png'});await act('ptab:details');ok('Profil Daten violett, kein Neon',await col()==='rgb(209, 168, 239)'&&(await neon()).length===0);}
await act('ptab:diary');await p.evaluate(d=>calJump(d),D(4));n=await neon();ok('Dauer 30→32: Stichtag +2 (Tagebuch-Kalender)',eq(n,['day:'+D(5),'cal-plan-legend']),n);
await p.evaluate(d=>calRecordPhase(['p1'],'Blüte',d),D(-28));await idle();n=await neon();ok('Blütebeginn 2 Tage früher: Stichtag -2',eq(n,['day:'+D(3),'cal-plan-legend']),n);
ok('Zweite Pflanze unverändert',await p.evaluate(x=>cloudEqual(x,data.plants.find(p=>p.id==='p2')),before.plants[1]));
await act('ptab:overview');await act('phaseedit:p1');await p.fill('[name=bloomDays]','');await p.click('#modal [type=submit]');await idle();await act('ptab:diary');n=await neon();ok('Dauer geleert: kein Stichtag',eq(n,['cal-plan-legend']),n);
ok('Alle alten Einträge noch vorhanden',await p.evaluate(x=>x.every(i=>data.entries.some(e=>e.id===i)),before.entries.map(e=>e.id)));
ok('Fotopfade in Cloud unverändert',row.data.entries.filter(e=>e.photoPath).map(e=>e.photoPath).sort().join()==='u1/f.jpg,u1/f2.jpg'&&writes.length>=3,writes.length+' Speicherungen');
// DST / Schaltjahr
ok('Berechnung über Zeitumstellung/Jahreswechsel',await p.evaluate(()=>calShift('2026-10-01',62)==='2026-12-02'&&calShift('2026-12-20',59)==='2027-02-17'&&calShift('2027-03-01',59)==='2027-04-29'));
// regression: alle Seiten
for(const [s,t] of [['Home','.home-tent-card'],['Pflanzen','.plantcard'],['Galerie','.gallery-tile'],['Geräte','.device-card'],['Kosten','.metric'],['Mehr','.more-list']]){await act('nav:'+s);ok('Seite '+s,await p.locator(t).count()>0)}
await act('nav:Kosten');ok('Kosten 2,00 €/g',(await p.locator('.metric').allTextContents()).join('|').replace(/\u00a0/g,' ').includes('2,00 €/g'));
await act('nav:Galerie');await p.waitForFunction(()=>[...document.querySelectorAll('.gallery-tile img')].every(i=>i.naturalWidth));await act('gpick:f');await act('gpick:f2');await act('gcompare');ok('Fotos laden + Vergleich',await p.locator('.gallery-compare-pics').count()>0);await act('gclose');
await act('nav:Home');await act('tent:large');await p.locator('[data-plant=p1]').check();await act(`day:${D(-4)}`);await act('log:Wasser');await idle();ok('Wasser rückwirkend',row.data.entries.some(e=>e.type==='Wasser'&&e.date===D(-4)&&e.plant==='p1'));
await act('log:Notiz');await p.fill('#modal [name=note]','x');await p.click('#modal [type=submit]');await idle();ok('Notiz',row.data.entries.some(e=>e.type==='Notiz'&&e.note==='x'&&e.date===D(-4)));
await act('nav:Mehr');await act('refs');ok('Klima-Ratgeber 7 Profile',await p.locator('.climateeditrow').count()===7);await act('close');
await act('backup');await act('safeprepare');await p.waitForFunction(()=>!!safePrepared);const v=await p.evaluate(async()=>{const d=await safeDecode(await safePrepared.file.text());return d.verified&&d.data.entries.filter(e=>e.photo).length});ok('Vollsicherung inkl. 2 Fotos prüfbar',v===2);await act('close');
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});await act('nav:Kalender');await act('calplant:p2');await p.evaluate(d=>calJump(d),D(4));const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);const bad=await p.locator('.cal-shell').evaluate(e=>e.scrollWidth>e.clientWidth);n=await neon();ok('Breite '+w+': kein Überlauf, 1 Stichtag',o<=0&&!bad&&eq(n,['day:'+D(6),'cal-plan-legend']));if(w!=390)await p.screenshot({path:S+`/shots/c_w${w}.png`})}
await c.setOffline(true);await p.reload();await p.waitForSelector('.home-tent-card');ok('Offline-Start',await p.evaluate(()=>APP_RELEASE)===NEU);
ok('Keine JS-Fehler/Alerts',errs.length===0,errs.join('|'));
console.log('FEHLER:',fails);await b.close();process.exit(fails?1:0)})().catch(e=>{console.error(e);process.exit(2)});
