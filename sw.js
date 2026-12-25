
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.23", "released": "2026-12-25", "notes": ["Fotos werden nur noch einmal aus der Cloud geladen und danach vom Gerät gezeigt. Das spart Datenvolumen.", "Schon einmal angezeigte Fotos sind auch ohne Internet sichtbar.", "Hochgeladene Fotos belegen auf dem Gerät weniger Speicher, bei gleicher Qualität.", "Aus 4.22: Bei einem Cloud-Konflikt siehst du beide Stände im Vergleich und kannst den Cloud-Stand übernehmen."]};
const CACHE="growbuddy-v423-4ec3315cea35";
const ASSETS={
  "index.html": "c4685e3f33d0863933e6e4e4de19de236de2e50acfd2f3ba3a8e642600e37c9e",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "f4b66bca9145793b9cbe3c9c75bd5b867618e4ef4b567e61de63025b94bdc390",
  "app.js?v=423": "657af6398ab0e70b235b6aade493a1b49d4f84326bd78c428203e65f6fa85b7c",
  "calendar.js?v=423": "4dcbbb905991f8456e5cde6f0c9d94f13aaeed7d913dcd61890a08f0cdf8df27",
  "gallery.js?v=423": "524604af932a06e1c666e094a74e2e85fd01aebb3b9449a2688db43ea9819e36",
  "profile.js?v=423": "ea8a66a9102768da01da6a2309c5205ad142451e70178d5e3f5e33935b6d1d68",
  "devices.js?v=423": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=423": "d6c872027e4fd1b7aa57d6bfd55fb414ebfa9e5b64ed8534e321a1492870cf34",
  "update.js?v=423": "64f57a98bf61db2f501311349f99bbcd39e86b4e8c0e29549a322a9fb4984b6c",
  "style.css?v=423": "980fdb127ea6f7a59c9c1516d630f07fa5f07421a1321d33010e67ee2fef1dd0"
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
