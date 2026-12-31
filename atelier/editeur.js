// L'éditeur : paragraphes <p>, italique <i>, typographie pendant la frappe, annulation maison.
{
  const { TIRET, I1, I2, frappe, nettoyer, nettoyerHtml, versHtml, versInterne, nu, estReplique, estScene } = Typo;
  const ed = document.getElementById('ed');
  let surChange = () => {}, surMot = () => {};
  let passe = [], futur = [], dernier = { t: 0, type: '' };

  /* ---------- lecture et affichage ---------- */
  const BLOC = /^(P|DIV|LI|H[1-6]|BLOCKQUOTE|TR|UL|OL|TABLE|TBODY|SECTION|ARTICLE|PRE|BODY)$/;
  // Texte interne (italiques en signes invisibles), une ligne par paragraphe.
  function extraire(noeud, brut) {
    let r = '';
    (function va(n, it) {
      if (n.nodeType === 3) {
        const t = brut ? n.data.replace(/[\r\n]+/g, ' ') : n.data.replace(/[ \t\r\n]+/g, ' ');
        if (t) r += it ? I1 + t + I2 : t;
        return;
      }
      if (n.nodeType !== 1 || /^(STYLE|SCRIPT|HEAD|TITLE|META|LINK)$/.test(n.nodeName)) return;
      if (n.nodeName === 'BR') { r += '\n'; return; }
      const bloc = BLOC.test(n.nodeName);
      if (bloc && r && !r.endsWith('\n')) r += '\n';
      const fs = n.style?.fontStyle;
      const i2 = fs === 'normal' ? false : it || fs === 'italic' || n.nodeName === 'I' || n.nodeName === 'EM';
      for (const c of n.childNodes) va(c, i2);
      if (bloc && !r.endsWith('\n')) r += '\n';
    })(noeud, false);
    return r.replaceAll(I2 + I1, '');
  }
  const lire = () => {
    const r = [];
    for (const c of ed.childNodes) {
      let t = extraire(c, true).replace(/\n$/, '');
      for (const l of t.split('\n')) r.push(versHtml(l));
    }
    return r.length ? r : [''];
  };
  const classe = p => {
    const t = p.textContent, c = estScene(t) ? 'sc' : estReplique(t) ? 'd' : '';
    if (p.className !== c) p.className = c;
  };
  const elP = h => { const p = document.createElement('p'); p.innerHTML = h || '<br>'; classe(p); return p; };
  function afficher(paras) {
    ed.replaceChildren(...(paras.length ? paras : ['']).map(elP));
    vide();
  }
  const vide = () => ed.classList.toggle('nu', ed.children.length <= 1 && !ed.textContent);

  /* ---------- curseur : {p, o} dans le texte sans balises ---------- */
  function point(n, o) {
    let p = n;
    if (n === ed) return { p: Math.min(o, Math.max(0, ed.childNodes.length - 1)), o: 0 };
    while (p && p.parentNode !== ed) p = p.parentNode;
    if (!p) return null;
    const r = document.createRange(); r.setStart(p, 0);
    if (n === p && p.nodeType === 3) return { p: [...ed.childNodes].indexOf(p), o };
    r.setEnd(n, o);
    return { p: [...ed.childNodes].indexOf(p), o: r.toString().length };
  }
  function selection() {
    const s = getSelection();
    if (!s.rangeCount || !ed.contains(s.anchorNode)) return null;
    const r = s.getRangeAt(0);
    const a = point(r.startContainer, r.startOffset), b = point(r.endContainer, r.endOffset);
    return a && b ? { a, b } : null;
  }
  function noeud(p, o) {
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    let n, d = null;
    while ((n = w.nextNode())) { d = n; if (o <= n.length) return [n, o]; o -= n.length; }
    return d ? [d, d.length] : [p, 0];
  }
  function plage(a, b = a) {
    const r = document.createRange();
    const pa = ed.children[Math.min(a.p, ed.children.length - 1)], pb = ed.children[Math.min(b.p, ed.children.length - 1)];
    r.setStart(...noeud(pa, a.o)); r.setEnd(...noeud(pb, b.o));
    return r;
  }
  function choisir(a, b = a) {
    const s = getSelection(); s.removeAllRanges(); s.addRange(plage(a, b));
  }

  /* ---------- annulation ---------- */
  const photo = () => ({ paras: lire(), sel: selection() });
  function retenir(type = '') {
    const t = Date.now();
    if (type && type === dernier.type && t - dernier.t < 900) { dernier.t = t; return; }
    dernier = { t, type };
    const f = photo(), h = passe[passe.length - 1];
    if (h && h.paras.length === f.paras.length && h.paras.every((x, i) => x === f.paras[i])) return;
    passe.push(f); if (passe.length > 200) passe.shift();
    futur = [];
  }
  function remettre(de, vers) {
    if (!de.length) return;
    const ici = photo();
    let e = de.pop();
    if (de.length && e.paras.join('\n') === ici.paras.join('\n')) e = de.pop();
    vers.push(ici);
    afficher(e.paras);
    if (e.sel) { ed.focus({ preventScroll: true }); choisir(e.sel.a, e.sel.b); }
    dernier = { t: 0, type: '' };
    surChange();
  }
  const annuler = () => remettre(passe, futur), retablir = () => remettre(futur, passe);

  /* ---------- couper et insérer ---------- */
  function couper(s, o) {
    let i = 0, k = 0, it = false;
    for (; i < s.length && k < o; i++) { if (s[i] === I1) it = true; else if (s[i] === I2) it = false; else k++; }
    return it ? [s.slice(0, i) + I2, I1 + s.slice(i)] : [s.slice(0, i), s.slice(i)];
  }
  // Remplace la zone a-b par des lignes (texte interne).
  function remplacer(a, b, lignes) {
    retenir();
    const P = lire().map(versInterne);
    const debut = couper(P[a.p], a.o)[0], fin = couper(P[b.p], b.o)[1];
    const L = [...lignes];
    const o = nu(L[L.length - 1]).length + (L.length === 1 ? a.o : 0);
    L[0] = debut + L[0]; L[L.length - 1] += fin;
    P.splice(a.p, b.p - a.p + 1, ...L);
    afficher(P.map(versHtml));
    const c = { p: a.p + L.length - 1, o };
    choisir(c); surChange();
    return c;
  }

  /* ---------- frappe ---------- */
  function corriger() {
    const s = selection();
    if (!s || s.a.p !== s.b.p || s.a.o !== s.b.o) return;
    const p = ed.children[s.a.p];
    if (!p) return;
    const f = frappe(p.textContent.slice(0, s.a.o));
    if (!f) return;
    dernier = { t: 0, type: '' }; retenir();
    const r = plage({ p: s.a.p, o: s.a.o - f.del }, s.a);
    r.deleteContents();
    if (f.ins) {
      const [n, o] = [r.startContainer, r.startOffset];
      if (n.nodeType === 3) n.insertData(o, f.ins); else r.insertNode(document.createTextNode(f.ins));
    }
    p.normalize();
    choisir({ p: s.a.p, o: s.a.o - f.del + f.ins.length });
  }
  function entree() {
    dernier = { t: 0, type: '' }; retenir();
    const s = getSelection(); if (!s.rangeCount) return;
    let r = s.getRangeAt(0);
    if (!r.collapsed) { const z = selection(); remplacer(z.a, z.b, ['']); r = getSelection().getRangeAt(0); }
    const z = selection(); if (!z) return;
    const p = ed.children[z.a.p], t = p.textContent;
    if (t.trim() === '—') { p.innerHTML = '<br>'; classe(p); choisir({ p: z.a.p, o: 0 }); surChange(); return; }  // fin du dialogue
    const fin = z.a.o >= t.length;
    const [x, y] = couper(versInterne(lire()[z.a.p]), z.a.o);
    const n1 = elP(versHtml(x)), n2 = elP(versHtml(fin && estReplique(t) ? TIRET : y));
    p.replaceWith(n1, n2);
    choisir({ p: z.a.p + 1, o: fin && estReplique(t) ? TIRET.length : 0 });
    n2.scrollIntoView({ block: 'nearest' });
    vide(); surChange();
  }

  ed.addEventListener('beforeinput', e => {
    const t = e.inputType;
    if (t === 'historyUndo') { e.preventDefault(); annuler(); return; }
    if (t === 'historyRedo') { e.preventDefault(); retablir(); return; }
    if ((t === 'insertParagraph' || t === 'insertLineBreak') && !e.isComposing) { e.preventDefault(); entree(); return; }
    if (/^format(?!Italic)/.test(t) || t === 'insertFromDrop' || t === 'deleteByDrag') { e.preventDefault(); return; }
    if (t === 'deleteContentBackward' && !e.isComposing) {
      const s = selection(), p = s && ed.children[s.a.p];
      if (p && s.a.p === s.b.p && s.a.o === s.b.o && s.a.o && p.textContent.trim() === '—') {
        e.preventDefault(); retenir(); p.innerHTML = '<br>'; classe(p); choisir({ p: s.a.p, o: 0 }); surChange(); return;
      }
    }
    retenir(t.startsWith('insert') ? (e.data === ' ' ? '' : 'ins') : 'del');
  });
  function apres(e) {
    if ([...ed.childNodes].some(n => n.nodeName !== 'P') || !ed.childNodes.length) {
      const s = selection(); afficher(lire()); if (s) choisir(s.a);
    }
    if (!e.isComposing && (e.type === 'compositionend' || /^insert(Text|CompositionText|ReplacementText)$/.test(e.inputType))) corriger();
    const s = selection(); if (s && ed.children[s.a.p]) classe(ed.children[s.a.p]);
    vide(); surChange();
  }
  ed.addEventListener('input', apres);
  ed.addEventListener('compositionend', apres);
  ed.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'z') { e.preventDefault(); e.shiftKey ? retablir() : annuler(); }
    else if (k === 'y') { e.preventDefault(); retablir(); }
  });
  ed.addEventListener('paste', e => {
    e.preventDefault();
    const h = e.clipboardData.getData('text/html'), t = e.clipboardData.getData('text/plain');
    let L = (h ? extraire(new DOMParser().parseFromString(h, 'text/html').body, false) : t.replace(/\r/g, '')).split('\n');
    if (L.length > 1) L = L.filter(x => nu(x).trim());
    if (!L.length) return;
    const bords = L.length === 1 ? [L[0].match(/^ */)[0] && ' ', L[0].trim() && L[0].match(/ *$/)[0] && ' '] : ['', ''];
    L = L.map(nettoyer); L[0] = bords[0] + L[0]; L[L.length - 1] += bords[1];
    const s = selection(); if (!s) return;
    const c = remplacer(s.a, s.b, L);
    ed.children[c.p].scrollIntoView({ block: 'nearest' });
  });

  /* ---------- mot touché, passage choisi ---------- */
  let min;
  const guetter = () => { clearTimeout(min); min = setTimeout(() => {
    const s = selection();
    if (!s || s.a.p !== s.b.p) return surMot(null);
    const p = ed.children[s.a.p]; if (!p) return surMot(null);
    const t = p.textContent;
    let { o: a } = s.a, { o: b } = s.b;
    const L = c => c && /[\p{L}-]/u.test(c);
    if (a === b) { while (L(t[a - 1])) a--; while (L(t[b])) b++; }
    else { while (/\s/.test(t[a] || '')) a++; while (b > a && /\s/.test(t[b - 1])) b--; }
    const texte = t.slice(a, b);
    if (!/\p{L}{2}/u.test(texte)) return surMot(null);
    surMot({ p: s.a.p, a, b, texte, phrase: t, mot: /^[\p{L}-]+$/u.test(texte), rect: plage({ p: s.a.p, o: a }, { p: s.a.p, o: b }).getBoundingClientRect() });
  }, 60); };
  ed.addEventListener('click', guetter);
  document.addEventListener('selectionchange', () => {
    const s = getSelection();
    if (s.rangeCount && !s.isCollapsed && ed.contains(s.anchorNode)) guetter();
  });

  const zone = f => {
    retenir();
    const s = selection() || { a: { p: 0, o: 0 }, b: { p: 0, o: 0 } };
    const P = lire(); f(P, s); afficher(P); choisir(s.a, s.b); surChange();
  };
  window.Editeur = {
    el: ed, lire, choisir, plage, annuler, retablir, selection,
    brancher(h) { surChange = h.surChange; surMot = h.surMot; },
    ouvrir(paras) { passe = []; futur = []; afficher(paras); },
    rafraichir(paras) { const s = selection(); afficher(paras); if (s) choisir(s.a, s.b); },
    dialogue: () => zone((P, s) => {
      const on = !estReplique(nu(P[s.a.p]));
      for (let i = s.a.p; i <= s.b.p; i++) {
        const x = versInterne(P[i]).replace(/^([\uE000\uE001]*)[—–-][ \u00A0]*/, '$1');
        const avant = nu(P[i]).length;
        P[i] = versHtml((on ? TIRET : '') + x);
        const d = nu(P[i]).length - avant;
        if (i === s.a.p) s.a.o = Math.max(0, s.a.o + d);
        if (i === s.b.p) s.b.o = Math.max(0, s.b.o + d);
      }
    }),
    italique() { retenir(); document.execCommand('italic'); },
    scene: () => zone((P, s) => {
      const i = nu(P[s.b.p]).trim() ? s.b.p + 1 : s.b.p;
      P.splice(i, i === s.b.p ? 1 : 0, '* * *', '');
      s.a = s.b = { p: i + 1, o: 0 };
    }),
    nettoyer() {
      const av = lire(), ap = av.map(nettoyerHtml).filter(x => nu(x).trim());
      const n = av.filter(x => nu(x).trim() && !ap.includes(x)).length + (av.length - ap.length);
      if (n) { retenir(); afficher(ap); surChange(); }
      return n;
    },
    inserer: (s, L) => remplacer(s.a, s.b, L),
    remplacer: (p, a, b, texte) => remplacer({ p, o: a }, { p, o: b }, [texte]),
  };
}
