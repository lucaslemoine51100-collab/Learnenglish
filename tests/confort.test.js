// Dictée, ligne fixe, focus, notes, reprise, affichage, aperçu et plan, au format iPad.
const { preparer, assert } = require('./commun.js');
(async () => {
  const { nav, serveur, ouvrir, photo, paras, base, erreurs } = await preparer();
  const p = await ouvrir({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await p.fill('#nTitre', 'La Gare du Nord'); await p.tap('#nouveau button');
  await p.keyboard.type('Le train avait du retard, et Paul comptait les pigeons sous la verrière. '.repeat(3)); await p.keyboard.press('Enter');
  await p.keyboard.type('Il attendait');

  // Dictée au micro, placée au curseur
  await p.tap('#dicter');
  await p.evaluate(() => { const m = window.__micro; m.partial({ text: 'sa soeur' }); m.final({ text: 'sa sœur depuis midi.' }); m.final({ text: ' Nouvelle réplique. tu es là point d\'interrogation' }); });
  await photo(p, 'ipad-dictee'); await p.tap('#insererDictee');
  assert.deepStrictEqual((await paras(p)).slice(1), ['Il attendait sa sœur depuis midi.', '—~Tu es là^?']);
  await p.fill('#texteDicte', 'il pleut'); await p.tap('#formeIA'); await p.waitForSelector('#avantIA:visible');
  await p.tap('#avantIA'); assert.strictEqual(await p.inputValue('#texteDicte'), 'il pleut'); await p.fill('#texteDicte', ''); await p.tap('#fermerDictee');

  // Ligne fixe : avec un texte long, la ligne reste à la même hauteur
  await p.tap('#ed p:last-child'); await p.keyboard.press('End');
  for (let i = 0; i < 14; i++) { await p.keyboard.press('Enter'); if (i === 0) await p.keyboard.press('Enter'); await p.keyboard.type(`Paragraphe numéro ${i}, écrit pour remplir la page de haut en bas sans rien dire. `.repeat(2)); }
  const y = () => p.evaluate(() => getSelection().getRangeAt(0).getClientRects()[0].top);
  const y1 = await y(); await p.keyboard.press('Enter'); await p.keyboard.type('Suite.'); const y2 = await y();
  assert.ok(Math.abs(y1 - y2) < 6 && y1 > 250 && y1 < 480, `ligne fixe ${y1} ${y2}`);

  // Note au clavier, elle suit son paragraphe
  await p.keyboard.press('Control+j'); await p.keyboard.type('Vérifier l’heure du train'); await p.keyboard.press('Enter');
  assert.strictEqual(await p.locator('#marge button').count(), 1); await p.keyboard.type(' Encore.');
  assert.ok((await paras(p)).at(-1).endsWith('Suite. Encore.'), 'retour dans la phrase');
  await p.waitForTimeout(500);
  await p.evaluate(() => { Editeur.choisir({ p: 0, o: 0 }); }); await p.keyboard.type('Tout début.'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  const note = () => base(p).then(b => Object.values(b).find(d => d.kind === 'note'));
  await p.waitForTimeout(1500); const n = await note(), P = await paras(p);
  assert.strictEqual(n.p, P.length - 1, 'la note suit son paragraphe');

  // Affichage
  await p.tap('#affichage'); await p.selectOption('#aFond', 'sepia'); await p.check('#aFocus'); await photo(p, 'ipad-affichage'); await p.tap('#dlgAff [data-ferme]');
  await p.tap('#onglets [data-v=notes]'); await p.tap('#listeN button:has-text("Voir")'); await p.waitForTimeout(350);
  assert.ok(await p.isVisible('#ed.focus')); await photo(p, 'ipad-focus');
  await p.tap('#affichage'); await p.selectOption('#aFond', 'auto'); await p.uncheck('#aFocus'); await p.tap('#dlgAff [data-ferme]'); await p.tap('#panneau [data-range]');

  // Deux scènes, un second chapitre, puis déplacement d'une carte
  await p.evaluate(() => Editeur.choisir({ p: 3, o: 0 })); await p.tap('#outils [data-o=scene]'); await p.keyboard.type('Le lendemain, la gare était fermée et le guichet éteint.');
  await p.tap('#ajoutCh'); await p.keyboard.type('Marie rentra chez elle.'); await p.waitForTimeout(450);
  await p.tap('#ouvrirPlan'); assert.strictEqual(await p.locator('.carte').count(), 3);
  await p.tap('#resumer'); await p.waitForFunction(() => document.querySelector('.carte textarea').value.includes('Paul attend')); await photo(p, 'ipad-plan');
  const c1 = await p.locator('.carte').nth(1).locator('.poignee').boundingBox(), c2 = await p.locator('.carte').nth(2).boundingBox();
  await p.mouse.move(c1.x + 10, c1.y + 10); await p.mouse.down(); await p.mouse.move(c2.x + c2.width * 0.8, c2.y + 40, { steps: 6 }); await p.waitForTimeout(120); await photo(p, 'ipad-plan-tire'); await p.mouse.up();
  const ordre = () => p.$$eval('.pile', L => L.map(x => [...x.children].map(k => k.querySelector('.debut').textContent.slice(0, 12))));
  assert.deepStrictEqual(await ordre(), [['Tout début.'], ['Marie rentra', 'Le lendemain']]);
  await p.waitForTimeout(1500); const ch2 = Object.entries(await base(p)).find(([, d]) => d.titre === 'Chapitre 2');
  assert.strictEqual((await note()).chap, ch2[0], 'la note part avec sa scène');
  await p.tap('#toast button'); assert.deepStrictEqual((await ordre())[1], ['Marie rentra'], 'annuler');
  await p.locator('.poignee').nth(2).focus(); await p.keyboard.press('ArrowLeft'); assert.deepStrictEqual((await ordre())[1], ['Aller écrire']);
  await p.tap('#toast button'); await p.tap('#dlgPlan [data-ferme]');

  // Aperçu
  await p.tap('#listeCh li:first-child .nom'); await p.tap('#ouvrirApercu'); await p.waitForSelector('.page'); await p.waitForTimeout(200);
  assert.ok(await p.locator('.page').count() >= 2); await photo(p, 'ipad-apercu'); await p.tap('#dlgApercu [data-ferme]');

  // Reprise après une pause
  await p.evaluate(() => Editeur.choisir({ p: 2, o: 9 })); await p.keyboard.type('x'); await p.waitForTimeout(5000);
  await p.evaluate(() => { const b = JSON.parse(localStorage.getItem('fauxdb')); for (const d of Object.values(b)) if (d.reprise) d.reprise.t -= 3600e3; localStorage.setItem('fauxdb', JSON.stringify(b)); });
  await p.reload(); await p.waitForSelector('#reprise:visible'); assert.match(await p.textContent('#reprise'), /Tu en étais là/);
  await p.tap('#reprise .ia'); await p.waitForFunction(() => document.getElementById('reprise').textContent.includes('Phrases courtes'));

  await photo(p, 'ipad'); await p.setViewportSize({ width: 820, height: 1180 }); await p.waitForTimeout(100); await photo(p, 'ipad-portrait');
  await p.tap('#onglets [data-v=notes]'); await photo(p, 'ipad-portrait-notes');
  for (const w of [820, 760, 507, 375]) { await p.setViewportSize({ width: w, height: 1000 }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('barre').scrollWidth <= innerWidth), 'débordement à ' + w); }

  // Sans micro (application iPad) : zone de texte et micro du clavier
  const q = await ouvrir({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await q.evaluate(() => localStorage.setItem('sansMicro', 1)); await q.reload();
  await q.fill('#nTitre', 'x'); await q.tap('#nouveau button'); await q.tap('#dicter');
  assert.ok(!await q.isVisible('#parler')); assert.match(await q.textContent('#aideDictee'), /micro du clavier/);
  await q.fill('#texteDicte', 'Tiret bonjour à la ligne il entra'); await q.tap('#insererDictee');
  assert.deepStrictEqual(await paras(q), ['—~Bonjour', 'Il entra']);

  assert.deepStrictEqual(erreurs, []);
  await nav.close(); serveur.close(); console.log('confort : ok');
})().catch(e => { console.error(e); process.exit(1); });
