# Atelier de roman

Logiciel d’écriture pour romans et nouvelles, en français. C’est une page privée (artifact) qui s’ouvre dans Claude.

- `atelier/` : la page publiée. `typo.js` (règles de typographie), `editeur.js` (zone de texte), `docx.js` (Word), `pdf.js` (import PDF, avec le moteur Mozilla PDF.js dans `pdfjs/`, licence Apache 2.0), `synonymes.js` et `syn/` (dictionnaire), `magasin.js` (enregistrement), `app.js` (le reste), `confort.js` (dictée, ligne fixe, focus, notes, reprise, aperçu, plan en cartes), `structure.js` (cœur, charpente, scènes, fils, rythme), `lecture.js` (outils de Claude : déblocage, lecteur test, voix, mémoire du roman), `ecoute.js` (lecture à voix haute), `reseau.js` (idées en vrac, réseau et hypothèses).
- `outils/synonymes.py` : fabrique `atelier/syn/` à partir du thésaurus.
- `tests/` : `node tests/typo.test.js`, puis `node tests/page.test.js`, `tests/confort.test.js`, `tests/structure.test.js`, `tests/lecture.test.js`, `tests/reseau.test.js` et `tests/pdf.test.js` (demandent Playwright ; celui du PDF, aussi LibreOffice).

La page déclare les capacités `db`, `user`, `sample`, `downloads`, `dictation` et `ui`. La dictée au micro n’existe pas dans les applications iPad et iPhone : la page y passe par le micro du clavier. Les textes sont rangés dans `data/users/<id>/`, l’espace privé de chaque personne.

Synonymes : thésaurus français de LibreOffice (paquet Debian mythes-fr), Kevin Hendricks, Frédéric Labbé et Laurent Godard, licence LGPL 2.1 ou plus récente.
