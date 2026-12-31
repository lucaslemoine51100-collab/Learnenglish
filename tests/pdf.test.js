// Import PDF : le texte retrouvé doit être le texte de départ, pour trois mises en page très différentes.
const { preparer, assert, fs, path } = require('./commun.js');
const { execFileSync } = require('child_process'), os = require('os');
(async () => {
  const { nav, serveur, ouvrir, photo, erreurs } = await preparer();
  const M = 'soudain lentement personne quelqu’un regardait longtemps derrière fenêtre horloge arrêtée mardi silence lumière escalier mémoire extraordinaire invraisemblablement couloir répondre maintenant toujours encore jamais voyageur'.split(' ');
  let g = 7; const r = n => (g = (g * 16807) % 2147483647) % n, phrase = () => { const L = Array.from({ length: 6 + r(16) }, () => M[r(M.length)]); return L.join(' ').replace(/^./, c => c.toUpperCase()) + ['.', '.', '…', '\u202F!'][r(4)]; };
  const para = () => r(3) === 0 ? '—\u00A0' + phrase() : Array.from({ length: 1 + r(6) }, phrase).join(' ');
  const livre = [1, 2, 3, 4].map(c => { const P = Array.from({ length: 24 }, para); P[3] = 'Il disait peut-être vrai. <i>Une lettre ancienne</i> traînait là. Viendra-t-il\u202F? ' + P[3].replace(/^—\u00A0/, ''); P[10] = '* * *'; return { titre: `Chapitre ${c}`, paras: P }; });
  const p = await ouvrir({ viewport: { width: 1180, height: 820 } }); await p.fill('#nTitre', 'Essai'); await p.click('#nouveau button');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-')), F = {};
  // 1 et 2 : nos propres exports, passés en PDF par LibreOffice
  for (const [type, o] of [['roman', { format: 'a5' }], ['manuscrit', { interligne: 1.5 }]]) {
    const b = await p.evaluate(async ([ch, o]) => { await new Promise((ok, non) => document.head.append(Object.assign(document.createElement('script'), { src: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', onload: ok, onerror: non }))); const f = await Docx.creer({ titre: 'La Gare du Nord', auteur: 'Essai', contact: '', chapitres: ch }, o, JSZip); return [...new Uint8Array(await (f instanceof Blob ? f.arrayBuffer() : f))]; }, [livre, { type, ...o }]);
    fs.writeFileSync(path.join(tmp, type + '.docx'), Buffer.from(b));
  }
  execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', tmp, path.join(tmp, 'roman.docx'), path.join(tmp, 'manuscrit.docx')], { stdio: 'ignore', timeout: 90000 });
  F.roman = path.join(tmp, 'roman.pdf'); F.manuscrit = path.join(tmp, 'manuscrit.pdf');
  // 3 : page web avec césures, en-tête courant, numéros, paragraphes espacés, non justifié
  const q = await nav.newPage();
  await q.setContent(`<html lang="fr"><style>body{font:12pt/1.4 "Liberation Serif"}h1{break-before:page;font-size:20pt}p{margin:0 0 9pt;white-space:nowrap}p.s{text-align:center}</style>${livre.map(c => `<h1>${c.titre}</h1>${c.paras.map(x => x === '* * *' ? '<p class=s>* * *</p>' : `<p>${x}</p>`).join('')}`).join('')}`);
  await q.evaluate(() => {      // coupe les lignes comme un traitement de texte, avec un vrai trait d'union en fin de ligne
    const c = document.createElement('canvas').getContext('2d'); c.font = '16px "Liberation Serif"'; const W = 430, w = t => c.measureText(t.replace(/<.*?>/g, '')).width;
    for (const p of document.querySelectorAll('p:not(.s)')) { const L = ['']; for (const m of p.innerHTML.replaceAll('&nbsp;', '\u00A0').split(' ')) { const a = L.at(-1) ? L.at(-1) + ' ' : ''; if (w(a + m) <= W) { L[L.length - 1] = a + m; continue; } if (/^\p{L}{9,}$/u.test(m) && w(a + m.slice(0, 4) + '-') <= W) { L[L.length - 1] = a + m.slice(0, 4) + '-'; L.push(m.slice(4)); } else L.push(m); } p.innerHTML = L.join('<br>'); }
  });
  F.web = path.join(tmp, 'web.pdf'); await q.pdf({ path: F.web, format: 'A5', margin: { top: '22mm', bottom: '22mm', left: '16mm', right: '16mm' }, displayHeaderFooter: true, headerTemplate: '<div style="font-size:9px;margin:auto">La Gare du Nord</div>', footerTemplate: '<div style="font-size:9px;margin:auto"><span class=pageNumber></span></div>' });
  for (const k in F) {
    const avant = await p.evaluate(() => Atelier.chapitres().length); await p.setInputFiles('#fichier', F[k]);
    await p.waitForFunction(n => Atelier.chapitres().length > n || /Impossible/.test(document.getElementById('toast').textContent), avant, { timeout: 30000 });
    const L = await p.evaluate(n => Atelier.chapitres().slice(n).map(c => ({ titre: c.titre, paras: c.paras })), avant), plat = x => x.replace(/[\u00A0\u202F]/g, ' ');
    const attendu = livre.map(c => c.paras.map(plat)), lu = L.map(c => c.paras.map(plat)); let ok = 0, n = 0; const rate = [];
    attendu.forEach((P, i) => P.forEach(x => { n++; if (lu[i]?.includes(x)) ok++; else rate.push(x.slice(0, 90)); }));
    console.log(k, L.map(c => `${c.titre} (${c.paras.length})`).join(', '), `${ok}/${n}`); if (ok < n) console.log(rate.slice(0, 4), lu.flat().filter(x => !attendu.flat().includes(x)).slice(0, 4).map(x => x.slice(0, 160)));
    assert.deepStrictEqual(L.map(c => c.titre), livre.map(c => c.titre)); assert.ok(ok / n > .97, k);
  }
  await photo(p, 'pdf');
  // Pages en images, et faux PDF
  await q.setContent('<svg width=300 height=300><rect width=300 height=300 /></svg>'); const im = path.join(tmp, 'image.pdf'); await q.pdf({ path: im }); await p.setInputFiles('#fichier', im); await p.waitForFunction(() => /images de pages/.test(document.getElementById('toast').textContent));
  await p.setInputFiles('#fichier', { name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('bonjour') }); await p.waitForFunction(() => /Impossible de lire ce PDF/.test(document.getElementById('toast').textContent));
  fs.rmSync(tmp, { recursive: true }); assert.deepStrictEqual(erreurs, []);
  await nav.close(); serveur.close(); console.log('pdf : ok');
})().catch(e => { console.error(e); process.exit(1); });
