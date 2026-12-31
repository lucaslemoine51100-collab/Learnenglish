// Confort d'écriture : dictée, ligne fixe, focus, pense-bête, reprise, affichage, aperçu livre, plan en cartes.
{
  const A = Atelier, { $, el, M, E, ui, large, crochets, toast, pl } = A;
  const nu = Typo.nu;

  /* ---------- affichage ---------- */
  const aff = ui.aff ??= {};
  aff.taille ??= 20; aff.police ??= 'garamond'; aff.fond ??= 'auto'; aff.fixe ??= true; aff.focus ??= false;
  const POLICES = { garamond: '"EB Garamond",Garamond,"Times New Roman",serif', georgia: 'Georgia,"Times New Roman",serif', sans: '"Instrument Sans",system-ui,sans-serif' };
  function appliquerAff() {
    const r = document.documentElement;
    r.style.setProperty('--taille', aff.taille + 'px'); r.style.setProperty('--police', POLICES[aff.police]);
    if (aff.fond === 'auto') delete r.dataset.fond; else r.dataset.fond = aff.fond;
    E.el.classList.toggle('focus', aff.focus); $('aTailleV').textContent = aff.taille;
    A.garderUi(); marquer(); requestAnimationFrame(peindreMarge);
  }
  for (const [id, k, champ] of [['aTaille', 'taille', 'value'], ['aPolice', 'police', 'value'], ['aFond', 'fond', 'value'], ['aFixe', 'fixe', 'checked'], ['aFocus', 'focus', 'checked']]) {
    $(id)[champ] = aff[k];
    $(id).oninput = () => { aff[k] = k === 'taille' ? +$(id).value : $(id)[champ]; appliquerAff(); };
  }
  $('affichage').onclick = () => $('dlgAff').showModal();

  /* ---------- ligne fixe et focus ---------- */
  function marquer() {
    const s = E.selection(), p = s && E.el.children[s.b.p];
    for (const x of E.el.querySelectorAll('[data-ici]')) if (x !== p) delete x.dataset.ici;
    if (p) p.dataset.ici = '';
  }
  document.addEventListener('selectionchange', () => { if (aff.focus) marquer(); });
  function rectCurseur() {
    const s = E.selection(), p = s && E.el.children[s.b.p]; if (!p) return null;
    const r = E.plage(s.b).getClientRects()[0];
    return r && r.height ? r : p.getBoundingClientRect();
  }
  const doigt = matchMedia('(pointer:coarse)');
  function centrer(part = doigt.matches ? 0.35 : 0.45) {      // plus haut sur écran tactile, à cause du clavier affiché
    const r = rectCurseur(), d = $('defile'); if (!r) return;
    const b = d.getBoundingClientRect();
    d.scrollTop += r.top - b.top - b.height * part;
  }

  /* ---------- repères : une note ou un résumé de scène suit son paragraphe ---------- */
  const TETE = 120;
  const mots = t => new Set(t.toLowerCase().match(/\p{L}+/gu) || []);
  function retrouver(d, T, permis) {
    const ok = i => i >= 0 && i < T.length && (!permis || permis.has(i));
    const tete = i => T[i].slice(0, TETE);
    if (ok(d.p) && tete(d.p) === d.ancre) return d.p;
    let mieux = -1, score = 0.34;
    const A0 = mots(d.ancre);
    for (let i = 0; i < T.length; i++) {
      if (!ok(i)) continue;
      let s;
      if (tete(i) === d.ancre) s = 2;
      else { const B = mots(tete(i)); let n = 0; for (const m of A0) if (B.has(m)) n++; s = n / Math.max(1, Math.min(A0.size, B.size)) * (Math.min(A0.size, B.size) > 1 ? 1 : 0.5); }
      s -= Math.abs(i - d.p) / T.length * 0.3;
      if (s > score) { score = s; mieux = i; }
    }
    if (mieux >= 0) return mieux;
    return ok(d.p) ? d.p : permis ? [...permis].reduce((a, b) => Math.abs(b - d.p) < Math.abs(a - d.p) ? b : a) : Math.max(0, Math.min(d.p, T.length - 1));
  }
  const debuts = T => { const r = new Set([0]); T.forEach((t, i) => { if (Typo.estScene(t) && i + 1 < T.length) r.add(i + 1); }); return r; };
  const reperes = chap => [...M.tout('note'), ...M.tout('scene')].filter(d => d.chap === chap && !d.jete);
  function suivre(chap) {
    const L = reperes(chap); if (!L.length) return;
    const T = M.lire(chap).paras.map(nu), D = debuts(T);
    for (const d of L) {
      const p = retrouver(d, T, d.kind === 'scene' ? D : null), ancre = T[p].slice(0, TETE);
      if (p !== d.p || ancre !== d.ancre) A.modifier(d.id, { p, ancre });
    }
  }

  /* ---------- pense-bête ---------- */
  const notes = () => M.tout('note').filter(n => n.livre === A.livre && !n.jete);
  function peindreMarge() {
    if (!A.chap) return;
    const f = $('feuille').getBoundingClientRect(), pris = {};
    $('marge').replaceChildren(...notes().filter(n => n.chap === A.chap && E.el.children[n.p]).map(n => {
      let y = E.el.children[n.p].getBoundingClientRect().top - f.top - 6;
      while (pris[Math.round(y / 20)]) y += 20; pris[Math.round(y / 20)] = 1;
      const b = el('button', { type: 'button', title: n.texte, ariaLabel: 'Note : ' + n.texte, onclick: () => editerNote(n.id, b.getBoundingClientRect()) });
      b.style.top = y + 'px'; return b;
    }));
  }
  function peindreNotes() {
    const C = A.chapitres(), L = notes().sort((a, b) => C.findIndex(c => c.id === a.chap) - C.findIndex(c => c.id === b.chap) || a.p - b.p);
    $('listeN').replaceChildren(...L.map(n => el('article', { className: 'note-l' },
      el('small', { textContent: C.find(c => c.id === n.chap)?.titre || 'Chapitre à la corbeille' }), el('p', { textContent: n.texte }),
      el('div', { className: 'ligne' },
        el('button', { type: 'button', textContent: 'Voir', disabled: !C.some(c => c.id === n.chap), onclick: () => { A.texteDevant(); allerA(n.chap, n.p); } }),
        el('button', { type: 'button', textContent: 'C’est réglé', onclick: () => oterNote(n.id) })))));
    if (!L.length) $('listeN').append(el('p', { className: 'note', textContent: 'Aucune note pour l’instant.' }));
  }
  const peindreTout = () => { peindreMarge(); if (ui.droite === 'notes') peindreNotes(); };
  function oterNote(id) { A.modifier(id, { jete: true }); peindreTout(); toast('Note retirée', 'Annuler', () => { A.modifier(id, { jete: false }); peindreTout(); }); }
  function editerNote(id, rect) {
    const s = E.selection(), d = id && M.lire(id), chap = A.chap;
    const p = d ? d.p : s ? s.b.p : 0;
    const corps = A.ouvrirBulle(d ? 'Note' : 'Nouvelle note', rect || rectCurseur() || $('outils').getBoundingClientRect());
    const t = el('textarea', { id: 'texteNote', rows: 3, value: d?.texte || '', placeholder: 'Une idée, un détail à vérifier…' });
    t.setAttribute('aria-label', 'Note');
    const revenir = () => { A.fermerBulle(); if (s) { E.el.focus({ preventScroll: true }); E.choisir(s.a, s.b); } };
    const garder = () => {
      const texte = t.value.trim();
      if (texte && d) A.modifier(id, { texte });
      else if (texte) M.mettre(M.nouvelId('N'), { kind: 'note', livre: A.livre, chap, p, ancre: nu(M.lire(chap).paras[p] || '').slice(0, TETE), texte, cree: Date.now() });
      revenir(); peindreTout();
    };
    t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); garder(); } };
    corps.append(t, el('div', { className: 'ligne' }, el('button', { type: 'button', className: 'plein', textContent: 'Garder', onclick: garder }),
      d ? el('button', { type: 'button', textContent: 'C’est réglé', onclick: () => { revenir(); oterNote(id); } }) : null));
    t.focus();
  }
  $('noter').onclick = () => editerNote();
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && /^[jk]$/i.test(e.key) && A.livre && !document.querySelector('dialog[open]')) { e.preventDefault(); e.key.toLowerCase() === 'j' ? editerNote() : ouvrirDictee(); } });
  function allerA(chap, p, o = 0) {
    if (chap !== A.chap) A.ouvrirChapitre(chap);
    requestAnimationFrame(() => { E.choisir({ p, o }); centrer(); marquer(); });
  }

  /* ---------- reprise ---------- */
  let minR;
  function retenirPlace() {
    const s = E.selection(), livre = A.livre, chap = A.chap; if (!s) return;
    clearTimeout(minR);
    minR = setTimeout(() => A.modifier(livre, { reprise: { chap, p: s.b.p, o: s.b.o, t: Date.now() } }), 3000);
  }
  function proposerReprise(l) {
    const z = $('reprise'), r = l.reprise; z.hidden = true;
    if (!r || Date.now() - r.t < 30 * 60e3 || r.chap !== A.chap) return;
    const T = M.lire(r.chap).paras.map(nu), i = Math.min(r.p, T.length - 1);
    const avant = (T[i] || '').slice(0, r.o) || T[i - 1] || ''; if (!avant.trim()) return;
    const txt = el('p', { textContent: `Tu en étais là : « …${avant.trim().split(/\s+/).slice(-9).join(' ')} »` });
    const b = el('button', { type: 'button', className: 'ia', textContent: 'Me rappeler la scène', onclick: async () => {
      b.disabled = true; txt.textContent = 'Claude relit la scène…';
      try {
        const D = [...debuts(T)].filter(x => x <= i).pop() ?? 0;
        const s = await A.claude;
        const { text } = await s(`${A.cadre()}\nL’auteur reprend son texte après une pause. Rappelle-lui où il en est, en le tutoyant : trois phrases au plus, sur ce qui vient de se passer, l’humeur des personnages, ce qui reste en suspens. Aucun conseil, aucune suite proposée, texte simple.\n<scene>\n${T.slice(D, i + 1).join('\n').slice(-12000)}\n</scene>`, { onText: ({ text }) => { txt.textContent = text; } });
        txt.textContent = text; b.remove();
      } catch (e) { txt.textContent = A.panne(e); b.disabled = false; }
    } });
    z.replaceChildren(txt, b, el('button', { type: 'button', textContent: 'Fermer', onclick: () => { z.hidden = true; } })); z.hidden = false;
  }

  /* ---------- dictée ---------- */
  let micro = null, place = null, ecoute = false, brut = '';
  const T = $('texteDicte');
  const ajouter = t => { T.value += T.value && !/\s$/.test(T.value) && !/^\s/.test(t) ? ' ' + t : T.value ? t : t.trimStart(); T.scrollTop = T.scrollHeight; };
  const CONSIGNES = 'Dis « nouvelle réplique » pour un tiret, « à la ligne », « nouvelle scène », « ouvrir les guillemets ».';
  const aide = t => { $('aideDictee').textContent = t || (micro ? CONSIGNES : 'Touche la zone ci-dessous, puis le micro du clavier. Avec un clavier externe, c’est la touche micro, ou le micro de la barre en bas de l’écran. ' + CONSIGNES); };
  const RAISONS = { not_granted: 'Le micro n’est pas autorisé pour cette page. Tu peux changer cela dans ses autorisations.', hidden: 'La dictée s’est arrêtée car la page est passée derrière.', time_limit: 'Une heure de dictée : relance pour continuer.', rate_limited: 'Une autre dictée est en cours. Réessaie dans un instant.', upstream_error: 'Le micro ou la dictée ne répond pas. Réessaie.' };
  window.claude?.use?.('dictation').then(d => {
    if (!d) return;
    micro = d; $('parler').hidden = false; aide();
    d.onPartial(({ text }) => { $('partiel').textContent = text; });
    d.onFinal(({ text }) => { ajouter(text); $('partiel').textContent = ''; });
    d.onState(({ state, reason }) => {
      ecoute = state !== 'idle';
      $('parler').setAttribute('aria-pressed', ecoute);
      $('parler').textContent = { idle: 'Parler', starting: 'Un instant…', listening: 'Arrêter le micro', finishing: 'Derniers mots…' }[state];
      if (state === 'idle') {
        $('partiel').textContent = '';
        if (reason === 'unavailable') { micro = null; $('parler').hidden = true; aide(); } else aide(RAISONS[reason]);
      }
    });
  }).catch(() => {});
  const parler = () => micro.start({ language: 'fr' }).catch(e => { if (e?.code !== 'stopped' && e?.code !== 'dismissed') aide(RAISONS[e?.code] || RAISONS.upstream_error); });
  function ouvrirDictee() {
    if (!A.livre) return;
    if (micro && !ecoute) parler();                       // doit partir dans le clic
    const fin = E.lire().length - 1;
    place = { s: E.selection() || { a: { p: fin, o: 1e9 }, b: { p: fin, o: 1e9 } }, chap: A.chap };
    A.sauver(); $('dictee').hidden = false; $('avantIA').hidden = true; aide();
    if (!micro) T.focus();
  }
  $('dicter').onclick = $('dicterSeul').onclick = ouvrirDictee;
  $('parler').onclick = () => { ecoute ? micro.stop() : parler(); };
  const fermerDictee = () => { if (ecoute) micro.stop(); $('dictee').hidden = true; };
  $('fermerDictee').onclick = fermerDictee;                // le texte dicté reste là pour la prochaine fois
  $('insererDictee').onclick = async () => {
    if (ecoute) await micro.stop();
    const L = Typo.dicter(T.value); if (!L.length) return aide('Rien à mettre dans le texte pour l’instant.');
    if (A.chap !== place.chap) A.ouvrirChapitre(place.chap);
    const P = E.lire().map(nu), borne = x => ({ p: Math.min(x.p, P.length - 1), o: Math.min(x.o, P[Math.min(x.p, P.length - 1)].length) });
    let a = borne(place.s.a), b = borne(place.s.b);
    const avant = P[a.p].slice(0, a.o), apres = P[b.p].slice(b.o);
    if (!avant.trim() || /[.!?…—»][\s\u00A0]*$/.test(avant)) L[0] = L[0].replace(/^\p{Ll}/u, c => c.toUpperCase());
    if (avant.trim() === '—') { a = { p: a.p, o: 0 }; if (!Typo.estReplique(L[0])) L[0] = Typo.TIRET + L[0]; }
    else if (avant.trim() && (Typo.estReplique(L[0]) || Typo.estScene(L[0]))) L.unshift('');
    else if (avant && !/\s$/.test(avant)) L[0] = ' ' + L[0];
    if (apres.trim()) { if (Typo.estReplique(L.at(-1)) || Typo.estScene(L.at(-1))) L.push(''); else if (!/^[\s.,…]/.test(apres)) L[L.length - 1] += ' '; }
    else if (Typo.estScene(L.at(-1))) L.push('');
    const c = E.inserer({ a, b }, L);
    place = { s: { a: c, b: c }, chap: A.chap };
    T.value = ''; $('avantIA').hidden = true; centrer(); aide('C’est dans ton texte. Tu peux continuer à dicter.');
    toast('Dictée ajoutée', 'Annuler', E.annuler);
  };
  $('formeIA').onclick = async () => {
    if (ecoute) await micro.stop();
    const t = T.value.trim(); if (!t) return aide('Dicte d’abord quelque chose.');
    const b = $('formeIA'); b.disabled = true; $('insererDictee').disabled = true; T.readOnly = true; aide('Claude met en forme…');
    try {
      const s = await A.claude;
      const r = await s(`${A.cadre()}\nVoici un passage de roman dicté à voix haute. Mets-le en page sans changer ses mots ni leur ordre : ponctuation, majuscules, retours à la ligne, un tiret cadratin au début de chaque réplique, incises laissées dans la réplique, accords et homophones mal entendus. Applique les consignes parlées (« à la ligne », « nouvelle réplique », « virgule »…) puis retire-les. Retire les « euh » et les faux départs évidents. N’ajoute rien.\n<dictee>\n${t.slice(0, 20000)}\n</dictee>\nRéponds seulement par le texte mis en page.`, { cache: false });
      const m = x => (x.toLowerCase().match(/\p{L}+/gu) || []).length;
      brut = t; T.value = r.text.trim() + t.slice(20000); $('avantIA').hidden = false;
      aide(r.truncated ? 'La réponse est incomplète. Reprends tes paroles et procède par morceaux plus courts.' : m(T.value) < m(t) * 0.8 || m(T.value) > m(t) * 1.15 ? 'Claude a pas mal changé le texte : relis avant de le garder.' : 'Relis, corrige si besoin, puis mets-le dans le texte.');
    } catch (e) { aide(A.panne(e)); }
    b.disabled = false; $('insererDictee').disabled = false; T.readOnly = false;
  };
  $('avantIA').onclick = () => { T.value = brut; $('avantIA').hidden = true; aide(); };

  /* ---------- aperçu livre ---------- */
  $('pFormat').append(...Object.entries(Docx.FORMATS).map(([k, f]) => el('option', { value: k, textContent: f.nom })));
  let pas = 0;
  function paginer() {
    const f = Docx.FORMATS[$('pFormat').value], z = $('pages'), d = M.lire(A.chap);
    const H = z.clientHeight - 32, k = Math.min(H / f.h, (z.clientWidth - 32) / f.l), pt = k * 0.03528;
    const larg = f.l * k, haut = f.h * k, m = (f.int + f.ext) / 2 * k, tl = larg - 2 * m, th = haut - (f.haut + f.bas) * k, ecart = 20;
    pas = larg + ecart;
    const y0 = (z.clientHeight - haut) / 2, x0 = z.clientWidth > larg * 1.7 ? 16 : Math.max(16, (z.clientWidth - larg) / 2);
    const col = el('div', { id: 'colonnes', lang: 'fr' });
    Object.assign(col.style, { left: x0 + m + 'px', top: y0 + f.haut * k + 'px', width: tl + 'px', height: th + 'px', columnWidth: tl + 'px', columnGap: 2 * m + ecart + 'px', fontSize: f.corps * pt + 'px' });
    const titre = el('h3', { textContent: d.titre }); titre.style.padding = `${3 * k}px 0 ${1.5 * k}px`;
    let prem = true, texte = false, sep = false;
    col.append(titre);
    for (const h of d.paras) {
      const t = nu(h); if (!t.trim()) continue;
      if (Typo.estScene(t)) { sep = texte; continue; }
      if (sep) { col.append(el('p', { className: 'sc', textContent: '* * *' })); prem = true; sep = false; }
      const p = el('p'); p.innerHTML = h; p.style.textIndent = prem && !Typo.estReplique(t) ? '0' : 0.5 * k + 'px'; col.append(p); prem = false; texte = true;
    }
    $('feuillets').replaceChildren(col);
    const n = Math.max(1, Math.round((col.scrollWidth + 2 * m + ecart) / pas));
    const P = Array.from({ length: n }, (_, i) => {
      const s = el('span', { textContent: i ? i + 1 : '' }); s.style.bottom = f.bas * k * 0.4 + 'px'; s.style.fontSize = (f.corps - 1) * pt + 'px';
      const g = el('div', { className: 'page' }, s); Object.assign(g.style, { left: x0 + i * pas + 'px', top: y0 + 'px', width: larg + 'px', height: haut + 'px' }); return g;
    });
    $('feuillets').prepend(...P); $('feuillets').style.width = x0 * 2 + n * pas - ecart + 'px';
  }
  $('ouvrirApercu').onclick = async () => { A.sauver(); $('pFormat').value = $('xFormat').value; $('dlgApercu').showModal(); await document.fonts.ready; $('pages').scrollLeft = 0; paginer(); };
  $('pFormat').onchange = () => { $('xFormat').value = $('pFormat').value; paginer(); };
  $('pPrec').onclick = () => $('pages').scrollBy({ left: -pas, behavior: 'smooth' }); $('pSuiv').onclick = () => $('pages').scrollBy({ left: pas, behavior: 'smooth' });
  $('pages').onkeydown = e => { if (e.key === 'ArrowRight') { e.preventDefault(); $('pSuiv').click(); } if (e.key === 'ArrowLeft') { e.preventDefault(); $('pPrec').click(); } };

  /* ---------- plan en cartes ---------- */
  // Un chapitre découpé : [{paras, rep:[repères, p relatif au début de la scène]}]
  function decouper(c) {
    const r = [{ paras: [], rep: [], de: 0 }];
    c.paras.forEach((h, i) => { if (Typo.estScene(nu(h))) r.push({ paras: [], rep: [], de: i + 1 }); else r.at(-1).paras.push(h); });
    for (const d of reperes(c.id)) { const s = [...r].reverse().find(x => x.de <= d.p) || r[0]; s.rep.push({ ...d, q: d.p - s.de }); }
    return r.map(s => ({ ...s, chap: c.id, paras: s.paras.length ? s.paras : [''] }));
  }
  let plan = [];
  const scene = s => s.rep.find(d => d.kind === 'scene' && d.q === 0) || s.rep.find(d => d.kind === 'scene');
  const vraiTexte = s => s.paras.map(nu).filter(t => t.trim());
  // Écrit des informations sur une scène (résumé, objectif, étape, fils…) dans son repère.
  function ecrireScene(s, champs) {
    const d = scene(s);
    if (d) { Object.assign(d, champs); A.modifier(d.id, champs); return; }
    const id = M.nouvelId('S'), n = { kind: 'scene', livre: A.livre, chap: s.chap, p: s.de, ancre: nu(s.paras[0]).slice(0, TETE), resume: '', ...champs };
    M.mettre(id, n); s.rep.push({ ...n, id, q: 0 });
  }
  const lirePlan = () => A.chapitres().map(c => ({ c, scenes: decouper({ ...M.lire(c.id), id: c.id }) }));
  function peindrePlan() {
    plan = lirePlan();
    $('cartes').replaceChildren(...plan.flatMap(({ c, scenes }) => {
      const pile = el('div', { className: 'pile' }); pile.dataset.chap = c.id;
      pile.append(...scenes.map(s => {
        const V = vraiTexte(s), n = V.reduce((k, t) => k + Typo.mots(t), 0);
        const t = el('textarea', { rows: 2, value: scene(s)?.resume || '', placeholder: 'Que se passe-t-il ici ?' }); t.setAttribute('aria-label', 'Résumé de la scène');
        t.oninput = () => ecrireScene(s, { resume: t.value });
        const g = el('button', { type: 'button', className: 'poignee', textContent: '⠿', title: 'Déplacer', ariaLabel: 'Déplacer la scène, flèches du clavier possibles' });
        const k = el('article', { className: 'carte' }, el('div', {}, g, el('small', { textContent: n ? pl(n, 'mot') : 'à écrire' })), t,
          el('button', { type: 'button', className: 'debut', textContent: V[0] ? V[0].slice(0, 90) + (V[0].length > 90 ? '…' : '') : 'Aller écrire cette scène', onclick: () => { $('dlgPlan').close(); A.texteDevant(); allerA(c.id, s.de); } }));
        k.scene = s; tirer(g, k); return k;
      }));
      return [el('h3', { textContent: c.titre || 'Sans titre' }), pile, el('button', { type: 'button', className: 'ajoutS', textContent: 'Ajouter une scène', onclick: () => {
        const d = M.lire(c.id), vide = d.paras.every(h => !nu(h).trim()) && !scene(scenes[0]);
        const paras = vide ? [''] : [...d.paras, '* * *', ''];
        A.modifier(c.id, { paras });
        M.mettre(M.nouvelId('S'), { kind: 'scene', livre: A.livre, chap: c.id, p: paras.length - 1, ancre: '', resume: '' });
        apresPlan(); const P = $('cartes').querySelectorAll('.pile')[plan.findIndex(x => x.c.id === c.id)]; P.lastChild.querySelector('textarea').focus();
      } })];
    }));
  }
  function apresPlan() { A.ouvrirChapitre(A.chap); peindrePlan(); }
  // Lit l'ordre des cartes à l'écran et réécrit les chapitres touchés.
  function appliquerPlan() {
    const avant = new Map(), garder = id => { if (!avant.has(id)) avant.set(id, M.lire(id)); };
    const piles = [...$('cartes').querySelectorAll('.pile')].map(p => [p.dataset.chap, [...p.children].map(k => k.scene)]);
    const change = piles.filter(([id, S], i) => S.length !== plan[i].scenes.length || S.some((s, j) => s !== plan[i].scenes[j]));
    if (!change.length) return;
    const vide = s => !vraiTexte(s).length && !s.rep.length;       // carte blanche d'un chapitre vide
    for (const [id, S0] of change) {
      const S = S0.some(s => !vide(s)) ? S0.filter(s => !vide(s)) : S0.slice(0, 1);
      const paras = []; garder(id);
      S.forEach((s, j) => {
        if (j) paras.push('* * *');
        const de = paras.length; paras.push(...s.paras);
        for (const d of s.rep) { garder(d.id); A.modifier(d.id, { chap: id, p: de + Math.max(0, Math.min(d.q, s.paras.length - 1)) }); }
      });
      A.modifier(id, { paras: paras.length ? paras : [''] });
    }
    apresPlan();
    toast('Scène déplacée', 'Annuler', () => { for (const [id, d] of avant) M.mettre(id, d); apresPlan(); });
  }
  function glisser(g, k, { zone, pile, fin: lacher, abandon }) {
    let dep = null, img = 0, x = 0, y = 0;
    const poser = () => {
      k.style.transform = ''; const r = k.getBoundingClientRect();
      k.style.transform = `translate(${x - dep.dx - r.left}px,${y - dep.dy - r.top}px)`;
    };
    const suivreDoigt = () => {
      if (!dep) return;
      const Z = zone, z = Z.getBoundingClientRect();
      if (y < z.top + 50) Z.scrollTop -= 9; else if (y > z.bottom - 50) Z.scrollTop += 9;
      if (x < z.left + 40) Z.scrollLeft -= 9; else if (x > z.right - 40) Z.scrollLeft += 9;
      const sous = document.elementFromPoint(x, y), c = sous?.closest(pile + '>*'), p = sous?.closest(pile);
      if (c && c !== k) {
        const r = c.getBoundingClientRect(), seul = getComputedStyle(c.parentNode).gridTemplateColumns.split(' ').length < 2;
        const apres = seul ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
        const cible = apres ? c.nextSibling : c;
        if (cible !== k && !(cible === k.nextSibling && c.parentNode === k.parentNode)) c.parentNode.insertBefore(k, cible);
      } else if (p && !c && p.lastChild !== k && p !== k.parentNode) p.append(k);
      poser(); img = requestAnimationFrame(suivreDoigt);
    };
    g.onpointerdown = e => {
      e.preventDefault(); const r = k.getBoundingClientRect();
      dep = { dx: e.clientX - r.left, dy: e.clientY - r.top }; x = e.clientX; y = e.clientY;
      k.classList.add('tire'); img = requestAnimationFrame(suivreDoigt);
      // Écoute sur la fenêtre : la carte change de place dans la page pendant le geste.
      const bouge = ev => { if (ev.pointerId === e.pointerId) { x = ev.clientX; y = ev.clientY; } };
      const fin = ev => {
        if (ev.pointerId !== e.pointerId) return;
        removeEventListener('pointermove', bouge); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin);
        cancelAnimationFrame(img); dep = null; k.classList.remove('tire'); k.style.transform = '';
        if (ev.type === 'pointercancel') abandon(); else lacher();
      };
      addEventListener('pointermove', bouge); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
    };
  }
  function tirer(g, k) {
    glisser(g, k, { zone: $('cartes'), pile: '.pile', fin: appliquerPlan, abandon: peindrePlan });
    g.onkeydown = e => {
      const s = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!s) return;
      e.preventDefault(); const T = [...$('cartes').querySelectorAll('.pile')], p = k.parentNode, i = T.indexOf(p);
      if (s < 0) { if (k.previousSibling) p.insertBefore(k, k.previousSibling); else if (T[i - 1]) T[i - 1].append(k); else return; }
      else if (k.nextSibling) p.insertBefore(k.nextSibling, k); else if (T[i + 1]) T[i + 1].prepend(k); else return;
      const rang = [...$('cartes').querySelectorAll('.carte')].indexOf(k); appliquerPlan();
      $('cartes').querySelectorAll('.carte')[rang]?.querySelector('.poignee').focus();
    };
  }
  $('ouvrirPlan').onclick = () => { A.sauver(); peindrePlan(); $('dlgPlan').showModal(); };
  $('dlgPlan').addEventListener('close', () => $('msgPlan').textContent = 'Une carte par scène. Attrape une carte par sa poignée pour la déplacer : le texte suit.');
  $('resumer').onclick = async () => {
    const S = plan.flatMap(x => x.scenes).filter(s => !(scene(s)?.resume || '').trim() && vraiTexte(s).join(' ').length > 150).slice(0, 30);
    const msg = $('msgPlan'), b = $('resumer');
    if (!S.length) { msg.textContent = 'Toutes les scènes écrites ont déjà un résumé.'; return; }
    b.disabled = true; msg.textContent = `Claude résume ${pl(S.length, 'scène')}…`;
    try {
      const s = await A.claude;
      const r = await s.json(`${A.cadre()}\nRésume chaque scène en une phrase de 15 mots au plus, au présent : qui fait quoi, et ce que cela change. Pas de commentaire.\n${S.map((x, i) => `<scene n="${i}">\n${vraiTexte(x).join('\n').slice(0, 4000)}\n</scene>`).join('\n')}\nRéponds seulement par un tableau JSON : [{"n":0,"resume":"…"}]`);
      let k = 0;
      for (const x of Array.isArray(r) ? r : []) { const c = S[x?.n]; if (c && typeof x.resume === 'string' && x.resume.trim() && !(scene(c)?.resume || '').trim()) { ecrireScene(c, { resume: x.resume.trim() }); k++; } }
      peindrePlan(); msg.textContent = `${pl(k, 'résumé')} ajouté${k > 1 ? 's' : ''}. Corrige-les librement.`;
    } catch (e) { msg.textContent = A.panne(e); }
    b.disabled = false;
  };

  Object.assign(A, { lirePlan, scene, vraiTexte, ecrireScene, glisser, allerA });

  /* ---------- branchements ---------- */
  let minM;
  crochets.change = () => {
    marquer(); if (aff.fixe && document.activeElement === E.el) centrer();
    retenirPlace(); $('reprise').hidden = true;
    clearTimeout(minM); minM = setTimeout(peindreMarge, 120);
  };
  crochets.sauve = () => { suivre(A.chap); peindreMarge(); };
  crochets.chapitre = pos => {
    $('reprise').hidden = true;
    requestAnimationFrame(() => {
      if (pos) { const n = E.el.children.length; E.choisir({ p: Math.min(pos.p, n - 1), o: pos.o }); centrer(); }
      marquer(); peindreMarge();
    });
  };
  crochets.livre = proposerReprise;
  crochets.cotes = () => { if (ui.droite === 'notes') peindreNotes(); requestAnimationFrame(peindreMarge); };
  crochets.donnees = peindreTout;
  addEventListener('resize', () => { peindreMarge(); if ($('dlgApercu').open) paginer(); });
  document.fonts?.ready.then(peindreMarge);
  appliquerAff();
}
