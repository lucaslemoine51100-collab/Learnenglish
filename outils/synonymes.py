"""Découpe le thésaurus de LibreOffice (paquet Debian mythes-fr, thes_fr.dat)
en un petit fichier par initiale, chargé seulement quand on en a besoin.
Usage : python3 outils/synonymes.py thes_fr.dat atelier/syn"""
import collections, pathlib, sys, unicodedata

src, dest = map(pathlib.Path, sys.argv[1:3])
lines = src.read_text(encoding="utf-8").splitlines()[1:]
out = collections.defaultdict(list)
i = 0
while i < len(lines):
    word, n = lines[i].rsplit("|", 1)
    groups = []
    for l in lines[i + 1:i + 1 + int(n)]:
        cat, *syn = l.split("|")
        groups.append(cat.strip("()") + ":" + ",".join(s.strip() for s in syn[:40]))
    i += 1 + int(n)
    k = unicodedata.normalize("NFD", word.replace("œ", "oe").lower())[0]
    out[k if "a" <= k <= "z" else "autre"].append(word + "|" + "|".join(groups))
for k, v in out.items():
    (dest / f"{k}.txt").write_text("\n".join(v), encoding="utf-8")
print(sum(map(len, out.values())), "mots")
