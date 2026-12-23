// Un mot : m mot, d définition, x exemple, y second exemple, s synonymes, a antonymes, t thème du glossaire, g nature, n difficulté (1 à 4),
// c thèmes d'emploi d'après la phrase d'exemple (E économie, F finance, B entreprise, A administratif, G géopolitique, K général),
// idees idées simples que le mot peut remplacer, z définition absente des tableaux d'origine.
// Fiche enrichie : e étymologie, p phrase plate, r phrase relevée, f piège.
(() => {
const W = window.MOTS;
const T = {E:'Économie et finance',P:'Pouvoir et géopolitique',D:'Droit et administration',T:'Industrie et territoires',O:'Parole et débat',C:'Caractères et émotions',I:'Idées et raison',L:'Mots de liaison',X:'Expressions imagées',N:'Nature, corps et quotidien',A:'Actions et situations',M:'Mes mots'};
const N = {1:'Courant',2:'Intermédiaire',3:'Avancé',4:'Rare'};
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const nz = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'");
const hi = s => esc(s).replace(/\{(.+?)\}/g, '<mark>$1</mark>');
const rand = a => a[Math.floor(Math.random() * a.length)];
const mix = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// État enregistré dans le navigateur
const KEY = 'le-mot-juste';
const VIDE = () => ({mine:[], serie:0, last:0, pick:'', dw:'', txt:'', trois:[], q:'changer d’avis', i:0, ls:'', th:'E'});
const valide = o => {
  const v = VIDE(); if (!o || typeof o !== 'object') return v;
  for (const k in v) if (typeof o[k] === typeof v[k] && Array.isArray(o[k]) === Array.isArray(v[k]) && o[k] !== null) v[k] = o[k];
  v.mine = v.mine.filter(w => w && typeof w.m === 'string' && typeof w.d === 'string').map(w => ({m:w.m, d:w.d, idees:Array.isArray(w.idees) ? w.idees.filter(x => typeof x === 'string') : [], t:'M', s:[], a:[]}));
  v.trois = v.trois.filter(m => typeof m === 'string');
  return v;
};
let S; try { S = valide(JSON.parse(localStorage.getItem(KEY))); } catch { S = VIDE(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const all = () => [...W, ...S.mine];
const get = m => all().find(w => w.m === m);
const copy = async (t, el, ok) => { try { await navigator.clipboard.writeText(t); el.textContent = ok; } catch { el.textContent = 'Copie refusée par le navigateur.'; } };

// Retrouver le mot, même accordé, dans son exemple
const cache = new Map();
function occ(w) {
  if (cache.has(w)) return cache.get(w);
  let r = null; const x = w.x || '';
  const base = nz(w.m).replace(/^(etre |se |s'|avoir )/, '').replace(/ \(.*/, '');
  const mots = base.split(/[\s']+/).filter(y => y.length > 3);
  const stem = y => y.slice(0, Math.max(4, y.length - 3));
  const toks = [...x.matchAll(/[\p{L}-]+/gu)];
  if (mots.length) for (let i = 0; i < toks.length && !r; i++) {
    let j = i, k = 0;
    while (j < toks.length && k < mots.length && j - i < mots.length + 4) { if (nz(toks[j][0]).startsWith(stem(mots[k]))) { k++; if (k === mots.length) break; } else if (!k) break; j++; }
    if (k === mots.length) r = [toks[i].index, toks[j].index + toks[j][0].length];
  }
  cache.set(w, r); return r;
}
const exo = w => { const o = occ(w); return o ? esc(w.x.slice(0, o[0])) + '<mark>' + esc(w.x.slice(...o)) + '</mark>' + esc(w.x.slice(o[1])) : esc(w.x || ''); };
const ex = w => w.r ? hi(w.r) : exo(w);

// 1. Recherche par idée : idees, mot et synonymes d'abord. Les exemples et les pièges ne sont jamais lus.
// La définition ne sert qu'en dernier recours, quand rien d'autre ne répond.
const STOP = new Set('le la les un une des de du d l au aux a en et ou je j tu il elle on nous vous ils elles me m te t se s ce c cette ces mon ma mes ton ta tes son sa ses leur leurs qui que qu quoi dont ne n y est es suis sont etre avoir ai as ont quelqu quelque quelques chose tres dans mot dire pour'.split(' '));
const NEG = new Set(['pas', 'non', 'sans', 'jamais', 'plus', 'rien', 'peu', 'mal', 'moins', 'contre']);
// Racine légère : réunit pluriels, féminins et formes simples d'un verbe, mais distingue « progresser » de « progressif »
function racine(x) {
  if (/^vieil/.test(x)) return 'vieu';
  if (x.length > 3) x = x.replace(/[sx]$/, '');
  x = x.replace(/ive$/, 'if').replace(/euse$/, 'eu').replace(/trice$/, 'teur');
  const y = x.replace(/(ees?|er|ez|ent|ait|e)$/, ''); return y.length > 3 ? y : x;
}
const decoupe = s => { const t = nz(s).split(/[^a-z0-9]+/).filter(Boolean), u = t.filter(x => !STOP.has(x)); return (u.length ? u : t).map(brut => ({brut, r:racine(brut)})); };
const index = new Map();
const idx = w => { let v = index.get(w); if (!v) index.set(w, v = {i:(w.idees || []).map(decoupe), m:[decoupe(w.m)], s:w.s.map(decoupe), d:null}); return v; };
// Exact 100, mêmes racines 90, expression contenue dans l'autre 25 à 60, début de mot en cours de frappe 20
function accord(Q, P) {
  if (Q.length === P.length && Q.every((x, i) => x.brut === P[i].brut)) return 100;
  const dans = (A, B) => A.every(x => B.some(y => y.r === x.r)), qp = dans(Q, P), pq = dans(P, Q);
  if (qp && pq) return 90;
  const neg = A => A.some(x => NEG.has(x.brut));
  if ((qp || pq) && neg(Q) === neg(P)) return 25 + 35 * Math.min(Q.length, P.length) / Math.max(Q.length, P.length);
  const f = Q[Q.length - 1].brut;
  return Q.length === 1 && P.length === 1 && f.length > 3 && P[0].brut.startsWith(f) && P[0].brut.length - f.length < 4 ? 20 : 0;
}
const POIDS = {i:1, m:1.05, s:.9};
function score(Q, w) {
  const v = idx(w), n = [];
  for (const k in POIDS) for (const P of v[k]) if (P.length) { const a = accord(Q, P) * POIDS[k]; if (a) n.push(a); }
  if (!n.length) return 0;
  n.sort((a, b) => b - a); return n[0] + Math.min(8, n.slice(1).reduce((a, b) => a + b, 0) * .05);
}
function chercher(texte) {
  const Q = decoupe(texte); if (!Q.length) return {L:[], proche:false};
  const tri = f => all().map(w => ({w, s:f(w)})).filter(o => o.s > 0).sort((a, b) => b.s - a.s || !!b.w.r - !!a.w.r);
  let L = tri(w => score(Q, w));
  if (L.length) return {L:L.filter(o => o.s >= L[0].s * .5).slice(0, 6).map(o => o.w), proche:false};
  L = tri(w => { const v = idx(w), d = v.d || (v.d = decoupe(w.d)), n = Q.filter(x => x.brut.length > 2 && d.some(y => y.r === x.r)).length; return n / Q.length >= .6 ? n + 1 / d.length : 0; });
  return {L:L.slice(0, 5).map(o => o.w), proche:true};
}
function find() {
  const {L, proche} = chercher(S.q);
  $('res').innerHTML = L.length ? (proche ? '<p class="approchant">Résultats approchants : aucun mot ne correspond directement, ceux-ci en parlent dans leur définition.</p>' : '') + L.map(w => `<div class="res"><div class="w">${esc(w.m)}</div><p>${esc(w.d)}</p>${w.x || w.r ? `<p><i>${ex(w)}</i></p>` : ''}${w.f ? `<p class="g">${esc(w.f)}</p>` : w.s.length ? `<p class="g">Proche de : ${esc(w.s.join(', '))}</p>` : ''}</div>`).join('')
    : `<p>${S.q.trim() ? 'Aucun mot de la collection ne dit encore cela. Essaie un synonyme plus simple, ou ajoute le tien dans « Mes mots ».' : 'Écris une idée : « briller », « peur », « seul »…'}</p>`;
}
$('chips').innerHTML = ['mentir','changer d’avis','peur','trop parler','flatter','gaspiller','vieux','évident'].map(x => `<button type="button">${x}</button>`).join('');
$('chips').onclick = e => { if (e.target.tagName === 'BUTTON') { $('q').value = S.q = e.target.textContent; save(); find(); } };
let tq; $('q').oninput = e => { S.q = e.target.value; clearTimeout(tq); tq = setTimeout(() => { save(); find(); }, 120); };

// Choix proposés : même nature si possible, jamais un quasi-synonyme de la réponse
function leurres(w, A, r = Math.random) {
  const s = new Set([w.m, ...w.s].map(nz)), g = (w.g || '').split(' ')[0];
  const ok = A.filter(x => x !== w && x.d !== w.d && !s.has(nz(x.m)) && !x.s.some(y => s.has(nz(y))) && !x.a.some(y => nz(y) === nz(w.m)));
  const mm = ok.filter(x => (x.g || '').split(' ')[0] === g), pr = mm.filter(x => x.t === w.t);
  return mix(pr.length > 8 ? pr : mm.length > 8 ? mm : ok, r);
}
const fiche = w => `${w.e ? `<p>${esc(w.e)}</p>` : ''}${w.x || w.r ? `<p><i>${ex(w)}</i></p>` : ''}`;

// 2. Mot du jour
const dn = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const ORDRE = mix(W.filter(w => w.n !== 1 && !/^[LTE]$/.test(w.t) || w.r), rnd(1931));
function jour() {
  const n = dn(), fait = S.last === n, w = (fait && get(S.dw)) || ORDRE[n % ORDRE.length], r = rnd(n * 31 + 7), ans = fait ? S.pick : '';
  const o = mix([w, ...leurres(w, W, r).slice(0, 3)], r);
  $('jw').textContent = w.m; $('jg').textContent = w.g || '';
  const s = S.last >= n - 1 ? S.serie : 0;
  $('serie').textContent = s ? `Série en cours : ${s} jour${s > 1 ? 's' : ''}` : 'Trouve le sens pour commencer une série.';
  $('opts').innerHTML = o.map(x => `<button data-m="${esc(x.m)}" ${ans ? 'disabled' : ''} class="${ans ? x === w ? 'ok' : x.m === ans ? 'no' : '' : ''}">${esc(x.d)}</button>`).join('');
  $('jr').innerHTML = ans ? `<p><b>${ans === w.m ? 'Exact.' : 'Raté, la bonne définition est encadrée.'}</b> Prochain mot demain.</p>${fiche(w)}` : '';
  $('opts').onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const bon = b.dataset.m === w.m;
    S.serie = bon ? (S.last === n - 1 ? S.serie : 0) + 1 : 0; S.last = n; S.pick = b.dataset.m; S.dw = w.m; save(); jour();
  };
}

// 3. Entraînement
let Q = null, bons = 0, faits = 0, dernier = '';
const rates = new Set(); // mots ratés, oubliés à la fermeture de la page
const types = w => ['d', 'm', w.s.length && 's', w.a.length && 'a', occ(w) && 'p'].filter(Boolean);
function tirage() {
  const t = $('et').value, n = +$('en').value, x = $('ex').value;
  const A = all().filter(w => (!t || w.t === t) && (!n || w.n === n) && (!x || types(w).includes(x)));
  if (!A.length) { Q = null; $('eq').textContent = 'Aucun mot ne correspond à ces choix.'; $('eo').innerHTML = $('er').innerHTML = ''; return; }
  const libre = A.filter(w => w.m !== dernier), rev = libre.filter(w => rates.has(w.m));
  const w = rand(Math.random() < .35 && rev.length ? rev : libre.length ? libre : A); dernier = w.m;
  const k = x || rand(types(w)), D = leurres(w, all()); let q, o;
  if (k === 'd') { q = `Que veut dire <span class="w">${esc(w.m)}</span>`; o = [w, ...D.slice(0, 3)].map(y => [y.d, y === w]); }
  else if (k === 'm' || k === 'p') {
    const c = k === 'p' && occ(w);
    q = c ? `Quel mot complète la phrase ? Il peut s’y trouver accordé.<q>${esc(w.x.slice(0, c[0]))}<mark>……</mark>${esc(w.x.slice(c[1]))}</q>` : `Quel mot correspond à cette définition ?<q>${esc(w.d.replace(new RegExp(w.m.replace(/[^\p{L}\d ’-]/gu, '\\$&'), 'gi'), '……'))}</q>`;
    o = [w, ...D.slice(0, 3)].map(y => [y.m, y === w]);
  } else {
    q = `Quel est ${k === 's' ? 'un synonyme' : 'le contraire'} de <span class="w">${esc(w.m)}</span>`;
    const pris = new Set([...w.s, ...w.a, w.m].map(nz)), f = [];
    for (const y of D) { const z = y[k].find(v => !pris.has(nz(v))); if (z) { pris.add(nz(z)); f.push(z); if (f.length === 3) break; } }
    o = [[w[k][0], true], ...f.map(z => [z, false])];
  }
  Q = {w, o:mix(o)}; $('eq').innerHTML = q; $('er').innerHTML = '';
  $('eo').innerHTML = Q.o.map((y, i) => `<button data-i="${i}">${esc(y[0])}</button>`).join('');
}
$('eo').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !Q) return;
  const {w, o} = Q, bon = o[b.dataset.i][1]; faits++; if (bon) { bons++; rates.delete(w.m); } else rates.add(w.m);
  [...$('eo').children].forEach((c, i) => { c.disabled = true; c.className = o[i][1] ? 'ok' : c === b ? 'no' : ''; });
  $('er').innerHTML = `<p><b>${bon ? 'Exact.' : 'Raté, la bonne réponse est encadrée.'}</b> ${esc(w.m)} : ${esc(w.d)}</p>${fiche(w)}<button class="f" id="suiv">Question suivante</button>`;
  $('es').textContent = `${bons} bonne${bons > 1 ? 's' : ''} réponse${bons > 1 ? 's' : ''} sur ${faits}`;
  $('suiv').onclick = () => { tirage(); $('eo').firstElementChild?.focus({preventScroll:true}); }; $('suiv').focus({preventScroll:true});
};
['et', 'en', 'ex'].forEach(i => $(i).onchange = tirage);

// 4. Avant / après
const R = mix(W.filter(w => w.r), rnd(1931));
function aa(d = 0) {
  S.i = ((S.i + d) % R.length + R.length) % R.length; const w = R[S.i];
  $('aa').innerHTML = `<div class="a">Avant<q>${esc(w.p)}</q></div><div class="b">Après<q>${hi(w.r)}</q></div>`;
  $('ri').innerHTML = `<b>Attention.</b> ${esc(w.f)}`; $('pos').textContent = `${S.i + 1} sur ${R.length}`; if (d) save();
}
$('prev').onclick = () => aa(-1); $('next').onclick = () => aa(1);

// 5. Atelier
const court = w => !w.m.includes(' ') && nz(w.m).length > 3;
function tire() { S.trois = mix(all().filter(court)).slice(0, 3).map(w => w.m); $('verdict').innerHTML = ''; save(); ate(); }
const trois = () => S.trois.map(get).filter(Boolean);

// Toutes les formes d'un mot : radical + terminaisons, sur un texte sans accents ni majuscules
const FUT = 'r(?:ai|as|a|ons|ez|ont|ais|ait|ions|iez|aient)';
const PL = 'ons|ez|ent|e|es|ais|ait|ions|iez|aient|ants?|antes?';
const IRREG = [
  [/indre$/, `in(?:s|t|ts|tes?|dre|d${FUT})|ign(?:${PL}|is|it|irent)`],
  [/scrire$/, `scri(?:s|t|ts|tes?|re|${FUT}|v(?:${PL}|is|it|irent))`],
  [/duire$/, `dui(?:s|t|ts|tes?|re|${FUT}|s(?:${PL}|is|it|irent))`],
  [/([vt])enir$/, `$1(?:iens|ient|ienn(?:e|es|ent)|iend${FUT}|en(?:ir|ons|ez|ais|ait|ions|iez|aient|ants?|antes?|us?|ues?)|ins|int|inrent)`],
  [/courir$/, `cour(?:s|t|ir|${FUT}|${PL}|us?|ues?|ut|urent)`],
  [/plaire$/, `plai(?:s|t|re|${FUT}|s(?:${PL}))|plu(?:s|t|rent)?`],
  [/fendre$/, `fend(?:s|re|${FUT}|${PL}|us?|ues?|is|it|irent)?`],
  [/prendre$/, `pren(?:ds?|dre|d${FUT}|ons|ez|nent|nes?|ais|ait|ions|iez|aient|ants?|antes?)|pris(?:es?)?|prit|prirent`],
  [/querir$/, `quier(?:s|t|es?|ent)|quer(?:ir|${FUT}|ons|ez|ais|ait|ions|iez|aient|ants?|antes?)|quis(?:es?)?|quit|quirent`],
  [/cevoir$/, `coi(?:s|t|vent|ves?)|cev(?:oir|${FUT}|ons|ez|ais|ait|ions|iez|aient|ants?)|cu(?:s|es?|t|rent)?`],
  [/pourvoir$/, `pourv(?:oi(?:s|t|ent|es?|r|${FUT})|oy(?:ons|ez|ais|ait|ions|iez|aient|ants?)|u(?:es?|s|t|rent)?)`],
  [/echoir$/, `echoi(?:t|ent|r|ra|ront|rait|raient)|echet|echu(?:es?|s|t|rent)?|echeant`],
  [/asseoir$/, `ass(?:eoir|ie(?:ds?|${FUT})|ey(?:${PL})|oi(?:s|t|ent|es?|${FUT})|oy(?:ons|ez|ais|ait|ions|iez|aient|ants?)|is(?:es?)?|it|irent)`],
  [/soudre$/, `sou(?:s|t|tes?|dre|d${FUT})|solv(?:${PL})`],
  [/vetir$/, `vet(?:s|ir|i${FUT}|${PL}|us?|ues?|it|irent)?`],
  [/aillir$/, `aill(?:${PL}|ir|i${FUT}|is?|it|irent|ies?)`]
];
const lit = s => s.replace(/[^a-z0-9 ]/g, '\\$&');
function motif(w) {
  const m = nz(w.m).replace(/^(se |s'|etre )/, ''), g = nz(w.g || ''), F = new Set([lit(m)]), add = (b, t) => F.add(lit(b) + `(?:${t})`);
  // Accords des noms et adjectifs
  add(m, 's|x|e|es');
  const acc = [[/eux$/, 'eu(?:x|ses?)'], [/if$/, 'i(?:fs?|ves?)'], [/al$/, 'a(?:l|ls|le|les|ux)'], [/ail$/, 'a(?:ils?|ux)'], [/er$/, 'eres?'], [/eur$/, 'eu(?:rs?|res?|ses?)'], [/teur$/, 't(?:eurs?|euses?|rices?)'], [/c$/, '(?:cs?|ques?|ches?)'], [/g$/, 'gues?'], [/(el|eil|en|on|et|s|ul)$/, null]];
  for (const [a, b] of acc) if (a.test(m)) b ? F.add(lit(m.replace(a, '')) + b) : F.add(lit(m) + m.slice(-1) + 'es?');
  // Noms composés : pluriel sur le premier élément aussi
  if (/-/.test(m)) F.add(lit(m).replace('\\-', 's?\\-') + 's?');
  // Conjugaison
  if (/verb/.test(g) && !/adverb/.test(g) || !g && /(er|ir|re)$/.test(m)) {
    const irr = IRREG.find(([a]) => a.test(m));
    if (irr) { const k = m.match(irr[0]); F.add(lit(m.slice(0, k.index)) + `(?:${irr[1].replace('$1', k[1])})`); }
    else if (/er$/.test(m)) {
      let b = lit(m.slice(0, -2)); if (/y$/.test(b)) b = b.slice(0, -1) + '[yi]'; if (/e[lt]$/.test(b)) b += b.slice(-1) + '?';
      F.add(b + `(?:er|e${FUT}|es?|ees?|e?(?:ons|ez|ent|ais|ait|ions|iez|aient|ants?|antes?|ai|as?|ames|ates|erent|asses?|at))`);
    } else if (/ir$/.test(m)) F.add(lit(m.slice(0, -1)) + `(?:r|${FUT}|s|t|e|es|mes|tes|rent|ss(?:${PL}))?`);
  }
  return new RegExp(`(?<![a-z0-9])(?:${[...F].join('|')})(?![a-z0-9])`, 'g');
}
// Positions du mot dans le texte d'origine
function reperer(w, texte) {
  let plat = ''; const pos = [];
  for (let i = 0; i < texte.length; i++) { const c = nz(texte[i]); for (const x of c) { plat += x; pos.push(i); } }
  return [...plat.matchAll(motif(w))].map(k => [pos[k.index], pos[k.index + k[0].length - 1] + 1]);
}
function ate() {
  const L = trois(); if (L.length < 3) return tire();
  const ok = L.map(w => reperer(w, S.txt).length > 0), n = ok.filter(Boolean).length, c = S.txt.trim() ? S.txt.trim().split(/\s+/).length : 0;
  $('trois').innerHTML = L.map((w, i) => `<div class="${ok[i] ? 'on' : ''}"><div class="w">${esc(w.m)}</div><p>${esc(w.d)}</p><p class="g">${ok[i] ? 'Placé dans le texte' : 'À placer'}</p></div>`).join('');
  $('cpt').textContent = `${c} mot${c > 1 ? 's' : ''} écrit${c > 1 ? 's' : ''}, ${n} sur 3 placé${n > 1 ? 's' : ''}`;
}
function verifier() {
  const t = S.txt.normalize('NFC').trim(), V = $('verdict');
  if (!t) { V.innerHTML = '<p>Écris d’abord ton texte, puis vérifie-le.</p>'; return; }
  const R = trois().map(w => ({w, p:reperer(w, t)})), trouves = R.filter(o => o.p.length);
  let html = '', fin = 0;
  for (const [a, b] of R.flatMap(o => o.p).sort((x, y) => x[0] - y[0])) if (a >= fin) { html += esc(t.slice(fin, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>'; fin = b; }
  html += esc(t.slice(fin));
  const maj = /^[\s«"“(—–-]*(\p{Lu}|\d)/u.test(t), point = /[.!?…][\s»"”)]*$/.test(t);
  const etat = (ok, a, b) => `<li class="${ok ? 'bon' : 'faux'}"><b>${ok ? 'Bon' : 'À corriger'}</b> ${ok ? a : b}</li>`;
  V.innerHTML = `<h3>Résultat de la vérification</h3><p class="relu">${html}</p>
<h4>Les trois mots</h4><ul>${R.map(({w, p}) => `<li class="${p.length ? 'bon' : 'faux'}"><b>${p.length ? 'Trouvé' : 'Manquant'}</b> ${esc(w.m)}${p.length ? ` <span class="g">(${esc([...new Set(p.map(q => t.slice(...q)))].join(', '))})</span>` : ''}</li>`).join('')}</ul>
${trouves.length ? `<h4>Le sens est-il le bon ?</h4><p class="g">Relis ta phrase, puis coche si le mot dit bien cela.</p>${trouves.map(({w}) => `<label class="coche"><input type="checkbox"><span><b>${esc(w.m)}</b> : ${esc(w.d)}<br><span class="g">${w.f ? `Piège : ${esc(w.f)}` : `Pas de piège noté pour ce mot.${w.a.length ? ` Il s’oppose à : ${esc(w.a.join(', '))}.` : ''}`}</span></span></label>`).join('')}` : ''}
<h4>La forme</h4><ul>${etat(maj, 'Le texte commence par une majuscule.', 'Le texte doit commencer par une majuscule.')}${etat(point, 'Le texte finit par une ponctuation.', 'Il manque la ponctuation finale : point, point d’exclamation ou d’interrogation.')}</ul><p id="bravo" role="status"></p>`;
  const bilan = () => {
    const C = [...V.querySelectorAll('.coche input')], reste = C.filter(x => !x.checked).length, m = 3 - trouves.length;
    $('bravo').textContent = m ? `Il reste ${m} mot${m > 1 ? 's' : ''} à placer.` : reste ? `Il reste ${reste} sens à confirmer.` : maj && point ? 'Texte validé : les trois mots y sont et tu as confirmé leur sens.' : 'Les trois mots sont validés. Il reste la forme à corriger.';
  };
  V.onchange = bilan; bilan();
}
const consigne = () => `Tu es un professeur de français bienveillant et précis. Corrige le texte ci-dessous, écrit pour un exercice de vocabulaire.

Mots imposés :
${trois().map(w => `- ${w.m} : ${w.d}`).join('\n')}

Mon texte :
"""
${S.txt.trim()}
"""

Réponds en français, dans cet ordre :
1. Pour chaque mot imposé, dis s'il est présent (même conjugué ou accordé), si son sens est juste dans la phrase et si la tournure est naturelle. Explique en une phrase.
2. Liste les fautes d'orthographe, de grammaire, de conjugaison et de ponctuation, avec la règle en quelques mots.
3. Donne le texte corrigé en changeant le moins possible mon style.
4. Propose une version plus élégante qui garde les trois mots.`;
$('tirer').onclick = tire; $('verif').onclick = () => { verifier(); $('verdict').scrollIntoView({block:'nearest'}); };
$('txt').oninput = e => { S.txt = e.target.value; $('verdict').innerHTML = ''; save(); ate(); };
$('cop').onclick = () => S.txt.trim() ? copy(S.txt, $('cpt'), 'Texte copié.') : ($('cpt').textContent = 'Écris d’abord ton texte.');
$('copia').onclick = () => S.txt.trim() ? copy(consigne(), $('cpt'), 'Demande de correction copiée. Colle-la dans ton assistant IA.') : ($('cpt').textContent = 'Écris d’abord ton texte.');

// 6. Glossaire
let lim = 40;
const corps = w => `<p class="g">${esc([w.g, T[w.t], N[w.n]].filter(Boolean).join(', '))}</p>${fiche(w)}${w.r && w.x ? `<p><i>${esc(w.x)}</i></p>` : ''}${w.y ? `<p><i>${esc(w.y)}</i></p>` : ''}${w.f ? `<p>${esc(w.f)}</p>` : ''}${w.s.length || w.a.length ? `<dl>${w.s.length ? `<dt>Synonymes</dt><dd>${esc(w.s.join(', '))}</dd>` : ''}${w.a.length ? `<dt>Antonymes</dt><dd>${esc(w.a.join(', '))}</dd>` : ''}</dl>` : ''}${w.t === 'M' ? `<div class="row"><button data-x="${esc(w.m)}">Retirer ce mot</button></div>` : ''}`;
function glo() {
  const q = nz($('f').value.trim()), t = $('gt').value, n = +$('gn').value;
  const L = all().filter(w => (!t || w.t === t) && (!n || w.n === n) && (!q || nz(w.m + ' ' + w.d + ' ' + w.s.join(' ')).includes(q)));
  const cle = w => nz(w.m) === q ? 0 : nz(w.m).startsWith(q) ? 1 : nz(w.m).includes(q) ? 2 : 3;
  L.sort((a, b) => (q ? cle(a) - cle(b) : 0) || a.m.localeCompare(b.m, 'fr'));
  $('nb').textContent = L.length ? `${L.length} mot${L.length > 1 ? 's' : ''}` : 'Aucun mot trouvé.';
  $('gl').innerHTML = L.slice(0, lim).map(w => `<details data-m="${esc(w.m)}"><summary><b>${esc(w.m)}</b><span class="g">${esc(w.d)}</span></summary><div></div></details>`).join('');
  $('plus').hidden = L.length <= lim;
}
$('gl').addEventListener('toggle', e => { const d = e.target; if (d.open && !d.lastElementChild.innerHTML) d.lastElementChild.innerHTML = corps(get(d.dataset.m)); }, true);
$('gl').onclick = e => {
  const {x} = e.target.dataset;
  if (x) { S.mine = S.mine.filter(w => w.m !== x); save(); tout(); $('nb').textContent = `« ${x} » retiré.`; }
};
const reglo = () => { lim = 40; glo(); }; $('f').oninput = reglo; ['gt', 'gn'].forEach(i => $(i).onchange = reglo); $('plus').onclick = () => { lim += 80; glo(); };

// 7. Par thème : le mot dans une phrase du domaine
const TH = {E:'Économie', F:'Finance', B:'Entreprise', A:'Administratif', G:'Géopolitique', K:'Général'};
let limT = 30;
function themes() {
  if (!TH[S.th]) S.th = 'E';
  $('tt').innerHTML = Object.entries(TH).map(([k, v]) => `<button type="button" data-t="${k}" aria-pressed="${k === S.th}">${v} <span>${W.filter(w => w.c.includes(k)).length}</span></button>`).join('');
  const q = nz($('tf').value.trim()), L = W.filter(w => w.c.includes(S.th) && (!q || nz(w.m + ' ' + w.d + ' ' + w.s.join(' ')).includes(q)));
  $('tn').textContent = L.length ? `${TH[S.th]} : ${L.length} mot${L.length > 1 ? 's' : ''}` : `Aucun mot trouvé dans « ${TH[S.th]} ».`;
  $('tl').innerHTML = L.slice(0, limT).map(w => `<article><div><h3>${esc(w.m)}</h3><p class="g">${esc(w.g || '')}</p></div><div><p>${esc(w.d)}</p><p class="phrase">${w.x ? exo(w) : ex(w)}</p>${w.s.length ? `<p class="g">Synonymes : ${esc(w.s.join(', '))}</p>` : ''}${w.a.length ? `<p class="g">Antonymes : ${esc(w.a.join(', '))}</p>` : ''}</div></article>`).join('');
  $('tp').hidden = L.length <= limT;
}
$('tt').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.th = b.dataset.t; limT = 30; save(); themes(); $('tt').querySelector('[aria-pressed=true]').focus(); };
$('tf').oninput = () => { limT = 30; themes(); }; $('tp').onclick = () => { limT += 60; themes(); };

// 8. Mots personnels
$('exp').onclick = () => S.mine.length ? copy(S.mine.map(w => `${w.m} : ${w.d}${w.idees.length ? ' | ' + w.idees.join(', ') : ''}`).join('\n'), $('am'), 'Liste copiée.') : ($('am').textContent = 'Tu n’as pas encore ajouté de mot.');
$('ls').oninput = e => { S.ls = e.target.value; save(); };
$('aj').onsubmit = e => {
  e.preventDefault(); let n = 0; const bad = [];
  for (const l of $('ls').value.split('\n').map(x => x.trim()).filter(Boolean)) {
    const i = l.search(/[:=]/), m = l.slice(0, i).trim(), [d, ...id] = l.slice(i + 1).split('|').map(x => x.trim());
    if (i < 1 || !m || !d || all().some(w => nz(w.m) === nz(m))) { bad.push(l); continue; }
    S.mine.push({m, d, idees:id.join(',').split(',').map(x => x.trim()).filter(Boolean), t:'M', s:[], a:[]}); n++;
  }
  S.ls = $('ls').value = bad.join('\n'); save(); tout();
  $('am').textContent = `${n} mot${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}.` + (bad.length ? ` ${bad.length} ligne${bad.length > 1 ? 's' : ''} à revoir : définition manquante ou mot déjà présent.` : '');
};
function menus() {
  const o = Object.entries(T).filter(([k]) => k !== 'M' || S.mine.length).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  for (const i of ['et', 'gt']) { const v = $(i).value; $(i).innerHTML = '<option value="">Tous les thèmes</option>' + o; $(i).value = v; if ($(i).selectedIndex < 0) $(i).value = ''; }
}
function tout() { menus(); find(); jour(); ate(); glo(); }
function start() { $('q').value = S.q; $('txt').value = S.txt; $('ls').value = S.ls; tout(); aa(); tirage(); themes(); }
for (const i of ['en', 'gn']) $(i).innerHTML = '<option value="">Toutes</option>' + Object.entries(N).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
start();
// Onglets : une seule section visible, choisie par l'adresse (#atelier…). Sans adresse, « Le mot juste ».
const pages = [...document.querySelectorAll('main > section')], liens = [...document.querySelectorAll('nav a')];
function onglet() {
  const id = pages.some(x => '#' + x.id === location.hash) ? location.hash.slice(1) : 'idee';
  pages.forEach(x => { x.hidden = x.id !== id; });
  liens.forEach(a => { const la = a.hash === '#' + id; if (la) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); if (la) document.title = id === 'idee' ? 'Le mot juste' : a.textContent + ' | Le mot juste'; });
  scrollTo({top:0, behavior:'instant'});
}
addEventListener('hashchange', onglet); onglet();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
