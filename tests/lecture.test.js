// Outils de Claude et écoute, au format iPad.
const { preparer, assert } = require('./commun.js');
(async () => {
  const { nav, serveur, ouvrir, photo, base, erreurs } = await preparer();
  const p = await ouvrir({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  await p.fill('#nTitre', 'La Gare du Nord'); await p.tap('#nouveau button');
  await p.evaluate(() => {
    const A = Atelier, t = s => (s + ' ').repeat(12).trim();
    A.modifier(A.chap, { paras: [t('Paul cache la lettre sous la lampe.') + ' Marie avait les yeux bleus.', '—\u00A0Où est le courrier ? dit Marie. Je te prie de bien vouloir répondre.', '—\u00A0' + t('Je ne sais pas, dit Paul.'), '* * *', t('Marie rentre et demande encore.')] });
    A.nouveauChapitre({ paras: [t('Le train part sans eux.') + ' Marie leva ses yeux verts.', '—\u00A0' + t('Tu mens, dit Marie.')] });
    A.ouvrirChapitre(A.chap);
  });
  const dernier = () => p.evaluate(() => window.__demandes.at(-1)), retour = v => p.locator(`#ia-${v} .retour`).tap();
  await p.tap('#onglets [data-v=relire]'); await photo(p, 'le-menu');

  // Je bloque : le texte s'arrête au curseur, les réponses restent et deviennent une note
  await p.evaluate(() => { Editeur.el.focus(); Editeur.choisir({ p: 1, o: 5 }); }); await p.waitForTimeout(50);
  await p.tap('[data-ia=bloc]'); await p.fill('#coince', 'Marie ne réagit pas'); await p.tap('#debloquer'); await p.waitForSelector('#rep2');
  assert.match(await dernier(), /—\u00A0Où \[\[ICI\]\]est le courrier/); assert.match(await dernier(), /Marie ne réagit pas/);
  await p.fill('#rep0', 'Que Paul parte.'); await photo(p, 'le-bloc'); await p.tap('#debloquer'); await p.waitForSelector('#rep5'); assert.match(await dernier(), /Réponse : Que Paul parte\./);
  await p.tap('#corps-bloc button:has-text("note")'); assert.strictEqual(await p.locator('#marge button').count(), 1); await retour('bloc');

  // Lecteur test : la citation inventée est écartée
  await p.tap('[data-ia=test]'); await p.tap('#lancerTest'); await p.waitForSelector('#corps-test q'); assert.strictEqual(await p.locator('#corps-test q').count(), 1);
  await p.tap('#corps-test article button'); await p.waitForTimeout(80); assert.strictEqual(await p.evaluate(() => getSelection().toString()), 'Marie rentre et demande'); await photo(p, 'le-test'); await retour('test');

  // Voix : va dans la fiche, s'annule
  await p.tap('[data-ia=voix]'); await p.tap('#lancerVoix'); await p.waitForSelector('#corps-voix h3'); await photo(p, 'le-voix');
  await p.tap('#corps-voix button:has-text("Créer sa fiche")'); assert.match(await p.textContent('#corps-voix'), /Déjà dans sa fiche/);
  assert.strictEqual(await p.evaluate(() => Atelier.persos()[0].voix), 'Des ordres brefs.'); await retour('voix');

  // Mémoire : seuls les chapitres modifiés sont relus
  await p.tap('[data-ia=memoire]'); assert.match(await p.textContent('#lireMem'), /2 chapitres à lire/); await p.tap('#lireMem');
  await p.waitForFunction(() => /à jour/.test(document.getElementById('msg-memoire').textContent)); assert.ok(!await p.isVisible('#lireMem')); assert.strictEqual(await p.locator('#faits .fait').count(), 2);
  await p.tap('#lireCon'); await p.waitForSelector('#contradictions .rem'); assert.strictEqual(await p.locator('#contradictions .fait').count(), 2); await photo(p, 'le-memoire');
  await p.locator('#contradictions .fait').nth(1).tap(); await p.waitForTimeout(80); assert.strictEqual(await p.evaluate(() => getSelection().toString()), 'yeux verts');
  await p.fill('#cherMem', 'yeux VERT'); assert.strictEqual(await p.locator('#faits .fait').count(), 1); await p.fill('#cherMem', '');
  await p.tap('#contradictions button:has-text("voulu")'); assert.strictEqual(await p.locator('#contradictions .rem').count(), 0);
  await p.tap('#lireCon'); await p.waitForSelector('#contradictions .rem'); assert.match(await dernier(), /deja_voulu[^]*change de couleur/);
  await p.evaluate(() => Atelier.modifier(Atelier.chapitres()[0].id, { paras: ['Texte tout neuf. '.repeat(20)] })); await p.tap('#onglets [data-v=relire]'); await p.tap('#onglets [data-v=relire]');
  assert.match(await p.textContent('#lireMem'), /1 chapitre à lire/);

  // Écoute avec la voix de l'appareil : part du curseur, se met en pause quand on corrige
  const dit = () => p.evaluate(() => window.__dit);
  await p.evaluate(() => { Editeur.el.focus(); Editeur.choisir({ p: 0, o: 2 }); }); await p.tap('#ecouter'); assert.match((await dit())[0], /^Le train part/); assert.strictEqual(await p.inputValue('#eVoix'), 'a');
  assert.strictEqual(await p.locator('#ed p[data-lu]').count(), 1); await photo(p, 'ecoute');
  await p.tap('#eSuiv'); assert.match((await dit()).at(-1), /^Tu mens/); await p.tap('#ePause'); assert.strictEqual(await p.textContent('#ePause'), 'Continuer'); await p.tap('#ePause'); assert.match((await dit()).at(-1), /^Tu mens/);
  await p.evaluate(() => { Editeur.el.focus(); Editeur.choisir({ p: 1, o: 2 }); }); await p.keyboard.type('Oui. '); assert.strictEqual(await p.textContent('#ePause'), 'Continuer');
  await p.tap('#ePause'); assert.match((await dit()).at(-1), /^Oui\. Tu mens/);
  for (let i = 0; i < 9 && await p.isVisible('#ecoute'); i++) await p.evaluate(() => window.__finir()); assert.ok(!await p.isVisible('#ecoute')); assert.strictEqual(await p.locator('[data-lu]').count(), 0);
  assert.ok(!JSON.stringify(await p.evaluate(() => Editeur.lire())).includes('data-lu'));

  // Aucune voix : on le dit
  await p.evaluate(() => localStorage.setItem('muet', 1)); await p.tap('#ecouter'); await p.waitForFunction(() => /Réglages/.test(document.getElementById('eMsg').textContent)); await p.tap('#eStop');

  // Voix de Claude, puis repli sur l'appareil si elle tombe en panne
  await p.waitForFunction(() => /Enregistré/.test(document.getElementById('etat').textContent)); await p.evaluate(() => { localStorage.removeItem('muet'); localStorage.setItem('avecTts', 1); }); await p.reload(); await p.waitForSelector('#ed p');
  await p.tap('#ecouter'); assert.ok((await dit()).length >= 2); await p.tap('#ePause'); await p.tap('#ePause'); assert.deepStrictEqual((await dit()).slice(-2), ['PAUSE', 'SUITE']);
  await p.evaluate(() => window.__casser()); await p.waitForFunction(() => /appareil/.test(document.getElementById('eMsg').textContent)); assert.match((await dit()).at(-1), /^(Le train|Oui)/); await p.tap('#eStop');

  // Portrait et téléphone
  await p.setViewportSize({ width: 820, height: 1180 }); await p.waitForTimeout(150); if (!await p.isVisible('#panneau')) await p.tap('#onglets [data-v=relire]'); await photo(p, 'le-portrait');
  await p.tap('[data-range=droite]'); await p.setViewportSize({ width: 390, height: 780 }); await p.tap('#ecouter'); await photo(p, 'ecoute-tel');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepStrictEqual(erreurs, []);
  await nav.close(); serveur.close(); console.log('lecture : ok');
})().catch(e => { console.error(e); process.exit(1); });
