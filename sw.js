
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.13", "released": "2026-12-23", "notes": ["Startseite reduziert: nur noch vorhandene Zelte mit eigenen Zelt-Symbolen, Namen und Pflanzenanzahl.", "Alle Detailansichten und bestehenden Funktionen bleiben erhalten. Hinweis zur Vollsicherung jetzt unter Mehr.", "Auto-Update unverändert; nach dem Hochladen ggf. etwas warten."]};
const CACHE="growbuddy-v413-72a44a684e45";
const ASSETS={
  "index.html": "5261fbd205e8f55637bc58d4e08ee7c5eacad6796edc33930dd644f47b2f4995",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "ad286e2975cd2a93139f227e20dfeba473dcb00148f146e7f66c6359d5e9d054",
  "app.js?v=413": "14e70bffa35e2bfc4b63b67bf22d29e9595dcb6dbe1981850435b47defaf8f21",
  "calendar.js?v=413": "0bb6782fe74e2f87319aa2116a9566d35de8d56f395fa3a3e84b5b152e80deb8",
  "gallery.js?v=413": "71f68c28efea300dbcd4f681e7f9685e03c8cfe6101fd5034c3232d3ba4adc0a",
  "profile.js?v=413": "baa8428e41967554245f700b9c762b1324e4dea6e7fb9f4f4ea7088420c0b5d8",
  "devices.js?v=413": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=413": "e8bfc0038f9739025209e161a2097e97255f622b059061feb3ade6f7c83bbf11",
  "update.js?v=413": "fbbeae1b6dbe1e5a1cef0ef05b1ae9d4200e4e08da83d4f20b33dc5af0a94686",
  "style.css?v=413": "68d1910a3420560b2f0352cb694ad172040f1168bde38269584b21603bc41fd4"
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
