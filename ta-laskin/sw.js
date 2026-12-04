// TA-laskin: sovellus ja tallennetut karttaruudut välimuistista -> toimii ilman verkkoa
const P="ta-laskin-web-",C=P+"2.7",T="ta-tiles-1",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
// Poistetaan vain tämän sovelluksen vanhat versiot: samassa osoitteessa voi olla muitakin TA-laskimen versioita (V1, V2), eikä niiden välimuisteihin kosketa.
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
  if(u.hostname==="avoin-karttakuva.maanmittauslaitos.fi"){const key=u.origin+u.pathname;
    e.respondWith(caches.open(T).then(c=>c.match(key).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(key,n.clone());return n}).catch(()=>new Response("",{status:504})))));return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
