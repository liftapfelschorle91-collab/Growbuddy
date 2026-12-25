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

const L=(f,a)=>p.evaluate(f,a),cam='[data-pick=camera]',gal='[data-pick=gallery]',A=S+'/neu/icon512.png',B=S+'/neu/icon192.png',shot=n=>p.screenshot({path:S+'/shots/kam_'+n+'.png'}),closed=()=>p.waitForFunction(()=>!modal.open&&!document.querySelector('#gallery-dialog')?.open);
const preview=n=>p.waitForFunction(n=>{const b=document.querySelector('dialog[open] .photo-preview');return n?b&&!b.hidden&&b.querySelector('img')?.naturalWidth>0:b.hidden},n);
await act('nav:Pflanzen');await act('profile:p1');await act('log:Foto');ok('Kamera und Galerie sichtbar',await p.locator('#modal .photo-source:visible').count()===2);
ok('Kamera-Feld oeffnet Rueckkamera, Galerie nicht',await p.getAttribute('#modal '+cam,'capture')==='environment'&&await p.getAttribute('#modal '+gal,'capture')===null);
{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.locator('#modal .photo-camera').tap()]);ok('Tippen auf Kamera loest Aufnahme aus',!fc.isMultiple());await fc.setFiles(A)}
await preview(1);ok('Vorschau erscheint',true);await shot('dialog');await p.fill('#modal [name=note]','Kamera');await p.click('#modal [type=submit]');await closed();await idle();let e=row.data.entries[0];ok('Aufnahme bei der Pflanze, heute, in Cloud',e.type==='Foto'&&e.plant==='p1'&&e.tent==='large'&&e.date===D(0)&&e.note==='Kamera'&&!!files[e.photoPath]?.length);
// Datum
const n0=()=>row.data.entries.length;await act('nav:Home');await act('tent:small');await act('day:'+D(-2));await act('log:Foto');ok('Datum zuerst gewaehlter Tag',await p.inputValue('#modal [name=date]')===D(-2));await p.setInputFiles('#modal '+gal,B);await preview(1);ok('Aus Galerie: Datum bleibt',await p.inputValue('#modal [name=date]')===D(-2));
await p.setInputFiles('#modal '+cam,A);await preview(1);ok('Kamera: Datum heute, letzte Wahl zaehlt',await p.inputValue('#modal [name=date]')===D(0)&&await L(()=>photoPicked(modal).length===1&&photoPicked(modal)[0].name==='icon512.png'));
await p.setInputFiles('#modal '+gal,B);ok('Zurueck zur Galerie: Kamera-Bild ersetzt',await L(()=>photoPicked(modal).length===1&&photoPicked(modal)[0].name==='icon192.png'));await p.fill('#modal [name=date]',D(-5));await p.setInputFiles('#modal '+cam,A);ok('Eigenes Datum bleibt',await p.inputValue('#modal [name=date]')===D(-5));
let n=n0();await p.setInputFiles('#modal '+cam,[]);await preview(0);await p.click('#modal [type=submit]');await p.waitForTimeout(150);ok('Ohne Foto: Hinweis, kein Eintrag',errs.splice(0).join().includes('aufnehmen oder auswählen')&&await L(()=>modal.open)&&n0()===n);await p.click('#close');
// Rueckkehr aus der Kamera-App
await act('log:Foto');await p.setInputFiles('#modal '+cam,A);await L(async()=>{document.dispatchEvent(new Event('visibilitychange'));await sync()});await p.waitForTimeout(200);ok('Nach Rueckkehr in die App Foto noch da',await L(()=>modal.open&&photoPicked(modal).length===1));await p.click('#modal [type=submit]');await closed();await idle();ok('und speicherbar',row.data.entries[0].plant==='p3'&&n0()===n+1);
// Mehrere Pflanzen
await act('nav:Home');await act('tent:large');await act('log:Foto');await p.locator('.log-choice').nth(1).click();await p.click('#modal [type=submit]');await p.waitForSelector('#modal '+cam,{state:'attached'});await p.setInputFiles('#modal '+cam,A);await p.click('#modal [type=submit]');await closed();await idle();ok('Mit Pflanzen-Nachfrage',row.data.entries[0].plant==='p2'&&row.data.entries[0].type==='Foto');
// Galerie
await act('nav:Galerie');await act('gadd');n=n0();await p.click('#gallery-upload [type=submit]');ok('Galerie: Hinweis ohne Foto',(await p.locator('#gallery-upload-status').innerText()).includes('aufnehmen'));await p.selectOption('#gallery-upload [name=tent]','large');await p.selectOption('#gallery-upload [name=plant]','p1');await p.setInputFiles('#gallery-upload '+cam,A);await preview(1);ok('Hinweis verschwindet nach Auswahl',await p.locator('#gallery-upload-status').innerText()==='');await shot('galerie');await p.click('#gallery-upload [type=submit]');await closed();await idle();ok('Galerie: Kamera-Foto bei Pflanze',n0()===n+1&&row.data.entries[0].plant==='p1');
await act('gadd');await p.setInputFiles('#gallery-upload '+gal,[A,B,A]);await preview(1);ok('Mehrere aus Galerie',(await p.locator('#gallery-upload .photo-preview').innerText()).includes('3 Fotos'));await p.click('#gallery-upload [type=submit]');await closed();await idle();ok('3 gespeichert, eigene Pfade',n0()===n+4&&new Set(row.data.entries.slice(0,3).map(x=>x.photoPath)).size===3);
for(const w of [320,390,768]){await p.setViewportSize({width:w,height:844});await act('gadd');ok('Breite '+w+' ohne Ueberlauf',await L(()=>{const d=document.querySelector('#gallery-dialog');return d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('.photo-source')].every(x=>x.getBoundingClientRect().height>=60)}));await act('gclose')}
{const d=await b.newContext({viewport:{width:1280,height:800}}),q=await d.newPage();await q.setContent('<style>'+fs.readFileSync(S+'/neu/style.css','utf8')+'</style><label class="photo-source photo-camera">K</label><label class="photo-source">G</label>');ok('Computer: nur Dateiauswahl',!await q.locator('.photo-camera').isVisible()&&await q.locator('.photo-source').nth(1).isVisible());await d.close()}
ok('Alte Eintraege erhalten',before0.every(i=>row.data.entries.some(x=>x.id===i)));ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
