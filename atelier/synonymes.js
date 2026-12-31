// Synonymes : thésaurus de LibreOffice (LGPL 2.1), un fichier par initiale dans syn/.
{
  const fichiers = {};
  const charger = l => fichiers[l] ??= fetch(`syn/${l}.txt`).then(r => { if (!r.ok) throw 0; return r.text(); })
    .then(t => '\n' + t + '\n').catch(e => { delete fichiers[l]; throw e; });
  const initiale = m => {
    const k = m.replace('œ', 'oe').normalize('NFD')[0];
    return k >= 'a' && k <= 'z' ? k : 'autre';
  };
  const IRREG = {
    être: 'suis es est sommes êtes sont étais était étions étiez étaient fus fut fûmes furent serai seras sera serons serez seront serais serait seraient été',
    avoir: 'ai as avons avez ont avais avait avions aviez avaient eus eut eurent aurai auras aura aurons aurez auront aurais aurait auraient eu',
    faire: 'fais fait faisons faites font faisais faisait faisions faisaient fis fit firent ferai fera feront ferait feraient faisant',
    aller: 'vais vas va allons allez vont irai ira iront irais irait iraient',
    dire: 'dis dit disons dites disent disais disait disaient dirent dirai dira dirait',
    voir: 'vois voit voyons voyez voient voyais voyait voyaient vit virent verrai verra verrait vu vue vus vues',
    pouvoir: 'peux peut pouvons pouvez peuvent pouvais pouvait pouvaient put purent pourra pourrait pourraient pu',
    vouloir: 'veux veut voulons voulez veulent voulais voulait voulaient voulut voulurent voudra voudrait voulu',
    savoir: 'sais sait savons savez savent savais savait savaient sut surent saura saurait su',
    devoir: 'dois doit devons devez doivent devais devait devaient dut durent devra devrait dû',
    prendre: 'prends prend prenons prenez prennent prenait prenaient prit prirent prendra prendrait pris prise',
    mettre: 'mets met mettons mettez mettent mettait mettaient mit mirent mettra mettrait mis mise',
    venir: 'viens vient venons venez viennent venait venaient vint vinrent viendra viendrait venu venue venus venues',
    tenir: 'tiens tient tenons tenez tiennent tenait tenaient tint tinrent tiendra tenu tenue',
    partir: 'pars part partons partez partent partait partaient', sortir: 'sors sort sortons sortez sortent sortait sortaient',
    sentir: 'sens sent sentons sentez sentent sentait sentaient', croire: 'crois croit croyons croyez croient croyait croyaient crut crurent cru',
    ouvrir: 'ouvre ouvres ouvrons ouvrez ouvrent ouvrait ouvraient ouvert ouverte', courir: 'cours court courons courez courent courait couraient courut coururent couru',
    lire: 'lis lit lisons lisez lisent lisait lisaient lut lurent lu lue', écrire: 'écris écrit écrivons écrivez écrivent écrivait écrivaient écrivit écrivirent écrite',
    vivre: 'vis vivons vivez vivent vivait vivaient vécut vécurent vécu', boire: 'bois boit buvons buvez boivent buvait buvaient but burent bu',
  };
  const irreg = {};
  for (const k in IRREG) for (const f of IRREG[k].split(' ')) irreg[f] = k;
  const FIN = [
    [/(aient|èrent|erait|erais|erai|eras|erons|eront|erez|iez|ions|ons|ait|ais|ant|ées|és|ée|é|ent|es|ez|ai|as|a|e)$/, ['er']],
    [/(issaient|issait|issais|issant|issent|issons|issez|irent|irait|ira|ies|is|it|ie|i)$/, ['ir']],
    [/(aient|aises|ait|ais|ant|ent|ons|ez|irent|it|is|ues|ue|us|u|s|)$/, ['re']],
  ];
  // Formes de base possibles pour un mot accordé ou conjugué.
  function bases(m) {
    const r = [m];
    if (irreg[m]) r.push(irreg[m]);
    if (/eaux$/.test(m)) r.push(m.slice(0, -1));
    else if (/aux$/.test(m)) r.push(m.slice(0, -3) + 'al');
    const s = m.replace(/[sx]$/, '');
    if (s !== m) r.push(s);
    if (/e$/.test(s)) {
      r.push(s.slice(0, -1), s.replace(/euse$/, 'eux'), s.replace(/euse$/, 'eur'), s.replace(/ive$/, 'if'), s.replace(/ère$/, 'er'),
        s.replace(/([lnst])\1e$/, '$1'), s.replace(/trice$/, 'teur'), s.replace(/che$/, 'c'));
    }
    if (m.length > 3) for (const [re, inf] of FIN) {
      const x = m.match(re);
      if (!x) continue;
      // Essaie aussi une terminaison plus courte : « regardent » donne regarder.
      const rad = m.slice(0, m.length - x[0].length);
      for (const i of inf) {
        r.push(rad + i, rad.replace(/ç$/, 'c') + i, rad.replace(/ge$/, 'g') + i, rad.replace(/è(\p{L}+)$/u, 'e$1') + i, rad.replace(/è(\p{L}+)$/u, 'é$1') + i, rad.replace(/i$/, 'y') + i, rad.replace(/([lt])\1$/, '$1') + i);
      }
    }
    return [...new Set(r)].filter(x => x.length > 1);
  }
  // Rend [{base, exact, cat, syn:[…]}], la forme exacte d'abord.
  async function chercher(mot) {
    const m = mot.toLowerCase();
    const res = [];
    for (const b of bases(m)) {
      if (res.length >= 6) break;
      const t = await charger(initiale(b));
      const i = t.indexOf('\n' + b + '|');
      if (i < 0) continue;
      for (const g of t.slice(i + b.length + 2, t.indexOf('\n', i + 1)).split('|')) {
        const k = g.indexOf(':');
        const syn = g.slice(k + 1).split(',').filter(Boolean);
        if (b !== m && /er$|ir$|re$/.test(b) && !/Verbe/.test(g.slice(0, k)) && res.length) continue;
        if (syn.length) res.push({ base: b, exact: b === m, cat: g.slice(0, k), syn });
      }
    }
    return res;
  }
  window.Synonymes = { chercher, bases };
}
