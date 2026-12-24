const fs = require('fs');
const src = fs.readFileSync('/tmp/extracted.js', 'utf8');
const cut = src.indexOf('/* en-croissant replica — UI');
eval(src.slice(0, cut));
const C = globalThis.ChessCore;

// full PGN round trip
const pgnIn = `[Event "Test"]
[Site "?"]
[Result "*"]

1. e4 e5 (1... c5 2. Nf3 d6) 2. Nf3 Nf6 {open game} 3. Bc4 Bc5 4. Qh5 Nf6?!`;
const { root, headers } = C.parsePGN(pgnIn);
const main = [];
(function walk(n){ if (n.children[0]) { main.push(n.children[0].san); walk(n.children[0]); } })(root);
console.log("mainline:", main.join(" "));
const out = C.exportPGN(root, headers);
console.log("--- out ---"); console.log(out);
// reparse exported and compare
const rt = C.parsePGN(out);
const main2 = [];
(function walk(n){ if (n.children[0]) { main2.push(n.children[0].san); walk(n.children[0]); } })(rt.root);
console.log("mainline2:", main2.join(" "));
console.log("match:", main.join(" ") === main2.join(" ") ? "PASS" : "FAIL");
// annotation round trip
const { root: r2 } = C.parsePGN("1. e4! e5 2. Nf3?? d6");
let a = [];
(function walk(n){ for (const c of n.children){ a.push(c.san + (c.annotation||'')); walk(c);} })(r2);
console.log("annots:", a.join(" "), a.join(" ") === "e4! e5 Nf3?? d6" ? "PASS" : "FAIL");
// checkmate status
const m1 = C.posFromFen("7k/6Q1/5K2/8/8/8/8/8 b - - 0 1");
console.log("checkmate:", JSON.stringify(C.status(m1, 2)));
