/* Foto della località da Wikipedia e Wikimedia Commons, licenze libere.
   Strategia tutto-o-niente per località: se non si trova niente, la fascia
   non appare (niente riquadri vuoti né immagini generiche). Attribuzione
   obbligatoria in ogni didascalia. */

async function wpImage(lang, title) {
  const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
            `&prop=info|pageimages|imageinfo&inprop=url&piprop=original&titles=${encodeURIComponent(title)}`;
  const r = await fetch(u);
  if (!r.ok) return null;
  const j = await r.json();
  const pages = j.query && j.query.pages ? Object.values(j.query.pages) : [];
  for (const p of pages) {
    const src = p.original && p.original.source;
    if (src) return { src, page: p.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}` };
  }
  return null;
}

async function wpSearch(lang, q) {
  const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
            `&list=search&srlimit=1&srsearch=${encodeURIComponent(q)}`;
  const r = await fetch(u);
  if (!r.ok) return null;
  const j = await r.json();
  const hit = j.query && j.query.search && j.query.search[0];
  return hit ? hit.title : null;
}

async function commons(q, limit = 4) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*` +
            `&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=${limit}` +
            `&prop=imageinfo&iiprop=url|extmetadata|user&iiurlwidth=560`;
  const r = await fetch(u);
  if (!r.ok) return [];
  const j = await r.json();
  const pages = j.query && j.query.pages ? Object.values(j.query.pages) : [];
  const out = [];
  for (const p of pages) {
    const info = p.imageinfo && p.imageinfo[0];
    if (!info || !info.thumburl) continue;
    const md = info.extmetadata || {};
    const artist = (md.Artist && strip(md.Artist.value)) || info.user || "sconosciuto";
    const lic = (md.LicenseShortName && strip(md.LicenseShortName.value)) || "licenza libera";
    out.push({
      src: info.thumburl,
      credit: `${artist} · ${lic}`,
      page: info.descriptionurl || "https://commons.wikimedia.org/"
    });
  }
  return out;
}

function strip(html) {
  const d = document.createElement("div");
  d.innerHTML = html || "";
  return (d.textContent || "").trim().slice(0, 60);
}

const cache = new Map();

export async function fetchPhotos(loc) {
  if (!loc) return [];
  const key = loc.lat.toFixed(3) + "," + loc.lon.toFixed(3);
  if (cache.has(key)) return cache.get(key);

  const found = [];
  try {
    const tIt = await wpSearch("it", loc.name);
    if (tIt) {
      const im = await wpImage("it", tIt);
      if (im) found.push({ src: im.src, credit: "Wikipedia (CC BY-SA)", page: im.page });
    }
    if (!found.length && /\S/.test(loc.name)) {
      const tEn = await wpSearch("en", loc.name + " " + (loc.country || ""));
      if (tEn) {
        const im = await wpImage("en", tEn);
        if (im) found.push({ src: im.src, credit: "Wikipedia (CC BY-SA)", page: im.page });
      }
    }
    const kw = `${loc.name} ${loc.admin1 || ""} coast`.trim();
    const cs = await commons(kw, 4);
    for (const c of cs) {
      if (found.length >= 4) break;
      found.push(c);
    }
  } catch (e) { /* niente foto: fascia assente, nessun errore in vista */ }

  cache.set(key, found);
  return found;
}