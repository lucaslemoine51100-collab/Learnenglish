# Atelier de roman

Logiciel d’écriture pour romans et nouvelles, en français. C’est une page privée (artifact) qui s’ouvre dans Claude.

- `atelier/` : la page publiée. `typo.js` (règles de typographie), `editeur.js` (zone de texte), `docx.js` (Word), `synonymes.js` et `syn/` (dictionnaire), `magasin.js` (enregistrement), `app.js` (le reste).
- `outils/synonymes.py` : fabrique `atelier/syn/` à partir du thésaurus.
- `tests/` : `node tests/typo.test.js` et `node tests/page.test.js` (demande Playwright).

La page déclare les capacités `db`, `user`, `sample`, `downloads` et `ui`. Les textes sont rangés dans `data/users/<id>/`, l’espace privé de chaque personne.

Synonymes : thésaurus français de LibreOffice (paquet Debian mythes-fr), Kevin Hendricks, Frédéric Labbé et Laurent Godard, licence LGPL 2.1 ou plus récente.
