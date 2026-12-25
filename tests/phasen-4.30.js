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

p.setDefaultTimeout(10000);const L=(f,a)=>p.evaluate(f,a),shot=n=>p.screenshot({path:S+'/shots/ph_'+n+'.png'}),kinds=s=>L(s=>[...document.querySelectorAll(s+' .glyph-leaf')].filter(e=>e.getClientRects().length).map(e=>({sprout:'K',leaf:'V',bud:'B',dry:'T'})[getComputedStyle(e).backgroundImage.match(/(\w+)\.png/)[1]]).join(''),s);
ok('Alle vier Bilder ladbar, Ecken durchsichtig',await L(async()=>{const r=[];for(const n of ['sprout','leaf','bud','dry']){const i=new Image();i.src=n+'.png';await i.decode();const c=document.createElement('canvas');c.width=c.height=240;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,240,240).data;let full=0;for(let k=3;k<d.length;k+=4)if(d[k]>250)full++;r.push(i.naturalWidth===240&&!d[3]&&!d[d.length-1]&&full>8000)}return r.every(Boolean)}));
await L(()=>{const add=(id,name,note,d)=>{data.plants.push({id,name,tent:'small',start:calShift(today(),d),phaseTracked:true,phase:note,phaseStart:calShift(today(),d)});if(note)data.entries.unshift({id:'e'+id,plant:id,tent:'small',date:calShift(today(),d),time:'08:00',type:'Phase',note})};add('k','Keim','Keimung',-3);add('t','Trocken','Trocknung',-2);add('o','Ohne','',-1);changed()});await idle();
await act('nav:Pflanzen');ok('Liste: jede Phase ihr Bild, ohne Phase Blatt',await kinds('.plantcard')==='BBVKTV',await kinds('.plantcard'));ok('Leiste unten bleibt Blatt',await kinds('#nav')==='V');await shot('liste');
await act('nav:Kalender');ok('Kalender',await kinds('.cal-plant-chips')==='BBVKTV');await shot('kalender');await act('nav:Home');await act('tent:small');ok('Zelt',await kinds('.pp-plant-link')==='VKTV');await shot('zelt');
// Ganzer Durchgang ueber die Oberflaeche
await act('nav:Pflanzen');await act('profile:k');let seq=await kinds('.pp-blank');for(const [f,d] of [['veggie',-2],['bluete',-1],['trocknen',0]]){await act('phaseedit:k');await p.fill('#modal [name='+f+']',D(d));await p.click('#modal [type=submit]');await p.waitForFunction(()=>!modal.open);await idle();seq+=await kinds('.pp-blank')}ok('Durchgang: Keimling, Veggie, Bluete, Trocknen',seq==='KVBT',seq);await shot('profil');
await act('phaseedit:k');await p.fill('#modal [name=trocknen]','');await p.click('#modal [type=submit]');await p.waitForFunction(()=>!modal.open);await idle();ok('Korrektur: zurueck zur Bluete',await kinds('.pp-blank')==='B');
ok('Symbol wird nicht gespeichert',!/sprout|leaf|glyph|dry/.test(JSON.stringify(row.data)));ok('Alte Eintraege erhalten',before0.every(i=>row.data.entries.some(e=>e.id===i)));
await p.waitForFunction(()=>navigator.serviceWorker.ready.then(()=>true));await p.reload();await p.waitForSelector('.home-tent-card');await c.setOffline(true);await p.reload();await p.waitForSelector('.home-tent-card');ok('Offline ladbar',await L(async()=>{for(const n of ['sprout','dry']){const i=new Image();i.src=n+'.png';await i.decode();if(i.naturalWidth!==240)return false}return true}));await c.setOffline(false);
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
