
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.18", "released": "2026-12-25", "notes": ["Einträge unter „Heute“ landen auch dann am richtigen Tag, wenn die App über Nacht offen war.", "Doppeltes Tippen auf „Speichern“ legt keine doppelten Fotos oder Einträge mehr an.", "Strom erfassen: Beim Wechsel des Zelts wird dessen letzter Zählerstand übernommen.", "Nach einem abgebrochenen Upload werden fertige Fotos nicht noch einmal hochgeladen."]};
const CACHE="growbuddy-v418-d09a22b16430";
const ASSETS={
  "index.html": "fed4a460aaf7d0f741333debe9ee9f7739cd33fee9d5eb3bb6dfc371d1d4036f",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "22c3b8963d91a67b547c3547922ed2155dc43512303e171d1f4de9319e4c03d0",
  "app.js?v=418": "2169817a30e500e77c7bf7cef124dc28e986ec4789c860966d99249e412078ae",
  "calendar.js?v=418": "4920b31e2084a9592580d0d1c70b944584647c306da12ed3db67adeca86e8af0",
  "gallery.js?v=418": "71f68c28efea300dbcd4f681e7f9685e03c8cfe6101fd5034c3232d3ba4adc0a",
  "profile.js?v=418": "3b56e47924d86a28f3e99ea04802abbc4aa9109046db200b644e4cb3a2c8a46b",
  "devices.js?v=418": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=418": "e8bfc0038f9739025209e161a2097e97255f622b059061feb3ade6f7c83bbf11",
  "update.js?v=418": "1f13c835627cbfd1a7ffad176a7b46a601b12f7e24e346e5ecff4a074af16c72",
  "style.css?v=418": "610faeb7bc5c96ab37f92d1d5556124523097e73d3887ffd163555de85171e48"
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
