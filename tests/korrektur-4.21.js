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
meters:[{id:'m',tent:'large',date:D(-3),start:0,end:100,kwh:100,rate:.332},{id:'m0',tent:'large',date:D(-40),start:0,end:40,kwh:40,rate:.3}],expenses:[{id:'e',tent:'large',date:D(-3),name:'Dünger',amount:20},{id:'e0',tent:'large',date:D(-50),name:'Erde',amount:30},{id:'eu',tent:'large',date:'',name:'Ohne Datum',amount:7}],devices:[],inventory:[{name:'Zange',note:'1'},{name:'Erde 50 l',note:'2 Säcke'}],reports:[{id:'r',date:D(-30),tent:'large',grams:50,total:100}],refs:[],rate:.332,expert:false};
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

const sub=()=>p.click('#modal [type=submit]'),val=n=>p.inputValue('#modal [name='+n+']'),fill=(n,v)=>p.fill('#modal [name='+n+']',v),open=()=>p.evaluate(()=>modal.open),E=i=>row.data.entries.find(e=>e.id===i),shot=n=>p.screenshot({path:S+'/shots/k_'+n+'.png'});
const save=async()=>{await sub();await p.waitForFunction(()=>!modal.open);await idle()},change=async(n,v)=>{await fill(n,v);await p.locator('#modal [name='+n+']').blur()},total=()=>val('total').then(Number);
const phases=pl=>p.evaluate(pl=>calPhaseDates(data.plants.find(x=>x.id===pl)),pl);
// Pflanze eines Eintrags aendern
await act('nav:Pflanzen');await act('profile:p1');await act('ptab:history');await act('edit:w');ok('Pflanze vorausgewaehlt, 3 Pflanzen',await val('plant')==='p1'&&await p.locator('#modal [name=plant] option').count()===3);await shot('eintrag');
await p.selectOption('#modal [name=plant]','p3');await save();ok('Wasser: Pflanze und Zelt gewechselt, sonst gleich',JSON.stringify(E('w'))===JSON.stringify({id:'w',plant:'p3',tent:'small',date:D(-1),time:'09:00',type:'Wasser',note:''}),JSON.stringify(E('w')));
await p.evaluate(()=>{data.plants.find(x=>x.id==='p1').coverPhotoId='f';changed()});await idle();await act('edit:f');await p.selectOption('#modal [name=plant]','p2');await save();ok('Foto gewechselt: Pfad bleibt, Titelbild geloest',E('f').plant==='p2'&&E('f').photoPath==='u1/f.jpg'&&!row.data.plants.find(x=>x.id==='p1').coverPhotoId);
await act('edit:n');await fill('note','neu');await save();ok('Notiz ohne Wechsel bleibt bei Pflanze',E('n').plant==='p1'&&E('n').tent==='large'&&E('n').note==='neu');
await act('edit:c');await p.selectOption('#modal [name=plant]','p2');await sub();await p.waitForTimeout(150);ok('Phase: vorhandene Bluete wird nicht ersetzt',errs.splice(0).join().includes('Beta hat bereits')&&await open()&&(await phases('p2'))['Blüte']===D(-20)&&(await phases('p1'))['Blüte']===D(-26));
await p.selectOption('#modal [name=plant]','p3');await save();const p1=await phases('p1'),p3=await phases('p3');ok('Phase uebertragen, andere Phasen unveraendert',p3['Blüte']===D(-26)&&p3['Wachstum']===D(-15)&&!p1['Blüte']&&p1['Wachstum']===D(-70)&&p1['Keimung']===D(-90));
ok('Alter Phaseneintrag als ersetzt erhalten',E('c').plant==='p1'&&E('c').phaseSuperseded===true&&before0.every(i=>E(i)));
await p.evaluate(()=>{data.plants.find(x=>x.id==='p2').archived=true;changed()});await idle();await act('edit:n');ok('Archivpflanze gekennzeichnet',(await p.locator('#modal [name=plant]').innerText()).includes('Beta · Großes Zelt (Archiv)'));await p.click('#close');await p.evaluate(()=>{delete data.plants.find(x=>x.id==='p2').archived;changed()});await idle();
// Strom
await act('nav:Kosten');await act('meter');await p.selectOption('#modal [name=tent]','large');ok('Zaehlerstand vom neuesten Datum, nicht zuletzt erfasst',await val('start')==='100',await val('start'));await p.click('#close');
await act('meter:m');ok('Ablesung vorbelegt',[await val('tent'),await val('date'),await val('start'),await val('end'),await val('rate')].join()===['large',D(-3),0,100,.332].join());
await fill('end','-1');await fill('start','110');await fill('end','105');await sub();await p.waitForTimeout(150);ok('Ungueltiger Stand abgelehnt, nichts geaendert',errs.splice(0).join().includes('kleiner')&&await p.evaluate(()=>data.meters[0].kwh===100));
await fill('start','10');await fill('end','110.5');await fill('rate','0.4');await save();const m=row.data.meters;ok('Ablesung bearbeitet, kWh neu, keine neue',m.length===2&&m[0].id==='m'&&m[0].kwh===100.5&&m[0].rate===.4&&m[1].kwh===40);
await act('meter:m');await fill('start','0');await fill('end','100');await fill('rate','0.332');await save();
// Ausgaben
await act('expense:e');await fill('name','Dünger B');await fill('amount','25.5');await save();const x=row.data.expenses;ok('Ausgabe bearbeitet',x.length===3&&JSON.stringify(x[0])===JSON.stringify({id:'e',tent:'large',date:D(-3),name:'Dünger B',amount:25.5}),JSON.stringify(x[0]));
await act('expense');await fill('name','Topf');await fill('amount','9');await p.selectOption('#modal [name=tent]','small');await save();ok('Neue Ausgabe weiterhin moeglich',row.data.expenses.at(-1).name==='Topf'&&row.data.expenses.length===4);
await p.locator('#main').screenshot({path:S+'/shots/k_kosten.png'});
// Bericht mit Zeitraum. Gross: Ablesungen 33,20 (-3) und 12 (-40), Ausgaben 25,50 (-3), 30 (-50), 7 ohne Datum
const oldReport=JSON.stringify(row.data.reports[0]);await act('report');await p.selectOption('#modal [name=tent]','large');
ok('Zeitraum ab Tag nach letztem Bericht bis heute',await val('from')===D(-29)&&await val('to')===D(0),await val('from'));ok('Nur Kosten im Zeitraum',await total()===58.7,await total());ok('Hinweis nennt Fehlendes ohne Datum',(await p.locator('#report-hint').innerText()).includes('1 Ablesung, 1 Ausgabe')&&(await p.locator('#report-hint').innerText()).includes('1 ohne Datum'));
await change('from',D(-45));ok('Zeitraum geaendert -> Kosten folgen',await total()===70.7,await total());await change('to',D(-10));ok('Ende geaendert -> Kosten folgen',await total()===12);await change('to',D(0));
await fill('total','99');await change('from',D(-60));ok('Eigene Gesamtkosten bleiben, Uebernehmen sichtbar',await total()===99&&await p.locator('#report-take').isVisible());await shot('bericht');await p.click('#report-take');ok('Uebernehmen setzt erfasste Kosten',await total()===100.7&&!await p.locator('#report-take').isVisible());
await fill('grams','50');await change('to',D(-70));await sub();await p.waitForTimeout(150);ok('Ende vor Beginn abgelehnt',errs.splice(0).join().includes('vor dem Beginn')&&row.data.reports.length===1);
await change('to',D(0));await change('from',D(-29));await save();const r=row.data.reports[1];ok('Bericht gespeichert mit Zeitraum',r.from===D(-29)&&r.to===D(0)&&r.total===58.7&&r.grams===50&&r.date===D(0),JSON.stringify(r));ok('Alter Bericht unveraendert',JSON.stringify(row.data.reports[0])===oldReport);
ok('Liste zeigt Preis pro Gramm und Zeitraum',(await p.locator('#main').innerText()).replace(/\u00a0/g,' ').includes('1,17 €/g · 50 g · 58,70 €')&&(await p.locator('#main').innerText()).includes(de(D(-29))+' – '+de(D(0))));
await act('report:r');ok('Alter Bericht: Zeitraum leer, Kosten unangetastet',await val('from')===''&&await total()===100);await fill('grams','40');await save();ok('Alter Bericht bearbeitet ohne Zusatzfelder',JSON.stringify(row.data.reports[0])===oldReport.replace('"grams":50','"grams":40'));
await act('report:'+r.id);await change('from',D(-45));await save();ok('Neuer Bericht: Zeitraum nachtraeglich geaendert',row.data.reports[1].total===70.7&&row.data.reports[1].id===r.id&&row.data.reports.length===2);
// Loeschen
await act('rm:reports:r');await idle();ok('Bericht geloescht mit Sicherungsstand',row.data.reports.length===1&&errs.splice(0).join().includes('löschen')&&await p.evaluate(()=>safeHistory[0].data.reports.length===2));
await act('rm:meters:m0');await idle();await act('rm:expenses:e0');await idle();errs.splice(0);ok('Ablesung und Ausgabe geloescht, Rest bleibt',row.data.meters.map(q=>q.id).join()==='m'&&row.data.expenses.length===3);
// Inventar
await act('nav:Mehr');await act('inventory');await shot('inventar');await fill('name','Schere');await p.press('#modal [name=name]','Enter');await p.waitForFunction(()=>!modal.open);await idle();ok('Eingabetaste fuegt hinzu, loescht nichts',row.data.inventory.map(q=>q.name).join()==='Zange,Erde 50 l,Schere'&&!errs.length);
await act('inventory');await act('invedit:1');ok('Inventar vorbelegt',await val('name')==='Erde 50 l'&&await val('note')==='2 Säcke');await fill('note','1 Sack');await sub();await p.waitForSelector('.inventory-list');await idle();ok('Inventar bearbeitet, Liste wieder offen',JSON.stringify(row.data.inventory[1])===JSON.stringify({name:'Erde 50 l',note:'1 Sack'}));
await act('invdelete:0');await idle();ok('Inventar geloescht',row.data.inventory.map(q=>q.name).join()==='Erde 50 l,Schere'&&await p.locator('.inventory-list .cost-row').count()===2);errs.splice(0);
await p.evaluate(()=>{data.inventory.shift()});await act('invdelete:0');await p.waitForTimeout(100);ok('Zwischenzeitlich geaendert: nichts Falsches geloescht',errs.splice(0).join().includes('inzwischen')&&await p.evaluate(()=>data.inventory.length===1));await p.click('#close');
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});let good=true;const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&modal.scrollWidth<=modal.clientWidth);await act('nav:Kosten');good=good&&await fits();await act('report');good=good&&await fits();await p.click('#close');await act('nav:Mehr');await act('inventory');good=good&&await fits();await p.click('#close');ok('Breite '+w+' ohne Ueberlauf',good)}
await p.setViewportSize({width:390,height:844});await p.reload();await p.waitForSelector('.home-tent-card');await idle();ok('Nach Neustart erhalten',await p.evaluate(()=>data.reports[0].total===70.7&&data.entries.find(e=>e.id==='w').plant==='p3'));
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
