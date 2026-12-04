// ---------- muistiinpanot ----------
// Jokaisella toimintosivulla on oma muistiinpanotaulukko. Sarakkeet: aika ja päivä (puhelimen kellosta rivin lisäyshetkellä),
// tapahtuma (vapaa teksti) ja laji (pudotusvalikko). Rivejä tulee sitä mukaa kuin niitä lisätään.
// Rivit ovat lisäysjärjestyksessä taulukossa st.notes: {t: aikaleima (ms), pg: sivu, txt: tapahtuma, k: laji}. Ne tallentuvat
// puhelimeen muun tilan mukana ja tulevat varmuuskopioon. Kopioi vie rivit tekstinä leikepöydälle (liitettäväksi esim.
// Signal-viestiin) ja Jaa avaa puhelimen jakovalikon. Rivin ajan napautus valitsee rivin: Kopioi, Jaa ja Poista koskevat
// valittuja rivejä, ilman valintaa Kopioi ja Jaa kaikkia ja Poista viimeisintä riviä.
const Notes=(()=>{
const PAGES=__NPAGES__,KINDS=[["radio","radio"],["viesti","viesti"],["lahetti","lähetti"],["havainto","havainto"]],MAX=2000;
const p2=n=>String(n).padStart(2,"0");
const clock=t=>{const d=new Date(t);return p2(d.getHours())+"."+p2(d.getMinutes())};
const day=t=>{const d=new Date(t);return d.getDate()+"."+(d.getMonth()+1)+"."+d.getFullYear()};
const kind=k=>(KINDS.find(x=>x[0]===k)||KINDS[0])[1];
const cnt=n=>n===1?"1 rivi":n+" riviä";
const rowsOf=pg=>st.notes.map((n,i)=>({n,i})).filter(r=>pg==="all"||r.n.pg===pg);   // i = indeksi taulukossa st.notes
const q=(pg,x)=>$("n-"+pg).querySelector(x);
const sel=new Set();let arm=null,armT=0;   // valitut rivit (indeksit) ja vahvistusta odottava poisto {pg, what, key, auto}
function say(pg,t,err){const m=$("nm-"+pg);m.textContent=t||"";m.className="msg"+(err?" err":"")}
// vahvistuksen odotus päättyy; jos poistettava rivi merkittiin valituksi vain vahvistuksen ajaksi, merkintä puretaan
function disarm(){clearTimeout(armT);const a=arm;arm=null;if(!a)return;if(a.auto){for(const i of a.auto)sel.delete(i);mark(a.pg)}labels(a.pg)}
function fit(ta){ta.style.height="auto";ta.style.height=Math.max(44,ta.scrollHeight+2)+"px"}   // kenttä kasvaa tekstin mukana
function fitAll(pg){const A=[...$("nb-"+pg).querySelectorAll("textarea")];for(const ta of A)ta.style.height="auto";   // ensin luvut, sitten kirjoitukset: yksi asettelukierros
  const H=A.map(ta=>ta.scrollHeight);A.forEach((ta,i)=>{ta.style.height=Math.max(44,H[i]+2)+"px"})}
// Kopioitava teksti kentässä, josta sen voi valita ja kopioida myös käsin: Asetukset-sivulla aina, muilla sivuilla vain jos kopiointi ei onnistunut.
function view(pg,t,pickIt){const v=$("nv-"+pg);v.hidden=t==null;if(t==null){v.value="";return}
  v.value=t;v.style.height="auto";v.style.height=Math.min(260,Math.max(44,v.scrollHeight+2))+"px";
  if(pickIt)try{v.focus();v.select();v.setSelectionRange(0,t.length)}catch(e){}}
function badge(){const n=rowsOf(PAGES.includes(page)?page:"all").length;$("nCnt").textContent=n?(n>99?"99+":String(n)):""}
function labels(pg){const all=rowsOf(pg),n=all.length;
  if(pg==="all"){const L=pick("all");$("nc-all").textContent=n?cnt(n):"ei muistiinpanoja";$("nx-all").hidden=!n;view("all",L.length?L.map(line).join("\n"):null);badge();return}
  const s=all.filter(r=>sel.has(r.i)).length,on=w=>!!arm&&arm.pg===pg&&arm.what===w;
  $("nc-"+pg).textContent=n?cnt(n)+(s?" · valittu "+s:""):"";$("nt-"+pg).hidden=!n;$("nx-"+pg).hidden=!n;
  q(pg,"[data-ncopy]").textContent=s?`Kopioi (${s})`:"Kopioi kaikki";q(pg,"[data-nshare]").textContent=s?`Jaa (${s})`:"Jaa kaikki";
  q(pg,"[data-ndel]").textContent=on("del")?"Vahvista":s?`Poista (${s})`:"Poista viimeisin";q(pg,"[data-nclr]").textContent=on("clr")?"Vahvista":"Tyhjennä";badge()}
function mark(pg){for(const tr of $("nb-"+pg).children){const s=sel.has(+tr.dataset.i);tr.classList.toggle("sel",s);tr.querySelector("[data-nsel]").setAttribute("aria-pressed",s)}}
function render(pg){   // textarea-tagin jälkeinen rivinvaihto ei kuulu tekstiin (selain ohittaa sen), joten tekstin oma alkurivinvaihto säilyy
  $("nb-"+pg).innerHTML=rowsOf(pg).map(({n,i},r)=>`<tr data-i="${i}"${sel.has(i)?' class="sel"':""}>`+
    `<td><button type="button" class="nts" data-nsel aria-pressed="${sel.has(i)}" aria-label="Valitse rivi ${r+1}, ${clock(n.t)}"><b>${clock(n.t)}</b><span>${day(n.t)}</span></button></td>`+
    `<td><textarea rows="1" data-nf="txt" maxlength="2000" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="tapahtuma" aria-label="Tapahtuma, rivi ${r+1}">\n${esc(n.txt)}</textarea></td>`+
    `<td><label><select data-nf="k" aria-label="Laji, rivi ${r+1}">${KINDS.map(([v,l])=>`<option value="${v}"${v===n.k?" selected":""}>${l}</option>`).join("")}</select></label></td></tr>`).join("");
  view(pg,null);labels(pg);Ui.sync();fitAll(pg)}
function add(pg){if(st.notes.length>=MAX){say(pg,`Muistiinpanoja on jo ${MAX} – poista vanhoja ennen uuden lisäämistä`,1);return}
  unfocus();disarm();sel.clear();st.notes.push({t:Date.now(),pg,txt:"",k:KINDS[0][0]});save();render(pg);say(pg,"");
  const ta=$("nb-"+pg).querySelector("tr:last-child textarea");if(ta)ta.focus()}   // kirjoitus alkaa heti uudelta riviltä
function toggle(pg,i){const was=sel.has(i);disarm();if(was)sel.delete(i);else sel.add(i);mark(pg);labels(pg);say(pg,"")}
function del(pg){const all=rowsOf(pg);if(!all.length)return;
  const own=all.filter(r=>sel.has(r.i)),tg=own.length?own:[all[all.length-1]];   // valitut rivit, muuten viimeisin
  const key=tg.map(r=>r.i).join(),armed=!!arm&&arm.pg===pg&&arm.what==="del"&&arm.key===key;
  if(!armed&&tg.some(r=>r.n.txt.trim())){   // tekstiä sisältävän rivin poisto vahvistetaan toisella painalluksella; poistettava rivi näytetään valittuna
    disarm();const auto=tg.filter(r=>!sel.has(r.i)).map(r=>r.i);for(const i of auto)sel.add(i);arm={pg,what:"del",key,auto};mark(pg);labels(pg);
    say(pg,(tg.length===1?`Poistetaanko rivi ${clock(tg[0].n.t)}?`:`Poistetaanko ${tg.length} riviä?`)+" Vahvista painamalla uudelleen.",1);
    armT=setTimeout(()=>{disarm();say(pg,"")},4000);return}
  unfocus();clearTimeout(armT);arm=null;const kill=new Set(tg.map(r=>r.i));st.notes=st.notes.filter((n,i)=>!kill.has(i));sel.clear();save();render(pg);
  say(pg,tg.length===1?"Rivi poistettu":`${tg.length} riviä poistettu`)}
function clr(pg){const n=rowsOf(pg).length;if(!n)return;
  if(!(arm&&arm.pg===pg&&arm.what==="clr")){disarm();arm={pg,what:"clr"};labels(pg);
    say(pg,`Poistetaanko tämän sivun kaikki muistiinpanot (${cnt(n)})? Vahvista painamalla uudelleen.`,1);armT=setTimeout(()=>{disarm();say(pg,"")},4000);return}
  unfocus();clearTimeout(armT);arm=null;st.notes=st.notes.filter(x=>x.pg!==pg);sel.clear();save();render(pg);say(pg,"Muistiinpanot tyhjennetty")}
// --- kopiointi ja jako: yksi rivi = "päivä aika laji: tapahtuma"; tyhjät rivit jätetään pois ---
function line(n){return `${day(n.t)} ${clock(n.t)} ${kind(n.k)}: ${n.txt.trim()}`}
function pick(pg){const all=rowsOf(pg),s=pg==="all"?[]:all.filter(r=>sel.has(r.i)),L=(s.length?s:all).map(r=>r.n).filter(n=>n.txt.trim());
  return pg==="all"?L.slice().sort((a,b)=>a.t-b.t):L}
async function put(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
  try{const a=document.createElement("textarea");a.value=t;a.readOnly=true;a.setAttribute("data-syskb","");   // varatapa, jos selain ei salli leikepöytärajapintaa
    a.style.cssText="position:fixed;left:0;top:0;width:1px;height:1px;min-height:0;padding:0;border:0;opacity:0";
    document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand("copy");a.remove();return ok}catch(e){return false}}
async function copy(pg){const L=pick(pg);if(!L.length){say(pg,"Ei kopioitavaa: riveillä ei ole tekstiä",1);return}
  const t=L.map(line).join("\n"),ok=await put(t);
  if(ok){if(pg!=="all")view(pg,null);say(pg,`Kopioitu ${cnt(L.length)} – liitä viestiin (esim. Signal)`);return}
  view(pg,t,1);say(pg,"Kopiointi ei onnistunut. Teksti on alla: paina sitä pitkään ja valitse Kopioi.",1)}   // viimeinen keino: teksti näkyviin käsin kopioitavaksi
async function share(pg){const L=pick(pg);if(!L.length){say(pg,"Ei jaettavaa: riveillä ei ole tekstiä",1);return}
  try{await navigator.share({text:L.map(line).join("\n")});say(pg,"")}
  catch(e){if(e&&e.name==="AbortError")return;say(pg,"Jakaminen ei onnistunut – käytä Kopioi-painiketta",1)}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-nsel],[data-nadd],[data-ncopy],[data-nshare],[data-ndel],[data-nclr]");if(!b)return;
  const pg=b.closest(".nt").dataset.pg,d=b.dataset;
  if("nsel" in d)toggle(pg,+b.closest("tr").dataset.i);else if("nadd" in d)add(pg);else if("ncopy" in d)copy(pg);
  else if("nshare" in d)share(pg);else if("ndel" in d)del(pg);else clr(pg)});
const noteOf=el=>el&&el.dataset&&el.dataset.nf?st.notes[+el.closest("tr").dataset.i]:null;
document.addEventListener("input",e=>{const el=e.target,n=noteOf(el);if(!n)return;if(el.dataset.nf==="txt"){n.txt=el.value;fit(el)}else n.k=el.value;save()});
document.addEventListener("change",e=>{const el=e.target,n=noteOf(el);if(n&&el.dataset.nf==="k"){n.k=el.value;save()}});
window.addEventListener("resize",()=>{if(PAGES.includes(page))fitAll(page);else labels("all")});
// Otsikkopalkin kynäpainike vie sivun muistiinpanojen loppuun (alapalkin yläpuolelle) ja toisella painalluksella takaisin sivun alkuun.
// Kartalla osio on piilossa, kunnes painiketta painetaan, ja piiloutuu taas, kun palataan karttaan.
$("bNote").onclick=()=>{unfocus();const pg=PAGES.includes(page)?page:"all",c=$("n-"+pg),top=$("nav").getBoundingClientRect().top;
  if(!c.hidden&&c.getBoundingClientRect().bottom<=top+2){if(pg==="map")c.hidden=true;window.scrollTo({top:0,behavior:"smooth"});return}
  c.hidden=false;if(pg!=="all")fitAll(pg);const d=c.getBoundingClientRect().bottom-top+10;if(d>0)window.scrollBy({top:d,behavior:"smooth"})};
function open(s){disarm();sel.clear();$("n-map").hidden=true;if(PAGES.includes(s))render(s);else labels("all");badge()}   // sivu vaihtui
function init(){disarm();sel.clear();for(const p of PAGES)render(p);labels("all");for(const b of document.querySelectorAll("[data-nshare]"))b.hidden=!navigator.share}
return {init,open}})();
