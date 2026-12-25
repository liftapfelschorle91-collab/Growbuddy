
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.21", "released": "2026-12-25", "notes": ["Beim Bearbeiten eines Eintrags lässt sich jetzt die Pflanze ändern.", "Ablesungen, Ausgaben, Abschlussberichte und Inventar können bearbeitet und gelöscht werden.", "Der Preis pro Gramm wird für einen Zeitraum berechnet statt aus allen Kosten.", "Beim Strom wird der Zählerstand mit dem neuesten Datum vorgeschlagen."]};
const CACHE="growbuddy-v421-280349ad56c8";
const ASSETS={
  "index.html": "908ae9a0874cb21e57aebb5e0459ade6aa26868e64c2de7cc480484041a78d39",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "4334ac8d83e4ff699a542af9be30bcd95e8865490b8eb36de646a6a95660b41b",
  "app.js?v=421": "32968da02118610d875d9d5f9f442bbb29605a85f4aadacdd65d4dfc09fb93aa",
  "calendar.js?v=421": "4dcbbb905991f8456e5cde6f0c9d94f13aaeed7d913dcd61890a08f0cdf8df27",
  "gallery.js?v=421": "14638897daa4e65c6194cc4c92dd15eed53eb5cda06d03cbbe13ea7ddeb42efe",
  "profile.js?v=421": "ea8a66a9102768da01da6a2309c5205ad142451e70178d5e3f5e33935b6d1d68",
  "devices.js?v=421": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=421": "e8bfc0038f9739025209e161a2097e97255f622b059061feb3ade6f7c83bbf11",
  "update.js?v=421": "f6e381a083101b23d942490267e7782b1ea71ecf35af462cf9ccd97a14b9a930",
  "style.css?v=421": "20e18e7d334bb23a4ba0ea706668fabc2bb91ebd71af5361a62d3cf9e6aed15d"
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
