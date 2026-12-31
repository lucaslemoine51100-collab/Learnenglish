// Enregistrement. Tout va d'abord sur l'appareil, puis dans l'espace privé du compte.
// Une copie locale n'est effacée qu'une fois l'écriture confirmée.
{
  const CLE = 'atelier:';
  const docs = new Map();            // id -> contenu
  const attente = new Map();         // id -> {d, base, n}  (pas encore confirmé)
  const occupes = new Set(), mesRev = new Set(), minuteurs = new Map();
  let col = null, pret = false, echec = '', localOk = true;
  let surChangement = () => {}, surEtat = () => {}, surPret = () => {}, surConflit = () => {};

  const cleLocale = id => CLE + id;
  function ecrireLocal(id) {
    try { localStorage.setItem(cleLocale(id), JSON.stringify(attente.get(id))); localOk = true; } catch { localOk = false; }
  }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k.startsWith(CLE)) continue;
      try { const e = JSON.parse(localStorage.getItem(k)); attente.set(k.slice(CLE.length), e); docs.set(k.slice(CLE.length), e.d); } catch {}
    }
  } catch { localOk = false; }

  function etat() {
    if (echec) return echec;
    if (!attente.size) return pret ? 'Enregistré' : '';
    if (!localOk && !pret) return 'Pas enregistré';
    if (col === false) return 'Gardé sur cet appareil seulement';
    return occupes.size || pret ? 'Enregistrement…' : 'Gardé sur cet appareil';
  }
  const nouvelId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function mettre(id, d) {
    const a = attente.get(id);
    const base = a ? a.base : docs.get(id)?.rev ?? null;
    docs.set(id, d);
    attente.set(id, { d, base, n: (a?.n || 0) + 1 });
    ecrireLocal(id);
    planifier(id, 1200);
    surEtat(etat());
  }
  function planifier(id, ms) {
    clearTimeout(minuteurs.get(id));
    minuteurs.set(id, setTimeout(() => envoyer(id), ms));
  }
  async function envoyer(id) {
    clearTimeout(minuteurs.get(id));
    const a = attente.get(id);
    if (!a || !pret || occupes.has(id)) return;
    const rev = nouvelId('r'), corps = { ...a.d, rev };
    if (new Blob([JSON.stringify(corps)]).size > 250000) {
      echec = 'Chapitre trop long : coupe-le en deux'; surEtat(etat()); return;
    }
    mesRev.add(rev); occupes.add(id); surEtat(etat());
    let encore = 0;
    try {
      await col.doc(id).set(corps);
      echec = '';
      const b = attente.get(id);
      if (b.n === a.n) { attente.delete(id); docs.set(id, corps); try { localStorage.removeItem(cleLocale(id)); } catch {} }
      else { b.base = rev; ecrireLocal(id); encore = 300; }
    } catch (e) {
      const c = e?.code;
      if (c === 'quota_exceeded') echec = 'Espace plein : gardé sur cet appareil';
      else if (c === 'unavailable' || c === 'resource_exhausted' || !c) { echec = 'Hors ligne : gardé sur cet appareil'; encore = 20000; }
      else { echec = 'Gardé sur cet appareil seulement'; }
    }
    occupes.delete(id);
    if (encore) planifier(id, encore);
    surEtat(etat());
  }

  function recevoir(snap) {
    const changes = [];
    for (const c of snap.docChanges()) {
      const id = c.doc.id, a = attente.get(id);
      if (c.type === 'removed') { if (!a && !snap.metadata.fromCache) { docs.delete(id); changes.push(id); } continue; }
      const d = c.doc.data();
      if (mesRev.has(d.rev)) continue;
      if (a) {
        if (d.rev !== a.base && !snap.metadata.fromCache) {   // modifié ailleurs pendant ce temps : on garde les deux
          surConflit(id, d); a.base = d.rev; ecrireLocal(id);
        }
        continue;
      }
      docs.set(id, d); changes.push(id);
    }
    if (!snap.metadata.fromCache && !pret) { pret = true; for (const id of attente.keys()) planifier(id, 100); surPret('compte'); }
    if (changes.length) surChangement(changes);
    surEtat(etat());
  }

  async function ouvrir(h) {
    ({ surChangement, surEtat, surPret, surConflit } = h);
    const lent = setTimeout(() => { if (!pret) surPret('lent'); }, 10000);
    let uid = null, db = null;
    try {
      const [u, b] = await Promise.all([window.claude?.use('user'), window.claude?.use('db')]);
      db = b; uid = u && await u.id();
    } catch {}
    if (!db || !uid) { clearTimeout(lent); col = false; surPret('local'); surEtat(etat()); return; }
    col = db.collection('data/users/' + uid);
    col.onSnapshot(s => { if (!s.metadata.fromCache) clearTimeout(lent); recevoir(s); }, () => {
      clearTimeout(lent); pret = false; col = false; echec = 'Gardé sur cet appareil seulement'; surPret('local'); surEtat(etat());
    });
  }
  const tout = kind => [...docs].filter(([, d]) => d.kind === kind).map(([id, d]) => ({ id, ...d }));
  window.Magasin = { ouvrir, mettre, tout, lire: id => docs.get(id), nouvelId, vider: () => { for (const id of attente.keys()) envoyer(id); } };
}
