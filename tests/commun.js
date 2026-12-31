const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const RACINE = path.join(__dirname, '../atelier'), SORTIE = process.argv[2];
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.txt': 'text/plain; charset=utf-8' };
const LONG = ' Personne ne regardait les vitres, ni les pigeons, ni la grosse horloge arrêtée depuis mardi.';
const vis = s => s.replace(/\u00A0/g, '~').replace(/\u202F/g, '^');

function faux() {
  const base = JSON.parse(localStorage.getItem('fauxdb') || '{}'); let cb;
  const snap = ch => ({ metadata: { fromCache: false }, docChanges: () => ch.map(([id, type = 'modified']) => ({ type, doc: { id, exists: true, data: () => base[id] } })) });
  window.__base = base; window.__fichiers = []; window.__demandes = []; window.__panne = false;
  window.__distant = (id, d) => { base[id] = d; cb(snap([[id]])); };
  const col = { doc: id => ({ async set(d) { await new Promise(r => setTimeout(r, 30)); if (window.__panne) throw { code: 'unavailable' }; base[id] = structuredClone(d); localStorage.setItem('fauxdb', JSON.stringify(base)); cb(snap([[id]])); } }),
    onSnapshot(f) { cb = f; setTimeout(() => f(snap(Object.keys(base).map(k => [k, 'added']))), 50); } };
  const sample = async (p, o) => { window.__demandes.push(p); const t = 'Phrases et rythme\n- Phrases courtes : « Il pleuvait. »'; o.onText?.({ text: t.slice(0, 20), delta: '' }); return { text: t, truncated: false }; };
  sample.json = async p => { window.__demandes.push(p);
    if (p.includes('pose 3 questions')) return [{ question: 'Pourquoi Paul cache-t-il la lettre ?' }];
    if (p.includes('bon dramaturge')) return [{ ou: 'Chapitre 1', constat: 'Au salon, rien ne bouge.', question: 'Que perd Paul ?' }];
    if (p.includes('la tension ressentie')) return [0, 1, 2, 3].map(n => ({ n, resume: n ? 'Scène ' + n : 'Paul cache une lettre', objectif: 'Se taire', obstacle: null, change: n ? 'Marie sait' : null, tension: n + 1 }));
    if (p.includes('réseau de son histoire')) { if (window.__sourd) throw { code: 'rate_limited' }; return p.includes('<idees>') ? [
      { idee: 0, titre: 'Marie est la sœur de Paul', pourquoi: '', noeuds: [{ nom: 'Marie', type: 'personnage', note: 'Sœur cadette' }, { nom: 'Paul', type: 'personnage', note: '' }], liens: [{ de: 'Marie', vers: 'Paul', texte: 'est la sœur de' }], retire: [] },
      { idee: 0, titre: 'Ou bien Marie a écrit la lettre', pourquoi: 'Tu hésitais.', noeuds: [{ nom: 'La lettre', type: 'objet', note: 'Anonyme' }], liens: [{ de: 'Marie', vers: 'La lettre', texte: 'a écrit' }, { de: 'Fantôme', vers: 'Paul', texte: 'x' }], retire: [] },
      { idee: null, titre: 'La fuite répond à la lettre', pourquoi: 'Cela relie tout.', noeuds: [{ nom: 'La fuite', type: 'evenement', note: 'Paul prend le train' }], liens: [{ de: 'La lettre', vers: 'La fuite', texte: 'provoque' }, { de: 'Paul', vers: 'La fuite', texte: 'décide' }], retire: [] },
      { idee: null, titre: '', noeuds: [], liens: [] }] : [{ idee: null, titre: 'Marie n’est plus sa sœur', pourquoi: 'Contredit le lien.', noeuds: [], liens: [{ de: 'Marie', vers: 'Paul', texte: 'se fait passer pour la sœur de' }], retire: ['L0', 'L99'] }]; }
    if (p.includes('conversation avec Claude')) return [{ idee: 'Hugo est gardien de phare', de: 'auteur' }, { idee: 'Et si le phare était éteint ?', de: 'claude' }];
    if (p.includes('hésite entre plusieurs hypothèses')) return [{ n: 0, ouvre: 'Un mensonge.', complique: 'Le retour.', question: 'Pourquoi maintenant ?' }];
    if (p.includes('exactement 3 questions')) return ['Que craint Marie ?', 'Où est la lettre ?', 'Qui ment ?'];
    if (p.includes('un lecteur francophone')) return { moments: [{ extrait: "Marie rentre et demande", effet: 'accroche', ressenti: 'Je veux savoir.' }, { extrait: 'jamais écrit', effet: 'lent', ressenti: 'x' }], retenu: 'Paul cache une lettre.', attente: 'Que Marie la trouve.' };
    if (p.includes('Voici les dialogues du livre')) return { voix: [{ nom: 'Marie', portrait: 'Des ordres brefs.', ecarts: [{ extrait: 'Je te prie de bien vouloir', pourquoi: 'Trop poli pour elle.' }] }], semblables: [{ noms: ['Paul', 'Marie'], constat: 'Même longueur de phrase.' }] };
    if (p.includes('mémoire d’un roman')) return p.split('<chapitre>')[1].includes('yeux bleus') ? [{ sujet: 'Marie', genre: 'personne', fait: 'a les yeux bleus', extrait: 'yeux bleus' }, { sujet: 'Marie', genre: 'personne', fait: 'invention', extrait: 'pas dans le texte' }] : [{ sujet: 'Marie', genre: 'personne', fait: 'a les yeux verts', extrait: 'yeux verts' }];
    if (p.includes('continuité d’un roman')) return [{ faits: [0, 1, 99], probleme: 'Marie change de couleur d’yeux.' }];
    if (p.includes('fils narratifs')) return [{ nom: 'La lettre', genre: 'Mystère', pourquoi: 'On attend de la lire.', scenes: [{ n: 0, role: 'pose' }, { n: 3, role: 'resout' }, { n: 99, role: 'suit' }] }];
    if (p.includes('Résume chaque scène')) return [{ n: 0, resume: 'Paul attend le train.' }];
    if (p.includes('trois façons')) return ['Il pleuvait à verse.', 'La pluie tombait.', '<b>Pluie</b>'];
    if (p.includes('8 remplacements')) return [{ mot: 'immense', nuance: 'plus fort' }];
    return [{ type: 'repetition', extrait: 'Il pleuvait encore', remarque: 'Tu répètes la pluie.', proposition: "L'averse durait" }, { type: 'tic', extrait: 'introuvable', remarque: 'x' }]; };
  const D = {}; window.__micro = D;
  const dictation = localStorage.getItem('sansMicro') ? null : { async start() { D.state({ state: 'listening' }); }, async stop() { D.state({ state: 'idle', reason: 'stopped' }); }, onPartial(f) { D.partial = f; }, onFinal(f) { D.final = f; }, onState(f) { D.state = f; } };
  // Voix de l'appareil et voix de Claude : retiennent ce qui est dit.
  window.__dit = []; let enCours = null;
  Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ name: 'Thomas', lang: 'fr-FR', voiceURI: 't' }, { name: 'Amélie (premium)', lang: 'fr-CA', voiceURI: 'a' }], get speaking() { return !!enCours; }, pending: false, cancel() { const u = enCours; enCours = null; u?.onerror?.({}); },
    speak(u) { if (localStorage.getItem('muet')) return; enCours = u; window.__dit.push(u.text); setTimeout(() => u.onstart?.(), 5); window.__finir = () => { enCours = null; u.onend?.({}); }; } } });
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  let surLigne; const tts = localStorage.getItem('avecTts') ? { onLine(f) { surLigne = f; }, async stop() { window.__dit.push('STOP'); }, async pause() { window.__dit.push('PAUSE'); }, async resume() { window.__dit.push('SUITE'); }, setRate() {}, speak(L) { window.__dit.push(...L.map(x => x.text)); surLigne({ line: 0, id: L[0].id }); return new Promise((ok, non) => { window.__finir = ok; window.__casser = () => non({ code: 'rate_limited' }); }); } } : null;
  const caps = { tts, dictation, db: { collection: () => col }, user: { id: async () => 'u1' }, sample, downloads: { async save(r) { const b = new Uint8Array(await r.data.arrayBuffer()); window.__fichiers.push([r.filename, Array.from(b)]); return { status: 'saved' }; } } };
  window.claude = { use: async n => caps[n] || null };
}

async function preparer() {
  const serveur = http.createServer((q, r) => { const f = path.join(RACINE, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || '' }); r.end(d); }); }).listen(0);
  const url = `http://localhost:${serveur.address().port}/`;
  const nav = await chromium.launch();
  const erreurs = [];
  async function ouvrir(opt) {
    const cx = await nav.newContext(opt); const p = await cx.newPage(); p.setDefaultTimeout(6000);
    p.on('pageerror', e => erreurs.push(e.message)); await p.addInitScript(faux);
    const jz = process.env.JSZIP && fs.readFileSync(process.env.JSZIP);
    if (jz) await p.route('**/jszip.min.js', r => r.fulfill({ body: jz, contentType: 'text/javascript' }));
    if (process.env.JSZIP) await p.route('https://fonts.*/**', r => r.abort());
    await p.goto(url); return p;
  }
  const photo = (p, n) => SORTIE && p.screenshot({ path: path.join(SORTIE, n + '.png') });
  const paras = p => p.$$eval('#ed p', L => L.map(x => x.textContent)).then(L => L.map(vis));
  const base = p => p.evaluate(() => window.__base);

  return { nav, serveur, ouvrir, photo, paras, base, erreurs };
}
module.exports = { preparer, vis, assert, devices, fs, path, SORTIE };
