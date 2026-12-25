
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.25", "released": "2026-12-25", "notes": ["Im Verlauf einer Pflanze kannst du jetzt suchen: nach Wörtern aus Notizen, Eintragsart, Phase oder Datum."]};
const CACHE="growbuddy-v425-447ed6c90636";
const ASSETS={
  "index.html": "efabcbcfbf4f8fdde9b7840f7426f4a219e575ddbaa4a0dcfa285a1b2954c84b",
  "manifest.json": "15dea5afeff32daddcc388ed9c8b78c0f5cf11361ae081e61799151d7f4cee88",
  "icon192.png": "90d71f98e06760023f4f68a371652a5b49218c1d7c82df9d709a7711f7c27760",
  "icon512.png": "cbf0990c7332ef82845393972f3ee6ac99a26f568dce833da83532477c200ded",
  "version.json": "c5907142ac0f7dfe10352a3abdcfacf54cc1aa624cfba868859ee02ac42a923e",
  "app.js?v=425": "c7cc1d12fb94257276c3d77b70f444ba5b60bbf41e04c1f9dde9fa16303744f9",
  "calendar.js?v=425": "b1f27a320ef64b0d4ee0bae10a7fd4b7433854113cfa2c4f6b46192dd06c00d4",
  "gallery.js?v=425": "524604af932a06e1c666e094a74e2e85fd01aebb3b9449a2688db43ea9819e36",
  "profile.js?v=425": "118f5abd595dfaef29ea04804d35b2eab9ce421de8aafe7b771598db88d4a9e2",
  "devices.js?v=425": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=425": "d6c872027e4fd1b7aa57d6bfd55fb414ebfa9e5b64ed8534e321a1492870cf34",
  "update.js?v=425": "5628c86170cdfbed3496b4f16b17fba50fa6bf39d0445c7448be18493a069096",
  "style.css?v=425": "1407287a080054997c6a5ad8b3cae2d80113fc8a8898c810b8d5374206189522"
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
