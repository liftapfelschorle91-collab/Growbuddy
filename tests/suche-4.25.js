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

const L=(f,a)=>p.evaluate(f,a),q='#pp-history-search',cards=()=>p.locator('#pp-history-list .compactentry').count(),count=()=>p.locator('#pp-history-count').innerText();
await L(()=>{const n=(id,d,note,type='Notiz')=>({id,plant:'p1',tent:'large',date:calShift(today(),d),time:'08:00',type,note});data.entries.push(n('s1',-4,'Blätter gelb, Übertopf gewechselt'),n('s2',-5,'Blätter wieder grün'),n('s3',-6,'100% <b>Test</b> (a+b)'),n('s4',-7,'Spitzen gekappt','Wasser'),...Array.from({length:35},(_,i)=>n('v'+i,-8-i,'Serie '+i)),{...n('s5',-4,'Blätter fremd'),plant:'p2'});changed()});await idle();
const cloud=JSON.stringify(row),wn=writes.length;
await act('nav:Pflanzen');await act('profile:p1');await act('ptab:history');const all=await count();ok('Ohne Suche alles, 30 je Seite',await cards()===30&&all==='45 Einträge',all);
await p.locator(q).tap();await p.keyboard.type('blätter',{delay:15});ok('Treffer ohne Gross/Klein, nur diese Pflanze',await cards()===2&&await count()==='2 Einträge');ok('Feld behaelt Fokus und Text beim Tippen',await L(()=>document.activeElement.id==='pp-history-search'&&document.activeElement.value==='blätter'));await p.screenshot({path:S+'/shots/suche.png'});
await p.fill(q,'GELB übertopf');ok('Mehrere Woerter, Umlaut gross/klein',await cards()===1&&await count()==='1 Eintrag');await p.fill(q,'gelb grün');ok('Alle Woerter muessen vorkommen',await cards()===0&&(await p.locator('#pp-history-list').innerText()).includes('Nichts gefunden für „gelb grün“'));
await p.fill(q,'<b>test');ok('Sonderzeichen woertlich, kein HTML',await cards()===1&&await p.locator('#pp-history-list b >> text=/^Test$/').count()===0);await p.fill(q,'<img src=x>');ok('Eingabe wird nicht als HTML gezeigt',await p.locator('#pp-history-list img').count()===0&&(await p.locator('#pp-history-list').innerText()).includes('<img src=x>'));
await p.fill(q,de(D(-4)));ok('Datum wie angezeigt',await cards()===1);await p.fill(q,'veggie');ok('Phase mit sichtbarem Namen',await cards()===1);await p.fill(q,'trocknen');ok('Ersetzte Phase bleibt verborgen',await cards()===0);await p.fill(q,'foto');ok('Foto gefunden und geladen',await cards()===1);await p.waitForFunction(()=>[...document.querySelectorAll('#pp-history-list img')].every(i=>i.naturalWidth>0),null,{timeout:8000});
await p.fill(q,'gekappt');await p.selectOption('#pp-history-filter','Notiz');ok('Mit Eintragsart kombiniert',await cards()===0&&(await p.locator('#pp-history-list').innerText()).includes('bei Notiz')&&await p.inputValue(q)==='gekappt');await p.selectOption('#pp-history-filter','Wasser');ok('Passende Eintragsart findet',await cards()===1);await p.selectOption('#pp-history-filter','');
await p.fill(q,'serie');ok('Viele Treffer seitenweise',await cards()===30&&await count()==='35 Einträge');await act('pmore:history');ok('Weitere Treffer, Suche bleibt',await cards()===35&&await p.inputValue(q)==='serie');
await p.fill(q,'wieder');await act('edit:s2');await p.click('#close');ok('Treffer bearbeitbar, Suche bleibt',await p.inputValue(q)==='wieder'&&await cards()===1);await p.locator(q).press('Enter');ok('Eingabetaste schliesst Tastatur',await L(()=>document.activeElement.id!=='pp-history-search')&&await cards()===1);
await p.fill(q,'');ok('Leeren zeigt wieder alles',await count()===all&&await cards()===30);await p.fill(q,'serie');await act('nav:Pflanzen');await act('profile:p1');await act('ptab:history');ok('Beim neuen Oeffnen leer',await p.inputValue(q)===''&&await count()===all);
ok('Suche aendert keine Daten',JSON.stringify(row)===cloud&&writes.length===wn&&!await L(()=>dirty));
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});ok('Breite '+w+' ohne Ueberlauf',await L(()=>document.documentElement.scrollWidth<=innerWidth&&Math.abs(document.querySelector('#pp-history-search').getBoundingClientRect().top-document.querySelector('#pp-history-filter').getBoundingClientRect().top)<2))}
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
