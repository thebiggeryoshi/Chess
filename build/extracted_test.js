const fs = require('fs');
const src = fs.readFileSync('/tmp/extracted.js', 'utf8');
// The extracted script contains DOM-dependent app.js — stub minimal DOM so
// ChessCore/ChessSearch (defined first) can be exercised. We only eval up to
// the end of search.js by cutting at the app IIFE marker.
const cut = src.indexOf('/* en-croissant replica — UI');
if (cut < 0) throw new Error('marker not found');
eval(src.slice(0, cut));
const C = globalThis.ChessCore, S = globalThis.ChessSearch;

const positions = [
  ["startpos", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    [20, 400, 8902, 197281, 4865609]],
  ["kiwipete", "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
    [48, 2039, 97862, 4085603]],
  ["pos3", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1",
    [14, 191, 2812, 43238, 674624]],
  ["pos4", "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1",
    [6, 264, 9467, 422333]],
  ["pos5", "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8",
    [44, 1486, 62379, 2103487]],
  ["pos6", "r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10",
    [46, 2079, 89890, 3894594]],
];
let fail = 0;
for (const [name, fen, expected] of positions) {
  for (let d = 1; d <= expected.length; d++) {
    const pos = C.posFromFen(fen);
    const n = C.perft(pos, d);
    const ok = n === expected[d - 1];
    if (!ok) fail++;
    console.log(`${ok ? "PASS" : "FAIL"} ${name} d${d}: ${n} (want ${expected[d - 1]})`);
  }
}
// SAN/PGN round trips
const { root, headers } = C.parsePGN(
  `[Event "Test"]\n[Result "*"]\n\n1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nf6 {open} 3. Bc4`);
const sans = [];
(function walk(n){ for (const c of n.children){ sans.push(c.san); walk(c); } })(root);
console.log("PGN mainline:", sans.join(" "));
const pgnOut = C.exportPGN(root, headers);
console.log("PGN out:", JSON.stringify(pgnOut.split("\n").slice(7).join("\n")));
// game-end detection
const mate = C.posFromFen("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1");
console.log("scholar-ish mate status:", JSON.stringify(C.status(mate, 1)));
const stale = C.posFromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
console.log("stalemate status:", JSON.stringify(C.status(stale, 1)));
console.log(fail === 0 ? "ALL PERFT PASS" : fail + " FAILURES");
process.exit(fail ? 1 : 0);
