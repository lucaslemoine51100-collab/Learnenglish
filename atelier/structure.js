// Atelier de structure : le cœur, la charpente, les scènes, les fils.
{
  const A = Atelier, { $, el, M, toast, pl } = A;
  const nu = Typo.nu;

  /* ---------- modèles : repères en part du livre, jamais des obligations ---------- */
  const MODELES = {
    actes: { nom: 'Trois actes', etapes: [
      ['Mise en place', 0, 'Le personnage dans sa vie d’avant, et ce qui y cloche déjà.'],
      ['Déclencheur', .1, 'Un événement rompt l’équilibre.'],
      ['Entrée dans l’action', .25, 'Le personnage s’engage. Plus de retour facile.'],
      ['Montée des obstacles', .3, 'Chaque effort se heurte à plus fort que lui.'],
      ['Bascule du milieu', .5, 'Une révélation ou un renversement change la donne.'],
      ['Au plus bas', .75, 'Tout semble perdu.'],
      ['Climax', .88, 'L’affrontement décisif, qui répond à la question de l’histoire.'],
      ['Dénouement', .95, 'Ce que la vie est devenue après.']] },
    lavandier: { nom: 'Objectif et obstacles (d’après Lavandier)', etapes: [
      ['Avant l’objectif', 0, 'On découvre le protagoniste, son monde et ce qui va le pousser à vouloir quelque chose.'],
      ['Déclencheur', .1, 'L’événement qui fait naître l’objectif.'],
      ['L’objectif est posé', .2, 'Le lecteur sait ce que veut le protagoniste, et ce qu’il risque.'],
      ['Obstacles', .25, 'Ils viennent des autres, des circonstances et surtout de lui-même. Ils grandissent.'],
      ['Climax', .85, 'L’obstacle le plus fort.'],
      ['Réponse', .9, 'L’objectif est atteint, ou abandonné pour de bon.'],
      ['Conséquences', .93, 'Ce que cette réponse change pour lui et pour les autres.']] },
    vogler: { nom: 'Voyage du héros (Vogler)', etapes: [
      ['Le monde ordinaire', 0, 'La vie du héros avant l’aventure.'],
      ['L’appel de l’aventure', .08, 'Un problème ou un défi se présente.'],
      ['Le refus de l’appel', .12, 'La peur ou le doute le retient.'],
      ['La rencontre avec le mentor', .17, 'Quelqu’un, ou quelque chose, lui donne de quoi partir.'],
      ['Le passage du premier seuil', .25, 'Il entre dans un monde aux règles différentes.'],
      ['Épreuves, alliés, ennemis', .3, 'Il apprend les règles et choisit son camp.'],
      ['L’approche', .45, 'Il se prépare au plus grand danger.'],
      ['L’épreuve suprême', .5, 'Il affronte la mort ou sa plus grande peur.'],
      ['La récompense', .6, 'Il s’empare de ce qu’il cherchait, ou d’un savoir.'],
      ['Le chemin du retour', .75, 'Les conséquences le rattrapent.'],
      ['La résurrection', .88, 'Dernière épreuve : il en sort transformé.'],
      ['Le retour avec l’élixir', .95, 'Il rapporte quelque chose qui change son monde.']] },
    chute: { nom: 'Nouvelle à chute', etapes: [
      ['Situation', 0, 'Peu de personnages, un seul enjeu, tout de suite.'],
      ['Le grain de sable', .15, 'Un détail dérange.'],
      ['La fausse piste', .35, 'Le lecteur croit comprendre.'],
      ['L’indice honnête', .55, 'La vérité est sous ses yeux, sans qu’il la voie.'],
      ['Tension', .7, 'Tout se resserre.'],
      ['Chute', .92, 'La dernière image oblige à relire tout le reste.']] },
    libre: { nom: 'Partir de zéro', etapes: [['Début', null, ''], ['Milieu', null, ''], ['Fin', null, '']] },
  };
  const COEUR = [
    ['heros', 'De qui est-ce l’histoire ?', 'Le protagoniste : celui ou celle qui vit le plus de conflit.', 1],
    ['veut', 'Que veut ce personnage ?', 'Un but concret, dont on saura s’il est atteint.', 2],
    ['pourquoi', 'Pourquoi le veut-il à ce point ?', 'Ce qui le pousse, même s’il ne se l’avoue pas.', 2],
    ['besoin', 'De quoi a-t-il vraiment besoin ?', 'Souvent autre chose que ce qu’il veut.', 2],
    ['obstacle', 'Qu’est-ce qui l’en empêche ?', 'Les autres, les circonstances, et lui-même.', 2],
    ['risque', 'Que risque-t-il de perdre ?', 'Sans enjeu, le lecteur ne tremble pas.', 2],
    ['fin', 'Comment cela finit-il ?', 'Il l’obtient, il échoue, ou il change d’avis. Même provisoire.', 2],
    ['fond', 'Au fond, de quoi parle ton histoire ?', 'La solitude, le pardon, la honte… Tu peux y répondre à la fin.', 2]];
  const GENRES = ['Intrigue', 'Mystère', 'Promesse', 'Objet ou détail (fusil de Tchekhov)', 'Relation'];
  const TEINTES = ['#d2453d', '#2f6fd0', '#d08a00', '#7a4fc0', '#1d8f86', '#c43f8e', '#6d7b1f', '#8a5a3c'];
  const ROLES = { pose: 'posé', suit: 'suivi', resout: 'résolu' };

  const cleH = () => 'H' + A.livre;
  const hist = () => M.lire(cleH()) || { kind: 'histoire', livre: A.livre, coeur: {}, modele: 'actes', etapes: {} };
  const ecrireH = champs => M.mettre(cleH(), { ...hist(), ...champs });
  const etapes = (h = hist()) => h.etapes[h.modele] || MODELES[h.modele].etapes.map(([nom, a, aide], i) => ({ id: h.modele + i, nom, a, aide, note: '' }));
  const ecrireE = L => ecrireH({ etapes: { ...hist().etapes, [hist().modele]: L } });
  const fils = () => M.tout('fil').filter(f => f.livre === A.livre && !f.jete).sort((a, b) => a.cree - b.cree);

  // Toutes les scènes, dans l'ordre du livre, avec leur place en part du texte.
  let S = [];
  function relire() {
    let n = 0; S = [];
    for (const { c, scenes } of A.lirePlan()) scenes.forEach((s, i) => { const m = A.vraiTexte(s).reduce((k, t) => k + Typo.mots(t), 0); S.push({ s, c, no: i + 1, mots: m, debut: n }); n += m; });
    S.forEach((x, i) => { x.i = i; x.part = n ? x.debut / n : null; });
  }
  const d = x => A.scene(x.s) || {};
  const nomScene = x => (d(x).resume || '').trim() || (A.vraiTexte(x.s)[0] || 'Scène à écrire').slice(0, 70);
  const ou = x => `${x.c.titre || 'Sans titre'}, scène ${x.no}`;

  /* ---------- étages ---------- */
  let etage = 'coeur';
  const LUES = ['scenes', 'rythme'];           // étages qui montrent ce que Claude lit dans les scènes
  const PEINDRE = { coeur, charpente, scenes: listeScenes, fils: tableFils, rythme };
  function peindre() {
    relire(); const z = $('etage'), [x, y] = [z.scrollLeft, z.scrollTop];
    for (const b of $('etages').children) b.setAttribute('aria-current', b.dataset.e === etage);
    z.replaceChildren(...PEINDRE[etage]()); z.scrollTo(x, y);
  }
  $('etages').onclick = e => { const v = e.target.closest('button')?.dataset.e; if (!v) return; etage = v; $('msgStruct').textContent = ''; $('etage').scrollTo(0, 0); peindre(); };
  $('ouvrirStruct').onclick = () => { A.sauver(); $('msgStruct').textContent = ''; $('dlgStruct').showModal(); peindre(); };
  $('dlgStruct').addEventListener('close', () => ctl?.abort());

  function coeur() {
    const h = hist();
    return [el('div', { className: 'coeur' }, ...COEUR.map(([k, q, aide, r]) => {
      const t = el('textarea', { id: 'h-' + k, rows: r, value: h.coeur[k] || '', oninput: () => ecrireH({ coeur: { ...hist().coeur, [k]: t.value } }) });
      return el('div', {}, el('label', { htmlFor: t.id, textContent: q }), el('small', { textContent: aide }), t);
    })), el('button', { type: 'button', className: 'ia', textContent: 'Claude, pose-moi des questions', onclick: questionner })];
  }

  function jeton(x) {
    const g = el('button', { type: 'button', className: 'poignee', textContent: '⠿', title: 'Déplacer', ariaLabel: `Déplacer : ${nomScene(x)}. Flèches du clavier possibles` });
    const k = el('div', { className: 'jeton' }, g, el('span', { textContent: nomScene(x), title: ou(x) }));
    const poser = () => {
      const id = k.parentNode.dataset.id || null, m = hist().modele;
      if ((d(x).etapes?.[m] || null) !== id) A.ecrireScene(x.s, { etapes: { ...d(x).etapes, [m]: id } });
      peindre();
    };
    A.glisser(g, k, { zone: $('etage'), pile: '.depot', fin: poser, abandon: peindre });
    g.onkeydown = e => {
      const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return; e.preventDefault();
      const P = [...$('etage').querySelectorAll('.depot')], c = P[P.indexOf(k.parentNode) + s]; if (!c) return;
      c.append(k); poser(); [...$('etage').querySelectorAll('.jeton')].find(j => j.x === x.i)?.querySelector('button').focus();
    };
    k.x = x.i; return k;
  }
  function charpente() {
    const h = hist(), L = etapes(h), ids = new Set(L.map(e => e.id)), m = h.modele;
    const choix = el('select', { id: 'modele', ariaLabel: 'Modèle', onchange: () => { ecrireH({ modele: choix.value }); peindre(); } },
      ...Object.entries(MODELES).map(([k, v]) => el('option', { value: k, textContent: v.nom, selected: k === m })));
    const de = id => S.filter(x => (ids.has(d(x).etapes?.[m]) ? d(x).etapes[m] : null) === id);
    const depot = id => { const z = el('div', { className: 'depot' }, ...de(id).map(jeton)); if (id) z.dataset.id = id; return z; };
    const pc = n => Math.round(n * 100) + '\u00a0%';
    return [el('div', { className: 'barreE' }, choix, el('button', { type: 'button', textContent: 'Ajouter une étape', onclick: () => { ecrireE([...L, { id: M.nouvelId('e'), nom: 'Nouvelle étape', a: null, aide: '', note: '' }]); peindre(); $('etage').scrollLeft = 1e6; } }),
      el('span', { className: 'note', textContent: 'Le modèle est un repère. Renomme, ajoute ou retire ce que tu veux.' })),
    el('div', { className: 'frise' },
      el('div', { className: 'temps reste' }, el('b', { textContent: 'Scènes à placer' }), el('p', { textContent: 'Attrape une scène par ses points et pose-la sur une étape.' }), depot(null)),
      ...L.map((e, i) => {
        const maj = c => ecrireE(etapes().map(o => o.id === e.id ? { ...o, ...c } : o));
        const ici = de(e.id), reel = ici.find(x => x.mots)?.part;
        const nom = el('input', { type: 'text', id: 'en-' + e.id, value: e.nom, ariaLabel: 'Nom de l’étape', oninput: () => maj({ nom: nom.value }) });
        const note = el('textarea', { id: 'et-' + e.id, rows: 2, value: e.note || '', placeholder: 'Dans ton histoire…', ariaLabel: 'Ce qui s’y passe', oninput: () => maj({ note: note.value }) });
        const rep = [e.a != null ? `Repère : vers ${pc(e.a)}` : '', reel != null ? `chez toi : ${pc(reel)}` : ''].filter(Boolean).join(', ');
        return el('div', { className: 'temps' }, nom, e.aide ? el('p', { textContent: e.aide }) : null, note, rep ? el('p', { className: 'rep', textContent: rep }) : null, depot(e.id),
          ici.length ? null : el('button', { type: 'button', textContent: 'Retirer l’étape', onclick: () => { const av = etapes(); ecrireE(av.filter(o => o.id !== e.id)); peindre(); toast('Étape retirée', 'Annuler', () => { ecrireE(av); peindre(); }); } }));
      }))];
  }

  const CH = [['objectif', 'Qui veut quoi dans cette scène ?'], ['obstacle', 'Qu’est-ce qui résiste ?'], ['change', 'Qu’est-ce qui a changé à la fin ?']];
  let ouvertes = new Set();
  function listeScenes() {
    const h = hist(), m = h.modele, F = fils();
    return [el('div', { className: 'barreE' }, el('button', { type: 'button', className: 'ia', id: 'lireScenes', textContent: 'Remplir d’après mon texte', onclick: lireScenes }), el('button', { type: 'button', id: 'stopStruct', textContent: 'Arrêter', hidden: true, onclick: () => ctl?.abort() }),
      el('span', { className: 'note', textContent: 'Claude ne remplit que les cases vides.' })),
    ...S.map(x => {
      const i = d(x), det = el('details', { className: 'sc-l', open: ouvertes.has(x.i) });
      const al = el('span', { className: 'alerte' });
      const majAl = () => { const c = d(x); al.textContent = !x.mots ? 'à écrire' : c.rienNeChange && !c.change ? 'rien ne change' : c.change ? '' : 'à préciser'; al.hidden = !al.textContent; };
      majAl(); det.ontoggle = () => det.open ? ouvertes.add(x.i) : ouvertes.delete(x.i);
      const champs = CH.map(([k, q]) => { const t = el('textarea', { id: `s${x.i}-${k}`, rows: 2, value: i[k] || '', oninput: () => { A.ecrireScene(x.s, { [k]: t.value }); majAl(); } }); return el('div', {}, el('label', { htmlFor: t.id, textContent: q }), t); });
      const et = el('select', { id: `s${x.i}-etape`, onchange: () => A.ecrireScene(x.s, { etapes: { ...d(x).etapes, [m]: et.value || null } }) }, el('option', { value: '', textContent: 'Pas encore placée' }),
        ...etapes(h).map(e => el('option', { value: e.id, textContent: e.nom, selected: i.etapes?.[m] === e.id })));
      det.append(el('summary', {}, el('b', {}, nomScene(x), el('small', { className: 'note', textContent: ' · ' + ou(x) })), al),
        el('div', { className: 'grille' }, ...champs, el('div', {}, el('label', { htmlFor: et.id, textContent: 'Étape de la charpente' }), et)),
        F.length ? el('div', { className: 'puces' }, ...F.map(f => { const b = el('button', { type: 'button', onclick: () => { tourner(x, f); maj(); } }); const maj = () => { const r = d(x).fils?.[f.id]; b.textContent = f.nom + (r ? ` : ${ROLES[r]}` : ''); b.setAttribute('aria-pressed', !!r); }; maj(); return b; })) : '',
        el('button', { type: 'button', textContent: 'Aller au texte', onclick: () => { $('dlgStruct').close(); A.texteDevant(); A.allerA(x.c.id, x.s.de); } }));
      return det;
    })];
  }

  function tourner(x, f) {
    const O = [undefined, 'pose', 'suit', 'resout'], r = O[(O.indexOf(d(x).fils?.[f.id]) + 1) % 4], n = { ...d(x).fils };
    if (r) n[f.id] = r; else delete n[f.id];
    A.ecrireScene(x.s, { fils: n });
  }
  function etatFil(f) {
    const L = S.filter(x => d(x).fils?.[f.id]);
    if (!L.length) return { L, t: 'pas encore placé' };
    if (L.some(x => d(x).fils[f.id] === 'resout')) return { L, t: 'résolu' };
    const reste = S.length - 1 - L.at(-1).i;
    return { L, t: reste > 0 ? `en suspens depuis ${pl(reste, 'scène')}` : 'en suspens', ouvert: true };
  }
  let propositions = [];
  function tableFils() {
    const F = fils(), nom = el('input', { type: 'text', id: 'nomFil', placeholder: 'La lettre cachée, la dette du père…', ariaLabel: 'Nom du fil', autocomplete: 'off' });
    nom.style.cssText = 'width:min(280px,100%);margin:0';
    const genre = el('select', { id: 'genreFil', ariaLabel: 'Sorte de fil' }, ...GENRES.map(g => el('option', { textContent: g })));
    const f1 = el('form', { className: 'barreE', onsubmit: e => { e.preventDefault(); if (nom.value.trim()) { creerFil(nom.value.trim(), genre.value); peindre(); $('nomFil').focus(); } } }, nom, genre, el('button', { type: 'submit', className: 'plein', textContent: 'Ajouter' }),
      el('button', { type: 'button', className: 'ia', id: 'chercherFils', textContent: 'Chercher les fils dans mon texte', onclick: chercherFils }));
    const out = [f1];
    if (propositions.length) out.push(...propositions.map(p => el('article', { className: 'note-l' }, el('b', { textContent: p.nom }), el('small', { textContent: ` · ${p.genre} · ${p.scenes.map(([i, r]) => `${ROLES[r]} : ${ou(S[i])}`).join(' ; ')}` }), el('p', { textContent: p.pourquoi }),
      el('div', { className: 'ligne' }, el('button', { type: 'button', className: 'plein', textContent: 'Garder ce fil', onclick: () => { const id = creerFil(p.nom, p.genre, p.pourquoi); for (const [i, r] of p.scenes) if (S[i]) A.ecrireScene(S[i].s, { fils: { ...d(S[i]).fils, [id]: r } }); retirerP(p); } }), el('button', { type: 'button', textContent: 'Non', onclick: () => retirerP(p) })))));
    if (!F.length) { out.push(el('p', { className: 'note', textContent: 'Un fil, c’est tout ce que le lecteur attend de voir revenir : une intrigue, un secret, une promesse, un objet montré avec insistance. Donne-leur un nom, puis touche une case pour dire où le fil est posé, suivi et résolu.' })); return out; }
    const tete = el('tr', {}, el('th', { className: 'nom', textContent: 'Fil' })); let av = '';
    for (const x of S) { const t = av === x.c.id ? '' : `Ch. ${A.chapitres().findIndex(c => c.id === x.c.id) + 1}`; av = x.c.id; tete.append(el('th', { title: `${ou(x)} : ${nomScene(x)}` }, el('div', { textContent: t || '\u00a0' }), el('div', { textContent: x.no }))); }
    out.push(el('p', { className: 'note', textContent: 'Grand rond : posé. Petit rond : suivi. Carré : résolu. Touche une case pour changer.' }), el('table', { className: 'fils' }, el('thead', {}, tete), el('tbody', {}, ...F.map(f => {
      const { L, t } = etatFil(f), a = L[0]?.i, b = L.at(-1)?.i;
      const tr = el('tr', {}, el('td', { className: 'nom' }, el('button', { type: 'button', title: 'Modifier ce fil', onclick: () => modifierFil(f) }, f.nom, el('small', { textContent: t }))));
      tr.style.setProperty('--f', f.couleur);
      for (const x of S) {
        const r = d(x).fils?.[f.id], c = el('td', { className: 'c' + (a < b && x.i >= a && x.i <= b ? ' lien' + (x.i === a ? ' debut' : x.i === b ? ' fin' : '') : '') });
        if (r) c.dataset.r = r;
        c.append(el('button', { type: 'button', ariaLabel: `${f.nom}, ${ou(x)} : ${ROLES[r] || 'absent'}`, title: nomScene(x), onclick: () => { tourner(x, f); peindre(); } })); tr.append(c);
      }
      return tr;
    }))));
    return out;
  }
  const retirerP = p => { propositions = propositions.filter(q => q !== p); peindre(); };
  function creerFil(nom, genre, note = '') { const id = M.nouvelId('I'), n = M.tout('fil').length; M.mettre(id, { kind: 'fil', livre: A.livre, nom, genre, note, couleur: TEINTES[n % TEINTES.length], cree: Date.now() + Math.random() }); return id; }
  function modifierFil(f) {
    const z = $('avisClaude'), nom = el('input', { type: 'text', value: f.nom, ariaLabel: 'Nom du fil' }), note = el('textarea', { rows: 2, value: f.note || '', ariaLabel: 'Note', placeholder: 'Ce que le lecteur attend, comment ce sera résolu…' });
    const garder = () => A.modifier(f.id, { nom: nom.value.trim() || f.nom, note: note.value });
    z.replaceChildren(nom, note, el('div', { className: 'ligne' }, el('button', { type: 'button', className: 'plein', textContent: 'Garder', onclick: () => { garder(); z.hidden = true; peindre(); } }),
      el('button', { type: 'button', textContent: 'Supprimer le fil', onclick: () => { A.modifier(f.id, { jete: true }); z.hidden = true; peindre(); toast('Fil supprimé', 'Annuler', () => { A.modifier(f.id, { jete: false }); peindre(); }); } })));
    z.hidden = false; nom.focus();
  }

  /* ---------- rythme : deux graphiques alignés, une colonne par scène ---------- */
  let choisie = null;
  const svg = (t, a, ...e) => { const n = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) n.setAttribute(k, a[k]); n.append(...e); return n; };
  function constats() {
    const V = S.filter(x => x.mots), out = [];
    for (let i = 0; i < V.length;) {
      const t = d(V[i]).tension; let j = i; while (j + 1 < V.length && d(V[j + 1]).tension === t) j++;
      if (t && j - i >= 2) out.push(`Tension égale (${t} sur 5) pendant ${j - i + 1} scènes, de « ${ou(V[i])} » à « ${ou(V[j])} ».`);
      i = j + 1;
    }
    const m = V.map(x => x.mots).sort((a, b) => a - b)[V.length >> 1];
    if (V.length > 3) for (const x of V) if (x.mots > m * 2.5) out.push(`${ou(x)} est bien plus longue que les autres : ${pl(x.mots, 'mot')}, contre ${m} pour une scène moyenne.`);
    return out.slice(0, 5);
  }
  function rythme() {
    const tete = el('div', { className: 'barreE' }, el('button', { type: 'button', className: 'ia', id: 'lireScenes', textContent: 'Estimer la tension avec Claude', onclick: lireScenes }), el('button', { type: 'button', id: 'stopStruct', textContent: 'Arrêter', hidden: true, onclick: () => ctl?.abort() }),
      el('span', { className: 'note', textContent: 'Touche une scène pour la voir ou changer sa tension. Une scène calme n’est pas un défaut : regarde surtout si ça varie.' }));
    if (!S.some(x => x.mots)) return [tete, el('p', { className: 'note', textContent: 'La courbe apparaîtra quand tu auras écrit quelques scènes.' })];
    const G = 44, w = Math.max(32, Math.min(90, ($('etage').clientWidth - G - 12) / S.length)), W = G + w * S.length + 8;
    const T0 = 34, TH = 120, L0 = T0 + TH + 50, LH = 120, H = L0 + LH + 30, max = Math.max(...S.map(x => x.mots));
    const cx = x => G + w * (x.i + .5), yt = t => T0 + TH - (t - 1) / 4 * TH, g = svg('svg', { width: W, height: H, class: 'rythme', role: 'group', 'aria-label': 'Tension et longueur de chaque scène' });
    const txt = (x, y, t, a = {}) => g.append(svg('text', { x, y, ...a }, String(t))), trait = (y, c = 'grille') => g.append(svg('line', { x1: G, x2: W, y1: y, y2: y, class: c }));
    txt(0, 14, 'Tension, de 1 à 5', { class: 'titre' }); txt(0, L0 - 18, 'Longueur, en mots', { class: 'titre' });
    for (const t of [1, 3, 5]) { trait(yt(t)); txt(G - 10, yt(t) + 4, t, { 'text-anchor': 'end' }); }
    trait(L0); trait(L0 + LH, 'base'); txt(G - 6, L0 + 4, max.toLocaleString('fr-FR'), { 'text-anchor': 'end' }); txt(G - 6, L0 + LH + 4, 0, { 'text-anchor': 'end' });
    let av = null;
    for (const x of S) if (x.c.id !== av) { av = x.c.id; const X = G + w * x.i; if (x.i) g.append(svg('line', { x1: X, x2: X, y1: T0 - 8, y2: L0 + LH + 22, class: 'grille' })); txt(X + 5, L0 + LH + 20, 'Ch. ' + (A.chapitres().findIndex(c => c.id === av) + 1)); }
    let bout = []; const tracer = () => { if (bout.length > 1) g.append(svg('polyline', { points: bout.join(' '), class: 'ligneT' })); bout = []; };
    for (const x of S) { const t = d(x).tension; if (t) bout.push(cx(x) + ',' + yt(t)); else tracer(); } tracer();
    for (const x of S) {
      const t = d(x).tension, b = Math.min(24, w - 8), h = x.mots ? Math.max(3, x.mots / max * LH) : 0, y = L0 + LH - h, r = Math.min(4, h);
      if (h) g.append(svg('path', { d: `M${cx(x) - b / 2},${L0 + LH}V${y + r}q0,${-r} ${r},${-r}h${b - 2 * r}q${r},0 ${r},${r}V${L0 + LH}z`, class: 'barreR' }));
      if (t) g.append(svg('circle', { cx: cx(x), cy: yt(t), r: 5, class: 'pointT' }));
      const dire = `${ou(x)}, ${nomScene(x)} : ${pl(x.mots, 'mot')}, ${t ? `tension ${t} sur 5` : 'tension à estimer'}`;
      const z = svg('rect', { x: G + w * x.i, y: T0 - 10, width: w, height: L0 + LH - T0 + 34, class: 'zone', tabindex: 0, role: 'button', 'aria-label': dire, 'aria-pressed': choisie === x.i }, svg('title', {}, dire));
      z.onclick = () => { choisie = x.i; peindre(); $('etage').querySelectorAll('.zone')[x.i]?.focus({ preventScroll: true }); };
      z.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); z.onclick(); } };
      g.append(z);
    }
    const x = S[choisie], out = [tete, el('div', { className: 'cadreR' }, g)];
    if (x) out.push(el('div', { className: 'detailR' }, el('b', { textContent: nomScene(x) }), el('p', { className: 'note', textContent: `${ou(x)}, ${pl(x.mots, 'mot')}` }),
      el('div', { className: 'ligne' }, el('span', { textContent: 'Tension' }), ...[1, 2, 3, 4, 5].map(n => { const b = el('button', { type: 'button', textContent: n, onclick: () => { A.ecrireScene(x.s, { tension: n }); peindre(); } }); b.setAttribute('aria-pressed', d(x).tension === n); return b; }),
        el('button', { type: 'button', textContent: 'Aller au texte', onclick: () => { $('dlgStruct').close(); A.texteDevant(); A.allerA(x.c.id, x.s.de); } }))));
    const C = constats(); if (C.length) out.push(el('ul', { className: 'constats' }, ...C.map(t => el('li', { textContent: t }))));
    out.push(el('details', {}, el('summary', { textContent: 'Voir en tableau' }), el('table', { className: 'tabR' }, el('thead', {}, el('tr', {}, ...['Scène', 'Mots', 'Tension'].map(t => el('th', { textContent: t })))),
      el('tbody', {}, ...S.map(x => el('tr', {}, el('td', { textContent: `${ou(x)} : ${nomScene(x)}` }), el('td', { textContent: x.mots.toLocaleString('fr-FR') }), el('td', { textContent: d(x).tension || '–' })))))));
    return out;
  }

  /* ---------- Claude ---------- */
  let ctl = null;
  const couper = (t, n) => t.length <= n ? t : t.slice(0, n * 0.6) + '\n[…]\n' + t.slice(-n * 0.4);
  const texteS = (x, n) => couper(A.vraiTexte(x.s).join('\n'), n);
  function dossier(avecReseau) {
    const h = hist(), m = h.modele, F = fils(), E = etapes(h);
    return `${avecReseau ? Structure.plus?.() + '\n' : ''}<coeur>\n${COEUR.map(([k, q]) => `${q} ${h.coeur[k] || '(vide)'}`).join('\n')}\n</coeur>\n<charpente modele="${MODELES[m].nom}">\n${E.map(e => `${e.nom} : ${e.note || '(vide)'}`).join('\n')}\n</charpente>\n<fils>\n${F.map(f => `${f.nom} (${f.genre}) : ${etatFil(f).t}${f.note ? '. ' + f.note : ''}`).join('\n') || '(aucun)'}\n</fils>\n<scenes>\n${S.map(x => { const i = d(x); return `[${x.i}] ${ou(x)}, ${x.mots} mots. Résumé : ${i.resume || '(vide)'}. Objectif : ${i.objectif || '(vide)'}. Obstacle : ${i.obstacle || '(vide)'}. Changement : ${i.change || (i.rienNeChange ? 'rien' : '(vide)')}. Étape : ${E.find(e => e.id === i.etapes?.[m])?.nom || '(aucune)'}`; }).join('\n').slice(0, 60000)}\n</scenes>`;
  }
  async function appel(bouton, message, faire) {
    if (ctl) return;
    const msg = $('msgStruct'), s = await A.claude; if (!s) return;
    ctl = new AbortController(); bouton.disabled = true; msg.textContent = message; const stop = $('stopStruct'); if (stop) stop.hidden = false;
    try { msg.textContent = await faire(s, ctl.signal) || ''; } catch (e) { msg.textContent = e?.code === 'cancelled' ? 'Arrêté.' : A.panne(e); }
    ctl = null; bouton.disabled = false; if (stop) stop.hidden = true;
  }
  function montrer(titre, L) {
    const z = $('avisClaude');
    z.replaceChildren(el('div', { className: 'haut' }, el('b', { textContent: titre }), el('button', { type: 'button', textContent: 'Fermer', onclick: () => { z.hidden = true; } })),
      ...L.map(r => el('article', {}, r.ou ? el('b', { textContent: r.ou }) : null, r.constat ? el('p', { textContent: r.constat }) : null, r.question ? el('p', {}, el('i', { textContent: r.question })) : null)));
    z.hidden = false; z.scrollTop = 0;
  }
  const liste = r => (Array.isArray(r) ? r : []).filter(x => x && typeof x === 'object');
  function questionner(e) {
    appel(e.target, 'Claude réfléchit à tes réponses…', async (s, signal) => {
      const r = await s.json(`${A.cadre()}\nTu aides à trouver le cœur d’une histoire en posant des questions, sans jamais inventer l’histoire à la place de l’auteur. À partir de ce qui est écrit, pose 3 questions courtes et précises, en tutoyant, qui touchent aux points encore vides, vagues ou contradictoires. Commence par le plus important.\n${dossier(true)}\nRéponds seulement par un tableau JSON : [{"question":"…"}]`, { signal, cache: false });
      const L = liste(r).filter(x => typeof x.question === 'string').slice(0, 4); if (L.length) montrer('Trois questions', L); return L.length ? '' : 'Claude n’a pas de question.';
    });
  }
  $('avis').onclick = e => appel(e.target, 'Claude lit ton plan et le compare à ton texte…', async (s, signal) => {
    relire(); const ecrites = S.filter(x => x.mots), n = Math.max(600, Math.min(5000, Math.floor(90000 / Math.max(1, ecrites.length))));
    const r = await s.json(`${A.cadre()}\nTu relis la structure d’une histoire comme un bon dramaturge. Le modèle choisi est un repère, pas une obligation : n’exige jamais une étape pour elle-même. Relève au plus 7 points, du plus important au moins important : questions du cœur sans réponse, scènes où rien ne change, fils posés jamais résolus ou résolus sans avoir été posés, longueurs, écarts entre le plan et le texte écrit. Une histoire en cours a le droit d’être incomplète : distingue ce qui manque encore de ce qui pose problème. Ne propose pas de suite, pose une question qui aide à décider. Tutoie.\n${dossier(true)}\n<texte_ecrit>\n${ecrites.map(x => `[${x.i}]\n${texteS(x, n)}`).join('\n\n').slice(0, 100000)}\n</texte_ecrit>\nRéponds seulement par un tableau JSON : [{"ou":"endroit concerné, en clair, sans numéro entre crochets","constat":"une ou deux phrases","question":"une question"}]`, { signal, cache: false });
    const L = liste(r).map(x => ({ ou: String(x.ou || ''), constat: String(x.constat || ''), question: String(x.question || '') })).slice(0, 8);
    montrer(L.length ? 'Ce que Claude a vu' : 'Claude ne voit rien à signaler', L); return '';
  });
  function lireScenes(e) {
    const seulT = etage === 'rythme';
    const V = S.filter(x => x.mots > 40 && (seulT ? !d(x).tension : !d(x).resume || !d(x).objectif || !d(x).obstacle || (!d(x).change && !d(x).rienNeChange) || !d(x).tension));
    if (!V.length) { $('msgStruct').textContent = seulT ? 'Toutes les scènes écrites ont déjà une tension.' : 'Toutes les scènes écrites sont déjà remplies.'; return; }
    appel(e.target, `Claude lit ${pl(V.length, 'scène')}…`, async (s, signal) => {
      let k = 0;
      for (let i = 0; i < V.length; i += 8) {
        const B = V.slice(i, i + 8); $('msgStruct').textContent = `Claude lit les scènes ${i + 1} à ${i + B.length} sur ${V.length}…`;
        const r = await s.json(`${A.cadre()}\nPour chaque scène, dis au présent, en 15 mots au plus par case : ce qui s’y passe, qui veut quoi, ce qui résiste, ce qui a changé entre le début et la fin. Si une case n’a pas de réponse dans le texte, mets null : ne devine pas. Donne aussi la tension ressentie, de 1 (calme) à 5 (très tendue).\n${B.map((x, j) => `<scene n="${j}">\n${texteS(x, 9000)}\n</scene>`).join('\n')}\nRéponds seulement par un tableau JSON : [{"n":0,"resume":"…","objectif":"…","obstacle":"…","change":"…","tension":3}]`, { signal });
        for (const o of liste(r)) {
          const x = B[o.n]; if (!x) continue; const c = {}, a = d(x);
          for (const c1 of ['resume', 'objectif', 'obstacle', 'change']) if (!(a[c1] || '').trim() && typeof o[c1] === 'string' && o[c1].trim()) c[c1] = o[c1].trim();
          if (!a.change && !c.change) c.rienNeChange = true;
          if (o.tension >= 1 && o.tension <= 5) c.tension = Math.round(o.tension);
          A.ecrireScene(x.s, c); k++;
        }
        if (LUES.includes(etage)) { peindre(); $('stopStruct').hidden = false; $('lireScenes').disabled = true; }
      }
      if (LUES.includes(etage)) $('lireScenes').disabled = false;
      return `${pl(k, 'scène')} lue${k > 1 ? 's' : ''}. Corrige ce qui n’est pas juste.`;
    }).then(() => { const b = $('lireScenes'); if (b) b.disabled = false; const t = $('stopStruct'); if (t) t.hidden = true; });
  }
  function chercherFils(e) {
    const V = S.filter(x => x.mots > 20); if (!V.length) { $('msgStruct').textContent = 'Il n’y a pas encore assez de texte.'; return; }
    const n = Math.max(500, Math.floor(130000 / V.length)), coupe = V.some(x => A.vraiTexte(x.s).join('\n').length > n);
    appel(e.target, 'Claude cherche les fils…', async (s, signal) => {
      const r = await s.json(`${A.cadre()}\nRepère les fils narratifs de ce texte : intrigues, mystères, promesses faites au lecteur, relations qui évoluent, et objets ou détails montrés avec assez d’insistance pour qu’on attende leur retour. Au plus 8, seulement ceux qui comptent. Ignore ceux déjà suivis : ${fils().map(f => f.nom).join(', ') || 'aucun'}. Pour chacun, dis dans quelles scènes il est posé, suivi, résolu.\n${V.map(x => `<scene n="${x.i}">\n${texteS(x, n)}\n</scene>`).join('\n')}\nRéponds seulement par un tableau JSON : [{"nom":"quatre mots au plus","genre":"${GENRES.join('|')}","pourquoi":"ce que le lecteur attend, une phrase","scenes":[{"n":0,"role":"pose|suit|resout"}]}]`, { signal });
      propositions = liste(r).filter(p => typeof p.nom === 'string' && Array.isArray(p.scenes)).slice(0, 10).map(p => ({ nom: p.nom.trim(), genre: GENRES.includes(p.genre) ? p.genre : GENRES[0], pourquoi: String(p.pourquoi || ''), scenes: p.scenes.filter(q => S[q?.n] && ROLES[q.role]).map(q => [q.n, q.role]) })).filter(p => p.nom && p.scenes.length);
      if (etage === 'fils') peindre();
      return (propositions.length ? `${pl(propositions.length, 'fil')} trouvé${propositions.length > 1 ? 's' : ''} : garde ceux qui comptent.` : 'Claude n’a pas trouvé d’autre fil.') + (coupe ? ' Les longues scènes ont été lues en partie.' : '');
    });
  }
  window.Structure = { etages: PEINDRE, aller: e => { etage = e; }, plus: null, creerFil, relire: () => { relire(); return S; }, d, nomScene, ou, dossier, fils, etatFil };
}
