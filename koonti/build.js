// Tekee TA-laskimen pääsovelluksesta suppeammat versiot (V1: Kartta, PP, TJ, Kolmio; V2: Kartta, PP, TJ) ja lisää niihin muistiinpanot.
// Käyttö: node build.js <pääsovelluksen kansio> <ikonikansio> <tuloskansio>
// Pääsovelluksen tiedostoihin ei kosketa. Jokainen muutos tehdään täsmällisellä tekstihaulla, jonka pitää osua tasan kerran:
// jos pääsovellus muuttuu niin, ettei haku enää osu, koonti pysähtyy virheeseen eikä tee hiljaa rikkinäistä versiota.
const fs = require('fs'), path = require('path');
const [SRC, ICONS, OUT] = process.argv.slice(2);
if (!SRC || !ICONS || !OUT) { console.error('Käyttö: node build.js <pääsovellus> <ikonit> <tulos>'); process.exit(2); }
const part = n => fs.readFileSync(path.join(__dirname, 'osat', n), 'utf8');

const VARIANTS = {
  v1: { name: 'TA-laskin V1', short: 'TA-laskin V1', ver: '1.0', key: 'ta-laskin-var1', prefix: 'ta-laskin-var1-', pages: ['map', 'pp', 'tj', 'kolmio'] },
  v2: { name: 'TA-laskin V2', short: 'TA-laskin V2', ver: '1.0', key: 'ta-laskin-var2', prefix: 'ta-laskin-var2-', pages: ['map', 'pp', 'tj'] },
};
const TITLE = { tj: 'Tulenjohto', pp: 'Paikkapisteet', map: 'Kartta', kolmio: 'TA-kolmio', prof: 'Asetukset' };
const NAV = { map: 'Kartta', pp: 'PP', tj: 'TJ', kolmio: 'Kolmio', prof: 'Asetukset' };
const PAGE_FI = { map: 'Kartta', pp: 'PP', tj: 'TJ', kolmio: 'Kolmio' };

// --- apurit: jokainen haku osuu tasan kerran tai koonti kaatuu ---
const count = (s, a) => s.split(a).length - 1;
function once(s, a, b, what) { const n = count(s, a); if (n !== 1) throw new Error(`"${what || a.slice(0, 70)}": osumia ${n}, piti olla 1`); return s.replace(a, () => b); }
function span(s, from, to, what) {            // [alku, loppu[ : from-kohdasta seuraavaan to-kohtaan (to ei kuulu mukaan)
  if (count(s, from) !== 1) throw new Error(`"${what || from.slice(0, 70)}": alkukohtia ${count(s, from)}, piti olla 1`);
  const i = s.indexOf(from), j = s.indexOf(to, i + from.length); if (j < 0) throw new Error(`"${what || to.slice(0, 70)}": loppukohtaa ei löydy`);
  return [i, j];
}
const cut = (s, from, to, what) => { const [i, j] = span(s, from, to, what); return s.slice(0, i) + s.slice(j); };
const swap = (s, from, to, b, what) => { const [i, j] = span(s, from, to, what); return s.slice(0, i) + b + s.slice(j); };
const grab = (s, from, to, what) => { const [i, j] = span(s, from, to, what); return s.slice(i, j + to.length); };   // to kuuluu mukaan

const noteCard = (pg, hidden) => `  <div class="card nt" id="n-${pg}" data-pg="${pg}"${hidden ? ' hidden' : ''}>
    <div class="nth">Muistiinpanot<span id="nc-${pg}"></span></div>
    <table class="ntb" id="nt-${pg}" hidden><thead><tr><th>Aika</th><th>Tapahtuma</th><th>Laji</th></tr></thead><tbody id="nb-${pg}"></tbody></table>
    <button type="button" class="btn" data-nadd>+ Lisää muistiinpano</button>
    <div id="nx-${pg}" hidden>
      <div class="row"><button type="button" class="btn" data-ncopy>Kopioi kaikki</button><button type="button" class="btn" data-nshare hidden>Jaa kaikki</button></div>
      <div class="row"><button type="button" class="btn" data-ndel>Poista viimeisin</button><button type="button" class="btn warn" data-nclr>Tyhjennä</button></div>
    </div>
    <div class="msg" id="nm-${pg}"></div>
    <textarea class="nv" id="nv-${pg}" readonly data-syskb hidden aria-label="Kopioitava teksti"></textarea>
    <p class="note">Aika ja päivä tulevat puhelimen kellosta. Kopioi vie rivit leikepöydälle – liitä ne esimerkiksi Signal-viestiin. Napauta rivin aikaa valitaksesi rivin: Kopioi, Jaa ja Poista koskevat silloin vain valittuja rivejä.</p>
  </div>
`;

function build(id, V, master) {
  let h = master;
  if (h.includes('\r')) throw new Error('pääsovelluksessa on CR-rivinvaihtoja');
  const masterVer = (/const VERSION="([^"]+)";/.exec(h) || [])[1]; if (!masterVer) throw new Error('pääsovelluksen versiota ei löydy');
  const has = p => V.pages.includes(p);
  const icon180 = fs.readFileSync(path.join(ICONS, id, 'icon-180.png')).toString('base64');

  // ---------- <head> ----------
  h = once(h, '<meta name="apple-mobile-web-app-title" content="TA-laskin">', `<meta name="apple-mobile-web-app-title" content="${V.short}">`);
  h = once(h, '<title>TA-laskin</title>', `<title>${V.name}</title>`);
  { const re = /<link rel="apple-touch-icon" href="data:image\/png;base64,[A-Za-z0-9+\/=]+">/g, m = h.match(re); if (!m || m.length !== 1) throw new Error('apple-touch-icon: osumia ' + (m ? m.length : 0));
    h = h.replace(re, () => `<link rel="apple-touch-icon" href="data:image/png;base64,${icon180}">`); }

  // ---------- tyylit ----------
  h = once(h, 'grid-template-columns:repeat(7,1fr)', `grid-template-columns:repeat(${V.pages.length + 1},1fr)`, 'alapalkin sarakkeet');
  h = once(h, '</style>', part('muistiinpanot.css') + '</style>');

  // ---------- otsikkopalkki ----------
  h = once(h, '<h1 id="ttl">Tuliasema<span class="sub" id="sub"></span></h1>', `<h1 id="ttl">${TITLE[V.pages[0]]}<span class="sub" id="sub"></span></h1>`);
  h = once(h, '  <button class="ib" id="bNight" aria-label="Yötila">YÖ</button>',
    '  <button class="ib" id="bNote" aria-label="Muistiinpanot"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg><i id="nCnt"></i></button>\n' +
    '  <button class="ib" id="bNight" aria-label="Yötila">YÖ</button>');

  // ---------- sivut ----------
  h = cut(h, '<!-- TULIASEMA -->', '<!-- TJ -->', 'Tuliasema ja TA-kortti pois');
  h = once(h, '  <p class="note">Suunnan voi kirjoittaa muodossa 1350 tai 13-50.</p>\n</section>',
    '  <p class="note">Suunnan voi kirjoittaa muodossa 1350 tai 13-50.</p>\n' + noteCard('tj') + '</section>', 'TJ: muistiinpanot');
  h = once(h, '  <div class="card" id="ppList"></div>\n</section>', '  <div class="card" id="ppList"></div>\n' + noteCard('pp') + '</section>', 'PP: muistiinpanot');
  if (has('kolmio')) {
    h = once(h, '<div class="row"><button class="btn" id="kClr">Tyhjennä</button><button class="btn pri" id="kAmet">Etäisyys Ametiksi</button></div>',
      '<div class="row"><button class="btn" id="kClr">Tyhjennä</button></div>', 'Kolmio: Etäisyys Ametiksi pois');
    h = once(h, 'Mittaa samaa mittaa kuin valitsit: korkeus, leveys edestä tai pituus sivulta.\n  </div>\n</section>',
      'Mittaa samaa mittaa kuin valitsit: korkeus, leveys edestä tai pituus sivulta.\n  </div>\n' + noteCard('kolmio') + '</section>', 'Kolmio: muistiinpanot');
  } else h = cut(h, '<!-- TA-KOLMIO -->', '<!-- KARTTA -->', 'Kolmio pois');
  h = once(h, 'käytä puhelinta maastossa lentotilassa.</p>\n  </div>\n</section>',
    'käytä puhelinta maastossa lentotilassa.</p>\n  </div>\n' + noteCard('map', true) + '</section>', 'Kartta: muistiinpanot');

  // Profiili -> Asetukset: varmuuskopio, näppäimistöasetus, tehdasnollaus ja versiotieto säilyvät, profiilit ja patruunat jäävät pois
  {
    const prof = grab(h, '<!-- PROFIILI -->', '</section>\n', 'Profiili-sivu');
    let bk = grab(prof, '  <details class="card"><summary>Varmuuskopio</summary>', '  </details>\n', 'varmuuskopio-osio');
    bk = once(bk, 'Kopioi teksti talteen tai liitä aiemmin tallennettu teksti ja paina Palauta. MML API-avain ei tule varmuuskopioon, vaan nykyinen avain säilyy palautuksessa.',
      'Kopioi teksti talteen tai liitä aiemmin tallennettu teksti ja paina Palauta. Varmuuskopiossa ovat paikkapisteet, sijainnit, asetukset, kartan alueraja ja muistiinpanot. MML API-avain ei tule varmuuskopioon, vaan nykyinen avain säilyy palautuksessa. Myös TA-laskimen pääsovelluksen varmuuskopion voi palauttaa tähän.');
    const kbd = grab(prof, '  <div class="card">\n    <label>Näppäimistö ja valintalistat', '  </div>\n', 'näppäimistöasetus');
    let rst = grab(prof, '  <div class="card">\n    <button class="btn warn hold" id="bReset">', '  </div>\n', 'tehdasnollaus');
    rst = once(rst, 'Poistaa profiilit, paikkapisteet, TA-kortin, sijainnit, API-avaimen ja tallennetut kartat tästä laitteesta.',
      'Poistaa paikkapisteet, sijainnit, alueen, muistiinpanot, API-avaimen ja tallennetut kartat tästä laitteesta.');
    const all = `  <div class="card nt" id="n-all" data-pg="all">
    <div class="nth">Kaikki muistiinpanot<span id="nc-all"></span></div>
    <div id="nx-all" hidden>
      <textarea class="nv" id="nv-all" readonly data-syskb aria-label="Kaikki muistiinpanot tekstinä"></textarea>
      <div class="row"><button type="button" class="btn" data-ncopy>Kopioi kaikki</button><button type="button" class="btn" data-nshare hidden>Jaa kaikki</button></div>
    </div>
    <div class="msg" id="nm-all"></div>
    <p class="note">Kaikkien sivujen muistiinpanot aikajärjestyksessä. Kopioi vie ne leikepöydälle – liitä esimerkiksi Signal-viestiin. Jaa avaa puhelimen jakovalikon. Tekstin voi myös valita kentästä painamalla sitä pitkään.</p>
  </div>
`;
    h = swap(h, '<!-- PROFIILI -->', '</main>', '<!-- ASETUKSET -->\n<section id="s-prof">\n' + all + '  <div class="msg" id="msgP"></div>\n' + bk + kbd + rst + '  <p class="note" id="ver"></p>\n</section>\n', 'Profiili -> Asetukset');
  }

  // ---------- alapalkki: käyttäjän antamassa järjestyksessä, viimeisenä Asetukset ----------
  {
    const nav = grab(h, '<nav id="nav">', '</nav>', 'alapalkki');
    const svgOf = p => { const m = new RegExp(`<button data-s="${p}"[^>]*>(<svg[\\s\\S]*?</svg>)[^<]*</button>`).exec(nav); if (!m) throw new Error('alapalkin painike puuttuu: ' + p); return m[1]; };
    const gear = '<svg viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 12h1M11 12h9M4 17h7M17 17h3"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="12" r="2.5"/><circle cx="14" cy="17" r="2.5"/></svg>';
    const btn = p => `  <button data-s="${p}">${p === 'prof' ? gear : svgOf(p)}${NAV[p]}</button>\n`;
    h = swap(h, '<nav id="nav">', '</nav>', '<nav id="nav">\n' + [...V.pages, 'prof'].map(btn).join(''), 'alapalkki');
  }

  // ---------- käyttöliittymäkoodi ----------
  { const re = /const VERSION="[^"]+";/g; if ((h.match(re) || []).length !== 1) throw new Error('VERSION: osumia != 1');
    h = h.replace(re, () => `const APP=${JSON.stringify(V.name)},VERSION=${JSON.stringify(V.ver)};`); }
  h = once(h, 'const KEY="ta-laskin-v1";let st,storeOk=true;', `const KEY=${JSON.stringify(V.key)};let st,storeOk=true;`);
  h = once(h, 'map:{E:430000,N:7000000,z:3,key:"",det:"12",slot:"B"},area:[]}}', 'map:{E:430000,N:7000000,z:3,key:"",det:"12",slot:"B"},area:[],notes:[]}}', 'fresh(): notes');
  h = once(h, '  s.night=!!s.night;if(!["night","always","off"].includes(s.kbd))s.kbd="night";',
    '  s.notes=(Array.isArray(s.notes)?s.notes:[]).filter(n=>isO(n)&&typeof n.t==="number"&&Math.abs(n.t)<8.64e15).slice(-2000)   // muistiinpanot: aikaleima, sivu, teksti, laji\n' +
    `    .map(n=>({t:n.t,pg:${JSON.stringify(V.pages)}.includes(n.pg)?n.pg:"map",txt:str(n.txt).slice(0,2000),k:["radio","viesti","lahetti","havainto"].includes(n.k)?n.k:"radio"}));\n` +   // sivu, jota tässä versiossa ei ole -> Kartta
    '  s.night=!!s.night;if(!["night","always","off"].includes(s.kbd))s.kbd="night";', 'norm(): notes');
  h = once(h, 'const TITLES={ta:"Tuliasema",kortti:"TA-kortti",tj:"Tulenjohto",pp:"Paikkapisteet",map:"Kartta",kolmio:"TA-kolmio",prof:"Profiili"};',
    'const TITLES={' + [...V.pages, 'prof'].map(p => `${p}:${JSON.stringify(TITLE[p])}`).join(',') + '};');
  h = once(h, 'let page="ta";', `let page=${JSON.stringify(V.pages[0])};`);
  h = once(h, 'sub();if(s==="kortti")calcCard();if(s==="tj")calcTj();', 'sub();if(s==="tj")calcTj();', 'show(): TA-kortti pois');
  h = once(h, 'if(s==="map")Map2.open();window.scrollTo(0,0)}', 'if(s==="map")Map2.open();Notes.open(s);window.scrollTo(0,0)}', 'show(): muistiinpanot');
  h = once(h, 'function sub(){$("sub").textContent=(st.profiles[st.cur]||{}).name||""}', 'function sub(){$("sub").textContent=APP}   // otsikon alla sovelluksen nimi (pääsovelluksessa profiilin nimi)');
  h = cut(h, '// ---------- profiilit ----------', '// ---------- TJ ----------', 'profiilit, patruunat, tuliasema ja TA-kortti pois');
  h = once(h, 'Varmuuskopiossa ${s.profiles.length} profiilia ja ${np} paikkapistettä – vahvista painamalla uudelleen.',
    'Varmuuskopiossa ${np} paikkapistettä ja ${(Array.isArray(s.notes)?s.notes:[]).length} muistiinpanoa – vahvista painamalla uudelleen.', 'palautuksen vahvistusteksti');
  if (has('kolmio')) h = cut(h, ' $("kAmet").onclick=', ' window.triInit=', 'Kolmio: Etäisyys Ametiksi -toiminto pois');
  else h = cut(h, '// ---------- TA-KOLMIO ----------', '// ---------- KARTTA (MML maastokartta, ETRS-TM35FIN) ----------', 'Kolmion koodi pois');
  h = once(h, 'addPm(document.body);   // sivun pysyvät kentät; profiililomakkeen kentän lisää renderProf() (ei enää koko sivun muutostarkkailijaa)', 'addPm(document.body);   // sivun pysyvät kentät');
  h = swap(h, '// uudelleenpiirretyt kentät (profiililomake ja paikkapisteet', '$("kbdSel").addEventListener("change"',
    '// uudelleenpiirretyt kentät (paikkapisteet ja muistiinpanorivit) samaan tilaan; tarkkaillaan vain niiden säiliöitä, ei koko sivua.\n' +
    '// Jos avoin kenttä hävisi piirrossa, näppäimistö suljetaan.\n' +
    '{const mo=new MutationObserver(()=>{if(cur&&!cur.isConnected)hide();sync()});for(const el of document.querySelectorAll("#ppList,.ntb tbody"))mo.observe(el,{childList:true})}\n', 'Ui: tarkkailtavat säiliöt');
  h = once(h, '// ---------- käynnistys ----------', part('muistiinpanot.js').replace('__NPAGES__', () => JSON.stringify(V.pages)) + '// ---------- käynnistys ----------');
  h = swap(h, 'function init(){unfocus();for(const k of SH)', 'init();\n$("ver")',
    'function init(){unfocus();for(const k of PO)$(k).value=st.pos[k];for(const k of PPS)$(k).value=st.pos[k];\n' +
    '  $("kbdSel").value=st.kbd;\n' +
    '  applyNight();tjUi();calcTj();renderPts();if(window.triInit)triInit();Notes.init()}\n', 'init()');
  h = once(h, 'init();\n$("ver").textContent=`TA-laskin ${VERSION} · ', 'init();show(page);\n$("ver").textContent=`${APP} · versio ${VERSION} · ', 'käynnistys');

  // ---------- tarkistukset ----------
  const blocks = s => [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const [core, ui] = blocks(h), [core0] = blocks(master);
  if (blocks(h).length !== 2 || core !== core0) throw new Error('laskentaydin ei ole sama kuin pääsovelluksessa');
  for (const code of [core, ui]) new Function(code);                                    // jäsentyykö
  const html = h.replace(/<script>[\s\S]*?<\/script>/g, '');
  const missing = [...new Set([...ui.matchAll(/\$\("([A-Za-z0-9_-]+)"\)/g)].map(m => m[1]))].filter(x => !html.includes(`id="${x}"`));
  if (missing.length) throw new Error('koodi viittaa puuttuviin elementteihin: ' + missing.join(', '));
  const gone = ['calcTa', 'calcCard', 'renderProf', 'renderLapua', 'shotIn', 'shotErr', 'LAPUA', 'kAmet', 'profSel', 'st.shot', 'st.card', 'st.profiles', 'st.cur', 'Tuliasema', 'Lapua', 'Core.solve', 'Core.validate']
    .concat(has('kolmio') ? [] : ['triInit=', 'kPre', 'kMrad', 'TA-kolmio']).filter(x => ui.includes(x) || html.includes(x));
  if (gone.length) throw new Error('poistettujen sivujen jäänteitä: ' + gone.join(', '));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) throw new Error('sama id kahdesti: ' + dup.join(', '));

  // ---------- muut tiedostot ----------
  const dir = path.join(OUT, id); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), h);
  const fill = t => t.replace(/__APP__/g, V.name).replace(/__PREFIX__/g, V.prefix).replace(/__VER__/g, V.ver).replace(/__KANSIO__/g, id).replace(/__LYHYT__/g, V.short)
    .replace(/__POHJA__/g, masterVer).replace(/__SIVUT__/g, V.pages.map(p => PAGE_FI[p]).join(', ')).replace(/__KOLMIO__/g, has('kolmio') ? ', kolmio' : '')
    .replace(/__EIKOLMIO__/g, has('kolmio') ? '' : ', samoin TA-kolmio')
    .replace(/__AMETRIVI__\n/g, has('kolmio') ? '- TA-kolmiosta on poistettu "Etäisyys Ametiksi" -painike, koska Tuliasema-sivua ei ole.\n\n' : '\n');
  const sw = fill(part('sw.js')), lue = fill(part('LUEMINUT.txt'));
  for (const t of [sw, lue]) if (/__[A-Z]+__/.test(t)) throw new Error('täyttämätön kohta: ' + t.match(/__[A-Z]+__/)[0]);
  fs.writeFileSync(path.join(dir, 'sw.js'), sw); fs.writeFileSync(path.join(dir, 'LUEMINUT.txt'), lue);
  const mf = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.webmanifest'), 'utf8')); mf.name = V.name; mf.short_name = V.short;
  fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), JSON.stringify(mf) + '\n');
  for (const n of ['icon-192.png', 'icon-512.png']) fs.copyFileSync(path.join(ICONS, id, n), path.join(dir, n));
  console.log(`${id}: ${V.name} ${V.ver} (pohja ${masterVer}) · sivut ${V.pages.join(', ')} · index.html ${h.length} merkkiä (pääsovellus ${master.length})`);
}

const master = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
for (const [id, V] of Object.entries(VARIANTS)) build(id, V, master);
