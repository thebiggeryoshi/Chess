const fs = require('fs');
eval(fs.readFileSync('build/chess.js','utf8'));
eval(fs.readFileSync('build/search.js','utf8'));
const C = globalThis.ChessCore, S = globalThis.ChessSearch;

// mate in 1: back rank
let pos = C.posFromFen("6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1");
let job = S.createSearch(C.fenFromPos(pos), {maxDepth:3, multiPV:3, budget:800});
let r, guard=0;
do { r = job.step(); } while(!r.done && ++guard<10);
console.log("mate1:", JSON.stringify(r.lines[0].score), "pv:", r.lines[0].sans.join(" "), "depth", r.depth);

// normal position
job = S.createSearch(C.START_FEN, {maxDepth:3, multiPV:3, budget:800});
guard=0;
do { r = job.step(); } while(!r.done && ++guard<10);
console.log("start:", r.lines.map(l=>S.formatScore(l.score)+" "+l.sans.slice(0,4).join(" ")).join(" | "), "depth", r.depth, "nodes", r.nodes);

// kiwipete
job = S.createSearch("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", {maxDepth:3, multiPV:3, budget:800});
guard=0;
do { r = job.step(); } while(!r.done && ++guard<10);
console.log("kiwipete:", r.lines.map(l=>S.formatScore(l.score)+" ["+l.sans.slice(0,5).join(" ")+"]").join(" | "), "depth", r.depth, "nodes", r.nodes, "nps", r.nps);
