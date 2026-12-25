
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.22", "released": "2026-12-25", "notes": ["Bei einem Cloud-Konflikt siehst du beide Stände im Vergleich und kannst den Cloud-Stand übernehmen.", "Der bisherige Stand wird vorher auf dem Gerät gesichert.", "Weniger falsche Konflikte nach einem Verbindungsabbruch beim Speichern."]};
const CACHE="growbuddy-v422-43c88be8039f";
const ASSETS={
  "index.html": "e0cf7ca0542f1ba80b3cfdc5239916b6c040a0fd10094f463cc9aad69162d3d6",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "fca6677d6439c59145fe26f3b7015df91dbb09a46e60f4ea46736fc6cd81fc50",
  "app.js?v=422": "4a2385fc410c43ba42533fd150a71f15ce50ce00e3baf8a124b01129cc365b39",
  "calendar.js?v=422": "4dcbbb905991f8456e5cde6f0c9d94f13aaeed7d913dcd61890a08f0cdf8df27",
  "gallery.js?v=422": "14638897daa4e65c6194cc4c92dd15eed53eb5cda06d03cbbe13ea7ddeb42efe",
  "profile.js?v=422": "ea8a66a9102768da01da6a2309c5205ad142451e70178d5e3f5e33935b6d1d68",
  "devices.js?v=422": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=422": "5137a953c5dc4c2fe29ccee831d27211f2e3d8d37f5790212caa7e7df1986166",
  "update.js?v=422": "d2148f83bd3100ac7bb599545954838ec9a643b71d6dd1727518a7b5e20e6d4c",
  "style.css?v=422": "980fdb127ea6f7a59c9c1516d630f07fa5f07421a1321d33010e67ee2fef1dd0"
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
