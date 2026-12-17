{
const LABEL_AB_ZOOM = 15;
const START = [47.7300, 11.5700], START_ZOOM = 16; // Wiedmoos, Gaißach

const karte = L.map('karte', {zoomControl: true, maxZoom: 20}).setView(START, START_ZOOM);

const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 20, maxNativeZoom: 19,
  attribution: 'Karte: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
});
const luftbild = L.tileLayer.wms('https://geoservices.bayern.de/od/wms/dop/v1/dop20', {
  layers: 'by_dop20c', format: 'image/jpeg', maxZoom: 20,
  attribution: 'Luftbild: <a href="https://www.geodaten.bayern.de">Bayerische Vermessungsverwaltung – www.geodaten.bayern.de</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de">CC BY 4.0</a>'
});
karte.attributionControl.setPrefix('<a href="hinweise.html">Quellen &amp; Datenschutz</a> | Hofnamen: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</a> (ODbL)');

const tk25 = L.tileLayer('tiles/tk25-1959/{z}/{x}/{y}.png', {
  minZoom: 11, maxNativeZoom: 15, maxZoom: 20,
  bounds: [[47.59, 11.49], [47.81, 11.68]],
  attribution: 'Karte 1959: Historische TK25, <a href="https://www.geodaten.bayern.de">Bayerische Vermessungsverwaltung – www.geodaten.bayern.de</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.de">CC BY 4.0</a> (georeferenziert und zugeschnitten)'
});
const altUmgebung = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 20, maxNativeZoom: 19, opacity: 0.45,
  attribution: 'Umgebung: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
const alt = L.layerGroup([altUmgebung, tk25]);
const ansichten = {karte: osm, luft: luftbild, alt: alt};
const knoepfe = {karte: document.getElementById('b-karte'), luft: document.getElementById('b-luft'), alt: document.getElementById('b-alt')};
function setzeGrundkarte(art) {
  if (!ansichten[art]) art = 'luft';
  for (const k in ansichten) {
    if (k !== art) karte.removeLayer(ansichten[k]);
    knoepfe[k].setAttribute('aria-pressed', k === art);
  }
  ansichten[art].addTo(karte);
  karte.getContainer().classList.toggle('luftbild', art === 'luft');
  karte.getContainer().classList.toggle('alt', art === 'alt');
  regler.hidden = art !== 'alt';
  ueberblende();
  try { localStorage.setItem('grundkarte', art); } catch (e) {}
}
// Überblenden Luftbild <-> Karte 1959
const regler = document.getElementById('regler'), rWert = document.getElementById('r-wert');
function ueberblende() {
  const v = rWert.value / 100, aktivAlt = karte.hasLayer(alt);
  tk25.setOpacity(v); altUmgebung.setOpacity(0.45 * v);
  if (aktivAlt && v < 1) { if (!karte.hasLayer(luftbild)) luftbild.addTo(karte).bringToBack(); }
  else if (aktivAlt) karte.removeLayer(luftbild);
}
rWert.addEventListener('input', ueberblende);
const ReglerCtl = L.Control.extend({onAdd: () => regler});
new ReglerCtl({position: 'topright'}).addTo(karte);
L.DomEvent.disableClickPropagation(regler); L.DomEvent.disableScrollPropagation(regler);
let gespeichert = 'luft';
try { gespeichert = localStorage.getItem('grundkarte') || 'luft'; } catch (e) {}
setzeGrundkarte(gespeichert);
for (const k in knoepfe) knoepfe[k].onclick = () => setzeGrundkarte(k);

// Größere Schrift
const bGross = document.getElementById('b-gross');
function setzeGross(an) {
  document.body.classList.toggle('gross', an);
  bGross.setAttribute('aria-pressed', an);
  for (const h of hoefe) h.marker.setRadius(an ? 8 : 6);
  try { localStorage.setItem('gross', an ? '1' : ''); } catch (e) {}
}
bGross.onclick = () => setzeGross(!document.body.classList.contains('gross'));

document.getElementById('b-ort').onclick = () => karte.locate({setView: true, maxZoom: 17});
karte.on('locationerror', () => info('Standort nicht verfügbar.'));

function zeigeLabels() {
  karte.getContainer().classList.toggle('ohne-labels', karte.getZoom() < LABEL_AB_ZOOM);
}
karte.on('zoomend', zeigeLabels); zeigeLabels();

const infoEl = document.getElementById('info');
function info(t) { infoEl.textContent = t; }

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// WGS84 -> UTM Zone 32 (für den Link in den BayernAtlas)
function utm32(lat, lon) {
  const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  const φ = lat * Math.PI / 180, λ = lon * Math.PI / 180, λ0 = 9 * Math.PI / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2), T = Math.tan(φ) ** 2, C = ep2 * Math.cos(φ) ** 2, A = Math.cos(φ) * (λ - λ0);
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * φ - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * φ)
    + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * φ) - (35 * e2 ** 3 / 3072) * Math.sin(6 * φ));
  const E = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
  const Nn = k0 * (M + N * Math.tan(φ) * (A ** 2 / 2 + (5 - T + 9 * C + 4 * C ** 2) * A ** 4 / 24 + (61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6 / 720));
  return [Math.round(E), Math.round(Nn)];
}

function popup(h) {
  const [E, N] = utm32(h.lat, h.lon);
  const ba = `https://atlas.bayern.de/?c=${E},${N}&z=17&crh=true`;
  const osmLink = `https://www.openstreetmap.org/${h.id}`;
  return `<h2>${esc(h.name)}</h2>` +
    (h.adresse ? `<div>${esc(h.adresse)}${h.ort ? ', ' + esc(h.ort) : ''}</div>` : '') +
    (h.altnr ? `<div>Alte Hausnummer: ${esc(h.altnr)}</div>` : '') +
    `<a href="${ba}" target="_blank" rel="noopener">Im BayernAtlas</a> <small>(dort unter „Zeitreise“ auch die Uraufnahme)</small><br>` +
    `<a href="${osmLink}" target="_blank" rel="noopener">In OpenStreetMap</a>`;
}

let hoefe = [];
fetch('data/hoefe.json').then(r => r.json()).then(d => {
  hoefe = d.hoefe;
  for (const h of hoefe) {
    h.such = norm([h.name, h.adresse, h.ort, h.altnr].join(' '));
    h.marker = L.circleMarker([h.lat, h.lon], {radius: 6, color: '#fff', weight: 2, fillColor: '#c8452c', fillOpacity: 1})
      .bindTooltip(esc(h.name), {permanent: true, direction: 'right', offset: [6, 0], className: 'hof-label'})
      .bindPopup(() => popup(h))
      .addTo(karte);
  }
  let gross = false; try { gross = !!localStorage.getItem('gross'); } catch (e) {}
  setzeGross(gross);
  info(`${hoefe.length} Höfe · Stand ${d.stand}`);
}).catch(() => info('Hofdaten konnten nicht geladen werden.'));

// Suche
const q = document.getElementById('q'), liste = document.getElementById('treffer');
let aktiv = -1, aktuelle = [];
function suche() {
  const t = norm(q.value.trim());
  aktiv = -1;
  if (t.length < 2) { liste.innerHTML = ''; aktuelle = []; return; }
  const teile = t.split(/\s+/);
  aktuelle = hoefe.filter(h => teile.every(x => h.such.includes(x)))
    .sort((a, b) => (norm(b.name).startsWith(t) - norm(a.name).startsWith(t)) || a.name.localeCompare(b.name, 'de'))
    .slice(0, 40);
  liste.innerHTML = aktuelle.length
    ? aktuelle.map((h, i) => `<li role="option" data-i="${i}"><b>${esc(h.name)}</b><small>${esc(h.adresse || '')}${h.altnr ? ' · alte Nr. ' + esc(h.altnr) : ''}</small></li>`).join('')
    : '<li>Nichts gefunden</li>';
}
function gehZu(h) {
  liste.innerHTML = ''; q.blur();
  karte.flyTo([h.lat, h.lon], 18, {duration: 0.8});
  karte.once('moveend', () => h.marker.openPopup());
}
q.addEventListener('input', suche);
q.addEventListener('keydown', e => {
  const li = [...liste.querySelectorAll('li[data-i]')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    aktiv = Math.max(0, Math.min(li.length - 1, aktiv + (e.key === 'ArrowDown' ? 1 : -1)));
    li.forEach((x, i) => x.classList.toggle('aktiv', i === aktiv));
  } else if (e.key === 'Enter' && aktuelle.length) {
    gehZu(aktuelle[Math.max(aktiv, 0)]);
  } else if (e.key === 'Escape') { liste.innerHTML = ''; }
});
liste.addEventListener('click', e => {
  const li = e.target.closest('li[data-i]');
  if (li) gehZu(aktuelle[+li.dataset.i]);
});
document.addEventListener('click', e => { if (!e.target.closest('.suche')) liste.innerHTML = ''; });

// App-Funktion (Home-Bildschirm, offline)
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
let installHinweis = null;
const bApp = document.getElementById('b-app');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installHinweis = e; bApp.hidden = false; });
bApp.onclick = async () => { if (!installHinweis) return; installHinweis.prompt(); await installHinweis.userChoice; installHinweis = null; bApp.hidden = true; };
addEventListener('appinstalled', () => { bApp.hidden = true; });
// Teilen + QR-Code
const LINK = 'https://schroppae.github.io/hofnamen-karte/';
const dlg = document.getElementById('teilen'), tStatus = document.getElementById('t-status');
const tShare = document.getElementById('t-share');
if (navigator.share) tShare.hidden = false;
document.getElementById('b-teilen').onclick = () => { tStatus.textContent = ''; dlg.showModal(); };
document.getElementById('t-zu').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
tShare.onclick = async () => {
  try { await navigator.share({title: 'Hofnamen im Isarwinkel', text: 'Karte mit den alten Hofnamen im Isarwinkel', url: LINK}); }
  catch (e) { /* abgebrochen */ }
};
document.getElementById('t-kopieren').onclick = async () => {
  try { await navigator.clipboard.writeText(LINK); tStatus.textContent = 'Link kopiert.'; }
  catch (e) {
    const r = document.createRange(); r.selectNodeContents(document.getElementById('teilen-link'));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    tStatus.textContent = 'Link markiert – jetzt kopieren.';
  }
};
}
