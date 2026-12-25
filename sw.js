
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.28", "released": "2026-12-25", "notes": ["Neues Pflanzen-Symbol: dein Blatt in Pflanzenliste, Menü, Zelt, Kalender und Profil."]};
const CACHE="growbuddy-v428-89c306cd8a24";
const ASSETS={
  "index.html": "33ef2ed80869068f6dce7361181e8267ee2ee4e5c6244d0dec56e1ff808ca5f5",
  "manifest.json": "e19abda00fa3b05ebc6537340f076a6f52e46853a6380727b38e441f3c568ff0",
  "icon192.png": "649c6ba65542f501627dfda36272fa82a78cc0de618c0c1952abeb90795c9d7c",
  "icon512.png": "8ab3c69941d109a9596c4f688d2d582dce1d44cafbd1ef6e345cb1c5de5d19fb",
  "icon-maskable512.png": "3661e9a16537e0f57938b951ed9d3fd5a3c4b4c0ce5318976c147bf042cb36b7",
  "leaf.png": "9beecd6cbd7ce1a853e60338a5619679bf47d1950221b4d906833625bc6249e6",
  "version.json": "c505907ded5875ea14c91174c3197e1265211a547ff6f17a6f26a2ec58ab9599",
  "app.js?v=428": "726bd91796ddb9a51dbd683759c4d158d743ca5fbe9252c572431a2fca290605",
  "calendar.js?v=428": "b1f27a320ef64b0d4ee0bae10a7fd4b7433854113cfa2c4f6b46192dd06c00d4",
  "gallery.js?v=428": "d530ec02fce2113bdb768a5a467824ad50daa33b9b0cd83ea22141bf4610e42d",
  "profile.js?v=428": "118f5abd595dfaef29ea04804d35b2eab9ce421de8aafe7b771598db88d4a9e2",
  "devices.js?v=428": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=428": "d6c872027e4fd1b7aa57d6bfd55fb414ebfa9e5b64ed8534e321a1492870cf34",
  "update.js?v=428": "c848b8183c6eb8c92624616ba972ca9f99faf34707bb3237389d7b7ab29eac88",
  "style.css?v=428": "7f2443e4b97981363eb705e6d0e469c74a63c36ad10ba16ba0305be09b668acc"
};
const scope=self.registration.scope;
const urlFor=name=>new URL(name,scope).href;
async function digest(response){const b=await response.arrayBuffer();const h=await crypto.subtle.digest('SHA-256',b);return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('');}
async function stage(){
 const cache=await caches.open(CACHE);
 try{for(const [name,expected] of Object.entries(ASSETS)){const url=urlFor(name);const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!response.ok||response.redirected||await digest(response.clone())!==expected)throw Error('Release unvollständig: '+name);await cache.put(url,response);}}
 catch(e){await caches.delete(CACHE);throw e;}
}
// Do not skip waiting automatically. The new page decides when it is safe to activate.
self.addEventListener('install',event=>event.waitUntil(stage()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Keep former program caches for any other still-open older page. Never touch IndexedDB.
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 const d=event.data||{};
 if(d.kind==='GET_RELEASE'){event.ports?.[0]?.postMessage({kind:'RELEASE',...RELEASE});return;}
 if(d.kind==='ACTIVATE_RELEASE'&&d.version===RELEASE.version){event.waitUntil(self.skipWaiting());}
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(scope))return;
 const root=new URL(scope),navigation=req.mode==='navigate'&&(u.pathname===root.pathname||u.pathname===new URL('index.html',scope).pathname||u.pathname===root.pathname.replace(/\/$/,''));
 if(navigation){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(urlFor('index.html'))||fetch(req)})());return;}
 const known=Object.keys(ASSETS).some(x=>urlFor(x)===u.href);
 if(known){event.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(req);if(hit)return hit;const expected=Object.entries(ASSETS).find(([name])=>urlFor(name)===u.href)?.[1];const r=await fetch(req,{cache:'no-store'});if(!r.ok||await digest(r.clone())!==expected)return Response.error();await cache.put(req,r.clone());return r;})());return;}
 // Older clients may still ask for assets from their previously installed program.
 if(u.searchParams.has('v'))event.respondWith((async()=>await caches.match(req)||fetch(req))());
});
