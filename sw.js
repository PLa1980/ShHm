// TA-laskin: sovellus ja tallennetut karttaruudut välimuistista -> toimii ilman verkkoa
// Saman GitHub-tilin sovelluksilla on sama osoite (pla1980.github.io) ja yhteinen välimuistitila. Siksi välimuistin nimessä on
// sovelluksen oma polku (esim. /PST/), ja päivittyessään sovellus poistaa vain omat vanhat välimuistinsa.
const P="ta-laskin-web-"+new URL(self.registration.scope).pathname,C=P+"2.8",T="ta-tiles-1",F=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
// Tiedostot haetaan aina palvelimelta eikä selaimen HTTP-välimuistista (GitHub Pages sallii 10 min välimuistin), jotta päivitys
// ei tallenna vanhaa index.html:ää uuden version välimuistiin.
const R=()=>F.map(u=>new Request(u,{cache:"reload"}));
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(R())));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
  if(u.hostname==="avoin-karttakuva.maanmittauslaitos.fi"){const key=u.origin+u.pathname;
    e.respondWith(caches.open(T).then(c=>c.match(key).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(key,n.clone());return n}).catch(()=>new Response("",{status:504})))));return}
  // Sovelluksen omat tiedostot tämän version välimuistista. Jos välimuisti on tyhjentynyt (selain tai saman osoitteen toinen
  // sovellus poisti sen), pyydetty tiedosto haetaan verkosta ja koko tiedostoluettelo tallennetaan uudelleen: sovellus toimii
  // taas ilman verkkoa.
  const own=e.request.method==="GET"&&e.request.url.startsWith(self.registration.scope);
  e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>{if(r)return r;
    if(own){const heal=c.match("index.html").then(x=>x||c.addAll(R())).catch(()=>{});try{e.waitUntil(heal)}catch(x){}}
    return fetch(e.request).then(n=>{if(own&&n.ok)c.put(e.request,n.clone());return n})})))});
