const fs = require('fs');
const src = fs.readFileSync('build/chess.js', 'utf8');
eval(src);
const C = globalThis.ChessCore;

const positions = [
  ["startpos", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    [120, 400, 8902, 197281, 4865609]],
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
    const t0 = Date.now();
    const n = C.perft(pos, d);
    const ms = Date.now() - t0;
    const ok = n === expected[d - 1];
    if (!ok) fail++;
    console.log(`${ok ? "PASS" : "FAIL"} ${name} d${d}: got ${n}, want ${expected[d - 1]} (${ms}ms)`);
  }
}
// SAN round-trip spot checks
const p1 = C.posFromFen(C.START_FEN);
const mv = C.sanToMove(p1, "e4");
console.log("sanToMove e4:", mv ? C.uciOf(mv) : null);
const p2 = C.posFromFen("rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2");
const mv2 = C.sanToMove(p2, "Nc6");
console.log("sanToMove Nc6:", mv2 ? C.uciOf(mv2) : null);
console.log(fail === 0 ? "ALL PERFT PASS" : `${fail} FAILURES`);
