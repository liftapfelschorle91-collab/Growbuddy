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

p.setDefaultTimeout(10000);const L=(f,a)=>p.evaluate(f,a),shot=n=>p.screenshot({path:S+'/shots/kosten_'+n+'.png'}),fill=(n,v)=>p.fill('#modal [name='+n+']',v),val=n=>p.inputValue('#modal [name='+n+']'),txt=async s=>(await p.locator(s).innerText()).replace(/\u00a0/g,' '),save=async()=>{await p.click('#modal [type=submit]');await p.waitForFunction(()=>!modal.open);await idle()},bad=async w=>{await p.click('#modal [type=submit]');await p.waitForTimeout(120);return errs.splice(0).join().includes(w)&&await L(()=>modal.open)};
const start=JSON.stringify([row.data.meters,row.data.expenses,row.data.reports]);
await act('nav:Kosten');ok('Nur eine Schaltflaeche, kein Filter',await p.locator('#main button.primary').count()===1&&!await p.locator('#main select').count()&&!await p.locator('[data-act=meter],[data-act=expense],[data-act=calc]').count());
ok('Alter Bericht wie bisher',(await txt('.cost-row >> nth=0')).includes('2,00 €/g')&&(await txt('.cost-row >> nth=0')).includes('100,00 € · 50 g'));ok('Fruehere Eintraege eingeklappt, vollstaendig',await p.locator('.cost-old:not([open]) .cost-row').count()===2);
await act('report');ok('Felder',(await L(()=>[...modal.querySelectorAll('[name]')].map(e=>e.name).join()))==='tent,kwh,note,other,grams');ok('Leer nicht speicherbar',await bad('Stromverbrauch'));
await fill('note','Erde, Samen');ok('Text ohne Betrag abgelehnt',await bad('Betrag'));
await fill('kwh','250');ok('Euro sofort berechnet',await txt('#cost-sum')==='83,00 €'&&await txt('#cost-gram')==='– €/g');await fill('other','45.5');await fill('grams','100');ok('Summe und Euro pro Gramm',await txt('#cost-sum')==='128,50 €'&&await txt('#cost-gram')==='1,29 €/g'&&(await txt('#cost-power')).includes('83,00 € bei 0,332 €/kWh'));await shot('dialog');await save();
const r=row.data.reports[1];ok('Gespeichert in der Cloud',r.kwh===250&&r.rate===.332&&r.note==='Erde, Samen'&&r.other===45.5&&r.grams===100&&Math.abs(r.total-128.5)<1e-9&&r.tent==='large'&&r.date===D(0),JSON.stringify(r));
ok('Bestehende Daten unveraendert',JSON.stringify([row.data.meters,row.data.expenses,[row.data.reports[0]]])===start&&before0.every(i=>row.data.entries.some(e=>e.id===i)));
ok('Neueste zuerst mit Aufschluesselung',/1,29 €\/g[\s\S]*128,50 € · 100 g[\s\S]*250 kWh = 83,00 € · Erde, Samen 45,50 €/.test(await txt('.cost-row >> nth=0')));await shot('liste');
// Erst Kosten, Gewicht spaeter
await act('report');await p.selectOption('#modal [name=tent]','small');await fill('other','20');await save();ok('Ohne Gewicht speicherbar',(await txt('.cost-row >> nth=0')).includes('Trockengewicht fehlt noch')&&row.data.reports[2].grams===0);
await act('report:'+row.data.reports[2].id);ok('Bearbeiten vorbelegt',await val('tent')==='small'&&await val('other')==='20'&&await val('kwh')===''&&await val('grams')==='');await fill('grams','40');await save();ok('Gewicht nachgetragen',row.data.reports.length===3&&(await txt('.cost-row >> nth=0')).includes('0,50 €/g'));
// Strompreis
await act('nav:Mehr');await act('settings');await fill('rate','0.4');await save();await act('nav:Kosten');ok('Alte Abrechnung behaelt ihren Strompreis',(await txt('#main')).includes('250 kWh = 83,00 €'));
await act('report:'+r.id);ok('Preis gemerkt, neuer angeboten',await txt('#cost-sum')==='128,50 €'&&await p.locator('#cost-rate').isVisible());await p.click('#cost-rate');ok('Neuer Preis uebernommen',await txt('#cost-sum')==='145,50 €'&&!await p.locator('#cost-rate').isVisible());await save();ok('Neuer Preis gespeichert',Math.abs(row.data.reports[1].total-145.5)<1e-9&&row.data.reports[1].rate===.4);
// Alter Bericht ohne Einzelwerte
await act('report:r');ok('Alter Bericht: Summe erhalten',await txt('#cost-sum')==='100,00 €'&&await txt('#cost-gram')==='2,00 €/g');await fill('grams','40');await save();ok('Alter Bericht bearbeitet',row.data.reports[0].total===100&&row.data.reports[0].grams===40&&row.data.reports[0].id==='r'&&row.data.reports[0].date===D(-3));
await act('report');await fill('note','<img src=x onerror=alert(1)>');await fill('other','1');await save();ok('Text wird nicht als HTML ausgefuehrt',!await p.locator('#main .cost-row img').count()&&!errs.length);await act('rm:reports:'+row.data.reports[3].id);await idle();ok('Loeschen mit Rueckfrage',errs.splice(0).join().includes('löschen')&&row.data.reports.length===3);
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});await act('nav:Kosten');let g=await L(()=>document.documentElement.scrollWidth<=innerWidth);await act('report');g=g&&await L(()=>modal.scrollWidth<=modal.clientWidth);await p.click('#close');ok('Breite '+w+' ohne Ueberlauf',g)}
await L(()=>{data.reports=[];data.meters=[];data.expenses=[];render()});ok('Leere Seite erklaert sich',(await txt('#main')).includes('Noch keine Abrechnung')&&!await p.locator('.cost-old').count());
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
