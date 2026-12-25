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

const L=(f,a)=>p.evaluate(f,a),texts=()=>p.locator('.cal-entries').innerText();
// Zeltwechsel
const e0=JSON.stringify(row.data.entries.filter(e=>e.type!=='Phase'));
await act('nav:Pflanzen');await act('plant:p1');await p.selectOption('#modal [name=tent]','small');await p.click('#modal [type=submit]');await p.waitForFunction(()=>!modal.open);await idle();
ok('Eintraege selbst unveraendert',JSON.stringify(row.data.entries.filter(e=>e.type!=='Phase'))===e0);
await act('nav:Kalender');await p.selectOption('[name=filter]','small');await act('day:'+D(-1));ok('Neues Zelt zeigt alten Eintrag',(await texts()).includes('Wasser')&&(await texts()).includes('Alpha'));
ok('Fremde Eintraege nicht im neuen Zelt',!await L(()=>filtered().some(e=>e.plant==='p2')));
await act('calplant:p1');ok('Auch mit Pflanzenauswahl',(await texts()).includes('Wasser'));
await p.selectOption('[name=filter]','large');await act('day:'+D(-1));ok('Altes Zelt behaelt dort Erfasstes',(await texts()).includes('Wasser')&&await L(()=>filtered().some(e=>e.plant==='p2')));
await p.selectOption('[name=filter]','');ok('Alle Zelte: nichts doppelt',await L(()=>{const i=filtered().map(e=>e.id);return i.length===new Set(i).size&&i.includes('w')}));
await act('nav:Home');await act('tent:small');ok('Auch in der Zeltansicht',await L(()=>filtered().some(e=>e.id==='w')));
await L(()=>{data.entries.unshift({id:'allg',plant:'',tent:'large',date:today(),time:'08:00',type:'Notiz',note:'Zelt'});render()});ok('Allgemeiner Eintrag bleibt bei seinem Zelt',await L(()=>{const a=filtered().some(e=>e.id==='allg');tent='large';const b=filtered().some(e=>e.id==='allg');tent='small';return !a&&b}));
await L(()=>{data.entries=data.entries.filter(e=>e.id!=='allg')});
// Tippflaechen
const min={320:{day:28,arrow:40,tool:36},390:{day:32,arrow:42,tool:40},768:{day:40,arrow:42,tool:40},1280:{day:40,arrow:42,tool:40}};
for(const w of [320,390,768,1280]){await p.setViewportSize({width:w,height:844});await act('nav:Kalender');await L(()=>{calUI.tracksExpanded=true;calJump(calShift(today(),-1))});
 const m=await L(()=>{const all=s=>[...document.querySelectorAll('#main '+s)].map(e=>e.getBoundingClientRect()),min=(s,k)=>Math.min(...all(s).map(r=>r[k])),h=all('.cal-head-actions>*');return {days:all('.cal-day').length,day:min('.cal-day','width'),dayH:min('.cal-day','height'),arrow:min('.cal-arrow','width'),low:Math.min(...['.cal-arrow','.cal-today','.cal-date-jump','.cal-tracks-toggle','.cal-plan-label','.cal-plant-chips button','.entrytools button'].map(s=>min(s,'height'))),tool:min('.entrytools button','width'),over:h.some((r,i)=>i&&r.left<h[i-1].right),wide:document.documentElement.scrollWidth>innerWidth||document.querySelector('.cal-shell').scrollWidth>document.querySelector('.cal-shell').clientWidth,lane:Math.abs(all('.cal-lane')[0].width-all('.cal-strip')[0].width)}});
 ok('Breite '+w+': Tippflaechen, 10 Tage, kein Ueberlauf',m.days===10&&m.day>=min[w].day&&m.dayH>=70&&m.arrow>=min[w].arrow&&m.low>=39.9&&m.tool>=min[w].tool&&!m.over&&!m.wide&&m.lane<1,JSON.stringify(m));await p.screenshot({path:S+'/shots/kal'+w+'.png'})}
await p.setViewportSize({width:390,height:844});await act('today');const d0=await L(()=>day);await act('next');ok('Pfeil vor: 10 Tage',await L(d=>calDayDiff(day,d),d0)===10);await act('prev');await act('prev');ok('Pfeil zurueck: 10 Tage',await L(d=>calDayDiff(day,d),d0)===-10);await act('today');ok('Heute',await L(()=>day===today()));
ok('Keine JS-Fehler',errs.length===0,errs.join('|'));console.log('FEHLER:',fails);await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(2)});
