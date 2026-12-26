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

p.setDefaultTimeout(15000);const L=(f,a)=>p.evaluate(f,a),why=()=>L(()=>safeHistory.map(h=>h.reason).join('|')),count=s=>why().then(w=>w.split('|').filter(x=>x.startsWith(s)).length),stored=()=>L(async()=>(await dbGet(accountKey)).checkpoints.map(h=>h.reason).join('|'));
const small=async n=>{for(let i=0;i<n;i++)await L(i=>{safeCheckpoint('Vor Löschen',data);data.inventory.push({name:'x'+i,note:''});changed()},i);await idle()};
await act('nav:Pflanzen');await L(()=>plantManage('plantdelete','p2'));await p.check('#modal [name=sure]');await p.click('#modal [type=submit]');await p.waitForFunction(()=>!modal.open);await idle();
ok('Pflanze geloescht, Stand angelegt',!row.data.plants.some(x=>x.id==='p2')&&await count('Vor Löschen: Beta')===1);
await small(6);ok('6 kleine Loeschungen verdraengen ihn nicht',await count('Vor Löschen: Beta')===1&&(await why()).split('|').length===4,await why());
await L(()=>{for(let i=0;i<5;i++){safeMeta.localDay='2020-01-0'+(i+1);safeLastData=safeCopy({...data,rate:i});safeLocalState()}});ok('Tagesstaende verdraengen ihn nicht',await count('Vor Löschen: Beta')===1&&await count('Vorheriger Tagesstand')===3,await why());
await L(async()=>{changed();await local()});await idle();await p.reload();await p.waitForSelector('.home-tent-card');await idle();ok('Nach Neustart erhalten',(await stored()).includes('Vor Löschen: Beta'));
const water=row.data.entries.length;await L(()=>{data.entries.unshift({id:'neu',plant:'p1',tent:'large',date:today(),time:'10:00',type:'Notiz',note:'danach'});changed()});await idle();
await act('nav:Mehr');await act('backup');await p.waitForSelector('.safety-overview');const i=await L(()=>safeHistory.findIndex(h=>h.reason==='Vor Löschen: Beta'));ok('Liste kennzeichnet den Stand',await p.locator('.safety-row span small').count()===1);
await p.locator('[data-act="safelocal:'+i+'"]').scrollIntoViewIfNeeded();await p.screenshot({path:S+'/shots/stand.png'});await act('safelocal:'+i);await p.waitForSelector('[data-act=saferestore]');errs.splice(0);await act('saferestore');await p.waitForFunction(()=>!modal.open);await idle();
ok('Rueckfrage nennt, was danach fehlt',/seit .*\d.* eingetragen hast, fehlt danach/.test(errs.splice(0).join()));ok('Pflanze samt Eintraegen und Foto zurueck',row.data.plants.some(x=>x.id==='p2')&&['d','f2'].every(i=>row.data.entries.some(e=>e.id===i))&&!row.data.entries.some(e=>e.id==='neu'));
ok('Stand vor der Wiederherstellung enthaelt neue Eintraege',await L(()=>safeHistory.find(h=>h.reason==='Vor Wiederherstellung').data.entries.some(e=>e.id==='neu')));
await L(()=>{for(let i=0;i<7;i++)safeCheckpoint('Vor Löschen: P'+i,data)});ok('Hoechstens 5 grosse, neueste zuerst',await L(()=>safeHistory.filter(safeLarge).map(h=>h.reason).join())==='Vor Löschen: P6,Vor Löschen: P5,Vor Löschen: P4,Vor Löschen: P3,Vor Löschen: P2'&&(await why()).split('|').length===8,await why());
// Speicher voll: erst kleine Staende aufgeben, dann alle
await L(async()=>{const real=window.__put=dbPut;dbPut=async(k,v)=>{if(v?.checkpoints?.length>5)throw Error('voll');return real(k,v)};await local()});ok('Speicher knapp: grosse bleiben',await L(()=>safeHistory.length===5&&safeHistory.every(safeLarge)&&safeMeta.checkpointWarning.includes('Kleine')&&!safeLocalError)&&(await stored()).split('|').length===5);
await L(async()=>{dbPut=async(k,v)=>{if(v?.checkpoints?.length)throw Error('voll');return window.__put(k,v)};await local()});ok('Speicher voll: Tagebuch wird trotzdem gespeichert',await L(async()=>{const c=await dbGet(accountKey);return !safeHistory.length&&!c.checkpoints.length&&c.data.plants.length===3&&!safeLocalError}));
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
