
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.29", "released": "2026-12-25", "notes": ["Pflanzen in der Blüte zeigen jetzt dein Blüten-Symbol. Es wechselt von selbst mit der eingetragenen Phase."]};
const CACHE="growbuddy-v429-29e2b50805cf";
const ASSETS={
  "index.html": "34f5b530c6836eee2b095604cc1b5fcc6cb1bc82d4c7ca38d0ac7e13711df36e",
  "manifest.json": "e19abda00fa3b05ebc6537340f076a6f52e46853a6380727b38e441f3c568ff0",
  "icon192.png": "649c6ba65542f501627dfda36272fa82a78cc0de618c0c1952abeb90795c9d7c",
  "icon512.png": "8ab3c69941d109a9596c4f688d2d582dce1d44cafbd1ef6e345cb1c5de5d19fb",
  "icon-maskable512.png": "3661e9a16537e0f57938b951ed9d3fd5a3c4b4c0ce5318976c147bf042cb36b7",
  "leaf.png": "9beecd6cbd7ce1a853e60338a5619679bf47d1950221b4d906833625bc6249e6",
  "bud.png": "cdfb7f6cf6902480d32aef40d2a103b5c45686757d3bfd502b63286b014730ef",
  "version.json": "b734807e8de83118d88c7ac986a4fe6f3e6b7bf2b205fa46add50cca3b6bab83",
  "app.js?v=429": "851699ed1a91a8e87ed35c82353b4e3e0934f1b17221991adfd80fbd76ec00c2",
  "calendar.js?v=429": "28064459f62d726ea718b6aeda414da647379fe6fbcf7400f3c18400f29e113e",
  "gallery.js?v=429": "d530ec02fce2113bdb768a5a467824ad50daa33b9b0cd83ea22141bf4610e42d",
  "profile.js?v=429": "051d7af61c2954c8d846af82e52879608f6b32542b5649c8afbce4cab019b3d9",
  "devices.js?v=429": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=429": "d6c872027e4fd1b7aa57d6bfd55fb414ebfa9e5b64ed8534e321a1492870cf34",
  "update.js?v=429": "07ec8caebdf5d7d7ee5799bf82210ec3fe8ab68e33550d626cd75b87a6886c05",
  "style.css?v=429": "24e4099b99aad0ea2959d1d45b9052dbfd13d3958f3d124ec9b00d166a8d1f95"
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
