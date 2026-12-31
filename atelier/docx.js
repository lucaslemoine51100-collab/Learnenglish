// Fabrique et lit des fichiers Word. JSZip est fourni par la page (ou par le test).
(function (root) {
  const X = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cm = n => Math.round(n * 566.93);      // centimètres vers vingtièmes de point
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

  const FORMATS = {
    a5: { nom: 'A5 (14,8 × 21 cm)', l: 14.8, h: 21, int: 2, ext: 1.6, haut: 1.8, bas: 2, corps: 11 },
    roman: { nom: 'Roman (14 × 21,6 cm)', l: 14, h: 21.6, int: 2, ext: 1.5, haut: 1.8, bas: 2, corps: 11 },
    poche: { nom: 'Poche (11 × 18 cm)', l: 11, h: 18, int: 1.6, ext: 1.2, haut: 1.4, bas: 1.6, corps: 10 },
  };

  const run = (t, i) => t ? `<w:r>${i ? '<w:rPr><w:i/></w:rPr>' : ''}<w:t xml:space="preserve">${X(t)}</w:t></w:r>` : '';
  const runs = html => html.split(/(<i>.*?<\/i>)/).map(m => {
    const i = m.startsWith('<i>');
    return run(Typo.nu(m), i);
  }).join('');
  const par = (style, contenu, extra = '') => `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${contenu}</w:p>`;

  /* livre = {titre, auteur, contact, chapitres:[{titre, paras:[html]}]}
     opt = {type:'roman'|'manuscrit', format, droite, interligne} */
  async function creer(livre, opt, JSZip, sortie = 'blob') {
    const ms = opt.type === 'manuscrit';
    const f = FORMATS[opt.format] || FORMATS.a5;
    const police = ms ? 'Times New Roman' : 'Garamond';
    const corps = (ms ? 12 : f.corps) * 2;
    const retrait = ms ? cm(1) : cm(0.5);
    const ligne = ms ? Math.round(240 * (opt.interligne || 1.5)) : 276;
    const page = ms
      ? `<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${cm(2.5)}" w:right="${cm(2.5)}" w:bottom="${cm(2.5)}" w:left="${cm(2.5)}" w:header="${cm(1.25)}" w:footer="${cm(1.25)}" w:gutter="0"/>`
      : `<w:pgSz w:w="${cm(f.l)}" w:h="${cm(f.h)}"/><w:pgMar w:top="${cm(f.haut)}" w:right="${cm(f.ext)}" w:bottom="${cm(f.bas)}" w:left="${cm(f.int)}" w:header="${cm(0.9)}" w:footer="${cm(0.9)}" w:gutter="0"/>`;

    // Une section par chapitre : la première page n'a pas de numéro et peut tomber à droite.
    const sect = (type, num, vide) => `<w:sectPr>${vide ? '<w:headerReference w:type="default" r:id="rId6"/><w:headerReference w:type="first" r:id="rId6"/><w:footerReference w:type="default" r:id="rId7"/><w:footerReference w:type="first" r:id="rId7"/>' : `${ms ? '<w:headerReference w:type="default" r:id="rId4"/>' : ''}<w:footerReference w:type="default" r:id="rId3"/><w:footerReference w:type="first" r:id="rId5"/>${ms ? '<w:headerReference w:type="first" r:id="rId6"/>' : ''}`}<w:type w:val="${type}"/>${page}${num}<w:titlePg/></w:sectPr>`;
    const pPrSect = s => `<w:p><w:pPr><w:pStyle w:val="Normal"/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${s}</w:pPr></w:p>`;

    const signes = livre.chapitres.reduce((n, c) => n + c.paras.reduce((m, p) => m + Typo.nu(p).length, 0), 0);
    let corpsDoc = '';
    if (ms) {
      if (livre.auteur) corpsDoc += par('Coordonnees', run(livre.auteur));
      for (const l of (livre.contact || '').split('\n')) if (l.trim()) corpsDoc += par('Coordonnees', run(l.trim()));
      corpsDoc += par('TitreLivre', run(livre.titre));
      corpsDoc += par('AuteurLivre', run(`${signes.toLocaleString('fr-FR').replace(/\s/g, '\u00A0')} signes, espaces comprises`));
    } else {
      if (livre.auteur) corpsDoc += par('AuteurLivre', run(livre.auteur));
      corpsDoc += par('TitreLivre', run(livre.titre));
    }
    corpsDoc += pPrSect(sect('nextPage', '', true));

    const typeCh = !ms && opt.droite ? 'oddPage' : 'nextPage';
    livre.chapitres.forEach((c, k) => {
      if (c.titre) corpsDoc += par('Heading1', run(c.titre));
      let premier = true, sep = false, texte = false;
      for (const p of c.paras) {
        const t = Typo.nu(p).trim();
        if (!t) continue;
        if (Typo.estScene(t)) { sep = texte; continue; }
        if (sep) { corpsDoc += par('Scene', run('* * *')); premier = true; sep = false; }
        texte = true;
        const rep = Typo.estReplique(t);
        corpsDoc += par(premier && !rep ? 'Premier' : 'Texte', runs(p));
        premier = false;
      }
      const s = sect(typeCh, k === 0 && ms ? '<w:pgNumType w:start="1"/>' : '', false);
      corpsDoc += k === livre.chapitres.length - 1 ? s : pPrSect(s);
    });
    const document = `${HEAD}<w:document ${NS}><w:body>${corpsDoc}</w:body></w:document>`;

    const st = (id, nom, ppr, rpr = '', base = 'Normal', suite = '') => `<w:style w:type="paragraph" ${id === 'Normal' ? 'w:default="1" ' : ''}w:styleId="${id}"><w:name w:val="${nom}"/>${id === 'Normal' ? '' : `<w:basedOn w:val="${base}"/>`}${suite ? `<w:next w:val="${suite}"/>` : ''}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const styles = `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${police}" w:hAnsi="${police}" w:cs="${police}" w:eastAsia="${police}"/><w:sz w:val="${corps}"/><w:szCs w:val="${corps}"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>`
      + st('Normal', 'Normal', `<w:widowControl/><w:spacing w:before="0" w:after="0" w:line="${ligne}" w:lineRule="auto"/>`)
      + st('Texte', 'Texte du roman', `<w:ind w:firstLine="${retrait}"/><w:jc w:val="both"/>`)
      + st('Premier', 'Premier paragraphe', `<w:ind w:firstLine="${ms ? retrait : 0}"/><w:jc w:val="both"/>`, '', 'Texte', 'Texte')
      + st('Scene', 'Changement de scène', '<w:keepNext/><w:spacing w:before="240" w:after="240"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>', '', 'Normal', 'Premier')
      + st('Heading1', 'heading 1', `<w:keepNext/><w:suppressAutoHyphens/><w:spacing w:before="${cm(ms ? 2 : 3)}" w:after="${cm(ms ? 1 : 1.5)}"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/>`, `<w:sz w:val="${ms ? 28 : corps + 10}"/>`, 'Normal', 'Premier')
      + st('TitreLivre', 'Title', `<w:suppressAutoHyphens/><w:spacing w:before="${cm(ms ? 7 : 4)}" w:after="${cm(1)}" w:line="264" w:lineRule="auto"/><w:jc w:val="center"/>`, `<w:sz w:val="${ms ? 40 : corps + 26}"/>`)
      + st('AuteurLivre', 'Auteur du livre', '<w:jc w:val="center"/>', `<w:sz w:val="${ms ? 24 : corps + 6}"/>`)
      + st('Coordonnees', 'Coordonnées', '<w:spacing w:line="264" w:lineRule="auto"/>')
      + st('Header', 'header', '<w:spacing w:line="240" w:lineRule="auto"/><w:jc w:val="right"/>', '<w:sz w:val="20"/>')
      + st('Footer', 'footer', '<w:spacing w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>', `<w:sz w:val="${ms ? 22 : corps - 2}"/>`)
      + '</w:styles>';
    const folio = '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>';
    const pied = c => `${HEAD}<w:ftr ${NS}>${par('Footer', c)}</w:ftr>`;
    const tete = c => `${HEAD}<w:hdr ${NS}>${par('Header', c)}</w:hdr>`;
    const courant = run([livre.auteur, livre.titre].filter(Boolean).join(' — '));

    const z = new JSZip();
    const ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    z.file('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${ct}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${ct}styles+xml"/><Override PartName="/word/settings.xml" ContentType="${ct}settings+xml"/><Override PartName="/word/footer1.xml" ContentType="${ct}footer+xml"/><Override PartName="/word/footer2.xml" ContentType="${ct}footer+xml"/><Override PartName="/word/footer3.xml" ContentType="${ct}footer+xml"/><Override PartName="/word/header1.xml" ContentType="${ct}header+xml"/><Override PartName="/word/header2.xml" ContentType="${ct}header+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
    z.file('_rels/.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
    z.file('docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${X(livre.titre)}</dc:title><dc:creator>${X(livre.auteur)}</dc:creator><dc:language>fr-FR</dc:language></cp:coreProperties>`);
    const rel = (id, t, c) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${t}" Target="${c}"/>`;
    z.file('word/_rels/document.xml.rels', `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rel('rId1', 'styles', 'styles.xml')}${rel('rId2', 'settings', 'settings.xml')}${rel('rId3', 'footer', 'footer1.xml')}${rel('rId4', 'header', 'header1.xml')}${rel('rId5', 'footer', 'footer2.xml')}${rel('rId6', 'header', 'header2.xml')}${rel('rId7', 'footer', 'footer3.xml')}</Relationships>`);
    z.file('word/settings.xml', `${HEAD}<w:settings ${NS}>${ms ? '' : '<w:mirrorMargins/><w:autoHyphenation/><w:consecutiveHyphenLimit w:val="3"/>'}<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
    z.file('word/document.xml', document);
    z.file('word/styles.xml', styles);
    z.file('word/footer1.xml', pied(folio));
    z.file('word/footer2.xml', pied(ms ? folio : ''));
    z.file('word/footer3.xml', pied(''));
    z.file('word/header1.xml', tete(courant));
    z.file('word/header2.xml', tete(''));
    return z.generateAsync({ type: sortie, compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* Lit un .docx : un chapitre par titre de niveau 1, sinon un seul chapitre. */
  async function lire(donnees, JSZip) {
    const z = await JSZip.loadAsync(donnees);
    const doc = z.file('word/document.xml');
    if (!doc) throw new Error('pas un fichier Word');
    const xml = async f => new DOMParser().parseFromString(await f.async('string'), 'application/xml');
    const d = await xml(doc);
    const titres = new Set();
    const st = z.file('word/styles.xml');
    if (st) for (const s of (await xml(st)).getElementsByTagName('w:style')) {
      const nom = s.getElementsByTagName('w:name')[0]?.getAttribute('w:val') || '';
      const niv = s.getElementsByTagName('w:outlineLvl')[0]?.getAttribute('w:val');
      if (/^(heading|titre) 1$/i.test(nom) || niv === '0') titres.add(s.getAttribute('w:styleId'));
    }
    const ch = [{ titre: '', paras: [] }];
    for (const p of d.getElementsByTagName('w:p')) {
      let t = '';
      for (const r of p.getElementsByTagName('w:r')) {
        const i = r.getElementsByTagName('w:i')[0];
        const it = i && !/^(0|false)$/.test(i.getAttribute('w:val') || '');
        let s = '';
        for (const e of r.children) {
          if (e.nodeName === 'w:t') s += e.textContent;
          else if (e.nodeName === 'w:tab') s += ' ';
          else if (e.nodeName === 'w:br' && e.getAttribute('w:type') !== 'page') s += '\n';
          else if (e.nodeName === 'w:noBreakHyphen') s += '-';
        }
        if (s) t += it ? Typo.I1 + s + Typo.I2 : s;
      }
      t = t.replaceAll(Typo.I2 + Typo.I1, '');
      const ps = p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val');
      if (titres.has(ps)) { if (Typo.nu(t).trim()) ch.push({ titre: Typo.nu(Typo.versHtml(t)).trim(), paras: [] }); continue; }
      for (const l of t.split('\n')) if (l.trim()) ch[ch.length - 1].paras.push(Typo.versHtml(l));
    }
    return ch.filter(c => c.titre || c.paras.length);
  }

  root.Docx = { creer, lire, FORMATS };
})(typeof window === 'undefined' ? globalThis : window);
