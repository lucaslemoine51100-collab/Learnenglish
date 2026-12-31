// Essai de la page dans un navigateur, avec un faux Claude.
// Usage : node tests/page.test.js [dossier pour les captures]
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const RACINE = path.join(__dirname, '../atelier'), SORTIE = process.argv[2];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.txt': 'text/plain; charset=utf-8' };
const LONG = ' Personne ne regardait les vitres, ni les pigeons, ni la grosse horloge arrêtée depuis mardi.';
const vis = s => s.replace(/\u00A0/g, '~').replace(/\u202F/g, '^');

function faux() {
  const base = JSON.parse(localStorage.getItem('fauxdb') || '{}'); let cb;
  const snap = ch => ({ metadata: { fromCache: false }, docChanges: () => ch.map(([id, type = 'modified']) => ({ type, doc: { id, exists: true, data: () => base[id] } })) });
  window.__base = base; window.__fichiers = []; window.__demandes = []; window.__panne = false;
  window.__distant = (id, d) => { base[id] = d; cb(snap([[id]])); };
  const col = { doc: id => ({ async set(d) { await new Promise(r => setTimeout(r, 30)); if (window.__panne) throw { code: 'unavailable' }; base[id] = structuredClone(d); localStorage.setItem('fauxdb', JSON.stringify(base)); cb(snap([[id]])); } }),
    onSnapshot(f) { cb = f; setTimeout(() => f(snap(Object.keys(base).map(k => [k, 'added']))), 50); } };
  const sample = async (p, o) => { window.__demandes.push(p); const t = 'Phrases et rythme\n- Phrases courtes : « Il pleuvait. »'; o.onText({ text: t.slice(0, 20), delta: '' }); return { text: t, truncated: false }; };
  sample.json = async p => { window.__demandes.push(p);
    if (p.includes('trois façons')) return ['Il pleuvait à verse.', 'La pluie tombait.', '<b>Pluie</b>'];
    if (p.includes('8 remplacements')) return [{ mot: 'immense', nuance: 'plus fort' }];
    return [{ type: 'repetition', extrait: 'Il pleuvait encore', remarque: 'Tu répètes la pluie.', proposition: "L'averse durait" }, { type: 'tic', extrait: 'introuvable', remarque: 'x' }]; };
  const caps = { db: { collection: () => col }, user: { id: async () => 'u1' }, sample, downloads: { async save(r) { const b = new Uint8Array(await r.data.arrayBuffer()); window.__fichiers.push([r.filename, Array.from(b)]); return { status: 'saved' }; } } };
  window.claude = { use: async n => caps[n] || null };
}

(async () => {
  const serveur = http.createServer((q, r) => { const f = path.join(RACINE, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || '' }); r.end(d); }); }).listen(0);
  const url = `http://localhost:${serveur.address().port}/`;
  const nav = await chromium.launch();
  const erreurs = [];
  async function ouvrir(opt) {
    const cx = await nav.newContext(opt); const p = await cx.newPage(); p.setDefaultTimeout(6000);
    p.on('pageerror', e => erreurs.push(e.message)); await p.addInitScript(faux);
    const jz = process.env.JSZIP && fs.readFileSync(process.env.JSZIP);
    if (jz) await p.route('**/jszip.min.js', r => r.fulfill({ body: jz, contentType: 'text/javascript' }));
    if (process.env.JSZIP) await p.route('https://fonts.*/**', r => r.abort());
    await p.goto(url); return p;
  }
  const photo = (p, n) => SORTIE && p.screenshot({ path: path.join(SORTIE, n + '.png') });
  const paras = p => p.$$eval('#ed p', L => L.map(x => x.textContent)).then(L => L.map(vis));
  const base = p => p.evaluate(() => window.__base);

  /* ordinateur */
  const p = await ouvrir({ viewport: { width: 1360, height: 850 } });
  await photo(p, 'accueil');
  await p.fill('#nTitre', 'La Gare du Nord'); await p.fill('#nAuteur', 'Camille Test'); await p.click('#nouveau button');
  await p.keyboard.type('Il pleuvait encore. Le grand hall était vide.' + LONG); await p.keyboard.press('Enter');
  await p.keyboard.type('- Tu viens?'); await p.keyboard.press('Enter');
  await p.keyboard.type("J'arrive, dit-elle..."); await p.keyboard.press('Enter'); await p.keyboard.press('Enter');
  await p.keyboard.type('Il lut "Le Monde" et partit.');
  assert.deepStrictEqual(await paras(p), ['Il pleuvait encore. Le grand hall était vide.' + LONG, '—~Tu viens^?', '—~J’arrive, dit-elle…', 'Il lut «~Le Monde~» et partit.']);
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+y');
  assert.strictEqual((await paras(p))[3], 'Il lut «~Le Monde~» et partit.', 'annuler puis rétablir');
  await p.keyboard.press('Enter'); await p.keyboard.type('- '); await p.keyboard.press('Backspace');
  assert.strictEqual((await paras(p))[4], '', 'effacer le tiret'); await p.keyboard.press('Backspace');
  assert.strictEqual((await paras(p)).length, 4);

  // Collage venant de Word
  await p.keyboard.press('Enter');
  await p.evaluate(() => { const d = new DataTransfer(); d.setData('text/html', '<html><head><style>p{}</style></head><body><p class=MsoNormal>- Vous <i>partez</i> ?</p>\n<p>&nbsp;</p><p>Oui, dit "Paul".</p></body></html>'); d.setData('text/plain', 'x'); document.getElementById('ed').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  assert.deepStrictEqual((await paras(p)).slice(4), ['—~Vous partez^?', 'Oui, dit «~Paul~».']);
  assert.ok((await p.innerHTML('#ed')).includes('<i>partez</i>'));

  // Synonymes : dictionnaire puis Claude
  const mot = async (page, m) => { const r = await page.evaluate(m => { for (const x of document.querySelectorAll('#ed p')) { const i = x.textContent.indexOf(m); if (i >= 0) { const w = document.createTreeWalker(x, 4).nextNode(), g = document.createRange(); g.setStart(w, i); g.setEnd(w, i + m.length); const b = g.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; } } }, m); return r; };
  await p.mouse.click(...await mot(p, 'grand')); await p.click('#puce button');
  await p.waitForSelector('#bulle .mots button'); await photo(p, 'synonymes');
  await p.click('#bulle .plein'); await p.click('#bulle .mots button:has-text("immense")');
  assert.ok((await paras(p))[0].includes('Le immense hall'));
  await p.click('#toast button'); assert.ok((await paras(p))[0].includes('Le grand hall'), 'annuler le remplacement');

  // Ranger les côtés, texte seul
  await photo(p, 'large'); await p.click('#bChap'); assert.ok(!await p.isVisible('#v-chapitres')); await p.click('#bSeul'); await photo(p, 'seul');
  assert.ok(!await p.isVisible('#barre')); await p.keyboard.press('Escape'); assert.ok(await p.isVisible('#barre')); await p.click('#bChap');

  // Relecture
  await p.click('#onglets [data-v=relire]');
  await p.click('#relire'); await p.waitForSelector('.rem'); assert.strictEqual(await p.locator('.rem').count(), 1, 'remarque inventée écartée');
  await photo(p, 'ordinateur'); await p.click('.rem button:has-text("Remplacer")');
  assert.ok((await paras(p))[0].startsWith('L’averse durait.'));

  // Style : trop court, puis texte collé
  await p.click('#onglets [data-v=style]'); await p.click('#analyser'); assert.match(await p.textContent('#msgStyle'), /1 500 signes/);
  await p.selectOption('#srcStyle', 'colle'); await p.fill('#colle', 'Il pleuvait. '.repeat(150)); await p.click('#analyser');
  await p.waitForFunction(() => document.getElementById('fiche').value.includes('courtes')); await photo(p, 'style');
  await p.click('#onglets [data-v=relire]'); await p.click('#relire'); await p.waitForFunction(() => window.__demandes.at(-1).includes('Phrases courtes'));

  // Personnage, chapitres, corbeille
  await p.click('#onglets [data-v=persos]'); await p.click('#ajoutP'); await p.fill('#p-nom', 'Paul'); await p.fill('#p-role', 'Frère');
  await p.click('.perso'); assert.match(await p.textContent('#ficheP'), /Présent dans : Chapitre 1/); await photo(p, 'personnages');
  await p.click('#ajoutCh'); await p.keyboard.type('Deuxième chapitre.'); await p.waitForTimeout(450);
  await p.click('#listeCh li:nth-child(2) [title=Monter]'); assert.match(await p.textContent('#listeCh li:first-child'), /Chapitre 2/);
  await p.click('#listeCh li:first-child [title="Mettre à la corbeille"]'); assert.strictEqual(await p.locator('#listeCh li').count(), 1);
  await p.click('#toast button'); assert.strictEqual(await p.locator('#listeCh li').count(), 2);

  // Exports
  for (const t of ['xRoman', 'xManus']) {
    await p.click('#exporter'); await p.check('#' + t); if (t === 'xRoman') await photo(p, 'export');
    await p.click('#lancerExport'); await p.waitForFunction(() => document.getElementById('msgExport').textContent === 'Fichier créé.'); await p.click('#dlgExport [data-ferme]');
  }
  const F = await p.evaluate(() => window.__fichiers); assert.strictEqual(F.length, 2);
  if (SORTIE) for (const [n, b] of F) fs.writeFileSync(path.join(SORTIE, n), Buffer.from(b));
  // Réimporter le fichier exporté
  await p.setInputFiles('#fichier', { name: 'a.docx', mimeType: 'application/octet-stream', buffer: Buffer.from(F[0][1]) });
  await p.waitForFunction(() => document.querySelectorAll('#listeCh li').length === 5 || document.querySelectorAll('#listeCh li').length === 4);

  // Enregistrement, panne, rechargement, conflit
  await p.waitForFunction(() => document.getElementById('etat').textContent === 'Enregistré', null, { timeout: 8000 });
  await p.evaluate(() => window.__panne = true); await p.click('#ed'); await p.keyboard.press('Control+End'); await p.keyboard.type(' Hors ligne.');
  await p.waitForFunction(() => document.getElementById('etat').textContent.startsWith('Hors ligne')); await p.reload();
  await p.waitForFunction(() => document.getElementById('etat').textContent === 'Enregistré', null, { timeout: 8000 });
  assert.ok(JSON.stringify(await base(p)).includes('Hors ligne.'), 'texte retrouvé après une panne');
  await p.click('#ed'); await p.keyboard.type('X'); await p.waitForTimeout(500);
  const n0 = await p.locator('#listeCh li').count();
  await p.evaluate(() => { const id = JSON.parse(localStorage.getItem('ui-atelier')).chap; window.__distant(id, { ...window.__base[id], paras: ['Version du téléphone'], rev: 'autre' }); });
  assert.strictEqual(await p.locator('#listeCh li').count(), n0 + 1, 'les deux versions sont gardées');

  /* téléphone */
  const t = await ouvrir({ ...devices['iPhone 13'], defaultBrowserType: undefined });
  await t.fill('#nTitre', 'Nouvelles'); await t.tap('#nouveau button');
  await t.keyboard.type('- Il fait beau, dit Paul.'); await t.keyboard.press('Enter'); await t.keyboard.press('Enter');
  await t.keyboard.type('Elle marchait vite. '.repeat(12)); await photo(t, 'tel-ecrire');
  await t.touchscreen.tap(...await mot(t, 'marchait')); await t.tap('#puce button'); await t.waitForSelector('#bulle .mots button'); await photo(t, 'tel-synonymes');
  await t.tap('#bulle header button');
  await t.tap('#bChap'); await photo(t, 'tel-chapitres'); await t.tap('[data-range=gauche]'); assert.ok(!await t.isVisible('#v-chapitres'));
  await t.tap('#bOutils');
  for (const v of ['relire', 'persos', 'style']) {
    await t.tap(`#onglets2 [data-v=${v}]`); await photo(t, 'tel-' + v);
    assert.ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'débordement ' + v);
  }
  await t.tap('[data-range=droite]'); assert.ok(!await t.isVisible('#panneau'));
  await t.setViewportSize({ width: 820, height: 1100 }); await photo(t, 'tablette'); await t.setViewportSize({ width: 1180, height: 800 }); await photo(t, 'tablette-large');
  assert.ok(await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepStrictEqual(erreurs, []);
  await nav.close(); serveur.close(); console.log('page : ok');
})().catch(e => { console.error(e); process.exit(1); });
