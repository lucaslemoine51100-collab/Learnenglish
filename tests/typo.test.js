// node tests/typo.test.js
require('../atelier/typo.js');
const assert = require('assert');
const { frappe, nettoyer, nettoyerHtml } = Typo;
const vis = s => s.replace(/\u00A0/g, '~').replace(/\u202F/g, '^');
// Simule la frappe signe par signe.
const taper = s => { let t = ''; for (const c of s) { t += c; const r = frappe(t); if (r) t = t.slice(0, t.length - r.del) + r.ins; } return vis(t); };
const cas = [
  ['- Bonjour, dit-il.', '—~Bonjour, dit-il.'],
  ['-Bonjour', '—~Bonjour'],
  ['-- Viens', '—~Viens'],
  ['-5 degrés', '-5 degrés'],
  ["L'été", 'L’été'],
  ['Il dit "oui" puis', 'Il dit «~oui~» puis'],
  ['Il dit « oui » puis', 'Il dit «~oui~» puis'],
  ['Quoi?', 'Quoi^?'], ['Quoi ?', 'Quoi^?'], ['Quoi ?!', 'Quoi^?!'], ['Attends...', 'Attends…'],
  ['Voici : rien', 'Voici~: rien'], ['Voici: rien', 'Voici~: rien'], ['à 12:30', 'à 12:30'],
];
for (const [a, b] of cas) assert.strictEqual(taper(a), b, 'frappe ' + a);
const net = [
  ['- Tu viens?  dit "Paul".', '—~Tu viens^? dit «~Paul~».'],
  ['– Non !', '—~Non^!'],
  ['Il part - enfin - vers http://a.fr à 12:30...', 'Il part – enfin – vers http://a.fr à 12:30…'],
  ['***', '* * *'], ['—Ah', '—~Ah'], ['porte-clés', 'porte-clés'], ['Un mot , puis .', 'Un mot, puis.'],
];
for (const [a, b] of net) { assert.strictEqual(vis(nettoyer(a)), b); assert.strictEqual(nettoyer(nettoyer(a)), nettoyer(a), 'stable ' + a); }
assert.strictEqual(vis(nettoyerHtml('Il lit <i>Le "Monde"</i>? &lt;b&gt;')), 'Il lit <i>Le «~Monde~»</i>^? &lt;b&gt;');
const dic = [
  ['tiret tu viens point d\'interrogation nouvelle réplique j\'arrive dit-elle point à la ligne il sortit', ['—~Tu viens^?', '—~J’arrive dit-elle.', 'Il sortit']],
  ['Il pleuvait. À la ligne. Elle dit ouvrir les guillemets non fermer les guillemets et partit.', ['Il pleuvait.', 'Elle dit «~non~» et partit.']],
  ['Fin. Nouvelle scène. le lendemain', ['Fin.', '* * *', 'Le lendemain']],
  ['Le tiroir et le tiret du bas.', ['Le tiroir et le tiret du bas.']],
];
for (const [a, b] of dic) assert.deepStrictEqual(Typo.dicter(a).map(vis), b);
console.log('typo : ok');
