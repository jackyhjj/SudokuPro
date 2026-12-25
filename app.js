{
/* ===== Shared with the Pocket Sudoku iPhone widget: puzzle bank and the logic hint engine ===== */
// Puzzle maker: a shuffled valid grid, then cells are taken out while the solution stays unique.
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const shuffle = (arr, rnd) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const UNITS = Array.from({ length: 27 }, (_, u) => Array.from({ length: 9 }, (_, k) => u < 9 ? u * 9 + k : u < 18 ? k * 9 + (u - 9) : ((((u - 18) / 3) | 0) * 3 + ((k / 3) | 0)) * 9 + ((u - 18) % 3) * 3 + (k % 3)));
const unitsOf = i => [(i / 9) | 0, 9 + (i % 9), 18 + ((((i / 9) | 0) / 3) | 0) * 3 + (((i % 9) / 3) | 0)];
const unitName = u => u < 9 ? "row " + (u + 1) : u < 18 ? "column " + (u - 8) : "box " + (u - 17);
const abbr = u => u < 9 ? "Row " + (u + 1) : u < 18 ? "Col " + (u - 8) : "Box " + (u - 17);
const rc = i => "R" + (((i / 9) | 0) + 1) + " C" + ((i % 9) + 1);
const bits = m => { const a = []; for (let d = 1; d <= 9; d++) if (m >> d & 1) a.push(d); return a; };
const cands = c => c.map((d, i) => { if (d) return 0; let m = 0x3fe; for (const u of unitsOf(i)) for (const j of UNITS[u]) if (c[j]) m &= ~(1 << c[j]); return m; });
const clashSet = v => { const bad = new Set(); for (const unit of UNITS) { const seen = {}; for (const i of unit) if (v[i] !== "0") (seen[v[i]] ??= []).push(i); for (const d in seen) if (seen[d].length > 1) seen[d].forEach(i => bad.add(i)); } return bad; };
const emptyCount = v => v.split("").filter(d => d === "0").length;
const put = (st, i, d) => { st.v = st.v.slice(0, i) + d + st.v.slice(i + 1); };
const snap = st => { st.u = [...(st.u || []), st.v].slice(-10); }; // undo history: the last 10 boards
const isRight = (st, i) => st.g[i] === "0" && st.v[i] !== "0" && st.v[i] === st.s[i]; // a placed number that matches the solution: green and locked
// Ready-made puzzles (each solves with the techniques below, no guessing). A new puzzle is one of them with its digits, rows, columns and sides shuffled.
const BANK = {
  easy: [
    ["009006000600547010000091860902080105010629038008150000040905306001360007206470901", "129836574683547219754291863962783145415629738378154692847915326591362487236478951"],
    ["031082496000170058000964007080006035004057809070098600310720904207809000000600500", "731582496649173258825964317982416735164357829573298641316725984257849163498631572"],
    ["050240187008056000942000035029180760401607500006900018000700309000410000860590240", "653249187178356924942871635529184763481637592736925418214768359395412876867593241"],
    ["024703850000001736300090200700038000093400671245007080612070048408026300000504000", "124763859589241736376895214761938425893452671245617983612379548458126397937584162"],
    ["603040009548009260010000400100080900400030025285407010004961532900350704050000601", "623548179548719263719623458136285947497136825285497316874961532961352784352874691"],
    ["085490206620001903090700000203050419940300068000040000700000000562804090410937625", "185493276627581943394726851273658419941372568856149732739265184562814397418937625"],
    ["809310200105024000274609050750060009098001604000008715017206008906803000500040900", "869315247135724896274689153751462389398571624642938715417296538926853471583147962"],
    ["641000003527003060803041000415208096936000020208030140000080000360152809000060012", "641527983527893461893641257415278396936415728278936145152789634364152879789364512"],
    ["000000097987000360000008402025000709410390005300000146100785604700046913260009078", "542613897987524361631978452825461739416397285379852146193785624758246913264139578"],
    ["978600001003700520065003007059302400080060200032874065500200184000007602300401700", "978625341413798526265143897659312478784569213132874965597236184841957632326481759"],
    ["900003080006784590807591023078940000002000040409006837003079102094000300501068000", "915623784236784591847591623378945216162837945459216837683479152794152368521368479"],
    ["300406005060087390805030000000700039039051287207940000008064001643100928050002600", "392416875164587392875239164516728439439651287287943516928364751643175928751892643"],
  ],
  medium: [
    ["031080000000170058000964007080006030004057809070098000310720900207809000000000500", "731582496649173258825964317982416735164357829573298641316725984257849163498631572"],
    ["024700850000001706300000000700038000090400070245007080612070048008026300000504000", "124763859589241736376895214761938425893452671245617983612379548458126397937584162"],
    ["809300200105020000274609000700000000098001600000008715017200008906803000500040900", "869315247135724896274689153751462389398571624642938715417296538926853471583147962"],
    ["908600001003700520005003000050302400080060200032870065000200084000007602300401000", "978625341413798526265143897659312478784569213132874965597236184841957632326481759"],
    ["900003080000704590007590023070940000000000040409006830003079102090000300501068000", "915623784236784591847591623378945216162837945459216837683479152794152368521368479"],
    ["842693510000050000710000060000300400000860105530000609050200000008031054100570000", "842693517369157248715428963986315472274869135531742689457286391628931754193574826"],
    ["800020000192054086000630200000490050000000601507063000000087100020000870700010495", "863921547192754386475638219316492758249875631587163924954387162621549873738216495"],
    ["000007300010900000700006040860453200304200068000008400080501794097600000105090000", "549827316613945827728316945861453279354279168972168453286531794497682531135794682"],
    ["230001007090700430000000008470029500020080000680403001042510000000942810008000009", "234891657891756432756234198473129586129685374685473921942518763367942815518367249"],
    ["401600897870000000000000412010000050700000040034907280180003000000801320042009070", "421635897879214536563798412218346759795182643634957281187423965956871324342569178"],
    ["030204870008003040245000001010930465900006010064000000050068000001305000000700203", "139254876678193542245687931817932465923546718564871329352468197791325684486719253"],
    ["700040380000000009049000706203004001050060007400000063000015630600200514500806900", "726941385385627149149583726263794851851362497497158263972415638638279514514836972"],
  ],
  hard: [
    ["000530002001000007400069130030407010105080000000600000780006000000000400200074009", "679531842351248967428769135832497516165382794947615283784956321596123478213874659"],
    ["030000000000070058000964007000006030004057809070090000300720900207809000000000500", "731582496649173258825964317982416735164357829573298641316725984257849163498631572"],
    ["000200187000006000040000030020180760401000500006000018000700309000010000860090040", "653249187178356924942871635529184763481637592736925418214768359395412876867593241"],
    ["090432000600009000083000001000070035002000400340050000800000590000500004000893060", "791432658654189327283765941168974235572316489349258176827641593936527814415893762"],
    ["000004097200300000080002036602500009010000000000200800050849070307000000048000005", "563184297279365418481972536632518749815497623794236851156849372327651984948723165"],
    ["403106002007000000500000043300005020000030000090200007170000006000000300600901408", "483196752267543981519782643341675829752839164896214537174358296928467315635921478"],
    ["090300500710060000603008009000000061050000020140000000400600903000030084002004050", "894321576715469832623578149289745361357196428146283795478652913561937284932814657"],
    ["000930056009200030000008002050000028000581000130000090600100000040009300280073000", "412937856869215734375468912754396128926581473138742695693154287547829361281673549"],
    ["000010004080006000610300590800702300000090000002503007039007025000400010500030000", "293815764485976231617324598851762349374198652962543187139687425726459813548231976"],
    ["300006000200407000001000340090074080003000200020380070016000400000501002000800009", "348156927269437158571928346195274683783615294624389571816792435937541862452863719"],
    ["008400000090008004000007031020804050006000300050901020270100000900500080000003200", "138456972792318564645297831329864157416725398857931426273189645961542783584673219"],
    ["500002000081000200090710008009000006008206500700000400200035080005000140000600005", "573862914481359267692714358129543876348276591756198432217435689865927143934681725"],
  ],
};
const newPuzzle = (seed, lv) => {
  const rnd = dice(seed); rnd(); rnd();
  const list = BANK[lv] || BANK.medium, pick = list[Math.floor(rnd() * list.length)];
  const order = () => shuffle([0, 1, 2], rnd).flatMap(b => shuffle([0, 1, 2], rnd).map(k => b * 3 + k)), rows = order(), cols = order(), dig = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd), turn = rnd() < 0.5;
  const mix = str => Array.from({ length: 81 }, (_, i) => { let r = rows[(i / 9) | 0], c = cols[i % 9]; if (turn) [r, c] = [c, r]; const d = str[r * 9 + c]; return d === "0" ? "0" : dig[d - 1]; }).join("");
  return { g: mix(pick[0]), s: mix(pick[1]) };
};

// Logic solver for hints: only proven deductions, from the numbers that are right so far.
const BIT = d => 1 << d;
const pc = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
const PEERS = Array.from({ length: 81 }, (_, i) => new Set(unitsOf(i).flatMap(u => UNITS[u]).filter(j => j !== i)));
const combos = (a, n, s = 0, p = []) => p.length === n ? [p] : a.slice(s).flatMap((x, q) => combos(a, n, s + q + 1, [...p, x]));
const applied = (cm, e) => { const m = cm.slice(); for (const [j, b] of e.rm || []) m[j] &= ~b; return m; };
const singles = (c, cm) => {
  const out = [], open = u => UNITS[u].filter(j => !c[j]).length;
  for (let i = 0; i < 81; i++) if (!c[i] && cm[i] && !(cm[i] & (cm[i] - 1))) out.push({ t: "naked", i, d: Math.log2(cm[i]), score: Math.min(...unitsOf(i).map(open)) });
  for (let u = 0; u < 27; u++) for (let d = 1; d <= 9; d++) { if (UNITS[u].some(j => c[j] === d)) continue; const at = UNITS[u].filter(j => !c[j] && cm[j] & BIT(d)); if (at.length === 1) out.push({ t: "hidden", i: at[0], d, u, score: open(u) + 0.5 }); }
  return out.sort((a, b) => a.score - b.score);
};
const singleOk = (c, cm, s) => s.t === "naked" ? cm[s.i] === BIT(s.d) : (cm[s.i] & BIT(s.d)) > 0 && UNITS[s.u].filter(j => !c[j] && cm[j] & BIT(s.d)).length === 1;
// Candidate eliminations, easiest technique first. "need" lists the candidates each pattern relied on.
const elims = (c, cm) => {
  const out = [], empt = u => UNITS[u].filter(j => !c[j]), has = (j, d) => cm[j] & BIT(d), keep = js => js.map(j => [j, cm[j]]);
  const add = (e, rm, need) => { rm = rm.filter(([, b]) => b); if (rm.length) out.push({ ...e, rm, need }); };
  for (let b = 18; b < 27; b++) for (let d = 1; d <= 9; d++) { const at = empt(b).filter(j => has(j, d)); if (at.length < 2) continue;
    for (const L of unitsOf(at[0]).slice(0, 2)) if (at.every(j => UNITS[L].includes(j))) add({ t: "point", d, u: b, l: L, cells: at }, UNITS[L].filter(j => !c[j] && !UNITS[b].includes(j) && has(j, d)).map(j => [j, BIT(d)]), keep(empt(b))); }
  for (let L = 0; L < 18; L++) for (let d = 1; d <= 9; d++) { const at = empt(L).filter(j => has(j, d)); if (at.length < 2) continue; const b = unitsOf(at[0])[2];
    if (at.every(j => unitsOf(j)[2] === b)) add({ t: "claim", d, u: L, b, cells: at }, UNITS[b].filter(j => !c[j] && !UNITS[L].includes(j) && has(j, d)).map(j => [j, BIT(d)]), keep(empt(L))); }
  const naked = n => { for (let u = 0; u < 27; u++) { const e = empt(u); if (e.length <= n) continue;
    for (const set of combos(e.filter(j => pc(cm[j]) >= 2 && pc(cm[j]) <= n), n)) { const m = set.reduce((a, j) => a | cm[j], 0); if (pc(m) === n) add({ t: "nsub", n, u, cells: set, ds: bits(m) }, e.filter(j => !set.includes(j)).map(j => [j, cm[j] & m]), keep(set)); } } };
  const hidden = n => { for (let u = 0; u < 27; u++) { const e = empt(u); if (e.length <= n) continue;
    for (const set of combos([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => e.some(j => has(j, d))), n)) { const m = set.reduce((a, d) => a | BIT(d), 0), at = e.filter(j => cm[j] & m);
      if (at.length === n) add({ t: "hsub", n, u, cells: at, ds: set }, at.map(j => [j, cm[j] & ~m]), keep(e)); } } };
  const fish = n => { for (let d = 1; d <= 9; d++) for (const [base, cover] of [[0, j => 9 + j % 9], [9, j => (j / 9) | 0]]) {
    const lines = []; for (let L = base; L < base + 9; L++) { const k = empt(L).filter(j => has(j, d)).length; if (k >= 2 && k <= n) lines.push(L); }
    for (const set of combos(lines, n)) { const cells = set.flatMap(L => empt(L).filter(j => has(j, d))), cov = [...new Set(cells.map(cover))].sort((a, b) => a - b); if (cov.length !== n) continue;
      add({ t: "fish", n, d, base: set, cover: cov, cells }, cov.flatMap(C => UNITS[C].filter(j => !c[j] && has(j, d) && !cells.includes(j)).map(j => [j, BIT(d)])), keep(set.flatMap(empt))); } } };
  const xyw = () => { for (let p = 0; p < 81; p++) { if (c[p] || pc(cm[p]) !== 2) continue; const [x, y] = bits(cm[p]), w = [...PEERS[p]].filter(j => !c[j] && pc(cm[j]) === 2);
    for (const a of w) for (const b of w) { if (!has(a, x) || has(a, y) || !has(b, y) || has(b, x)) continue; const z = bits(cm[a] & ~BIT(x))[0]; if (!has(b, z)) continue;
      add({ t: "xyw", p, a, b, x, y, z, cells: [p, a, b] }, [...PEERS[a]].filter(j => PEERS[b].has(j) && !c[j] && has(j, z)).map(j => [j, BIT(z)]), keep([p, a, b])); } } };
  for (const f of [() => {}, () => naked(2), () => hidden(2), () => naked(3), () => hidden(3), () => fish(2), xyw, () => fish(3), () => naked(4), () => hidden(4)]) { f(); if (out.length) return out; }
  return out;
};
// The shortest chain found: eliminations until a single appears, then any elimination the single does not need is dropped.
const chainFor = c => {
  let cm = cands(c), chain = [];
  for (let n = 0; n < 40; n++) {
    const s = singles(c, cm)[0];
    if (s) { chain.push(s); break; }
    const all = elims(c, cm); if (!all.length) return null;
    const e = all.find(x => singles(c, applied(cm, x)).length) || all[0];
    chain.push(e); cm = applied(cm, e);
  }
  if (!chain.length || !chain.at(-1).score && chain.at(-1).score !== 0) return null;
  for (let q = chain.length - 2; q >= 0; q--) { const t = chain.filter((_, w) => w !== q); let m = cands(c), ok = true;
    for (const e of t.slice(0, -1)) { if (e.need.some(([j, k]) => m[j] & ~k)) { ok = false; break; } m = applied(m, e); }
    if (ok && singleOk(c, m, t.at(-1))) chain = t; }
  return chain.map(({ need, score, ...e }) => e);
};
const startHint = st => {
  const v = st.v, bad = clashSet(v), wrong = [];
  for (let i = 0; i < 81; i++) if (st.g[i] === "0" && v[i] !== "0" && v[i] !== st.s[i]) wrong.push(i);
  if (wrong.length) { const i = wrong.find(k => bad.has(k)) ?? wrong[0]; return { k: 1, chain: [{ t: "wrong", i, d: +v[i] }] }; }
  const c = v.split("").map(Number); if (!c.includes(0)) return null;
  const chain = chainFor(c); if (chain) return { k: 1, chain };
  const cd = cands(c); let bi = -1, bn = 10; for (let i = 0; i < 81; i++) if (!c[i]) { const n = pc(cd[i]); if (n < bn) { bn = n; bi = i; } }
  return { k: 1, chain: [{ t: "reveal", i: bi, d: +st.s[bi] }] };
};
const say = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const lines = us => (us[0] < 9 ? "rows " : "columns ") + say(us.map(u => u < 9 ? u + 1 : u - 8));
const PLACE = ["naked", "hidden", "reveal"];
// What a hint shows at step k: shaded cells (zone), highlighted cells (key), dark cells (tg), candidates drawn in cells (marks), a short and a full text.
const hintView = st => {
  const h = st.hint; if (!h || !h.chain) return null;
  const n = h.chain.length, j = Math.floor((h.k - 1) / 3), s = (h.k - 1) % 3 + 1, e = h.chain[j], last = h.chain[n - 1], c = st.v.split("").map(Number);
  if (PLACE.includes(last.t)) c[last.i] = 0;
  const base = cands(c); let cm = base; for (const x of h.chain.slice(0, j)) cm = applied(cm, x);
  const zone = new Set(), key = new Set(), tg = new Set(), marks = {}, U = u => UNITS[u].forEach(q => zone.add(q)), near = i => unitsOf(i).forEach(U);
  const show = (js, m) => js.forEach(q => { key.add(q); marks[q] = { txt: bits(m(q)).join("") }; }), cross = () => e.rm.forEach(([q, b]) => { if (cm[q] & b) { tg.add(q); marks[q] = { txt: bits(cm[q] & b).join(""), cross: true }; } });
  const { i, d } = e, nm = rc(i), ex = j > 0 ? " and the steps before" : "";
  let tx;
  if (e.t === "naked") {
    near(i); const got = [[], [], []], us = unitsOf(i), gone = bits(base[i] & ~cm[i] & ~BIT(d));
    for (let x = 1; x <= 9; x++) if (x !== d) for (let q = 0; q < 3; q++) { const w = UNITS[us[q]].find(y => c[y] === x); if (w !== undefined) { got[q].push(x); if (s > 1) key.add(w); break; } }
    const parts = got.map((a, q) => a.length ? abbr(us[q]) + ": " + a.join(",") : "").filter(Boolean).join("; ");
    if (s > 1) { tg.add(i); if (gone.length && s === 2) marks[i] = { txt: gone.join(""), cross: true }; }
    tx = [["Scan the shaded row, column and box for a crowded cell.", "Scan the shaded row, column and box. One empty cell in them is almost boxed in."],
      ["Highlighted cells" + ex + " rule out all but one digit here.", parts + (gone.length ? "; steps before removed " + say(gone) : "") + ". One digit is left for the dark cell."],
      ["Naked single: " + d + " is the only digit left. Tap Place it.", "Naked single: " + nm + " = " + d + ", the only digit its row, column and box allow. Tap Place it."]];
  } else if (e.t === "hidden") {
    U(e.u); const un = unitName(e.u); let cut = false;
    if (s > 1) for (const q of UNITS[e.u]) if (q !== i && !c[q]) { let w; for (const x of unitsOf(q)) if (x !== e.u && w === undefined) w = UNITS[x].find(y => c[y] === d);
      if (w !== undefined) key.add(w); else if (base[q] & BIT(d)) { cut = true; marks[q] = { txt: String(d), cross: true }; } }
    if (s === 3) tg.add(i);
    tx = [["In " + un + " (shaded), one digit fits just one cell.", "Look at " + un + " (shaded). One digit has only one cell where it can go."],
      ["Highlighted " + d + "s" + (cut ? " and crossed spots" : "") + " rule out every other cell.", "Look for " + d + ": highlighted " + d + "s" + (cut ? " and spots crossed out before" : "") + " rule out every other empty cell in " + un + "."],
      ["Hidden single: " + d + " fits only here. Tap Place it.", "Hidden single: " + nm + " = " + d + ", the only cell in " + un + " that can hold " + d + ". Tap Place it."]];
  } else if (e.t === "point" || e.t === "claim") {
    const [a, b] = e.t === "point" ? [e.u, e.l] : [e.u, e.b], A = unitName(a), B = unitName(b); U(a);
    if (s > 1) show(e.cells, () => BIT(e.d)); if (s === 3) { U(b); cross(); }
    tx = [["Look at " + A + " (shaded): where can " + e.d + " go?", "Look at " + A + " (shaded) and find every cell that can still hold " + e.d + "."],
      [(e.t === "point" ? "Pointing: in " : "Box-line: in ") + A + ", " + e.d + " fits only in " + B + ".", (e.t === "point" ? "Pointing pair: " : "Box-line reduction: ") + "every cell of " + A + " that can hold " + e.d + " (highlighted) is in " + B + "."],
      ["So the rest of " + B + " can't be " + e.d + " (crossed out).", A[0].toUpperCase() + A.slice(1) + " must put its " + e.d + " in " + B + ", so no other cell of " + B + " can be " + e.d + "."]];
  } else if (e.t === "nsub" || e.t === "hsub") {
    const un = unitName(e.u), name = (e.t === "nsub" ? "Naked " : "Hidden ") + ["", "", "pair", "triple", "quad"][e.n], ds = say(e.ds); U(e.u);
    if (s > 1) show(e.cells, q => e.t === "nsub" ? cm[q] : cm[q] & e.ds.reduce((m, x) => m | BIT(x), 0)); if (s === 3) cross();
    tx = [["Look at the empty cells of " + un + " (shaded).", "Look at the empty cells of " + un + " (shaded) and what each can still hold."],
      e.t === "nsub" ? [name + ": the " + e.n + " highlighted cells hold only " + ds + ".", name + ": " + e.cells.map(rc).join(", ") + " can only be " + ds + "."]
        : [name + ": in " + un + ", " + ds + " fit only the highlighted cells.", name + ": in " + un + ", " + ds + " fit only in " + e.cells.map(rc).join(", ") + "."],
      e.t === "nsub" ? ["So the rest of " + un + " can't be " + ds + " (crossed out).", "Those cells use up " + ds + ", so no other cell of " + un + " can hold them (crossed out)."]
        : ["Those cells must hold " + ds + ": their other digits go.", "Those " + e.n + " cells must hold " + ds + ", so their other candidates are crossed out."]];
  } else if (e.t === "fish") {
    const name = e.n === 2 ? "X-Wing" : "Swordfish", BL = lines(e.base), CL = lines(e.cover); e.base.forEach(U);
    if (s > 1) show(e.cells, () => BIT(e.d)); if (s === 3) { e.cover.forEach(U); cross(); }
    tx = [["Look at " + BL + " (shaded) for " + e.d + ".", "Look at " + BL + " (shaded) and where each can put its " + e.d + "."],
      [name + ": there, " + e.d + " fits only in " + CL + ".", name + ": in " + BL + ", every spot for " + e.d + " (highlighted) lies in " + CL + "."],
      ["So the rest of " + CL + " can't be " + e.d + ".", "These " + e.n + " lines put one " + e.d + " in each of " + CL + ", so no other cell there can be " + e.d + "."]];
  } else if (e.t === "xyw") {
    const { p, a, b, x, y, z } = e; show([p, a, b], q => cm[q]); if (s === 3) cross();
    tx = [["Look at the 3 highlighted cells: 2 digits each.", "Look at the 3 highlighted cells: each can only be one of 2 digits."],
      ["XY-Wing: whether " + rc(p) + " is " + x + " or " + y + ", one end is " + z + ".", "XY-Wing: if " + rc(p) + " is " + x + ", " + rc(a) + " is " + z + "; if it is " + y + ", " + rc(b) + " is " + z + "."],
      ["So cells seeing both ends can't be " + z + " (crossed out).", "One of " + rc(a) + " and " + rc(b) + " is " + z + ", so a cell that sees both can't be " + z + "."]];
  } else if (e.t === "wrong") {
    tg.add(i); if (s > 1) near(i); const isBad = clashSet(st.v).has(i);
    tx = [["One of your numbers is wrong. Check the dark cell.", "One of your numbers doesn't belong. Check the dark cell."],
      ["This " + d + " can't be right: check its row, column and box.", "The " + d + " at " + nm + " can't be right" + (isBad ? " (it clashes)" : "") + ". Check its shaded row, column and box."],
      ["Clear the wrong " + d + ", then try again.", "The " + d + " at " + nm + " is not the solution digit. Tap Clear it."]];
  } else {
    tg.add(i); near(i); const list = bits(base[i]).join(", ");
    tx = [["This spot needs a technique past this hint's set.", "The next step needs a technique beyond the ones this hint explains. Study the dark cell."],
      ["Candidates here: " + list + ".", "Only " + list + " fit the dark cell by its row, column and box."],
      ["The solution has " + d + " here. Tap Place it.", nm + " = " + d + " from the solution. Tap Place it."]];
  }
  return { k: h.k, total: n * 3, place: last.t === "wrong" ? "Clear" : "Place", brief: tx[s - 1][0], full: tx[s - 1][1], zone, key, tg, marks, first: tg.size ? [...tg][0] : -1 };
};
// Cells where digit d can't go: every row, column and 3x3 box that already holds a d (givens and placed numbers alike).
const blockedBy = (v, d) => { const out = new Set(), t = String(d); for (let i = 0; i < 81; i++) if (v[i] === t) for (const u of unitsOf(i)) for (const j of UNITS[u]) out.add(j); return out; };
/* ===== Web app ===== */
const $ = id => document.getElementById(id);
const DIFFS = {
  easy:   {name:'Easy',   base:1000, par:360},
  medium: {name:'Medium', base:2000, par:600},
  hard:   {name:'Hard',   base:3500, par:960},
  expert: {name:'Expert', base:5000, par:1440}
};
const KEYS = Object.keys(DIFFS);
const RO=i=>(i/9)|0, CO=i=>i%9, BX=i=>unitsOf(i)[2]-18;
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

/* Puzzles: every game is newly made (never a stored one). Each is then solved by the hint engine and kept only if it
   needs the techniques of its level and nothing beyond them, so every hint step is a real technique, never a guess. */
function search(g0,limit,random){
  const g=g0.slice(),R=Array(9).fill(0),C=Array(9).fill(0),B=Array(9).fill(0);let count=0,first=null;
  for(let i=0;i<81;i++){const d=g[i];if(d){const b=1<<d;if((R[RO(i)]|C[CO(i)]|B[BX(i)])&b)return{count:0};R[RO(i)]|=b;C[CO(i)]|=b;B[BX(i)]|=b;}}
  (function rec(){let best=-1,bm=0,bn=10;
    for(let i=0;i<81;i++)if(!g[i]){const m=~(R[RO(i)]|C[CO(i)]|B[BX(i)])&0x3FE,n=pc(m);if(n<bn){bn=n;best=i;bm=m;if(n===0)return;}}
    if(best<0){count++;if(!first)first=g.slice();return;}
    const r=RO(best),c=CO(best),x=BX(best),ds=[1,2,3,4,5,6,7,8,9];if(random)shuf(ds);
    for(const d of ds)if(bm&(1<<d)){const b=1<<d;g[best]=d;R[r]|=b;C[c]|=b;B[x]|=b;rec();g[best]=0;R[r]&=~b;C[c]&=~b;B[x]&=~b;if(count>=limit)return;}})();
  return{count,first};
}
function carve(givens){const sol=search(Array(81).fill(0),1,true).first,g=sol.slice();let f=81;
  for(const i of shuf([...Array(81).keys()])){if(f<=givens)break;const k=g[i];g[i]=0;if(search(g,2,false).count===1)f--;else g[i]=k;}
  return{g:g.join(''),s:sol.join('')};}
const TIER={naked:0,hidden:1,point:2,claim:2,nsub:3,hsub:3,fish:4,xyw:4};
function grade(g){const c=g.split('').map(Number);let top=0;
  for(let n=0;c.includes(0);n++){if(n>81)return -1;const ch=chainFor(c);if(!ch)return -1;for(const e of ch)top=Math.max(top,TIER[e.t]);const L=ch.at(-1);c[L.i]=L.d;}return top;}
const SPEC={easy:{giv:36,ok:t=>t===0||t===1},medium:{giv:30,ok:t=>t===1||t===2},hard:{giv:25,ok:t=>t===3},expert:{giv:23,ok:t=>t===4}};
async function makePuzzle(lv){
  const sp=SPEC[lv];let fall=null;
  for(let n=0;n<600;n++){const p=carve(sp.giv),t=grade(p.g);if(sp.ok(t))return p;if(t>=0&&(!fall||t>fall.t))fall={...p,t};if(n%4===3)await new Promise(r=>setTimeout(r,0));}
  return fall||newPuzzle((Date.now()%2147483000)+1,lv==='expert'?'hard':lv);
}

/* storage */
const store={get(k,f){try{const v=localStorage.getItem(k);return v?JSON.parse(v):f;}catch(e){return f;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const OLD='psudoku.game.v1';
let user=null;   // signed-in Supabase user, or null for a guest
const SAVE_K=()=>'psudoku.game.v2'+(user?'.'+user.id:''), SCORES_K=()=>'psudoku.scores.v1'+(user?'.'+user.id:'');
let SAVE=SAVE_K(),SCORES=SCORES_K(),scores;
const cleanScore=e=>e&&Number.isFinite(+e.score)&&Number.isFinite(+e.time)?{score:Math.max(0,Math.min(100000,Math.round(+e.score))),time:Math.max(1,Math.round(+e.time)),hints:Math.max(0,Math.round(+e.hints||0)),date:Number.isFinite(+e.date)?+e.date:Date.now()}:null;
const loadScores=()=>{const raw=store.get(SCORES,{})||{};scores={};KEYS.forEach(k=>scores[k]=(Array.isArray(raw[k])?raw[k]:[]).map(cleanScore).filter(Boolean).slice(0,10));};loadScores();
// A game saved by the earlier version (number arrays) is converted, so it can still be continued.
(()=>{try{const o=store.get(OLD,null);if(o&&o.puzzle&&!store.get(SAVE,null))store.set(SAVE,{diff:o.diff,g:o.puzzle.join(''),s:o.solution.join(''),v:o.vals.join(''),notes:o.notes,elapsed:o.elapsed,hints:o.hints,done:false,sel:1,hl:null,hint:null});store.set(OLD,null);}catch(e){}try{localStorage.removeItem(OLD);}catch(e){}})();

/* state: G mirrors the widget's state (g givens, s solution, v board as 81-char strings) plus notes, time and hint steps */
let G=null,cur=-1,kb=false,notesMode=false,eraseMode=false,paused=false,hist=[],scoreTab='medium',screen='home';
const fmt=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`;};
const saveGame=()=>{if(G)G.at=Date.now();store.set(SAVE,G&&!G.done?G:null);window.claude?.hot?.snapshot?.(()=>({G}));cloudSoon();};
const D81=/^[0-9]{81}$/;
function cleanGame(x){
  if(!x||typeof x!=='object'||!KEYS.includes(x.diff)||!D81.test(x.g)||!D81.test(x.s)||!D81.test(x.v))return null;
  for(let i=0;i<81;i++)if(x.g[i]!=='0'&&(x.v[i]!==x.g[i]||x.s[i]!==x.g[i]))return null;
  const notes=Array.isArray(x.notes)&&x.notes.length===81?x.notes.map(n=>Number.isInteger(n)?n&0x3FE:0):Array(81).fill(0);
  const num=(n,max)=>Number.isFinite(n)&&n>=0?Math.min(n,max):0, d=Number.isInteger(x.sel)&&x.sel>=1&&x.sel<=9?x.sel:1;
  return{diff:x.diff,g:x.g,s:x.s,v:x.v,notes,elapsed:num(x.elapsed,360000),hints:Math.floor(num(x.hints,10000)),byHint:Math.min(81,Math.floor(num(x.byHint,81))),done:false,sel:d,hl:Number.isInteger(x.hl)&&x.hl>=1&&x.hl<=9?x.hl:null,hint:null,at:num(x.at,1e15)};
}
const current=()=>G&&!G.done?G:cleanGame(store.get(SAVE,null));

function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));screen=id;if(id==='home')renderHome();if(id==='scores')renderScores();}
function renderHome(){
  const s=current();$('contBtn').hidden=!s;
  if(s)$('contInfo').textContent=`${DIFFS[s.diff].name} · ${fmt(s.elapsed)} · ${emptyCount(s.v)} cells left`;
  $('diffList').innerHTML=KEYS.map(k=>{const b=scores[k][0];return `<button class="big" data-d="${k}"><span><b>${DIFFS[k].name}</b><small>${b?'Best '+b.score.toLocaleString()+' · '+fmt(b.time):'No score yet'}</small></span><span class="arrow">›</span></button>`;}).join('');
}

/* board */
const board=$('board'),cells=[];
for(let i=0;i<81;i++){const d=document.createElement('div');d.className=`cell r${RO(i)} c${CO(i)}`;d.setAttribute('role','gridcell');d.dataset.i=i;board.appendChild(d);cells.push(d);}
$('pad').innerHTML=[1,2,3,4,5,6,7,8,9].map(d=>`<button class="key" data-k="${d}"><b>${d}</b><small></small></button>`).join('');
const keys=[...$('pad').children];

function render(){
  if(!G)return;
  let hv=null;if(G.hint){try{hv=hintView(G);}catch(e){G.hint=null;closeHint();}}
  const v=G.v,bad=clashSet(v),hl=G.hl,sel=G.sel||1;
  const lit=hl&&!hv?blockedBy(v,hl):new Set();
  for(let i=0;i<81;i++){
    const c=cells[i],d=v[i],given=G.g[i]!=='0',ok=isRight(G,i);
    let cls=`cell r${RO(i)} c${CO(i)}`+(given?' given':ok?' ok':'');
    if(hv){cls+=hv.tg.has(i)?' tg':hv.key.has(i)?' hkey':hv.zone.has(i)?' zone':'';}
    else{if(lit.has(i))cls+=' hl';if(hl&&d===String(hl))cls+=' same';}
    if(bad.has(i)&&!given&&!ok)cls+=' bad';
    if(kb&&i===cur)cls+=' cur';
    c.className=cls;
    const mk=hv&&hv.marks[i];
    if(d!=='0'&&!mk){c.textContent=d;}
    else if(mk){c.innerHTML=d!=='0'?`${d}`:`<span class="mark${mk.cross?' x':''}">${mk.txt}</span>`;}
    else{const n=G.notes[i];c.innerHTML=n?'<div class="notes">'+[1,2,3,4,5,6,7,8,9].map(x=>`<span class="${n&(1<<x)&&x===sel?'m':''}">${n&(1<<x)?x:''}</span>`).join('')+'</div>':'';}
    c.setAttribute('aria-label',`Row ${RO(i)+1} column ${CO(i)+1}, ${d==='0'?'empty':d}${given?', given':ok?', correct':''}`);
  }
  const counts=Array(10).fill(0);for(const x of v)counts[+x]++;
  keys.forEach((k,j)=>{const d=j+1,left=9-counts[d];k.querySelector('small').textContent=left>0?left:'';k.classList.toggle('done',left<=0);k.classList.toggle('on',d===sel);k.classList.toggle('lit',d===sel&&hl===d);k.setAttribute('aria-label',`Number ${d}${d===sel?', chosen':''}, ${Math.max(0,left)} left`);});
  $('pad').classList.toggle('notesmode',notesMode);
  $('notesBtn').classList.toggle('on',notesMode);$('notesBtn').setAttribute('aria-pressed',notesMode);$('notesTag').textContent=notesMode?'Notes on':'Notes off';
  $('eraseBtn').classList.toggle('on',eraseMode);$('eraseBtn').setAttribute('aria-pressed',eraseMode);
  $('stLeft').textContent=emptyCount(v)+' to fill';
  $('stHow').textContent=kb?(cur<0?'Click a cell, then type 1 to 9':'Type 1 to 9 · Backspace clears'):eraseMode?'Tap a cell to clear it':notesMode?`Tap cells to note ${sel}`:bad.size?bad.size+' cells clash':`Tap cells to place ${sel}`;
  $('gTime').textContent=fmt(G.elapsed);
  if(hv){$('hintText').textContent=hv.full;$('hintDots').textContent=`Step ${hv.k} of ${hv.total}`;
    const last=hv.k>=hv.total,L=G.hint.chain.at(-1),act=last&&['naked','hidden','reveal','wrong'].includes(L.t);
    $('hintMore').hidden=last&&!act;$('hintMore').textContent=act?(L.t==='wrong'?'Clear it':'Place it'):'Next';}
}

/* moves */
const snapH=()=>{hist.push({v:G.v,n:G.notes.slice(),b:G.byHint||0});if(hist.length>300)hist.shift();};
// Tapping a given number, or one of yours that is right (green and locked), picks that number and highlights every cell that holds it, as the widget does.
// The cell itself never changes. Notes and Erase stay as they were.
function showSame(i){if(G.hint)closeHint();const d=+G.v[i];G.sel=d;G.hl=d;saveGame();render();}
function tapCell(i){
  if(!G||G.done||paused||!Number.isInteger(i)||i<0||i>80)return;
  const locked=G.g[i]!=='0'||isRight(G,i);
  if(kb){cur=i;if(locked){showSame(i);return;}if(G.hint)closeHint();render();return;}
  if(locked){showSame(i);return;}
  if(G.hint)closeHint();
  const d=G.sel||1;
  if(eraseMode){if(G.v[i]==='0'&&!G.notes[i])return;snapH();put(G,i,'0');G.notes[i]=0;}
  else if(notesMode){if(G.v[i]!=='0'){toast('Clear the number first to add notes');return;}snapH();G.notes[i]^=1<<d;}
  else{snapH();if(G.v[i]===String(d))put(G,i,'0');else{put(G,i,String(d));G.notes[i]=0;for(const p of PEERS[i])G.notes[p]&=~(1<<d);}}
  saveGame();render();checkWin();
}
function pick(d){if(!G||G.done||paused)return;G.hl=G.hl===d?null:d;G.sel=d;eraseMode=false;if(G.hint)closeHint();saveGame();render();}
function undo(){if(!G||G.done||paused)return;const h=hist.pop();if(!h){toast('Nothing to undo');return;}G.v=h.v;G.notes=h.n;G.byHint=h.b||0;closeHint();saveGame();render();}

function checkWin(){
  if(G.v.includes('0'))return;
  if(G.v!==G.s){toast('The board is full, but something is off. Try a hint.');return;}
  G.done=true;G.hint=null;closeHint();render();
  const D=DIFFS[G.diff],t=Math.max(1,Math.round(G.elapsed));
  const open=G.g.split('').filter(x=>x==='0').length,mine=Math.max(0,open-(G.byHint||0))/Math.max(1,open);
  const score=Math.round(D.base*Math.min(2,Math.max(.25,D.par/t))*mine*Math.max(0,1-.02*G.hints));
  const entry={score,time:t,hints:G.hints,date:Date.now()},list=scores[G.diff];
  list.push(entry);list.sort((a,b)=>b.score-a.score||a.time-b.time);list.splice(10);store.set(SCORES,scores);cloudScore(G.diff,entry,G.g);
  const rank=list.indexOf(entry)+1;
  $('wScore').textContent=score.toLocaleString();$('wTime').textContent=fmt(t);$('wHints').textContent=G.hints;$('wDiff').textContent=D.name;
  $('wRank').textContent=rank===1?`New best ${D.name} score!`:rank?`#${rank} in your ${D.name} top 10`:`Not in your ${D.name} top 10 this time`;
  scoreTab=G.diff;store.set(SAVE,null);cloudSave();setTimeout(()=>$('winSheet').classList.add('on'),350);
}

/* hints: the widget's logic chain, one step per tap; the last step places only when you tap Place it */
function hint(){
  if(!G||G.done||paused)return;
  if(G.hint){next();return;}
  const h=startHint(G);if(!h){toast('No hint needed here');return;}
  G.hint=h;G.hints++;openHint();
}
function next(){
  const h=G.hint;if(!h)return;const hv=hintView(G);
  if(hv.k<hv.total){h.k++;G.hints++;saveGame();render();return;}
  const L=h.chain.at(-1);snapH();
  if(L.t==='wrong')put(G,L.i,'0');
  else{if(G.v[L.i]==='0')G.byHint=(G.byHint||0)+1;put(G,L.i,String(L.d));G.notes[L.i]=0;for(const p of PEERS[L.i])G.notes[p]&=~(1<<L.d);}
  closeHint();saveGame();render();checkWin();
}
function openHint(){$('tools').style.display='none';$('hintCard').classList.add('on');saveGame();render();}
function closeHint(){if(G)G.hint=null;$('hintCard').classList.remove('on');$('tools').style.display='';}

/* lifecycle */
function newGame(diff){
  closeHint();$('winSheet').classList.remove('on');show('game');
  $('gTitle').textContent=DIFFS[diff].name;$('loadVeil').classList.add('on');G=null;cur=-1;hist=[];notesMode=false;eraseMode=false;setPause(false);
  setTimeout(async()=>{const p=await makePuzzle(diff);
    G={diff,g:p.g,s:p.s,v:p.g,notes:Array(81).fill(0),elapsed:0,hints:0,byHint:0,done:false,sel:1,hl:null,hint:null};
    $('loadVeil').classList.remove('on');saveGame();render();},30);
}
function resume(g){G=cleanGame(g);if(!G)return;hist=[];notesMode=false;eraseMode=false;show('game');$('gTitle').textContent=DIFFS[G.diff].name;$('loadVeil').classList.remove('on');setPause(false);
  closeHint();render();}
function setPause(p){paused=p;$('pauseVeil').classList.toggle('on',p);}

let last=performance.now(),tick=0;
setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;
  if(G&&!G.done&&!paused&&screen==='game'&&!document.hidden&&!$('loadVeil').classList.contains('on')){G.elapsed+=Math.min(dt,2);$('gTime').textContent=fmt(G.elapsed);if(++tick%10===0)saveGame();}},500);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.done&&screen==='game'){setPause(true);saveGame();}});

/* scores */
function renderScores(){
  $('seg').innerHTML=KEYS.map(k=>`<button data-t="${k}" class="${k===scoreTab?'on':''}">${DIFFS[k].name}</button>`).join('');
  const l=scores[scoreTab];
  $('list').innerHTML=l.length?l.map((e,i)=>`<li><span class="rk">${i+1}</span><span><span class="sc">${e.score.toLocaleString()}</span><br><span class="meta">${fmt(e.time)} · ${e.hints} hint step${e.hints===1?'':'s'}</span></span><span class="dt">${new Date(e.date).toLocaleDateString(undefined,{day:'numeric',month:'short'})}</span></li>`).join(''):`<li class="empty" style="display:block">No ${DIFFS[scoreTab].name} games solved yet.</li>`;
  $('parInfo').textContent=KEYS.map(k=>`${DIFFS[k].name} ${DIFFS[k].base.toLocaleString()} in ${DIFFS[k].par/60} min`).join(' · ');
}
let tt;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2200);}

/* events */
board.addEventListener('click',e=>{const c=e.target.closest('.cell');if(c)tapCell(+c.dataset.i);});
$('pad').addEventListener('click',e=>{const k=e.target.closest('.key');if(k){kb=false;pick(+k.dataset.k);}});
$('undoBtn').onclick=undo;
$('eraseBtn').onclick=()=>{eraseMode=!eraseMode;if(eraseMode)notesMode=false;render();};
$('notesBtn').onclick=()=>{notesMode=!notesMode;if(notesMode)eraseMode=false;render();};
$('hintBtn').onclick=hint;$('hintMore').onclick=next;$('hintOk').onclick=()=>{closeHint();saveGame();render();};
$('pauseBtn').onclick=()=>{if(G&&!G.done)setPause(!paused);};$('resumeBtn').onclick=()=>setPause(false);
$('menuBtn').onclick=()=>{saveGame();show('home');};
$('scoresBtn').onclick=()=>show('scores');$('scBack').onclick=()=>show('home');
let before='home';
function route(){if(location.hash==='#how-to-play'){if(screen!=='how'){before=screen;if(G&&screen==='game')saveGame();}show('how');window.scrollTo(0,0);}else if(screen==='how')show(before==='game'&&G?'game':'home');}
addEventListener('hashchange',route);
$('howBack').onclick=e=>{e.preventDefault();history.length>1&&location.hash==='#how-to-play'?history.back():(location.hash='');};
$('howPlay').onclick=()=>{history.replaceState(null,'',location.pathname);screen='how';if(current()){show('home');return;}newGame('easy');};
$('seg').addEventListener('click',e=>{const b=e.target.closest('button');if(b){scoreTab=b.dataset.t;renderScores();}});
let pending=null;
$('diffList').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;if(current()){pending=b.dataset.d;$('newSheet').classList.add('on');}else newGame(b.dataset.d);});
$('nsNo').onclick=()=>$('newSheet').classList.remove('on');
$('nsYes').onclick=()=>{$('newSheet').classList.remove('on');store.set(SAVE,null);G=null;cloudSave({done:true});newGame(pending);};
$('contBtn').onclick=()=>{const s=current();if(s)resume(s);};
$('wNew').onclick=()=>{$('winSheet').classList.remove('on');show('home');};
$('wScores').onclick=()=>{$('winSheet').classList.remove('on');show('scores');};
// Keyboard: click a cell (or move with the arrows) and type a number. Only 1 to 9 are entered; Backspace, Delete or 0 clears.
// Using the keyboard switches to this mode; tapping the number row switches back to pick-a-number-then-tap.
function typeAt(d){
  if(!G||G.done||paused)return;
  if(!kb){kb=true;if(cur<0){cur=G.v.indexOf('0');render();return;}}
  if(cur<0||G.g[cur]!=='0'){render();return;}
  if(isRight(G,cur)){toast('That number is right and locked');return;}
  if(G.hint)closeHint();
  G.sel=d;G.hl=d;snapH();
  if(d===0){put(G,cur,'0');G.notes[cur]=0;}
  else if(notesMode){if(G.v[cur]!=='0'){hist.pop();toast('Clear the number first to add notes');return;}G.notes[cur]^=1<<d;}
  else{put(G,cur,String(d));G.notes[cur]=0;for(const p of PEERS[cur])G.notes[p]&=~(1<<d);}
  saveGame();render();checkWin();
}
document.addEventListener('keydown',e=>{
  if(screen!=='game'||!G||(e.target instanceof Element&&e.target.closest('input,textarea'))||$('authSheet').classList.contains('on'))return;
  if(e.metaKey||e.ctrlKey||e.altKey){if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo();}return;}
  const k=e.key;
  if(/^[1-9]$/.test(k)){e.preventDefault();typeAt(+k);}
  else if(k==='0'||k==='Backspace'||k==='Delete'){e.preventDefault();typeAt(0);}
  else if(k.startsWith('Arrow')){e.preventDefault();if(!kb){kb=true;}const s=cur<0?40:cur,r=RO(s),c=CO(s);
    cur={ArrowUp:((r+8)%9)*9+c,ArrowDown:((r+1)%9)*9+c,ArrowLeft:r*9+(c+8)%9,ArrowRight:r*9+(c+1)%9}[k];render();}
  else if(k==='Escape'){kb=false;cur=-1;render();}
});

/* ===== Accounts and cloud sync (Supabase) =====
   Guests play with everything saved on this device. Signed in, the game in progress and the best scores are kept
   in the account (tables pocket_saves and pocket_scores, each row readable and writable only by its owner). */
// Visit counts must never see sign-in keys. The links in confirmation and password-reset emails come back with
// the keys after the # in the address, and Vercel's script reports the whole address, so cut that part off first.
// This runs before the script (it is deferred), which picks the rule up from the vaq queue.
const cleanVisit=e=>{const u=new URL(e.url);u.hash='';return{...e,url:u.href};};
window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};
window.va('beforeSend',cleanVisit);
const SUPA_URL='https://bfcpipcvnbjpsslpsuga.supabase.co',SUPA_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJmY3BpcGN2bmJqcHNzbHBzdWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ1MjUxMTYsImV4cCI6MjEwMDEwMTExNn0.ysxPH4690n2Khob1N2TnOyItXLv3cVeahmmBVZ0lhOo';
let sb=null;try{if(window.supabase)sb=window.supabase.createClient(SUPA_URL,SUPA_KEY);}catch(e){sb=null;}
let cloudT=null,cloudOk=true;
const cloudSoon=()=>{if(!user||!sb)return;clearTimeout(cloudT);cloudT=setTimeout(cloudSave,2500);};
// Saves the open game to the account, or removes it there once it is finished. With no game open there is nothing
// new to save, so the account's copy is left alone.
async function cloudSave(game=G){if(!user||!sb||!game)return;clearTimeout(cloudT);
  try{const g=game.done?null:game;const r=g?await sb.from('pocket_saves').upsert({user_id:user.id,game:g,updated_at:new Date().toISOString()}):await sb.from('pocket_saves').delete().eq('user_id',user.id);
    setCloud(!r.error);}catch(e){setCloud(false);}}
async function cloudScore(level,e,puzzle){if(!user||!sb)return;
  try{const r=await sb.from('pocket_scores').insert({user_id:user.id,level,score:e.score,time_s:e.time,hints:e.hints,puzzle,created_at:new Date(e.date).toISOString()});setCloud(!r.error);}catch(x){setCloud(false);}}
function setCloud(ok){cloudOk=ok;paintAcct();}
function paintAcct(){
  const a=$('acct');a.classList.toggle('in',!!user);a.hidden=!sb;
  $('acctText').textContent=user?(cloudOk?'Signed in as ':'Offline, saving on this device · ')+user.email:'Playing as guest · saved on this device';
  $('acctBtn').textContent=user?'Sign out':'Sign in';
}
async function pullAccount(){
  // scores: the account's best 10 per level, merged with any this device holds for it
  try{const {data,error}=await sb.from('pocket_scores').select('level,score,time_s,hints,created_at').eq('user_id',user.id).order('score',{ascending:false}).limit(400);
    if(!error){const cl={};KEYS.forEach(k=>cl[k]=[]);for(const r of data){const e=cleanScore({score:r.score,time:r.time_s,hints:r.hints,date:Date.parse(r.created_at)});if(e&&cl[r.level])cl[r.level].push(e);}
      KEYS.forEach(k=>{const seen=new Set(),all=[...cl[k],...scores[k]].filter(e=>{const id=e.date+':'+e.score;if(seen.has(id))return false;seen.add(id);return true;});all.sort((a,b)=>b.score-a.score||a.time-b.time);scores[k]=all.slice(0,10);});
      store.set(SCORES,scores);}setCloud(!error);}catch(e){setCloud(false);}
  // game in progress: the newer of the account's and this device's
  try{const {data,error}=await sb.from('pocket_saves').select('game').eq('user_id',user.id).maybeSingle();
    if(!error){const local=cleanGame(store.get(SAVE,null)),remote=cleanGame(data?.game);
      const pick=remote&&(!local||(remote.at||0)>=(local.at||0))?remote:local;
      if(pick){store.set(SAVE,pick);if(screen!=='game')G=null;}
      if(pick&&pick!==remote)cloudSave(pick);}}catch(e){setCloud(false);}
  if(screen==='home')renderHome();if(screen==='scores')renderScores();
}
async function onUser(u){
  const was=user?.id||null;if((u?.id||null)===was)return;
  if(screen==='game'&&G)saveGame();
  const guestGame=!was?cleanGame(store.get(SAVE,null)):null,guestScores=!was?scores:null;
  // signing out: remove that account's copy from this device, so the next person here can't read it
  if(was&&!u){try{localStorage.removeItem('psudoku.game.v2.'+was);localStorage.removeItem('psudoku.scores.v1.'+was);}catch(e){}}
  user=u||null;SAVE=SAVE_K();SCORES=SCORES_K();loadScores();
  if(screen==='game'){show('home');}
  G=null;closeHint();
  if(user){
    // the first time a guest signs in on this device, their game in progress and scores move into the account
    if(guestGame&&!store.get(SAVE,null))store.set(SAVE,guestGame);
    if(guestScores){for(const k of KEYS)for(const e of guestScores[k]){if(!scores[k].some(x=>x.date===e.date&&x.score===e.score)){scores[k].push(e);cloudScore(k,e,null);}}
      KEYS.forEach(k=>{scores[k].sort((a,b)=>b.score-a.score||a.time-b.time);scores[k].splice(10);});store.set(SCORES,scores);
      store.set('psudoku.scores.v1',{});store.set('psudoku.game.v2',null);}
    await pullAccount();
  }
  paintAcct();renderHome();
}
if(sb){sb.auth.getSession().then(({data})=>onUser(data?.session?.user||null)).catch(()=>paintAcct());
  sb.auth.onAuthStateChange((ev,session)=>{onUser(session?.user||null);if(ev==='PASSWORD_RECOVERY')recoverMode(true);});}
// After a reset link: the same sheet asks for the new password only.
let recovering=false;
function recoverMode(on){recovering=on;$('authTitle').textContent=on?'Set a new password':'Sign in';
  ['authEmail','authEmailL','authUp','authForgot'].forEach(id=>$(id).hidden=on);$('authIn').textContent=on?'Save password':'Sign in';
  $('authPass').autocomplete=on?'new-password':'current-password';authMsg('');if(on)$('authSheet').classList.add('on');}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cloudSave();});

const authMsg=(t,err)=>{$('authMsg').textContent=t;$('authMsg').classList.toggle('err',!!err);};
const creds=()=>{const email=$('authEmail').value.trim(),password=$('authPass').value;
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){authMsg('Enter a valid email.',true);return null;}
  if(password.length<8||password.length>72){authMsg('Password needs 8 to 72 characters.',true);return null;}return{email,password};};
const busy=b=>['authIn','authUp','authForgot'].forEach(id=>$(id).disabled=b);
$('acctBtn').onclick=async()=>{if(user){if(G&&screen!=='game')await cloudSave();await sb.auth.signOut();toast('Signed out');}else{authMsg('');$('authSheet').classList.add('on');setTimeout(()=>$('authEmail').focus(),50);}};
$('authClose').onclick=()=>{recoverMode(false);$('authSheet').classList.remove('on');};
const netMsg=m=>/fetch|network|load failed/i.test(m)?"Can't reach the sign-in server. Check your connection.":m;
$('authForm').addEventListener('submit',async e=>{e.preventDefault();
  if(recovering){const p=$('authPass').value;if(p.length<8||p.length>72){authMsg('Password needs 8 to 72 characters.',true);return;}busy(true);
    const {error}=await sb.auth.updateUser({password:p});busy(false);if(error){authMsg(netMsg(error.message),true);return;}
    $('authPass').value='';recoverMode(false);$('authSheet').classList.remove('on');toast('Password saved');return;}
  const c=creds();if(!c)return;busy(true);authMsg('Signing in…');
  const {error}=await sb.auth.signInWithPassword(c);busy(false);
  if(error){authMsg(/invalid/i.test(error.message)?'Email or password is wrong.':netMsg(error.message),true);return;}
  $('authPass').value='';$('authSheet').classList.remove('on');toast('Signed in');});
// What Create account tells the person. Supabase says an email is already registered in one of two ways:
// an error (when email confirmation is off) or a user with no identities and no session (when it is on).
// Supabase's own API already returns that signal to anyone, so saying it here exposes nothing new.
const TAKEN='This email already has an account. Tap Sign in, or Forgot password if you don\'t remember it.';
function signUpOutcome(data,error){
  if(error)return error.code==='user_already_exists'||/already (registered|exists)/i.test(error.message||'')?{msg:TAKEN,err:true}:{msg:netMsg(error.message),err:true};
  if(data?.session)return{done:true};
  const ids=data?.user?.identities;
  if(Array.isArray(ids)&&ids.length===0)return{msg:TAKEN,err:true};
  return{msg:'Check your email (and Spam) to confirm the account, then sign in.'};
}
$('authUp').onclick=async()=>{const c=creds();if(!c)return;busy(true);authMsg('Creating account…');
  const {data,error}=await sb.auth.signUp({...c,options:{emailRedirectTo:location.origin+location.pathname}});busy(false);
  const out=signUpOutcome(data,error);
  if(!out.done){authMsg(out.msg,out.err);return;}
  $('authPass').value='';$('authSheet').classList.remove('on');toast('Account created');};
$('authForgot').onclick=async()=>{const email=$('authEmail').value.trim();if(!email){authMsg('Enter your email first.',true);return;}busy(true);
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});busy(false);
  authMsg(error?error.message:'If that email has an account, a reset link is on its way.',!!error);};
paintAcct();
/* ===== Home Screen app ===== */
// Offline copy (network first, so updates show at once). Skipped where service workers aren't allowed.
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/sw.js').catch(()=>{});
// A tip on how to add the app to the Home Screen: iPhone and iPad have no install button, so it says where to tap.
{
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const inApp=/FBAN|FBAV|Instagram|Line\/|WhatsApp|GSA\/|CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  const off=store.get('psudoku.installTip',0);
  let deferred=null;
  const showTip=()=>{if(standalone||off)return;$('install').hidden=false;};
  const share='<svg class="share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 11v9h14v-9"/></svg>';
  if(ios){$('installHow').innerHTML=inApp?'Open this page in Safari, tap Share '+share+' (in the ••• menu), then <b style="display:inline;font-size:inherit">Add to Home Screen</b>.':'In Safari, tap Share '+share+' (in the ••• menu), then <b style="display:inline;font-size:inherit">Add to Home Screen</b>.';showTip();}
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('installHow').textContent='It opens full screen, like an app.';$('installGo').hidden=false;showTip();});
  $('installGo').onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice.catch(()=>{});deferred=null;$('install').hidden=true;};
  $('installX').onclick=()=>{$('install').hidden=true;store.set('psudoku.installTip',1);};
  addEventListener('appinstalled',()=>{$('install').hidden=true;});
}
const boot=d=>{const g=cleanGame(d?.G);if(g)store.set(SAVE,g);renderHome();route();};
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
}
