
'use strict';
// Generated release manifest: install succeeds only when every byte matches the release.
const RELEASE={"version": "4.33", "released": "2026-12-26", "notes": ["Sicherungsstände vor großen Änderungen, zum Beispiel einer gelöschten Pflanze, bleiben länger erhalten: die letzten fünf.", "Vor dem Wiederherstellen steht jetzt dabei, ab wann deine Einträge danach fehlen."]};
const CACHE="growbuddy-v433-df5919f1aa8c";
const ASSETS={
  "index.html": "7f25bfc357d2b9f80c184b8ffe33788936128761f09c82f36c54d2a6ce5a0c76",
  "manifest.json": "e19abda00fa3b05ebc6537340f076a6f52e46853a6380727b38e441f3c568ff0",
  "icon192.png": "649c6ba65542f501627dfda36272fa82a78cc0de618c0c1952abeb90795c9d7c",
  "icon512.png": "8ab3c69941d109a9596c4f688d2d582dce1d44cafbd1ef6e345cb1c5de5d19fb",
  "icon-maskable512.png": "3661e9a16537e0f57938b951ed9d3fd5a3c4b4c0ce5318976c147bf042cb36b7",
  "leaf.png": "9beecd6cbd7ce1a853e60338a5619679bf47d1950221b4d906833625bc6249e6",
  "bud.png": "cdfb7f6cf6902480d32aef40d2a103b5c45686757d3bfd502b63286b014730ef",
  "sprout.png": "13eb7ab0ca38915b5ec302f6d2a51af0f3b56ec648c046ab3d1f7ca4d46578db",
  "dry.png": "a5710556df3a0e65e18da576f6046bc531c74ca07f1e15fcd946b58e00b3f8f0",
  "tent-large.png": "8f77b48f94b6b81f48dd2e2a4232bf7917f0710c9151cf7e9585c3e9113aa586",
  "tent-small.png": "de6e0b0468a26daa7af8642564e63a6670538c04fc0982047577f8e4e9783c9c",
  "version.json": "866e398ffdeb459f6e8b84c5b2e1fe6e3c582b37b3ebd129128a81c2cc673f1c",
  "app.js?v=433": "52e56d0bfe001faf093a56f353eaacdc87fab097d40caf75c0991c3279c9dd62",
  "calendar.js?v=433": "28064459f62d726ea718b6aeda414da647379fe6fbcf7400f3c18400f29e113e",
  "gallery.js?v=433": "d530ec02fce2113bdb768a5a467824ad50daa33b9b0cd83ea22141bf4610e42d",
  "profile.js?v=433": "051d7af61c2954c8d846af82e52879608f6b32542b5649c8afbce4cab019b3d9",
  "devices.js?v=433": "ef00feb2aeaeeebb4285f56de3641806613d7d50bc60ab952d51a87d2200d4bc",
  "safety.js?v=433": "b371a040be831a61fae2f070315893a41706961d0634406da968a90f2506b723",
  "update.js?v=433": "64ed20288d238813a3201bbfc4e5cad5d9e13d007e5311a8f39f84d389ef9c64",
  "style.css?v=433": "acb75a8e77119bb13ff7750928bf87cf8429e69eaf63f11e614d3df8ce3c8013"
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
