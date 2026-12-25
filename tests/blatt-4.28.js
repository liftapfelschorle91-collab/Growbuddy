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
entries:[ph('a','p1',D(-90),'Keimung'),ph('b','p1',D(-70),'Wachstum'),ph('c','p1',D(-26),'Wachstum'),ph('old','p1',D(-5),'Trocknung',{phaseSuperseded:true}),ph('d','p2',D(-20),'Wachstum'),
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

p.setDefaultTimeout(10000);const L=(f,a)=>p.evaluate(f,a),leaf=s=>L(s=>{const a=[...document.querySelectorAll(s+' .glyph-leaf')].filter(e=>e.getClientRects().length);return a.length&&a.every(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>=17&&Math.abs(r.width-r.height)<1&&c.backgroundImage.includes('leaf.png')&&!e.children.length})?a.length:0},s),shot=n=>p.screenshot({path:S+'/shots/blatt_'+n+'.png'}),grey=s=>L(s=>getComputedStyle(document.querySelector(s+' .glyph-leaf')).filter.includes('grayscale'),s);
ok('Bild ladbar, rundum durchsichtig',await L(async()=>{const i=new Image();i.src='leaf.png';await i.decode();const c=document.createElement('canvas');c.width=c.height=240;const x=c.getContext('2d');x.drawImage(i,0,0);const a=(u,v)=>x.getImageData(u,v,1,1).data[3];return i.naturalWidth===240&&!a(0,0)&&!a(239,0)&&!a(0,239)&&!a(239,239)&&a(120,140)===255}));
ok('Menue: grau, wenn nicht gewaehlt',await leaf('#nav')===1&&await grey('#nav'));await act('nav:Pflanzen');ok('Pflanzenliste: Blatt je Pflanze',await leaf('.plantcard')===3);ok('Menue: farbig, wenn gewaehlt',!await grey('#nav'));await shot('liste');
await act('nav:Kalender');ok('Kalender',await leaf('.cal-plant-chips')===3);await shot('kalender');await act('nav:Home');await act('tent:large');ok('Zelt',await leaf('.pp-plant-link')===2);await shot('zelt');
await act('nav:Pflanzen');await act('profile:p3');ok('Profil ohne Foto und Reiter',await leaf('.pp-blank')===1&&await leaf('.pp-tabs')===1);await shot('profil');
ok('Andere Symbole unveraendert',await L(()=>['water','nutrient','photo','note','phase'].every(k=>glyph(k).includes('<path d="'+glyphs[k]))));
await L(()=>{data.plants.find(x=>x.id==='p2').archived=true;render()});await act('nav:Pflanzen');await p.click('.plant-archive summary');ok('Archiv grau',await leaf('.plant-archive')===1&&await grey('.plant-archive'));await L(()=>{delete data.plants.find(x=>x.id==='p2').archived});
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});let g=true;for(const s of ['Pflanzen','Kalender','Home']){await act('nav:'+s);g=g&&await L(()=>document.documentElement.scrollWidth<=innerWidth)}ok('Breite '+w+' ohne Ueberlauf',g)}
await p.waitForFunction(()=>navigator.serviceWorker.ready.then(()=>true));await p.reload();await p.waitForSelector('.home-tent-card');await c.setOffline(true);await p.reload();await p.waitForSelector('.home-tent-card');ok('Offline ladbar',await L(async()=>{const i=new Image();i.src='leaf.png';await i.decode();return i.naturalWidth===240}));await c.setOffline(false);
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
