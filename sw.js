
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.19", "released": "2026-12-25", "notes": ["Pflanzen archivieren und zurückholen oder endgültig löschen (Pflanzenprofil › Daten).", "Eintragen steht im Pflanzenprofil ganz oben, mit Anzeige wie „Vor 3 Tagen“ gegossen.", "Ohne ausgewählte Pflanze fragt die App, für welche der Eintrag gilt.", "Am Handy nur noch fünf Menüpunkte: Kosten und Geräte findest du unter „Mehr“."]};
const CACHE="growbuddy-v419-587c7edd2d46";
const ASSETS={
  "index.html": "71ad90e30ffaeb0a0d443e8031cbeadebeee8d21c366bf44376fbca16d633518",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "d46a871aa269071e806fe55e8b6b6793242d8a431c657b2c759b23ba2e8526c8",
  "app.js?v=419": "07f2822394873a8b47a7d161cc585dfad3b0bdbb9484eafede9618aae8a6cb58",
  "calendar.js?v=419": "a057e1ec3e750e2636791326e41e4e48a639298aaa359f987ebe2f4f584cfb13",
  "gallery.js?v=419": "ed8d045c12b6df37df7bbb22e83178ea85f923aea7f84ae80c3dde91b3393c95",
  "profile.js?v=419": "521cccb4430228e3b0823f42bd2260067c3ae3a8655cdd08a39c0d5c8c6a8d59",
  "devices.js?v=419": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=419": "e8bfc0038f9739025209e161a2097e97255f622b059061feb3ade6f7c83bbf11",
  "update.js?v=419": "33f19f277c09c1eff34de803ad18fa5de3929c9d40374dc259819e42a2ad5c47",
  "style.css?v=419": "f408f39927a61158d52f015403ae88e54d496b6f5cb08255c0f8ae5b25bfa10e"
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
