/* Lightweight alpha-beta engine: material + PST, quiescence, iterative deepening,
   exact multi-PV at root. Scores returned white-POV like en-croissant. */
globalThis.ChessSearch = (function () {
  "use strict";
  const C = globalThis.ChessCore;
  const MATE = 100000;
  const INF = 1e9;
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

  // Simplified evaluation PSTs (white perspective, row0 = rank8).
  const PST = {
    p: [
      0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
      5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
      5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0,
    ],
    n: [
      -50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40,
      -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
      -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
      -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50,
    ],
    b: [
      -20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10,
      -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
      -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
      -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20,
    ],
    r: [
      0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0,
    ],
    q: [
      -20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10,
      -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
      0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10,
      -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20,
    ],
    k: [
      -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
      20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20,
    ],
  };

  function evaluate(pos) {
    let score = 0;
    const b = pos.board;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p) continue;
      const white = p === p.toUpperCase();
      const t = p.toLowerCase();
      const f = sq & 15, r = sq >> 4;
      const idx = white ? f + (7 - r) * 8 : f + r * 8;
      const v = VAL[t] + PST[t][idx];
      score += white ? v : -v;
    }
    return pos.turn === "w" ? score + 8 : -(score + 8);
  }

  function moveScore(m) {
    let s = 0;
    if (m.captured) s += 1000 + VAL[m.captured.toLowerCase()] * 10 - VAL[m.piece.toLowerCase()];
    if (m.promo) s += 900 + VAL[m.promo];
    return s;
  }
  const orderMoves = (moves) => moves.sort((a, b) => moveScore(b) - moveScore(a));

  function createSearch(fen, opts) {
    opts = opts || {};
    const maxDepth = opts.maxDepth || 4;
    const multiPV = opts.multiPV || 3;
    const budget = opts.budget || 500;
    const startPos = C.posFromFen(fen);
    if (!startPos) return null;
    const rootTurn = startPos.turn;

    let nodes = 0, aborted = false, started = 0, deadline = 0;
    let lastDepth = 0, lastScores = null;

    // triangular PV rows: pvTable[ply][j] = move
    const pvTable = [];
    for (let i = 0; i < 64; i++) pvTable.push(new Array(64).fill(null));
    const clearRow = (ply) => pvTable[ply].fill(null);
    const savePv = (ply, m) => {
      const row = pvTable[ply];
      row[0] = m;
      const child = pvTable[ply + 1];
      let j = 0;
      while (child && child[j]) { row[j + 1] = child[j]; j++; }
      row[j + 1] = null;
    };

    const checkTime = () => {
      if ((nodes & 1023) === 0 && Date.now() > deadline) aborted = true;
    };

    function quiesce(pos, alpha, beta, ply) {
      nodes++;
      checkTime();
      if (aborted) return 0;
      const stand = evaluate(pos);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (ply > 7) return alpha;
      const caps = orderMoves(C.legalMoves(pos, true));
      for (const m of caps) {
        C.make(pos, m);
        const s = -quiesce(pos, -beta, -alpha, ply + 1);
        C.unmake(pos);
        if (aborted) return 0;
        if (s >= beta) return beta;
        if (s > alpha) alpha = s;
      }
      return alpha;
    }

    function negamax(pos, depth, alpha, beta, ply) {
      if (aborted) return 0;
      nodes++;
      checkTime();
      if (aborted) return 0;
      if (depth <= 0) return quiesce(pos, alpha, beta, ply);
      clearRow(ply);
      const moves = C.legalMoves(pos);
      if (moves.length === 0) {
        return C.inCheck(pos) ? -(MATE - ply) : 0;
      }
      if (pos.halfmove >= 100) return 0;
      orderMoves(moves);
      let best = -INF;
      for (const m of moves) {
        C.make(pos, m);
        const s = -negamax(pos, depth - 1, -beta, -alpha, ply + 1);
        C.unmake(pos);
        if (aborted) return 0;
        if (s > best) {
          best = s;
          savePv(ply, m);
          if (s > alpha) alpha = s;
          if (alpha >= beta) break;
        }
      }
      return best;
    }

    function runDepth(pos, depth, prevScores) {
      const rootMoves = C.legalMoves(pos);
      if (!rootMoves.length) return null;
      if (prevScores) {
        rootMoves.sort((a, b) => {
          const sa = prevScores.get(C.uciOf(a));
          const sb = prevScores.get(C.uciOf(b));
          return (sb === undefined ? -INF : sb) - (sa === undefined ? -INF : sa);
        });
      }
      const results = [];
      for (const m of rootMoves) {
        if (aborted) break;
        clearRow(0);
        C.make(pos, m);
        const s = -negamax(pos, depth - 1, -INF, INF, 1);
        const snap = [];
        const row = pvTable[1];
        if (row && row[0]) {
          for (let j = 0; j < 64 && row[j]; j++) snap.push(row[j]);
        }
        C.unmake(pos);
        if (aborted) break;
        results.push({ uci: C.uciOf(m), move: m, score: s, pv: snap });
      }
      return results;
    }

    function pvSans(ucis) {
      const pos = C.posFromFen(fen);
      const sans = [];
      for (const u of ucis) {
        const mv = C.legalMoves(pos).find((m) => C.uciOf(m) === u);
        if (!mv) break;
        sans.push(C.moveToSan(pos, mv));
        C.make(pos, mv);
      }
      return sans;
    }

    function convert(r) {
      const white = rootTurn === "w" ? r.score : -r.score;
      const ucis = [r.uci].concat(r.pv.map((m) => C.uciOf(m)));
      let score;
      if (Math.abs(r.score) > MATE - 10000) {
        const mateIn = Math.ceil((MATE - Math.abs(r.score)) / 2);
        score = { type: "mate", value: white >= 0 ? mateIn : -mateIn };
      } else {
        score = { type: "cp", value: white };
      }
      return { score, sans: pvSans(ucis), uci: ucis };
    }

    function step() {
      if (!started) { started = Date.now(); deadline = started + budget; }
      const depth = lastDepth + 1;
      if (depth > maxDepth) return { done: true };
      const pos = C.posFromFen(fen);
      const results = runDepth(pos, depth, lastScores);
      if (aborted || !results || !results.length) {
        return { done: true, partial: true, depth: lastDepth,
          lines: lastLines, nodes, nps: npsNow() };
      }
      lastDepth = depth;
      lastScores = new Map(results.map((r) => [r.uci, r.score]));
      const ranked = results.slice().sort((a, b) => b.score - a.score);
      lastLines = ranked.slice(0, multiPV).map(convert);
      return {
        done: depth >= maxDepth, depth, lines: lastLines,
        nodes, nps: npsNow(),
      };
    }
    let lastLines = null;
    const npsNow = () =>
      Math.round((nodes / Math.max(1, Date.now() - started)) * 1000);

    return { step, get nodes() { return nodes; } };
  }

  function formatScore(score) {
    let t;
    if (score.type === "mate") t = "M" + Math.abs(score.value);
    else t = (Math.abs(score.value) / 100).toFixed(2);
    if (score.value > 0) t = "+" + t;
    if (score.value < 0) t = "-" + t;
    return t;
  }

  const getWinChance = (cp) =>
    50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);

  function formatNodes(nodes, decimals) {
    const units = ["", "k", "M", "B", "T"];
    let i = 0, value = nodes;
    while (value >= 1000 && i < units.length - 1) { value /= 1000; i++; }
    return value.toFixed(decimals || 0) + units[i];
  }

  return { createSearch, formatScore, getWinChance, formatNodes, VAL };
})();
