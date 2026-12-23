
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.15", "released": "2026-12-23", "notes": ["Vier feste Phasen-Datumsfelder: Keimling, Veggie, Blüte, Trocknen.", "Phase und Tag werden aus den gespeicherten Startdaten berechnet.", "Hersteller-Blütedauer in Tagen: neongrüner Plan im Kalender, getrennt vom tatsächlichen Verlauf."]};
const CACHE="growbuddy-v415-3cce251bf1af";
const ASSETS={
  "index.html": "eba187b9da1094345ae560889f419f39d7ad3bed952fba33efe3e8652c9c2f91",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "eb8834fba7773b2e50b3da2ca3e6832aa1a035ea99c5e83b14066edb40c6cb53",
  "app.js?v=415": "8671bbcaf9607cb8fdbc68d77fbd48aaa339a0058721ab884441a3ee7fc033ed",
  "calendar.js?v=415": "5712bcc37be51e9b0bba1687fcf871f0367a220044af955d65f1908b4c6340fd",
  "gallery.js?v=415": "71f68c28efea300dbcd4f681e7f9685e03c8cfe6101fd5034c3232d3ba4adc0a",
  "profile.js?v=415": "3b56e47924d86a28f3e99ea04802abbc4aa9109046db200b644e4cb3a2c8a46b",
  "devices.js?v=415": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=415": "e8bfc0038f9739025209e161a2097e97255f622b059061feb3ade6f7c83bbf11",
  "update.js?v=415": "0e74219e2356cca2eaecf3f8b068b1d8a867ea1c55dd63151b31e82114380cf1",
  "style.css?v=415": "0676d2135057e5fdd3368104c6c4cdd94e444518e6e3009d0b606ee8f2ba5ff4"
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
