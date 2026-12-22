// Un mot : m mot, d définition, x exemple, y second exemple, s synonymes, a antonymes, t thème, g nature, n difficulté (1 à 4),
// z définition absente des tableaux d'origine. Fiche enrichie : e étymologie, k idées simples, p phrase plate, r phrase relevée, f piège.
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
const VIDE = () => ({mine:[], suivi:{}, serie:0, last:0, pick:'', dw:'', txt:'', trois:[], q:'changer d’avis', i:0, ls:''});
const valide = o => {
  const v = VIDE(); if (!o || typeof o !== 'object') return v;
  for (const k in v) if (typeof o[k] === typeof v[k] && Array.isArray(o[k]) === Array.isArray(v[k]) && o[k] !== null) v[k] = o[k];
  v.mine = v.mine.filter(w => w && typeof w.m === 'string' && typeof w.d === 'string').map(w => ({m:w.m, d:w.d, t:'M', s:[], a:[]}));
  v.trois = v.trois.filter(m => typeof m === 'string');
  v.suivi = Object.fromEntries(Object.entries(v.suivi).filter(([, n]) => Number.isInteger(n) && n >= -1 && n <= 3));
  return v;
};
let S; try { S = valide(JSON.parse(localStorage.getItem(KEY))); } catch { S = VIDE(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const all = () => [...W, ...S.mine];
const get = m => all().find(w => w.m === m);
// suivi : -1 à revoir, 0 à 2 bonnes réponses, 3 maîtrisé
const su = w => S.suivi[w.m] ?? 0;
const setSu = (w, n) => { if (n) S.suivi[w.m] = n; else delete S.suivi[w.m]; save(); };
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
const ex = w => { if (w.r) return hi(w.r); const o = occ(w); return o ? esc(w.x.slice(0, o[0])) + '<mark>' + esc(w.x.slice(...o)) + '</mark>' + esc(w.x.slice(o[1])) : esc(w.x || ''); };

// 1. Recherche par idée
const STOP = new Set('les des une dans pour avec que qui est pas son ses sur mot dire quand quelqu quelque chose personne etre avoir fait faire tres plus par aux trop'.split(' '));
const tok = s => nz(s).split(/[^a-z]+/).filter(x => x.length > 2 && !STOP.has(x));
const IDEES = `mentir mensonge menteur|tromper duper dissimuler hypocrite illusion fourbe
peur craindre lache|craintif peureux angoisses timore pusillanime crainte
colere enerve fache|furieux irascible fulminer colerique emporte rager
triste tristesse malheur|melancolique infortune malheur commiseration affres
joie joyeux content heureux|allegresse jubiler enjoue bonheur euphorie
gentil aimable poli|affable courtois politesse bienveillance generosite
mechant cruel|perfide fielleux blessant malveillance pernicieux
parler bavard discours|paroles bavard prolixe logorrhee discourir faconde
flatter compliment louer|flatteur louanges elogieux laudateur obsequieux
critiquer reprocher gronder|reprimander blamer vituperer acerbe tancer
moquer moquerie|railler moqueur quolibet persifler ironie
seul solitude abandonne|isole esseule solitaire
riche richesse argent|richesse aisance cossu opulence capital
pauvre pauvrete|indigent denuement pauperisation misere pauvrete
vieux ancien demode|obsolete demode suranne desuet archaique
nouveau debut commencer|commencement naissant neophyte oree poindre amorcage
fin finir mort|achever denouement crepuscule epilogue glas estocade
vite rapide|rapidite celerite promptitude diligent effrene
lent lenteur|lentement gouttes lethargie torpeur
difficile dur complique|ardu difficile obstacle confus gageure
facile simple|evidence limpide frugal
cacher secret|dissimuler clandestinement occulter manteau subreptice cachette
aider aide|soutien secours assistance subsidiaire
changer changement|modifier transformation muer volatil inflexion instable
avis opinion|palinodie revirement opinion
beaucoup abondance trop|abondance excessive pletorique foisonner regorger
peu manque|carence penurie manque rarefaction
fort puissant pouvoir|puissance domination suprematie hegemonie
faible fatigue|affaiblissement anemique atone exsangue etioler
paresse paresseux flemme|indolent oisif farniente oisivete
courage courageux oser|hardiesse audace bravoure opiniatre
orgueil prétentieux vantard|arrogance vanite presomptueux morgue hubris fatuite
honnete honnetete|probite integrite scrupuleux
injuste injustice|inique iniquite injustice
dispute conflit guerre|desaccord litige dissension hostilite differend
accord entente|assentiment concilier consensuel harmonie
intelligent malin|perspicace sagace discernement ruse
bete idiot erreur|sottise bevue borne meprendre
evident clair|manifeste evident flagrant patent truisme
obscur incomprehensible|enigmatique sibyllin nebuleux amphigourique hermetique
danger risque|perilleux danger insidieux ecueil menace
calme tranquille|serein placide accalmie torpeur
soir nuit lumiere|crepuscule eclat reverbere rutilant
pluie eau|diluvien hydrique submersion deluge
aimer amour passion|eprendre fervent passion ardent
detester haine|abhorrer aversion inimitie haine execrer
repeter encore|repetition sempiternel seriner rengaine litanie leitmotiv
interdire interdit|proscrire bannir interdire index
obliger forcer|contraindre astreindre coercitif enjoindre imperatif
donner cadeau|octroyer largesse accorder generosite
voler prendre|accaparer spoliateur arroger emparer siphonner
attendre retard|dilatoire expectative procrastiner ajournement
rire drole|desopilant risible badin comique
honte humilier|opprobre camouflet mortifier vergogne
depenser gaspiller|gaspillage dispendieux prodigalite gabegie dissiper
baisser diminuer|amenuiser reduction decliner effritement tarir
augmenter monter|hausse rencherir augmentation accroitre`.split('\n').map(l => l.split('|').map(tok));
const near = (a, b) => { if (a === b) return 3; let n = 0; while (n < a.length && a[n] === b[n]) n++; return n >= 5 || (n >= 4 && n >= Math.min(a.length, b.length) - 1) ? 2 : 0; };
const index = new Map();
const idx = w => { let v = index.get(w); if (!v) index.set(w, v = {m:tok(w.m), k:tok(w.k || ''), s:tok(w.s.join(' ')), d:tok(w.d)}); return v; };
const best = (x, l, c) => { let b = 0; for (const y of l) { const n = near(x, y); if (n > b) b = n; } return b * c; };
function find() {
  const q = tok(S.q), plus = new Set();
  for (const x of q) for (const [a, b] of IDEES) if (a.some(y => near(x, y))) b.forEach(y => plus.add(y));
  const sc = (x, v, k = 2.4) => Math.max(best(x, v.m, 2.2), best(x, v.k, k), best(x, v.s, 2), best(x, v.d, 1));
  const r = q.length ? all().map(w => { const v = idx(w); let s = 0; for (const x of q) s += sc(x, v); let p = 0; for (const x of plus) p = Math.max(p, sc(x, v, 1)); return {w, s:s + p * .8 + (s + p && w.r ? .5 : 0)}; }).filter(o => o.s > 2).sort((a, b) => b.s - a.s).slice(0, 5) : [];
  $('res').innerHTML = r.length ? r.map(({w}) => `<div class="res"><div class="w">${esc(w.m)}</div><p>${esc(w.d)}</p>${w.x || w.r ? `<p><i>${ex(w)}</i></p>` : ''}${w.f ? `<p class="g">${esc(w.f)}</p>` : w.s.length ? `<p class="g">Proche de : ${esc(w.s.join(', '))}</p>` : ''}</div>`).join('')
    : `<p>${q.length ? 'Aucun mot de la collection ne dit encore cela. Essaie un synonyme plus simple, ou ajoute le tien dans « Ma progression ».' : 'Écris une idée : « briller », « peur », « seul »…'}</p>`;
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
    S.serie = bon ? (S.last === n - 1 ? S.serie : 0) + 1 : 0; S.last = n; S.pick = b.dataset.m; S.dw = w.m; note(w, bon); jour(); bilan();
  };
}
function note(w, bon) { const n = su(w); setSu(w, bon ? Math.min(3, Math.max(0, n) + 1) : -1); }

// 3. Entraînement
let Q = null, bons = 0, faits = 0, dernier = '';
const types = w => ['d', 'm', w.s.length && 's', w.a.length && 'a', occ(w) && 'p'].filter(Boolean);
function tirage() {
  const t = $('et').value, n = +$('en').value, x = $('ex').value;
  const A = all().filter(w => (!t || w.t === t) && (!n || w.n === n) && (!x || types(w).includes(x)));
  if (!A.length) { Q = null; $('eq').textContent = 'Aucun mot ne correspond à ces choix.'; $('eo').innerHTML = $('er').innerHTML = ''; return; }
  const libre = A.filter(w => w.m !== dernier), rev = libre.filter(w => su(w) === -1), cours = libre.filter(w => su(w) > 0 && su(w) < 3), neuf = libre.filter(w => !su(w)), h = Math.random();
  const L = [h < .35 && rev, h < .6 && cours, neuf, cours, rev, libre, A].find(l => l && l.length), w = rand(L); dernier = w.m;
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
  const {w, o} = Q, bon = o[b.dataset.i][1]; faits++; if (bon) bons++; note(w, bon);
  [...$('eo').children].forEach((c, i) => { c.disabled = true; c.className = o[i][1] ? 'ok' : c === b ? 'no' : ''; });
  $('er').innerHTML = `<p><b>${bon ? su(w) === 3 ? 'Exact, mot maîtrisé.' : 'Exact.' : 'Raté, la bonne réponse est encadrée.'}</b> ${esc(w.m)} : ${esc(w.d)}</p>${fiche(w)}<button class="f" id="suiv">Question suivante</button>`;
  $('es').textContent = `${bons} bonne${bons > 1 ? 's' : ''} réponse${bons > 1 ? 's' : ''} sur ${faits}`;
  $('suiv').onclick = () => { tirage(); $('eo').firstElementChild?.focus({preventScroll:true}); }; $('suiv').focus({preventScroll:true}); bilan();
};
['et', 'en', 'ex'].forEach(i => $(i).onchange = tirage);

// 4. Avant / après
const R = W.filter(w => w.r);
function aa(d = 0) {
  S.i = ((S.i + d) % R.length + R.length) % R.length; const w = R[S.i];
  $('aa').innerHTML = `<div class="a">Avant<q>${esc(w.p)}</q></div><div class="b">Après<q>${hi(w.r)}</q></div>`;
  $('ri').innerHTML = `<b>Attention.</b> ${esc(w.f)}`; $('pos').textContent = `${S.i + 1} sur ${R.length}`; if (d) save();
}
$('prev').onclick = () => aa(-1); $('next').onclick = () => aa(1);

// 5. Atelier
const court = w => !w.m.includes(' ') && nz(w.m).length > 3;
function tire() { S.trois = mix(all().filter(court)).slice(0, 3).map(w => w.m); save(); ate(); }
const used = m => { const x = nz(m), r = x.slice(0, Math.max(4, x.length - 3)); return nz(S.txt).split(/[^a-z-]+/).some(y => y.startsWith(r)); };
function ate() {
  const L = S.trois.map(get).filter(Boolean); if (L.length < 3) return tire();
  const n = L.filter(w => used(w.m)).length, c = S.txt.trim() ? S.txt.trim().split(/\s+/).length : 0;
  $('trois').innerHTML = L.map(w => `<div class="${used(w.m) ? 'on' : ''}"><div class="w">${esc(w.m)}</div><p>${esc(w.d)}</p><p class="g">${used(w.m) ? 'Placé dans le texte' : 'À placer'}</p></div>`).join('');
  $('cpt').textContent = `${c} mot${c > 1 ? 's' : ''} écrit${c > 1 ? 's' : ''}, ${n} sur 3 placé${n > 1 ? 's' : ''}`;
}
$('tirer').onclick = tire; $('txt').oninput = e => { S.txt = e.target.value; save(); ate(); }; $('cop').onclick = () => copy(S.txt, $('cpt'), 'Texte copié.');

// 6. Glossaire
let lim = 40;
const corps = w => `<p class="g">${esc([w.g, T[w.t], N[w.n]].filter(Boolean).join(', '))}</p>${fiche(w)}${w.r && w.x ? `<p><i>${esc(w.x)}</i></p>` : ''}${w.y ? `<p><i>${esc(w.y)}</i></p>` : ''}${w.f ? `<p>${esc(w.f)}</p>` : ''}${w.s.length || w.a.length ? `<dl>${w.s.length ? `<dt>Synonymes</dt><dd>${esc(w.s.join(', '))}</dd>` : ''}${w.a.length ? `<dt>Antonymes</dt><dd>${esc(w.a.join(', '))}</dd>` : ''}</dl>` : ''}<div class="row"><button data-k="${esc(w.m)}" aria-pressed="${su(w) === 3}">${su(w) === 3 ? 'Remettre à apprendre' : 'Je maîtrise ce mot'}</button>${w.t === 'M' ? `<button data-x="${esc(w.m)}">Retirer ce mot</button>` : ''}</div>`;
const etat = w => su(w) === 3 ? 'maîtrisé' : su(w) === -1 ? 'à revoir' : '';
function glo() {
  const q = nz($('f').value.trim()), t = $('gt').value, n = +$('gn').value, s = $('gs').value;
  const L = all().filter(w => (!t || w.t === t) && (!n || w.n === n) && (!s || (s === 'oui' ? su(w) === 3 : s === 'non' ? su(w) !== 3 : s === 'rev' ? su(w) === -1 : w.r)) && (!q || nz(w.m + ' ' + w.d + ' ' + w.s.join(' ')).includes(q)));
  const cle = w => nz(w.m) === q ? 0 : nz(w.m).startsWith(q) ? 1 : nz(w.m).includes(q) ? 2 : 3;
  L.sort((a, b) => (q ? cle(a) - cle(b) : 0) || a.m.localeCompare(b.m, 'fr'));
  $('nb').textContent = L.length ? `${L.length} mot${L.length > 1 ? 's' : ''}` : 'Aucun mot trouvé.';
  $('gl').innerHTML = L.slice(0, lim).map(w => `<details data-m="${esc(w.m)}"><summary><b>${esc(w.m)}</b><span class="g">${esc(w.d)}</span><span class="v">${etat(w)}</span></summary><div></div></details>`).join('');
  $('plus').hidden = L.length <= lim;
}
$('gl').addEventListener('toggle', e => { const d = e.target; if (d.open && !d.lastElementChild.innerHTML) d.lastElementChild.innerHTML = corps(get(d.dataset.m)); }, true);
$('gl').onclick = e => {
  const {k, x} = e.target.dataset;
  if (k) { const w = get(k), d = e.target.closest('details'); setSu(w, su(w) === 3 ? 0 : 3); d.querySelector('.v').textContent = etat(w); d.lastElementChild.innerHTML = corps(w); d.querySelector('[data-k]').focus(); bilan(); }
  if (x) { S.mine = S.mine.filter(w => w.m !== x); delete S.suivi[x]; save(); tout(); $('nb').textContent = `« ${x} » retiré.`; }
};
const reglo = () => { lim = 40; glo(); }; $('f').oninput = reglo; ['gt', 'gn', 'gs'].forEach(i => $(i).onchange = reglo); $('plus').onclick = () => { lim += 80; glo(); };

// 7. Progression, sauvegarde, mots personnels
function bilan() {
  const A = all(), ok = A.filter(w => su(w) === 3).length, rv = A.filter(w => su(w) === -1).length, ec = A.filter(w => su(w) > 0 && su(w) < 3).length;
  $('bilan').innerHTML = `<p><b>${ok}</b> mot${ok > 1 ? 's' : ''} maîtrisé${ok > 1 ? 's' : ''} sur ${A.length}</p><progress max="${A.length}" value="${ok}" aria-label="Mots maîtrisés"></progress><p class="g">${ec} en cours d’apprentissage, ${rv} à revoir</p>`;
}
$('exp').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(S)], {type:'application/json'})); a.href = u; a.download = 'le-mot-juste-sauvegarde.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); $('im').textContent = 'Sauvegarde téléchargée.'; };
$('impb').onclick = () => $('imp').click();
$('imp').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const o = JSON.parse(await f.text()); if (!o || typeof o.suivi !== 'object' || !Array.isArray(o.mine)) throw 0; if (confirm('Remplacer la progression de cet appareil par celle du fichier ?')) { S = valide(o); save(); start(); $('im').textContent = 'Sauvegarde chargée.'; } }
  catch { $('im').textContent = 'Ce fichier n’est pas une sauvegarde du Mot juste.'; }
  e.target.value = '';
};
$('ls').oninput = e => { S.ls = e.target.value; save(); };
$('aj').onsubmit = e => {
  e.preventDefault(); let n = 0; const bad = [];
  for (const l of $('ls').value.split('\n').map(x => x.trim()).filter(Boolean)) {
    const i = l.search(/[:=]/), m = l.slice(0, i).trim(), d = l.slice(i + 1).trim();
    if (i < 1 || !m || !d || all().some(w => nz(w.m) === nz(m))) { bad.push(l); continue; }
    S.mine.push({m, d, t:'M', s:[], a:[]}); n++;
  }
  S.ls = $('ls').value = bad.join('\n'); save(); tout();
  $('am').textContent = `${n} mot${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}.` + (bad.length ? ` ${bad.length} ligne${bad.length > 1 ? 's' : ''} à revoir : définition manquante ou mot déjà présent.` : '');
};
function menus() {
  const o = Object.entries(T).filter(([k]) => k !== 'M' || S.mine.length).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  for (const i of ['et', 'gt']) { const v = $(i).value; $(i).innerHTML = '<option value="">Tous les thèmes</option>' + o; $(i).value = v; if ($(i).selectedIndex < 0) $(i).value = ''; }
}
function tout() { menus(); find(); jour(); ate(); glo(); bilan(); }
function start() { $('q').value = S.q; $('txt').value = S.txt; $('ls').value = S.ls; tout(); aa(); tirage(); }
for (const i of ['en', 'gn']) $(i).innerHTML = '<option value="">Toutes</option>' + Object.entries(N).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
start();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
