// Écoute à voix haute. Voix de Claude quand l'appli la propose, sinon la voix française de l'appareil (c'est le cas sur iPad).
{
  const A = Atelier, { $, el, E, ui } = A, nu = Typo.nu, S = window.speechSynthesis;
  let tts = null, file = [], i = 0, etat = 'off', jeton = 0, relire = false, garde, dit = null;   // relire : le texte a changé pendant l'écoute
  window.claude?.use?.('tts').then(t => { if (!t) return; tts = t; t.onLine(({ id }) => { if (etat === 'lit' && id != null && file[+id]) { i = +id; montrer(); } }); }).catch(() => {});

  /* ---------- le texte en morceaux ---------- */
  function morceaux(max) {
    const out = [];
    E.lire().map(nu).forEach((t, p) => {
      if (!t.trim() || Typo.estScene(t)) return;
      t = t.replace(/^\s*—\s*/, ''); let b = '';
      for (const x of t.match(/[^.!?…]+[.!?…»\s]*|[.!?…»\s]+/g) || [t]) { if (b && b.length + x.length > max) { out.push({ p, t: b }); b = ''; } b += x; }
      if (b.trim()) out.push({ p, t: b });
    });
    return out.flatMap(m => m.t.length <= 1900 ? [m] : m.t.match(/.{1,1900}(?=\s|$)|.{1,1900}/gs).map(t => ({ p: m.p, t })));
  }
  const preparer = () => { const p = file[i]?.p; file = morceaux(tts ? 1500 : 220); relire = false; if (p != null) i = Math.max(0, file.findIndex(m => m.p >= p)); };

  /* ---------- voix de l'appareil ---------- */
  const bonnes = /premium|enhanced|améliorée|siri|natural|google/i;
  const voixFr = () => (S?.getVoices() || []).filter(v => /^fr/i.test(v.lang)).sort((a, b) => bonnes.test(b.name) - bonnes.test(a.name) || /FR/.test(b.lang) - /FR/.test(a.lang));
  function listeVoix() {
    const L = tts ? [] : voixFr(); $('eVoix').hidden = L.length < 2;
    $('eVoix').replaceChildren(...L.map(v => el('option', { value: v.voiceURI, textContent: v.name.replace(/\s*\(.*français.*\)/i, ''), selected: v.voiceURI === ui.voix })));
  }
  S?.addEventListener?.('voiceschanged', listeVoix);

  /* ---------- lecture ---------- */
  const MUET = 'Aucune voix ne répond ici. Sur iPad, tu peux aussi activer Réglages, Accessibilité, Contenu énoncé, « Énoncer l’écran ».';
  const dire = t => { $('eMsg').textContent = t || ''; };
  function montrer() {
    for (const x of E.el.querySelectorAll('[data-lu]')) delete x.dataset.lu;
    $('ePause').textContent = etat === 'pause' ? 'Continuer' : 'Pause';
    const p = etat !== 'off' && !relire && E.el.children[file[i]?.p]; if (!p) return;
    p.dataset.lu = ''; const r = p.getBoundingClientRect(), d = $('defile').getBoundingClientRect();
    if (r.top < d.top + 20 || r.bottom > d.bottom - 20) $('defile').scrollTop += r.top - d.top - d.height * .25;
  }
  function taire() { jeton++; clearTimeout(garde); if (tts) Promise.resolve(tts.stop()).catch(() => {}); if (S && (S.speaking || S.pending)) S.cancel(); }
  function lire(k) {
    taire(); const j = jeton; if (relire) { i = k; preparer(); k = i; }
    if (k >= file.length) return arreter('Fin du chapitre.');
    i = Math.max(0, k); etat = 'lit'; dire(''); montrer();
    const v = +$('eVitesse').value;
    if (tts) {
      const L = file.slice(i, i + 60).map((m, n) => ({ text: m.t, id: String(i + n), language: 'fr' })), fin = i + L.length;
      tts.speak(L, { rate: v }).then(() => { if (j === jeton) lire(fin); }, e => {
        if (j !== jeton) return; if (/stopped|cancelled|dismissed/.test(e?.code || '')) return arreter();
        const p = file[i].p; tts = null; file = morceaux(220); i = Math.max(0, file.findIndex(m => m.p >= p)); listeVoix(); lire(i); dire('La voix de Claude ne répond pas : voici celle de l’appareil.');
      });
      return;
    }
    if (!S || !window.SpeechSynthesisUtterance) { etat = 'pause'; montrer(); return dire(MUET); }
    dit = new SpeechSynthesisUtterance(file[i].t); dit.lang = 'fr-FR'; dit.rate = v;
    const L = voixFr(), voix = L.find(x => x.voiceURI === ui.voix) || L[0]; if (voix) dit.voice = voix;
    const rate = () => { if (j === jeton) { taire(); etat = 'pause'; montrer(); dire(MUET); } };
    dit.onstart = () => clearTimeout(garde); dit.onend = () => { if (j === jeton) lire(i + 1); }; dit.onerror = rate;
    garde = setTimeout(rate, 5000); S.speak(dit);
  }
  function arreter(msg) { taire(); etat = 'off'; montrer(); $('ecoute').hidden = true; if (msg) A.toast(msg); }
  function pause() {
    if (etat === 'lit') { etat = 'pause'; if (tts && !relire) Promise.resolve(tts.pause()).catch(() => {}); else taire(); montrer(); }
    else if (tts && !relire && !figee) { etat = 'lit'; Promise.resolve(tts.resume()).catch(() => lire(i)); montrer(); }
    else { figee = false; lire(i); }
  }
  let figee = false;                       // en pause, mais il faut relancer la voix (autre paragraphe, texte changé)
  function sauter(s) {
    const p = file[i]?.p; let k;
    if (s > 0) { k = file.findIndex(m => m.p > p); if (k < 0) return; } else { const q = file.findLast(m => m.p < p)?.p ?? p; k = file.findIndex(m => m.p === q); }
    if (etat === 'lit') lire(k); else { taire(); figee = true; i = k; montrer(); }
  }
  $('ecouter').onclick = () => {
    if (!A.livre) return; if (etat !== 'off') return arreter();
    A.sauver(); const s = E.selection(), P = E.lire().map(nu); file = []; i = 0; preparer(); if (!file.length) return A.toast('Il n’y a rien à lire pour l’instant.');
    // Curseur tout en bas, là où l'on vient d'écrire : on part du début.
    if (s && s.a.p < file.at(-1).p) i = Math.max(0, file.findIndex(m => m.p >= s.a.p));
    E.el.blur(); $('ecoute').hidden = false; figee = false; listeVoix(); lire(i);
  };
  $('eDebut').onclick = () => { figee = false; lire(0); }; $('ePrec').onclick = () => sauter(-1); $('eSuiv').onclick = () => sauter(1);
  $('ePause').onclick = pause; $('eStop').onclick = () => arreter();
  $('eVitesse').value = ui.vitesse || '1';
  $('eVitesse').onchange = () => { ui.vitesse = $('eVitesse').value; A.garderUi(); if (etat === 'lit') { if (tts) tts.setRate(+ui.vitesse); else lire(i); } else figee = true; };
  $('eVoix').onchange = () => { ui.voix = $('eVoix').value; A.garderUi(); if (etat === 'lit') lire(i); };

  // Il corrige ce qu'il vient d'entendre : la voix attend, puis reprend au même paragraphe avec le nouveau texte.
  Lecture.suite('change', () => { if (etat === 'off') return; if (etat === 'lit') { taire(); etat = 'pause'; } relire = true; montrer(); dire('En pause pendant que tu corriges.'); });
  let chap = null; Lecture.suite('chapitre', () => { if (etat !== 'off' && chap !== A.chap) arreter(); chap = A.chap; });
  for (const b of ['dicter', 'dicterSeul']) $(b).addEventListener('click', () => { if (etat !== 'off') arreter(); }, true);
  addEventListener('pagehide', () => { if (etat !== 'off') taire(); });
}
