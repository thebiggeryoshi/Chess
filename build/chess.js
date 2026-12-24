/* Chess core: 0x88 move generation, SAN, FEN, PGN, game rules. No DOM. */
globalThis.ChessCore = (function () {
  "use strict";

  const WHITE = "w", BLACK = "b";
  const FLAG_EP = 1, FLAG_CASTLE = 2, FLAG_DOUBLE = 4, FLAG_PROMO = 8;
  const KNIGHT_OFF = [33, 31, 18, 14, -33, -31, -18, -14];
  const KING_OFF = [1, -1, 16, -16, 15, 17, -15, -17];
  const BISHOP_DIR = [15, 17, -15, -17];
  const ROOK_DIR = [1, -1, 16, -16];
  const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

  const colorOf = (p) => (p === p.toUpperCase() ? WHITE : BLACK);
  const typeOf = (p) => p.toLowerCase();
  const off = (sq) => (sq & 0x88) !== 0;
  const fileOf = (sq) => sq & 15;
  const rankOf = (sq) => sq >> 4;
  const sqName = (sq) => "abcdefgh"[fileOf(sq)] + (rankOf(sq) + 1);
  const nameSq = (s) => "abcdefgh".indexOf(s[0]) + (parseInt(s[1], 10) - 1) * 16;

  function emptyPos() {
    return {
      board: new Array(128).fill(null),
      turn: WHITE, castling: 0, ep: -1, halfmove: 0, fullmove: 1, stack: [],
    };
  }

  function posFromFen(fen) {
    const pos = emptyPos();
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split("/");
    if (rows.length !== 8) return null;
    for (let r = 0; r < 8; r++) {
      const rank = 7 - r;
      let file = 0;
      for (const ch of rows[r]) {
        if (ch >= "1" && ch <= "8") file += +ch;
        else {
          if (file > 7) return null;
          pos.board[file + rank * 16] = ch;
          file++;
        }
      }
      if (file !== 8) return null;
    }
    pos.turn = parts[1] === "b" ? BLACK : WHITE;
    pos.castling = 0;
    if (parts[2]) {
      if (parts[2].includes("K")) pos.castling |= 1;
      if (parts[2].includes("Q")) pos.castling |= 2;
      if (parts[2].includes("k")) pos.castling |= 4;
      if (parts[2].includes("q")) pos.castling |= 8;
    }
    pos.ep = parts[3] && parts[3] !== "-" ? nameSq(parts[3]) : -1;
    pos.halfmove = parts[4] ? +parts[4] : 0;
    pos.fullmove = parts[5] ? +parts[5] : 1;
    return pos;
  }

  function fenFromPos(pos) {
    let out = "";
    for (let rank = 7; rank >= 0; rank--) {
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const p = pos.board[file + rank * 16];
        if (!p) empty++;
        else {
          if (empty) { out += empty; empty = 0; }
          out += p;
        }
      }
      if (empty) out += empty;
      if (rank) out += "/";
    }
    let c = "";
    if (pos.castling & 1) c += "K";
    if (pos.castling & 2) c += "Q";
    if (pos.castling & 4) c += "k";
    if (pos.castling & 8) c += "q";
    return out + " " + pos.turn + " " + (c || "-") + " " +
      (pos.ep >= 0 ? sqName(pos.ep) : "-") + " " + pos.halfmove + " " + pos.fullmove;
  }

  function posKey(fen) {
    const p = fen.split(/\s+/);
    return p[0] + "|" + p[1] + "|" + p[2] + "|" + p[3];
  }

  function findKing(pos, color) {
    const k = color === WHITE ? "K" : "k";
    for (let sq = 0; sq < 128; sq++) {
      if (off(sq)) { sq += 7; continue; }
      if (pos.board[sq] === k) return sq;
    }
    return -1;
  }

  function isAttacked(pos, sq, by) {
    const b = pos.board;
    if (by === WHITE) {
      const s1 = sq - 15, s2 = sq - 17;
      if (!off(s1) && b[s1] === "P") return true;
      if (!off(s2) && b[s2] === "P") return true;
    } else {
      const s1 = sq + 15, s2 = sq + 17;
      if (!off(s1) && b[s1] === "p") return true;
      if (!off(s2) && b[s2] === "p") return true;
    }
    const kn = by === WHITE ? "N" : "n";
    for (const d of KNIGHT_OFF) {
      const t = sq + d;
      if (!off(t) && b[t] === kn) return true;
    }
    const kg = by === WHITE ? "K" : "k";
    for (const d of KING_OFF) {
      const t = sq + d;
      if (!off(t) && b[t] === kg) return true;
    }
    const bq = by === WHITE ? ["B", "Q"] : ["b", "q"];
    for (const d of BISHOP_DIR) {
      let t = sq + d;
      while (!off(t)) {
        const p = b[t];
        if (p) { if (p === bq[0] || p === bq[1]) return true; break; }
        t += d;
      }
    }
    const rq = by === WHITE ? ["R", "Q"] : ["r", "q"];
    for (const d of ROOK_DIR) {
      let t = sq + d;
      while (!off(t)) {
        const p = b[t];
        if (p) { if (p === rq[0] || p === rq[1]) return true; break; }
        t += d;
      }
    }
    return false;
  }

  function inCheck(pos, color) {
    const c = color || pos.turn;
    const king = findKing(pos, c);
    if (king < 0) return false;
    return isAttacked(pos, king, c === WHITE ? BLACK : WHITE);
  }

  function pseudoMoves(pos, capturesOnly) {
    const moves = [];
    const b = pos.board;
    const us = pos.turn, them = us === WHITE ? BLACK : WHITE;
    const add = (from, to, flags, captured, promo) => {
      moves.push({ from, to, flags: flags || 0, captured: captured || null,
        promo: promo || null, piece: b[from] });
    };
    for (let sq = 0; sq < 128; sq++) {
      if (off(sq)) { sq += 7; continue; }
      const p = b[sq];
      if (!p || colorOf(p) !== us) continue;
      const t = typeOf(p);
      if (t === "p") {
        const dir = us === WHITE ? 16 : -16;
        const startRank = us === WHITE ? 1 : 6;
        const promoRank = us === WHITE ? 7 : 0;
        const one = sq + dir;
        if (!off(one) && !b[one]) {
          const isPromo = rankOf(one) === promoRank;
          if (isPromo) {
            for (const pr of ["q", "r", "b", "n"]) add(sq, one, FLAG_PROMO, null, pr);
          } else if (!capturesOnly) {
            add(sq, one, 0);
            if (rankOf(sq) === startRank && !b[sq + 2 * dir]) add(sq, one + dir, FLAG_DOUBLE);
          }
        }
        for (const df of [-1, 1]) {
          const cap = sq + dir + df;
          if (off(cap)) continue;
          const tp = b[cap];
          if (tp && colorOf(tp) === them) {
            if (rankOf(cap) === promoRank) {
              for (const pr of ["q", "r", "b", "n"]) add(sq, cap, FLAG_PROMO, tp, pr);
            } else add(sq, cap, 0, tp);
          } else if (!tp && cap === pos.ep) {
            add(sq, cap, FLAG_EP, us === WHITE ? "p" : "P");
          }
        }
      } else if (t === "n" || t === "k") {
        const offs = t === "n" ? KNIGHT_OFF : KING_OFF;
        for (const d of offs) {
          const to = sq + d;
          if (off(to)) continue;
          const tp = b[to];
          if (tp) { if (colorOf(tp) === them) add(sq, to, 0, tp); }
          else if (!capturesOnly) add(sq, to, 0);
        }
      } else {
        const dirs = t === "b" ? BISHOP_DIR : t === "r" ? ROOK_DIR
          : BISHOP_DIR.concat(ROOK_DIR);
        for (const d of dirs) {
          let to = sq + d;
          while (!off(to)) {
            const tp = b[to];
            if (tp) { if (colorOf(tp) === them) add(sq, to, 0, tp); break; }
            if (!capturesOnly) add(sq, to, 0);
            to += d;
          }
        }
      }
    }
    if (!capturesOnly) {
      const kSq = us === WHITE ? 4 : 116;
      if (b[kSq] === (us === WHITE ? "K" : "k") && !isAttacked(pos, kSq, them)) {
        const kSide = us === WHITE ? 1 : 4, qSide = us === WHITE ? 2 : 8;
        if (pos.castling & kSide) {
          const f = kSq + 1, g = kSq + 2;
          if (!b[f] && !b[g] && !isAttacked(pos, f, them) && !isAttacked(pos, g, them))
            add(kSq, g, FLAG_CASTLE);
        }
        if (pos.castling & qSide) {
          const d = kSq - 1, c = kSq - 2, bb = kSq - 3;
          if (!b[d] && !b[c] && !b[bb] && !isAttacked(pos, d, them) && !isAttacked(pos, c, them))
            add(kSq, c, FLAG_CASTLE);
        }
      }
    }
    return moves;
  }

  function make(pos, m) {
    const b = pos.board;
    const us = pos.turn;
    const undo = {
      castling: pos.castling, ep: pos.ep, halfmove: pos.halfmove,
      fullmove: pos.fullmove, capturedSq: -1, capturedPiece: null,
      rookFrom: -1, rookTo: -1, from: m.from, to: m.to,
      promo: m.promo, flags: m.flags,
    };
    const piece = b[m.from];
    b[m.from] = null;
    if (m.flags & FLAG_EP) {
      const capSq = us === WHITE ? m.to - 16 : m.to + 16;
      undo.capturedSq = capSq; undo.capturedPiece = b[capSq];
      b[capSq] = null;
    } else if (m.captured) {
      undo.capturedSq = m.to; undo.capturedPiece = b[m.to];
      b[m.to] = null;
    }
    b[m.to] = m.promo ? (us === WHITE ? m.promo.toUpperCase() : m.promo) : piece;
    if (m.flags & FLAG_CASTLE) {
      let rf, rt;
      if (m.to === 6) { rf = 7; rt = 5; }
      else if (m.to === 2) { rf = 0; rt = 3; }
      else if (m.to === 118) { rf = 119; rt = 117; }
      else { rf = 112; rt = 115; }
      b[rt] = b[rf]; b[rf] = null;
      undo.rookFrom = rf; undo.rookTo = rt;
    }
    const type = typeOf(piece);
    if (type === "k") {
      if (us === WHITE) pos.castling &= ~3; else pos.castling &= ~12;
    }
    if (type === "r" || m.captured === "R" || m.captured === "r") {
      if (m.from === 7 || m.to === 7) pos.castling &= ~1;
      if (m.from === 0 || m.to === 0) pos.castling &= ~2;
      if (m.from === 119 || m.to === 119) pos.castling &= ~4;
      if (m.from === 112 || m.to === 112) pos.castling &= ~8;
    }
    pos.ep = (m.flags & FLAG_DOUBLE) ? m.from + (us === WHITE ? 16 : -16) : -1;
    pos.halfmove = (type === "p" || m.captured) ? 0 : pos.halfmove + 1;
    if (us === BLACK) pos.fullmove++;
    pos.turn = us === WHITE ? BLACK : WHITE;
    pos.stack.push(undo);
    return undo;
  }

  function unmake(pos) {
    const u = pos.stack.pop();
    if (!u) return;
    const b = pos.board;
    pos.turn = pos.turn === WHITE ? BLACK : WHITE;
    const us = pos.turn;
    pos.castling = u.castling; pos.ep = u.ep;
    pos.halfmove = u.halfmove; pos.fullmove = u.fullmove;
    const placed = b[u.to];
    b[u.from] = u.promo ? (us === WHITE ? "P" : "p") : placed;
    b[u.to] = null;
    if (u.capturedSq >= 0) b[u.capturedSq] = u.capturedPiece;
    if (u.rookFrom >= 0) { b[u.rookFrom] = b[u.rookTo]; b[u.rookTo] = null; }
  }

  function legalMoves(pos, capturesOnly) {
    const us = pos.turn;
    const out = [];
    for (const m of pseudoMoves(pos, capturesOnly)) {
      make(pos, m);
      const king = findKing(pos, us);
      if (king >= 0 && !isAttacked(pos, king, us === WHITE ? BLACK : WHITE)) out.push(m);
      unmake(pos);
    }
    return out;
  }

  function moveToSan(pos, m, legal) {
    const type = typeOf(m.piece);
    let san;
    if (m.flags & FLAG_CASTLE) {
      san = fileOf(m.to) === 6 ? "O-O" : "O-O-O";
    } else if (type === "p") {
      if (m.captured) san = "abcdefgh"[fileOf(m.from)] + "x" + sqName(m.to);
      else san = sqName(m.to);
      if (m.promo) san += "=" + m.promo.toUpperCase();
    } else {
      san = type.toUpperCase();
      const list = legal || legalMoves(pos);
      const rivals = list.filter(
        (x) => x.to === m.to && x.from !== m.from && typeOf(x.piece) === type
      );
      if (rivals.length) {
        const sameFile = rivals.some((x) => fileOf(x.from) === fileOf(m.from));
        const sameRank = rivals.some((x) => rankOf(x.from) === rankOf(m.from));
        if (!sameFile) san += "abcdefgh"[fileOf(m.from)];
        else if (!sameRank) san += String(rankOf(m.from) + 1);
        else san += sqName(m.from);
      }
      if (m.captured) san += "x";
      san += sqName(m.to);
    }
    make(pos, m);
    if (inCheck(pos)) san += legalMoves(pos).length === 0 ? "#" : "+";
    unmake(pos);
    return san;
  }

  const uciOf = (m) => sqName(m.from) + sqName(m.to) + (m.promo || "");

  function sanToMove(pos, san) {
    san = String(san).replace(/0/g, "O").trim();
    const list = legalMoves(pos);
    for (const m of list) {
      const s = moveToSan(pos, m, list);
      if (s === san) return m;
      if (s.replace(/[+#]/g, "") === san.replace(/[+#]/g, "")) return m;
    }
    if (/^[a-h][1-8][qrbnQRBN]$/.test(san)) {
      return sanToMove(pos, san[0] + san[1] + "=" + san[2].toUpperCase());
    }
    return null;
  }

  function insufficientMaterial(pos) {
    const w = [], b = [];
    for (let sq = 0; sq < 128; sq++) {
      if (off(sq)) { sq += 7; continue; }
      const p = pos.board[sq];
      if (!p || typeOf(p) === "k") continue;
      (colorOf(p) === WHITE ? w : b).push({ t: typeOf(p), sq });
    }
    if (w.length + b.length === 0) return true;
    if (w.length + b.length === 1) {
      const only = w[0] || b[0];
      return only.t === "b" || only.t === "n";
    }
    if (w.length === 1 && b.length === 1 && w[0].t === "b" && b[0].t === "b") {
      const col = (s) => (fileOf(s) + rankOf(s)) & 1;
      return col(w[0].sq) === col(b[0].sq);
    }
    return false;
  }

  function status(pos, repetitionCount) {
    const moves = legalMoves(pos);
    if (moves.length === 0) {
      if (inCheck(pos)) {
        return pos.turn === WHITE
          ? { result: "0-1", reason: "checkmate", mate: true }
          : { result: "1-0", reason: "checkmate", mate: true };
      }
      return { result: "1/2-1/2", reason: "stalemate" };
    }
    if (pos.halfmove >= 100) return { result: "1/2-1/2", reason: "fifty-move rule" };
    if (repetitionCount && repetitionCount >= 3)
      return { result: "1/2-1/2", reason: "threefold repetition" };
    if (insufficientMaterial(pos))
      return { result: "1/2-1/2", reason: "insufficient material" };
    return null;
  }

  function perft(pos, depth) {
    if (depth === 0) return 1;
    const moves = legalMoves(pos);
    if (depth === 1) return moves.length;
    let n = 0;
    for (const m of moves) {
      make(pos, m);
      n += perft(pos, depth - 1);
      unmake(pos);
    }
    return n;
  }

  function makeNode(move, san, fen) {
    return { move, san, fen, children: [], parent: null,
      comment: null, annotation: null };
  }

  function parsePGN(text) {
    const headers = {};
    const tagRe = /\[(\w+)\s+"([^"]*)"\]/g;
    let m;
    while ((m = tagRe.exec(text))) headers[m[1]] = m[2];
    let body = text.replace(tagRe, " ");
    body = body.replace(/;[^\n]*/g, " ");
    body = body.replace(/\{[^}]*\}/g, (s) => " " + s + " ");
    const raw = body.match(/\{[^}]*\}|\(|\)|\$[0-9]+|[^\s()]+/g) || [];
    const root = makeNode(null, null, headers.FEN || START_FEN);
    let cur = root;
    let lastMoveNode = root;
    const stack = [];
    for (const tk of raw) {
      if (tk.startsWith("{")) {
        const c = tk.slice(1, -1).trim();
        if (c) {
          if (lastMoveNode === root) root.comment = root.comment ? root.comment + " " + c : c;
          else lastMoveNode.comment = lastMoveNode.comment
            ? lastMoveNode.comment + " " + c : c;
        }
        continue;
      }
      if (tk === "(") {
        stack.push({ lastMoveNode, cur });
        cur = lastMoveNode.parent || root;
        continue;
      }
      if (tk === ")") {
        const fr = stack.pop();
        if (fr) { lastMoveNode = fr.lastMoveNode; cur = fr.cur; }
        continue;
      }
      if (/^\$\d+$/.test(tk)) {
        const nag = +tk.slice(1);
        const map = { 1: "!", 2: "?", 3: "!!", 4: "??", 5: "!?", 6: "?!" };
        if (map[nag] && lastMoveNode !== root) lastMoveNode.annotation = map[nag];
        continue;
      }
      if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tk)) { headers.Result = tk; continue; }
      if (/^\d+(\.{1,3})?$/.test(tk) || tk === "...") continue;
      // strip symbolic annotation suffixes: "e4!", "Nf3??", "Bc5+!"
      let sanTok = tk, ann = null;
      const am = sanTok.match(/([!?]{1,2})$/);
      if (am) { ann = am[1]; sanTok = sanTok.slice(0, -ann.length); }
      const pos = posFromFen(cur.fen);
      if (!pos) continue;
      const mv = sanToMove(pos, sanTok);
      if (!mv) continue;
      const san2 = moveToSan(pos, mv);
      make(pos, mv);
      const child = makeNode(mv, san2, fenFromPos(pos));
      if (ann) child.annotation = ann;
      child.parent = cur;
      cur.children.push(child);
      lastMoveNode = child;
      cur = child;
    }
    return { root, headers };
  }

  function serializeTree(root) {
    const ser = (n) => ({
      san: n.san, fen: n.fen, move: n.move, comment: n.comment,
      annotation: n.annotation, children: n.children.map(ser),
    });
    return ser(root);
  }
  function deserializeTree(o) {
    const de = (s, parent) => {
      const n = { san: s.san, fen: s.fen, move: s.move, comment: s.comment,
        annotation: s.annotation, children: [], parent };
      n.children = (s.children || []).map((c) => de(c, n));
      return n;
    };
    return de(o, null);
  }

  function annotationToNag(a) {
    return { "!": " $1", "?": " $2", "!!": " $3", "??": " $4",
      "!?": " $5", "?!": " $6" }[a] || "";
  }

  function exportPGN(root, headers) {
    const h = Object.assign(
      { Event: "Unknown Event", Site: "Unknown Site", Date: "????.??.??",
        Round: "?", White: "Player 1", Black: "Player 2", Result: "*" },
      headers || {}
    );
    let out = "";
    for (const k of ["Event", "Site", "Date", "Round", "White", "Black", "Result"])
      out += "[" + k + ' "' + h[k] + '"]\n';
    out += "\n";
    const turnBefore = (node) => (node.fen.split(" ")[1] === "b" ? "w" : "b");
    const moveNum = (node) => {
      const full = parseInt(node.fen.split(" ")[5], 10) || 1;
      return turnBefore(node) === "w" ? full : full - 1;
    };

    function subLine(node) {
      let s = "", n = node, first = true;
      while (n) {
        const tb = turnBefore(n);
        const num = moveNum(n);
        if (tb === "w") s += num + ". ";
        else if (first) s += num + "... ";
        s += n.san + (n.annotation ? annotationToNag(n.annotation) : "");
        if (n.comment) s += " { " + n.comment + " }";
        first = false;
        if (!n.children.length) break;
        s += " ";
        n = n.children[0];
      }
      return s.trim();
    }

    function walk(node) {
      const kids = node.children;
      if (!kids.length) return "";
      const c = kids[0];
      const tb = turnBefore(c);
      const num = moveNum(c);
      let s = "";
      if (tb === "w") s += num + ". ";
      else if (node === root) s += num + "... ";
      s += c.san + annotationToNag(c.annotation);
      if (c.comment) s += " { " + c.comment + " }";
      for (let j = 1; j < kids.length; j++)
        s += " (" + subLine(kids[j]) + ")";
      s += " ";
      return s + walk(c);
    }
    out += walk(root).trim();
    if (h.Result && h.Result !== "*") out += " " + h.Result;
    return out + "\n";
  }

  return {
    WHITE, BLACK, START_FEN, FLAG_EP, FLAG_CASTLE, FLAG_DOUBLE, FLAG_PROMO,
    colorOf, typeOf, fileOf, rankOf, sqName, nameSq, off,
    emptyPos, posFromFen, fenFromPos, posKey, findKing, isAttacked, inCheck,
    pseudoMoves, make, unmake, legalMoves,
    moveToSan, sanToMove, uciOf, status, insufficientMaterial, perft,
    parsePGN, exportPGN, serializeTree, deserializeTree, makeNode,
  };
})();
