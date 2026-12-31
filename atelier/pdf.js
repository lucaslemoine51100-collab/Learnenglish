// Lit un PDF de roman : rend les chapitres et les paragraphes, sans numéros de page, en-têtes ni césures.
// Un PDF ne contient que des bouts de texte posés sur une page : les paragraphes sont retrouvés d'après leur place.
{
  const { I1, I2 } = Typo;
  let lib;
  // Le moteur tourne dans la page même : la fenêtre de Claude n'autorise pas toujours un fil à part.
  const moteur = () => lib ??= Promise.all([import('./pdfjs/pdf.min.js'), import('./pdfjs/pdf.worker.min.js')]).then(([l, w]) => { globalThis.pdfjsWorker = w; return l; }).catch(e => { lib = null; throw e; });
  const nu = s => s.replaceAll(I1, '').replaceAll(I2, '');
  const mode = (L, poids = () => 1) => { const m = new Map(); for (const x of L) m.set(x.k, (m.get(x.k) || 0) + poids(x)); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0]; };

  /* ---------- lignes d'une page ---------- */
  async function lignes(page, n) {
    const { items } = await page.getTextContent(), ital = new Map();
    try {      // les noms de police ne sont connus qu'après lecture des tracés
      await page.getOperatorList();
      for (const f of new Set(items.map(i => i.fontName))) if (f && page.commonObjs.has(f)) { const o = page.commonObjs.get(f); ital.set(f, !!o.italic || /ital|obliq/i.test(o.name || '')); }
    } catch {}
    const L = [];
    for (const i of items) {
      if (!i.str || !i.transform) continue; const [a, b, c, , x, y] = i.transform; if (Math.abs(b) > Math.abs(a) * .2) continue;   // texte penché ou vertical : filigrane
      const h = Math.hypot(a, b) || i.height, d = L.at(-1), m = { x, x1: x + i.width, h, t: i.str, it: !!ital.get(i.fontName) || Math.abs(c) > Math.abs(a) * .12 };
      const l = d && Math.abs(d.y - y) < Math.max(d.h, h) * .45 ? d : i.str.trim() ? L.findLast(l => Math.abs(l.y - y) < Math.min(l.h, h) * .25) : null;
      if (l) { l.m.push(m); if (h > l.h) { l.h = h; l.y = y; } } else if (i.str.trim()) L.push({ y, h, m: [m], page: n });
    }
    return L.sort((a, b) => b.y - a.y).map(l => {
      l.m.sort((a, b) => a.x - b.x); let t = '', fin = null;
      for (const m of l.m) {
        if (fin != null && m.x - fin > l.h * .14 && !/\s$/.test(nu(t)) && !/^\s/.test(m.t)) t += ' ';
        t += m.it && m.t.trim() ? I1 + m.t + I2 : m.t; if (m.t.trim()) fin = m.x1;
      }
      t = t.replaceAll('\u0000', '').normalize('NFC').replace(/[ﬀ-ﬆ]/g, c => c.normalize('NFKC')).replace(/\s+/g, ' ').replaceAll(I2 + I1, '').replaceAll(I2 + ' ' + I1, ' ').trim();
      const P = l.m.filter(m => m.t.trim());
      return { page: n, y: l.y, h: Math.round(l.h * 2) / 2, x0: P[0].x, x1: Math.max(...P.map(m => m.x1)), t };
    }).filter(l => nu(l.t).trim());
  }

  /* ---------- en-têtes, pieds de page, sommaire ---------- */
  const NUM = /^[-–—\s]*(?:page\s+)?(\d{1,4})(?:\s*(?:\/|sur)\s*\d+)?[-–—.\s]*$/i;
  const CHAP = /^(chapitre|chap\.|partie|livre|acte)\s+(\d{1,3}|[ivxlc]+|premi[eè]re?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente)(?![\p{L}\d])/iu;
  const SEUL = /^(prologue|épilogue|avant-propos|préface|postface|introduction|remerciements|(première|deuxième|seconde|troisième|quatrième|cinquième|dernière) partie)\s*$/iu;
  const PARTIE = /^(partie|livre|acte)\s|partie\s*$/i;
  function eplucher(pages) {
    for (let tour = 0; tour < 3; tour++) {
      const bords = pages.flatMap((P, i) => P.length ? [...new Set([P[0], P.at(-1)])].map(l => ({ l, i, t: nu(l.t) })) : []), vus = new Map(), nums = new Map(), oter = new Set();
      for (const b of bords) {
        const y = Math.round(b.l.y / 6), n = b.t.match(NUM);
        if (n) { const k = +n[1] - b.i; (nums.get(k) || nums.set(k, []).get(k)).push(b); }
        else { const k = y + '|' + (CHAP.test(b.t) ? b.t : b.t.replace(/^\d+\s+|\s+\d+$/g, '')); for (const j of [k]) (vus.get(j) || vus.set(j, []).get(j)).push(b); }
      }
      // Un numéro de page avance avec les pages ; un numéro de chapitre, non.
      for (const G of nums.values()) if (G.length >= 3 || (pages.length < 6 && G.length >= Math.min(2, pages.length) )) for (const b of G) oter.add(b.l);
      for (const G of vus.values()) if (new Set(G.map(b => b.i)).size >= Math.max(3, Math.min(6, pages.length * .05))) for (const b of G) oter.add(b.l);
      if (!oter.size) break;
      pages = pages.map(P => P.filter(l => !oter.has(l)));
    }
    return pages.map(P => P.filter(l => !/(\.\s?|…\s?){4,}\s*\d+\s*$/.test(nu(l.t))));      // lignes de sommaire
  }

  /* ---------- paragraphes ---------- */
  const COUPE = /^(il|ils|elle|elles|on|je|tu|nous|vous|ce|moi|toi|lui|leur|le|la|les|y|en|t|là|ci|même|mêmes|être|dessus|dessous|dedans|dehors|delà)(?!\p{L})/iu;
  function structurer(pages) {
    const T = pages.flat(); if (!T.length) return [];
    const corps = mode(T.map(l => ({ k: l.h, n: l.t.length })), x => x.n), tout = nu(T.map(l => l.t).join(' ')).toLowerCase();
    const pas = []; for (const P of pages) for (let i = 1; i < P.length; i++) if (P[i].h === corps && P[i - 1].h === corps) pas.push(P[i - 1].y - P[i].y);
    const pitch = pas.length ? pas.sort((a, b) => a - b)[Math.floor(pas.length * .4)] : corps * 1.3;
    for (const P of pages) {      // marges de chaque page : les pages paires et impaires n'ont pas les mêmes
      const B = P.filter(l => l.h === corps && l.t.length > 25), xs = B.map(l => l.x0).sort((a, b) => a - b), g = xs.find((x, i) => i + 1 < xs.length ? xs[i + 1] - x < 2 : true), d = Math.max(...B.map(l => l.x1));
      P.g = g; P.d = B.length > 2 ? d : null;
    }
    const larg = Math.max(...pages.map(P => P.d && P.g != null ? P.d - P.g : 0)) || Math.max(...T.map(l => l.x1 - l.x0));
    const gm = Math.min(...pages.map(P => P.g ?? Infinity));
    for (const P of pages) { P.g ??= gm < Infinity ? gm : Math.min(...P.map(l => l.x0)); if (!P.d || P.d - P.g < larg * .93) P.d = P.g + larg; }

    const blocs = [];                        // {titre} | {scene} | {t}
    let cour = null, prec = null, precP = null; const sauts = [], fins = { gap: 0, tout: 0 };
    for (const P of pages) P.forEach((l, i) => {
      const t = nu(l.t).trim(), av = i ? P[i - 1].y - l.y : null, haut = av == null, ecart = haut || av > pitch * 1.6;
      const centre = Math.abs((l.x0 + l.x1) / 2 - (P.g + P.d) / 2) < corps * .8 && l.x0 > P.g + corps * 2 && l.x1 < P.d - corps;
      if (!/[\p{L}\d]/u.test(t) && t.length < 12 && /[*⁂~•#◆❖⁎—–-]/.test(t) && !/^[—–-]\s*[.!?…]/.test(t)) { blocs.push({ scene: 1 }); cour = prec = null; return; }
      const suite = !!blocs.at(-1)?.titre && !cour && prec && prec.page === l.page && av < pitch * 6;
      const numero = /^(\d{1,3}|[IVXLC]{1,7})\.?$/.test(t) && (centre || l.h > corps * 1.15) && ecart;
      const gros = l.h >= corps * 1.18 && t.length < 90 && !/[,;]$/.test(t), nomme = t.length < 80 && ecart && (CHAP.test(t) || SEUL.test(t)) && !/[.,;!?…]$/.test(t.replace(/\.$/, m => t.length < 16 ? '' : m)) && (centre || l.h > corps || t.length < 40);
      if (numero || gros || nomme || (suite && centre && t.length < 60 && CHAP.test(blocs.at(-1).titre) && !/[.!?…]$/.test(t))) {
        if (suite && blocs.at(-1)) { const b = blocs.at(-1), n = prec.h === l.h && gros && !CHAP.test(nu(prec.t)) && !/^(\d+|[IVXLC]+)\.?$/.test(nu(prec.t)); b.titre += (n ? ' ' : ' : ') + t; } else blocs.push({ titre: t });
        cour = null; prec = l; precP = P; return;
      }
      let neuf = !cour;
      if (cour) {
        const place = precP.d - prec.x1, m1 = t.split(' ')[0].length * (l.x1 - l.x0) / Math.max(1, t.length);
        neuf = /^[—–](?!\p{L})|^- /u.test(t) && (l.x0 > P.g + 1 || place > m1 + corps * .6 || /[.!?…:»]$/.test(nu(prec.t))) || l.x0 > P.g + corps * .7 || (place > m1 + corps * .6 && (/[.!?…:»*)]$/.test(nu(prec.t)) || !/^\p{Ll}/u.test(t))) || (!haut && av > pitch * 1.45);
        if (neuf) { fins.tout++; if (!haut && av > pitch * 1.45) { fins.gap++; if (av > pitch * 1.7) sauts.push(blocs.length); } }
      }
      if (neuf) { cour = { t: l.t }; blocs.push(cour); }
      else {
        const a = nu(cour.t), c = a.match(/(\p{L}+)[-\u2010\u00AD]$/u), s = t.match(/^\p{Ll}+/u);
        if (c && s) {
          const garde = !a.endsWith('\u00AD') && (COUPE.test(t) || tout.includes(` ${c[1]}-${s[0]}`.toLowerCase()));
          cour.t = (garde ? cour.t : cour.t.replace(/[-\u2010\u00AD]([\uE000\uE001]*)$/, '$1')) + l.t;
        } else cour.t += (/[-\u2010]$/.test(a) && /\p{L}-$/u.test(a) ? '' : ' ') + l.t;
      }
      prec = l; precP = P;
    });
    // Une ligne blanche marque un changement de scène, sauf si tous les paragraphes sont espacés.
    const S = fins.tout && fins.gap / fins.tout < .15 ? new Set(sauts) : new Set();
    const ch = [{ titre: '', paras: [] }];
    blocs.forEach((b, i) => {
      if (b.titre) return ch.push({ titre: b.titre.replace(/\s+/g, ' ').slice(0, 120), paras: [] });
      const P = ch.at(-1).paras; if (b.scene || S.has(i)) { if (P.length && P.at(-1) !== '* * *') P.push('* * *'); if (b.scene) return; }
      P.push(Typo.versHtml(b.t.replaceAll(I2 + I1, '').replaceAll(I2 + ' ' + I1, ' ')));
    });
    // Page de titre et sommaire : titres sans texte, écartés. Le nom d'une partie passe au chapitre qui la suit.
    const out = []; let partie = '';
    for (const c of ch) { if (c.paras.at(-1) === '* * *') c.paras.pop(); if (!c.paras.length) { if (PARTIE.test(c.titre)) partie = c.titre; continue; } if (partie) { c.titre = [partie, c.titre].filter(Boolean).join(' : '); partie = ''; } out.push(c); }
    // Avant le premier vrai chapitre, quelques mots : la page de titre (titre, auteur, nombre de signes).
    const k = out.findIndex(c => CHAP.test(c.titre) || SEUL.test(c.titre) || /^(\d+|[IVXLC]+)\.?( :|$)/.test(c.titre));
    if (k > 0 && out.length > k + 1 && out.slice(0, k).flatMap(c => c.paras).join('').length < 200) { out.splice(0, k); out.pageDeTitre = true; }
    return out;
  }

  async function lire(donnees, avance) {
    const l = await moteur(), tache = l.getDocument({ data: new Uint8Array(donnees), isEvalSupported: false, disableFontFace: true, fontExtraProperties: true, useWorkerFetch: false, verbosity: 0 });
    let doc; try { doc = await tache.promise; } catch (e) { throw { code: e?.name === 'PasswordException' ? 'protege' : 'illisible' }; }
    const pages = [];
    try { for (let n = 1; n <= doc.numPages; n++) { const p = await doc.getPage(n); pages.push(await lignes(p, n)); p.cleanup(); if (n % 10 === 0 || n === 1) avance?.(n, doc.numPages); } } finally { tache.destroy(); }
    if (pages.flat().reduce((k, x) => k + x.t.length, 0) < 15 * pages.length) throw { code: 'image' };
    return structurer(eplucher(pages));
  }
  window.Pdf = { lire };
}
