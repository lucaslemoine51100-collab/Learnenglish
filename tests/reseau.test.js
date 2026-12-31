// Idées en vrac, réseau et hypothèses, au format iPad.
const { preparer, assert } = require('./commun.js');
(async () => {
  const { nav, serveur, ouvrir, photo, erreurs } = await preparer();
  const p = await ouvrir({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await p.fill('#nTitre', 'La Gare du Nord'); await p.tap('#nouveau button');
  const noms = () => p.$$eval('.noeud b', L => L.map(x => x.textContent).sort()), rep = (t, r) => p.locator('.prop', { hasText: t }).locator('.reponses button', { hasText: r }).tap();
  const persos = () => p.evaluate(() => Atelier.persos().map(x => x.nom).sort());
  await p.tap('#ouvrirStruct'); const d = await p.locator('#dlgStruct').boundingBox(); assert.deepStrictEqual([d.x, d.y, d.width, d.height], [0, 0, 1180, 820]); await photo(p, 're-vide');

  // Claude en panne : l'idée est gardée, puis rangée au retour
  await p.evaluate(() => { window.__sourd = true; }); await p.fill('#idee', 'Marie est la sœur de Paul, ou elle a écrit la lettre'); await p.tap('#ranger');
  await p.waitForFunction(() => /gardées/.test(document.getElementById('msgIdees').textContent)); await p.evaluate(() => { window.__sourd = false; }); await p.tap('#dlgStruct [data-ferme]'); await p.tap('#ouvrirStruct');
  await p.waitForSelector('.prop'); assert.strictEqual(await p.locator('.prop').count(), 3); assert.deepStrictEqual(await noms(), []); await photo(p, 're-props');

  // Oui : cartes, lien et fiches. Annuler défait tout.
  await rep('sœur de Paul', 'Oui'); assert.deepStrictEqual(await noms(), ['Marie', 'Paul']); assert.deepStrictEqual(await persos(), ['Marie', 'Paul']);
  await p.tap('#toast button'); assert.deepStrictEqual(await noms(), []); assert.deepStrictEqual(await persos(), []); assert.strictEqual(await p.locator('.prop').count(), 3);
  await rep('sœur de Paul', 'Oui'); assert.strictEqual(await p.locator('#monde line').count(), 1);
  // Peut-être : à part, visible seulement dans l'hypothèse
  await rep('écrit la lettre', 'Peut'); assert.deepStrictEqual(await noms(), ['Marie', 'Paul']); await p.tap('.choixB button:has-text("Ou bien")');
  assert.deepStrictEqual(await noms(), ['La lettre', 'Marie', 'Paul']); assert.strictEqual(await p.locator('.noeud.hypo').count(), 1);
  // Une proposition qui parle de la lettre, acceptée dans l'histoire, l'y crée au besoin ; l'adoption ne fait pas de doublon
  await rep('La fuite', 'Oui'); assert.strictEqual((await noms()).filter(x => x === 'La lettre').length, 1); await photo(p, 're-hypo'); await p.tap('.ligneH button:has-text("Adopter")'); assert.deepStrictEqual(await noms(), ['La fuite', 'La lettre', 'Marie', 'Paul']); assert.strictEqual(await p.locator('.noeud.hypo').count(), 0); assert.strictEqual(await p.locator('#monde line').count(), 4);

  // Suggestion contradictoire en hypothèse : l'histoire garde l'ancien lien
  await p.tap('#relier'); await p.waitForSelector('.prop'); assert.match(await p.locator('.prop').textContent(), /Remplace : Marie → Paul : est la sœur de/); await rep('plus sa sœur', 'Peut');
  assert.ok((await p.$$eval('.etq', L => L.map(x => x.textContent))).includes('est la sœur de')); await p.tap('.choixB button:has-text("plus sa sœur")');
  const e = await p.$$eval('.etq', L => L.map(x => x.textContent)); assert.ok(!e.includes('est la sœur de') && e.includes('se fait passer pour la sœur de'));
  await p.tap('#comparer'); await p.tap('#avisHypo'); await p.waitForFunction(() => /Un mensonge/.test(document.getElementById('compare').textContent)); await photo(p, 're-compare');
  await p.tap('#compare button:has-text("Mettre de côté")'); assert.ok(!await p.isVisible('#branches .choixB')); assert.ok(await p.isVisible('#decote'));

  // Une carte : la déplacer, l'ouvrir, en faire une scène, ajouter un lien
  const c = p.locator('.noeud', { hasText: 'La fuite' }), b = await c.boundingBox(); await p.mouse.move(b.x + 40, b.y + 20); await p.mouse.down(); await p.mouse.move(b.x + 90, b.y + 60, { steps: 4 }); await p.mouse.up();
  const b2 = await c.boundingBox(); assert.ok(Math.abs(b2.x - b.x - 50) < 3 && Math.abs(b2.y - b.y - 40) < 3); assert.ok(!await p.isVisible('#detailN'));
  await c.tap(); await photo(p, 're-carte'); await p.tap('#detailN button:has-text("En faire une scène")'); assert.strictEqual(await p.evaluate(() => Atelier.M.tout('scene')[0].resume), 'La fuite : Paul prend le train');
  await p.selectOption('.ajoutL select', { label: 'Marie' }); await p.fill('.ajoutL input', 'surprend'); await p.tap('.ajoutL button'); assert.strictEqual(await p.locator('#monde line').count(), 5);
  await p.tap('#detailN .haut button');

  // Un personnage créé dans l'onglet Personnages arrive tout seul ; changer d'onglet pendant une demande ne casse rien
  await p.evaluate(() => Atelier.M.mettre('Pzz', { kind: 'perso', livre: Atelier.livre, cree: Date.now(), nom: 'Hugo' })); await p.tap('#relier'); await p.tap('#etages [data-e=fils]'); await p.waitForTimeout(100); await p.tap('#etages [data-e=idees]');
  assert.ok((await noms()).includes('Hugo'));
  // Conversation collée : triée d'abord, chaque idée garde son auteur
  await p.fill('#idee', 'Moi : Hugo est gardien de phare. Claude : et si le phare était éteint ? '.repeat(30)); await p.tap('#ranger'); await p.waitForFunction(() => /2 idées|Mes idées \(4\)/.test(document.getElementById('mesIdees').textContent) && window.__demandes.at(-1).includes('<idees>'));
  assert.match(await p.textContent('#mesIdees'), /De Claude\. /); assert.match(await p.evaluate(() => window.__demandes.at(-1)), /\[0\] Hugo est gardien de phare\n\[1\] Et si/); await p.waitForTimeout(100);
  // Idée déposée de l'extérieur, page ouverte sur le texte : on prévient, puis on range
  await p.tap('#dlgStruct [data-ferme]'); await p.evaluate(() => window.__distant('Dvoix1', { kind: 'idee', texte: 'Le train déraille', source: 'voix' })); assert.match(await p.textContent('#toast'), /1 idée arrivée/); await p.tap('#toast button');
  await p.waitForFunction(() => window.__demandes.at(-1).includes('Le train déraille')); assert.ok(await p.isVisible('#idees')); await p.waitForTimeout(100);
  // Beaucoup de cartes : aucune ne se chevauche
  await p.evaluate(() => { const A = Atelier; for (let i = 0; i < 40; i++) A.M.mettre('Xt' + i, { kind: 'noeud', livre: A.livre, cree: i, type: ['lieu', 'objet', 'evenement', 'fil'][i % 4], nom: 'Carte ' + i, note: '', branche: null, ref: null }); for (let i = 1; i < 40; i++) A.M.mettre('Yt' + i, { kind: 'lien', livre: A.livre, cree: i, de: 'Xt' + i, vers: 'Xt' + (i >> 2), texte: 'mène à', branche: null }); });
  await p.tap('#etages [data-e=fils]'); await p.tap('#etages [data-e=idees]'); await p.waitForTimeout(100);
  assert.strictEqual(await p.$$eval('.noeud', L => { const R = L.map(x => x.getBoundingClientRect()); let n = 0; R.forEach((a, i) => R.slice(i + 1).forEach(b => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) n++; })); return n; }), 0); await photo(p, 're-grand');
  await p.setViewportSize({ width: 820, height: 1180 }); await p.waitForTimeout(100); await photo(p, 're-portrait'); await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(100); await photo(p, 're-tel');
  assert.ok(await p.evaluate(() => { const d = document.getElementById('dlgStruct'); return d.scrollWidth <= d.clientWidth + 1; }));
  assert.deepStrictEqual(erreurs, []);
  await nav.close(); serveur.close(); console.log('reseau : ok');
})().catch(e => { console.error(e); process.exit(1); });
