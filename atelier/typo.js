// Règles de typographie française. Aucune dépendance à la page : testé par tests/typo.test.js
(function (root) {
  const NB = '\u00A0';      // espace insécable (deux-points, guillemets, après le tiret)
  const FINE = '\u202F';    // espace fine insécable (; ! ?)
  const TIRET = '—' + NB;
  // Les italiques voyagent dans le texte sous forme de deux signes invisibles.
  const I1 = '\uE000', I2 = '\uE001';
  const SP = '[ \\t\u00A0\u202F\u2009]';
  const LETTRE = /[\p{L}]/u;

  const estReplique = s => /^[\uE000\uE001]*—/.test(s);
  const estScene = s => /^\s*(\*\s*){1,3}$|^\s*⁂\s*$/.test(s);
  const ouvert = s => s.lastIndexOf('«') > s.lastIndexOf('»');

  /* Correction pendant la frappe. `av` = texte du paragraphe avant le curseur.
     Rend {del, ins} (signes à retirer avant le curseur, texte à mettre) ou null. */
  function frappe(av) {
    const n = av.length, c = av[n - 1];
    let m;
    if ((m = av.match(/^\s*(--|[-–][ \u00A0]|—[ \u00A0]?[ ])$/))) return { del: n, ins: TIRET };
    if ((m = av.match(/^\s*[-–—](\p{L}|«)$/u))) return { del: n, ins: TIRET + m[1] };
    if (c === "'") return { del: 1, ins: '’' };
    if (c === '"' || c === '“' || c === '”') {
      const corps = av.slice(0, -1);
      if (ouvert(corps)) {
        const esp = corps.match(new RegExp(SP + '*$'))[0].length;
        return { del: 1 + esp, ins: NB + '»' };
      }
      return { del: 1, ins: '«' + NB };
    }
    if (c === '«') return { del: 1, ins: '«' + NB };
    if (c === ' ' && /«\u00A0 $/.test(av)) return { del: 1, ins: '' };
    if (c === '»') {
      const esp = av.slice(0, -1).match(new RegExp(SP + '*$'))[0].length;
      return av.slice(-2) === NB + '»' ? null : { del: 1 + esp, ins: NB + '»' };
    }
    if (av.endsWith('...')) return { del: 3, ins: '…' };
    if (';!?:'.includes(c) && c) {
      const corps = av.slice(0, -1);
      if (!corps || /[!?]$/.test(corps)) return null;
      const esp = corps.match(new RegExp(SP + '*$'))[0].length;
      const p = corps[corps.length - esp - 1];
      if (!p) return null;
      if (c === ':' && !esp && /\d/.test(p)) return null;          // 12:30
      if (/[(\[«—]/.test(p)) return null;
      const ins = (c === ':' ? NB : FINE) + c;
      return av.endsWith(ins) && esp === 1 ? null : { del: 1 + esp, ins };
    }
    return null;
  }

  /* Nettoyage d'un paragraphe entier (texte collé ou importé). */
  function nettoyer(s) {
    if (estScene(s)) return '* * *';
    s = s.replace(/[\u200B\u00AD\uFEFF]/g, '').replace(/[\t\u2009 ]+/g, ' ').trim();
    s = s.replace(/^([\uE000\uE001]*)(?:--|[-–—])(?!\d)[ \u00A0\u202F]*(?=\S)/, '$1' + TIRET);
    s = s.replace(/'/g, '’').replace(/\.{3,}/g, '…');
    s = s.replace(/ (?:--|-) /g, ' – ');
    let r = '';
    for (const c of s) {
      if (/["“”]/.test(c)) r += ouvert(r) ? '»' : '«';
      else r += c;
    }
    s = r;
    s = s.replace(/«[ \u00A0\u202F]*/g, '«' + NB).replace(/[ \u00A0\u202F]*»/g, NB + '»');
    // Ponctuation double : jamais entre deux signes déjà collés, ni dans 12:30 ou http://
    s = s.replace(/([^\s!?;:([«—\uE000])([\uE000\uE001]*)[ \u00A0\u202F]*([;!?])/g, (m, a, t, p) => a + t + FINE + p);
    s = s.replace(/([^\s:([«—\uE000])([\uE000\uE001]*)([ \u00A0\u202F]*):(?!\/\/)/g, (m, a, t, e) =>
      !e && /\d/.test(a) ? m : a + t + NB + ':');
    s = s.replace(/ +([,.…](?!\d))/g, '$1');
    s = s.replace(/ {2,}/g, ' ');
    return s;
  }

  /* Texte dicté : les consignes parlées deviennent de la mise en page. Rend des lignes. */
  function dicter(s) {
    const D = '(?<!\\p{L})', F = '(?!\\p{L})';
    const r = (m, par) => { s = s.replace(new RegExp(D + '(?:' + m + ')' + F + '[ ]*[.,]?', 'giu'), par); };
    s = s.replace(/[\u2019]/g, "'").replace(/\r/g, '');
    r("point (?:à|a) la ligne", '.\n');
    r("(?:retour )?(?:à|a) la ligne|nouvelle ligne|nouveau paragraphe", '\n');
    r("nouvelle réplique|tiret de dialogue", '\n— ');
    r("(?:nouvelle scène|changement de scène)", '\n* * *\n');
    r("(?:ouvrir|ouvre|ouvrez) les guillemets", ' «');
    r("(?:fermer|ferme|fermez) les guillemets", '» ');
    r("point d'interrogation", '?'); r("point d'exclamation", '!');
    r("(?:trois petits points|points de suspension)", '…'); r("point[ -]virgule", ';');
    // « tiret » seulement en début de phrase : ailleurs, c'est peut-être le mot.
    s = s.replace(/(^|[.!?…»\n])[ ]*tiret(?!\p{L})[ ]*[,.]?[ ]*/giu, '$1\n— ');
    s = s.replace(/ +([.,?!;…])/g, '$1').replace(/([.!?])\.(?=\s|$)/g, '$1');
    return s.split('\n').map(l => nettoyer(l)).filter(l => l && l.trim() !== '—' && l !== '.')
      .map((l, i) => !i && !estReplique(l) ? l : l.replace(/^((?:—\u00A0)?(?:«\u00A0)?)(\p{Ll})/u, (m, a, c) => a + c.toUpperCase()));
  }

  // Stockage : « <i> » pour l'italique, le reste échappé.
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const versHtml = s => {
    let ouvertI = false, r = '';
    for (const c of s) {
      if (c === I1) { if (!ouvertI) r += '<i>'; ouvertI = true; }
      else if (c === I2) { if (ouvertI) r += '</i>'; ouvertI = false; }
      else r += esc(c);
    }
    return (r + (ouvertI ? '</i>' : '')).replace(/<i><\/i>/g, '');
  };
  const versInterne = h => h.replace(/<i>/g, I1).replace(/<\/i>/g, I2)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const nu = h => versInterne(h).replace(/[\uE000\uE001]/g, '');
  const nettoyerHtml = h => versHtml(nettoyer(versInterne(h)));

  const mots = t => (t.match(/[\p{L}\p{N}]+(?:[-][\p{L}\p{N}]+)*/gu) || []).length;

  root.Typo = { NB, FINE, TIRET, I1, I2, LETTRE, frappe, nettoyer, dicter, nettoyerHtml, versHtml, versInterne, nu, esc, mots, estReplique, estScene };
})(typeof window === 'undefined' ? globalThis : window);
