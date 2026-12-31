// Atelier de structure, au format iPad.
const { preparer, assert } = require('./commun.js');
(async () => {
  const { nav, serveur, ouvrir, photo, base, erreurs } = await preparer();
  const p = await ouvrir({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await p.fill('#nTitre', 'La Gare du Nord'); await p.tap('#nouveau button');
  await p.evaluate(() => {
    const A = Atelier, t = s => (s + ' ').repeat(14).trim();
    A.modifier(A.chap, { paras: [t('Paul cache la lettre sous la lampe du salon.'), '* * *', t('Marie rentre et demande où est passé le courrier.')] });
    A.nouveauChapitre({ paras: [t('Le train part sans eux dans le matin gris.'), '* * *', t('Paul avoue tout et rend la lettre.')] });
    A.ouvrirChapitre(A.chap);
  });
  await p.tap('#ouvrirStruct'); await p.tap('#etages [data-e=coeur]'); await p.fill('#h-heros', 'Paul'); await p.fill('#h-veut', 'Garder la lettre secrète'); await photo(p, 'st-coeur');
  await p.tap('#etage .ia'); await p.waitForSelector('#avisClaude:visible'); assert.match(await p.textContent('#avisClaude'), /Pourquoi Paul/); await p.tap('#avisClaude .haut button');

  await p.tap('#etages [data-e=scenes]'); assert.strictEqual(await p.locator('.sc-l').count(), 4);
  await p.tap('#lireScenes'); await p.waitForFunction(() => /lues/.test(document.getElementById('msgStruct').textContent));
  assert.match(await p.textContent('.sc-l:nth-of-type(1)'), /Paul cache une lettre/); assert.strictEqual(await p.locator('.alerte:visible').first().textContent(), 'rien ne change');
  await p.locator('.sc-l summary').first().tap(); await photo(p, 'st-scenes');

  // Charpente : glisser une scène sur une étape, elle y reste même en changeant de modèle et en revenant
  await p.tap('#etages [data-e=charpente]'); assert.strictEqual(await p.locator('.reste .jeton').count(), 4);
  const g = await p.locator('.reste .poignee').first().boundingBox(), c = await p.locator('.temps').nth(1).locator('.depot').boundingBox();
  await p.mouse.move(g.x + 8, g.y + 20); await p.mouse.down(); await p.mouse.move(c.x + 60, c.y + 40, { steps: 5 }); await p.waitForTimeout(100); await p.mouse.up();
  assert.strictEqual(await p.locator('.temps').nth(1).locator('.jeton').count(), 1);
  await p.locator('.reste .poignee').first().focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  assert.strictEqual(await p.locator('.temps').nth(2).locator('.jeton').count(), 1); await photo(p, 'st-charpente');
  await p.selectOption('#modele', 'vogler'); assert.strictEqual(await p.locator('.temps').count(), 13); assert.strictEqual(await p.locator('.reste .jeton').count(), 4);
  await p.selectOption('#modele', 'actes'); assert.strictEqual(await p.locator('.reste .jeton').count(), 2);

  // Fils
  await p.tap('#etages [data-e=fils]'); await p.fill('#nomFil', 'Paul et Marie'); await p.tap('#etage form .plein');
  const cell = (i, j) => p.locator('.fils tbody tr').nth(i).locator('.c button').nth(j);
  await cell(0, 1).tap(); await cell(0, 2).tap(); await cell(0, 2).tap();
  assert.match(await p.textContent('.fils tbody'), /en suspens depuis 1 scène/);
  await p.tap('#chercherFils'); await p.waitForSelector('#etage .note-l'); await p.tap('#etage .note-l .plein');
  assert.match(await p.textContent('.fils tbody tr:nth-child(2)'), /La lettre.*résolu/s); await photo(p, 'st-fils');
  await p.tap('#avis'); await p.waitForFunction(() => /rien ne bouge/.test(document.getElementById('avisClaude').textContent)); await photo(p, 'st-avis');
  // Rythme : une colonne par scène, la tension se change au doigt
  await p.tap('#etages [data-e=rythme]'); assert.strictEqual(await p.locator('.zone').count(), 4); assert.strictEqual(await p.locator('.pointT').count(), 4);
  await p.locator('.zone').nth(1).tap(); await p.tap('.detailR button:has-text("5")'); assert.match(await p.locator('.zone').nth(1).getAttribute('aria-label'), /tension 5 sur 5/);
  await photo(p, 'st-rythme'); await p.tap('#etages [data-e=fils]'); await p.tap('#dlgStruct [data-ferme]');

  // Une scène déplacée garde ses informations
  await p.tap('#ouvrirPlan'); await p.locator('.poignee').first().focus(); await p.keyboard.press('ArrowRight'); await p.tap('#dlgPlan [data-ferme]');
  await p.tap('#ouvrirStruct'); assert.match(await p.textContent('.fils tbody tr:nth-child(2)'), /résolu/);
  assert.deepStrictEqual(await p.$$eval('.fils tbody tr:nth-child(2) .c', L => L.map(x => x.dataset.r || '')), ['', 'pose', '', 'resout']);
  await p.setViewportSize({ width: 820, height: 1180 }); await photo(p, 'st-portrait'); await p.setViewportSize({ width: 390, height: 780 });
  for (const e of ['coeur', 'charpente', 'scenes', 'fils', 'rythme']) { await p.tap(`#etages [data-e=${e}]`); assert.ok(await p.evaluate(() => { const d = document.getElementById('dlgStruct'); return d.scrollWidth <= d.clientWidth + 1; }), 'débordement ' + e); }
  await photo(p, 'st-tel');
  assert.deepStrictEqual(erreurs, []);
  await nav.close(); serveur.close(); console.log('structure : ok');
})().catch(e => { console.error(e); process.exit(1); });
