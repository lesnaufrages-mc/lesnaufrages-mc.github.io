/* Compare le site en ligne (lesnaufrages.net) avec la version locale de docs/, page par page,
   à 3 largeurs d'écran (téléphone, tablette, PC), et dit combien de pixels ont changé.
   Idée reprise de « Craft Anything » : construire, comparer pixel par pixel, noter, recommencer.
   À lancer AVANT de fusionner une PR du site, pour voir ce qui bouge vraiment.

   Lancer : node scripts/comparer-pages.cjs            (pages principales)
            node scripts/comparer-pages.cjs /boutique/ /jouer/   (pages au choix)
   Résultat : tmp-comparaison/rapport.html (images en ligne / local / différences en rouge). */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const EN_LIGNE = process.env.SITE || 'https://lesnaufrages.net';
const DOCS = path.join(__dirname, '..', 'docs');
const SORTIE = path.join(__dirname, '..', 'tmp-comparaison');
const LARGEURS = [{ nom: 'telephone', w: 390, h: 844 }, { nom: 'tablette', w: 768, h: 1024 }, { nom: 'pc', w: 1440, h: 900 }];
const PAGES = process.argv.slice(2).length ? process.argv.slice(2)
  : ['/', '/boutique/', '/jouer/', '/strategie/', '/croisade/', '/esport/', '/soutien/', '/guides/'];
const SEUIL_ALERTE = 2; // % de pixels différents au-delà duquel on signale la page

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml' };

// Petit serveur pour docs/ (comme Cloudflare Pages : /dossier/ -> /dossier/index.html).
function serveur() {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      let f = path.normalize(path.join(DOCS, p));
      if (!f.startsWith(DOCS)) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
}

// Compare deux PNG dans le navigateur (canvas) : renvoie le % différent et une image des différences.
async function difference(page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const charge = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
    const [ia, ib] = await Promise.all([charge(a), charge(b)]);
    const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
    const lit = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const da = lit(ia), db = lit(ib);
    const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); const out = x.createImageData(w, h);
    let diff = 0;
    for (let i = 0; i < da.length; i += 4) {
      const ecart = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      if (ecart > 30) { diff++; out.data.set([230, 40, 40, 255], i); }
      else { const g = (da[i] + da[i + 1] + da[i + 2]) / 3; out.data.set([g, g, g, 60], i); }
    }
    x.putImageData(out, 0, 0);
    const blob = await c.convertToBlob({ type: 'image/png' });
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { pct: (100 * diff) / (w * h), png: 'data:image/png;base64,' + btoa(bin), w, h };
  }, [a, b]);
}

async function capture(contexte, url) {
  const p = await contexte.newPage();
  try {
    await p.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  } catch { /* on prend quand même ce qui est affiché */ }
  await p.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}' });
  await p.waitForTimeout(800);
  const png = await p.screenshot({ fullPage: true });
  await p.close();
  return 'data:image/png;base64,' + png.toString('base64');
}

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const s = await serveur();
  const LOCAL = `http://127.0.0.1:${s.address().port}`;
  const nav = await chromium.launch();
  const outil = await (await nav.newContext()).newPage();
  const lignes = [];
  for (const L of LARGEURS) {
    const ctx = await nav.newContext({ viewport: { width: L.w, height: L.h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    for (const pg of PAGES) {
      const [a, b] = [await capture(ctx, EN_LIGNE + pg), await capture(ctx, LOCAL + pg)];
      const d = await difference(outil, a, b);
      const nom = (pg.replace(/\//g, '_') || '_') + '-' + L.nom;
      fs.writeFileSync(path.join(SORTIE, nom + '-diff.png'), Buffer.from(d.png.split(',')[1], 'base64'));
      lignes.push({ pg, largeur: L.nom, pct: d.pct, a, b, diff: d.png });
      console.log(`${d.pct >= SEUIL_ALERTE ? '⚠️ ' : '✓ '} ${pg.padEnd(14)} ${L.nom.padEnd(10)} ${d.pct.toFixed(2)} % de pixels changés`);
    }
    await ctx.close();
  }
  await nav.close(); s.close();
  const html = `<!doctype html><meta charset="utf-8"><title>Comparaison du site</title>
<style>body{font:14px system-ui;background:#0d1b21;color:#f6f0e1;margin:20px}h2{margin-top:40px}
.r{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}img{width:100%;border:1px solid #4f9aa0}.a{color:#d9774b}</style>
<h1>En ligne (${EN_LIGNE}) contre local (docs/)</h1><p>Rouge = pixels différents. Seuil d'alerte : ${SEUIL_ALERTE} %.</p>
${lignes.map((l) => `<h2 class="${l.pct >= SEUIL_ALERTE ? 'a' : ''}">${l.pg} · ${l.largeur} · ${l.pct.toFixed(2)} %</h2>
<div class="r"><div>En ligne<img src="${l.a}"></div><div>Local<img src="${l.b}"></div><div>Différences<img src="${l.diff}"></div></div>`).join('')}`;
  fs.writeFileSync(path.join(SORTIE, 'rapport.html'), html);
  console.log('\nRapport : ' + path.join(SORTIE, 'rapport.html'));
})();
