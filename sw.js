
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.14", "released": "2026-12-23", "notes": ["Phasen-Editor im Pflanzenprofil: Keimling, Vegi, Blüte und Trocknung nachträglich korrigieren.", "Bereits gespeicherte Phasenwechsel können mit Datum und Phase bearbeitet oder ergänzt werden.", "Aktuelle Phase, Phasentage und Kalender werden anhand des korrigierten Verlaufs neu berechnet."]};
const CACHE="growbuddy-v414-be0b06f2e2cd";
const ASSETS={
  "index.html": "521eb383eba8117a55d1ac77afb68a41b56e908099df60ccf4bf4e36a0542751",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "a56cf164a7fec8d8f5be7b59c4802a3c5742e6b0326f4ec4d840ffabba5baf60",
  "app.js?v=414": "9b23eeb33ad46847e806fc04d0cc2f2102ca6d5b6c9175dd7ddf5aeba6ebb9a1",
  "calendar.js?v=414": "15b53ada002adc1fc3cc29696a67e6812b80a7d4518b412d37b3f0647a4a2cda",
  "gallery.js?v=414": "71f68c28efea300dbcd4f681e7f9685e03c8cfe6101fd5034c3232d3ba4adc0a",
  "profile.js?v=414": "3f8f3879ddbcad2f75732d1c57a378050c6287738d28ed14e1452da6147d2c12",
  "devices.js?v=414": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=414": "e8bfc0038f9739025209e161a2097e97255f622b059061feb3ade6f7c83bbf11",
  "update.js?v=414": "73a91ab017e25817d20da403e67ce96e6526acd63da9d180548dcbd04f3cd0ec",
  "style.css?v=414": "dde9e8cbfc1a54a58d6391e10882310414294b5263b0f2e069e30df2ae5cbe35"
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
