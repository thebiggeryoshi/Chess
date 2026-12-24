/* en-croissant replica — UI, interaction, engine wiring. */
(function () {
  "use strict";
  const C = globalThis.ChessCore;
  const S = globalThis.ChessSearch;
  const $ = (id) => document.getElementById(id);

  /* ── constants ─────────────────────────────────────── */
  const ANN_COLORS = {
    "!!": "#15aabf", "!": "#12b886", "!?": "#94d020",
    "?!": "#f59f00", "?": "#fd7e14", "??": "#e03131",
  };
  const GLYPHS = ["!!", "!", "!?", "?!", "?", "??"];
  const ARROW_COLORS = [
    "rgba(64,130,230,0.8)", "rgba(64,170,64,0.8)", "rgba(255,105,97,0.8)",
  ];
  const USER_ARROW = "rgba(64,130,230,0.8)";
  const USER_SQUARE = "rgba(18,184,134,0.4)";
  const SAVE_KEY = "encroissant-replica-v1";
  const THEME_BG_SIZE = { gray: "100% 100%", brown: "100% 100%",
    green: "100% 100%", blue: "100% 100%" };

  const OPENINGS = [
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6", "Sicilian Defense: Najdorf"],
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3", "Sicilian Defense: Classical"],
    ["e4 c5 Nf3 d6 d4 cxd4 Nxd4", "Sicilian Defense: Open"],
    ["e4 c5 Nf3 Nc6 d4 cxd4 Nxd4", "Sicilian Defense: Open"],
    ["e4 c5 Nf3 e6 d4 cxd4", "Sicilian Defense: Open"],
    ["e4 c5 Nf3 d6", "Sicilian Defense: Najdorf Setup"],
    ["e4 c5 Nf3 Nc6", "Sicilian Defense: Old Sicilian"],
    ["e4 c5 Nf3 e6", "Sicilian Defense: French Variation"],
    ["e4 c5 Nf3", "Sicilian Defense: Open"],
    ["e4 c5 Nc3", "Sicilian Defense: Closed"],
    ["e4 c5 c3", "Sicilian Defense: Alapin Variation"],
    ["e4 c5 d4 cxd4 c3", "Smith-Morra Gambit"],
    ["e4 c5", "Sicilian Defense"],
    ["e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7", "Ruy Lopez: Closed"],
    ["e4 e5 Nf3 Nc6 Bb5 a6", "Ruy Lopez: Morphy Defense"],
    ["e4 e5 Nf3 Nc6 Bb5 Nf6", "Ruy Lopez: Berlin Defense"],
    ["e4 e5 Nf3 Nc6 Bb5 c6", "Ruy Lopez: Exchange Variation"],
    ["e4 e5 Nf3 Nc6 Bb5", "Ruy Lopez"],
    ["e4 e5 Nf3 Nc6 Bc4 Bc5 c3", "Italian Game: Giuoco Piano"],
    ["e4 e5 Nf3 Nc6 Bc4 Bc5", "Italian Game: Giuoco Piano"],
    ["e4 e5 Nf3 Nc6 Bc4", "Italian Game"],
    ["e4 e5 Nf3 Nc6 d4 exd4 Nxd4", "Scotch Game"],
    ["e4 e5 Nf3 Nc6 d4", "Scotch Game"],
    ["e4 e5 Nf3 Nf6 Bc4", "Russian Game: Modern Attack"],
    ["e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4", "Petrov Defense: Classical"],
    ["e4 e5 Nf3 Nf6 Nxe5", "Petrov Defense"],
    ["e4 e5 Nf3 Nf6", "Russian Game"],
    ["e4 e5 Nf3 Nc6", "Open Game"],
    ["e4 e5 Nf3 d6", "Philidor Defense"],
    ["e4 e5 Nf3 Bc5", "Italian Game: Classical"],
    ["e4 e5 Nf3 f5", "Latvian Gambit"],
    ["e4 e5 Nf3", "King's Knight Opening"],
    ["e4 e5 Bc4", "King's Bishop Opening"],
    ["e4 e5 Nc3 Nf6", "Vienna Game"],
    ["e4 e5 Nc3", "Vienna Game"],
    ["e4 e5 f4 exf4", "King's Gambit Accepted"],
    ["e4 e5 f4", "King's Gambit"],
    ["e4 e5", "King's Pawn Game"],
    ["e4 e6 d4 d5 Nc3 Nf6", "French Defense: Classical"],
    ["e4 e6 d4 d5 Nc3", "French Defense: Classical"],
    ["e4 e6 d4 d5 Nd2", "French Defense: Tarrasch Variation"],
    ["e4 e6 d4 d5 e5 c5", "French Defense: Advance Variation"],
    ["e4 e6 d4 d5 e5", "French Defense: Advance Variation"],
    ["e4 e6 d4 d5 exd5 exd5", "French Defense: Exchange Variation"],
    ["e4 e6 d4 d5", "French Defense"],
    ["e4 e6", "French Defense"],
    ["e4 c6 d4 d5 exd5 cxd5", "Caro-Kann: Exchange Variation"],
    ["e4 c6 d4 d5 e5", "Caro-Kann: Advance Variation"],
    ["e4 c6 d4 d5 Nc3 dxe4", "Caro-Kann: Classical Variation"],
    ["e4 c6 d4 d5", "Caro-Kann Defense"],
    ["e4 c6", "Caro-Kann Defense"],
    ["e4 d5 exd5 Qxd5", "Scandinavian Defense: Mieses-Kotroc"],
    ["e4 d5", "Scandinavian Defense"],
    ["e4 d6 d4 Nf6 Nc3", "Pirc Defense: Classical"],
    ["e4 d6 d4 Nf6", "Pirc Defense"],
    ["e4 d6", "Pirc Defense"],
    ["e4 g6 d4 Bg7", "Modern Defense"],
    ["e4 g6", "Modern Defense"],
    ["e4 Nf6 e5 Nd5 d4 d6", "Alekhine Defense: Modern"],
    ["e4 Nf6", "Alekhine Defense"],
    ["e4 b6", "Owen Defense"],
    ["e4", "King's Pawn Opening"],
    ["d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7", "Queen's Gambit Declined"],
    ["d4 d5 c4 e6", "Queen's Gambit Declined"],
    ["d4 d5 c4 dxc4", "Queen's Gambit Accepted"],
    ["d4 d5 c4 c6", "Slav Defense"],
    ["d4 d5 c4 Nf6", "Queen's Gambit: Indian Defense"],
    ["d4 d5 c4", "Queen's Gambit"],
    ["d4 d5 Nf3", "Queen's Pawn Game"],
    ["d4 d5", "Closed Game"],
    ["d4 Nf6 c4 e6 Nc3 Bb4", "Nimzo-Indian Defense"],
    ["d4 Nf6 c4 e6 Nf3 b6", "Queen's Indian Defense"],
    ["d4 Nf6 c4 e6", "Indian Defense: Queen's Pawn"],
    ["d4 Nf6 c4 g6 Nc3 Bg7", "King's Indian Defense"],
    ["d4 Nf6 c4 g6", "King's Indian Setup"],
    ["d4 Nf6 c4 c5 d5", "Modern Benoni"],
    ["d4 Nf6 c4 c5", "Benoni Defense"],
    ["d4 Nf6 Nf3 g3", "Zukertort Opening: Kingside Fianchetto"],
    ["d4 Nf6 Nf3", "Indian Defense"],
    ["d4 Nf6 c4", "Indian Defense"],
    ["d4 Nf6", "Indian Defense"],
    ["d4 f5", "Dutch Defense"],
    ["d4 Bf5", "Dutch Defense: Leningrad"],
    ["d4", "Queen's Pawn Opening"],
    ["c4 e5", "English Opening: Reversed Sicilian"],
    ["c4 Nf6", "English Opening: Anglo-Indian"],
    ["c4 c5", "English Opening: Symmetrical"],
    ["c4 e6", "English Opening: Agincourt"],
    ["c4", "English Opening"],
    ["Nf3 d5 g3 c5 Bg2", "Zukertort Opening: Queenside Fianchetto"],
    ["Nf3 d5 g3", "Zukertort Opening"],
    ["Nf3 Nf6 g3", "Zukertort Opening: Kingside Fianchetto"],
    ["Nf3 g3", "Zukertort Opening: Kingside Fianchetto"],
    ["Nf3 d5", "Réti Opening"],
    ["Nf3 c5", "English Opening"],
    ["Nf3 Nf6", "Indian Defense"],
    ["Nf3", "Réti Opening"],
    ["b3", "Larsen's Opening"],
    ["b4", "Sokolsky Opening"],
    ["g3", "King's Fianchetto Opening"],
    ["f4", "Bird's Opening"],
    ["Nc3", "Dunst Opening"],
    ["e4 c5 Nf3 Nc6 Bb5", "Sicilian Defense: Rossolimo"],
  ];

  /* ── state ─────────────────────────────────────────── */
  const state = {
    root: null, path: [],
    headers: { White: "Player 1", Black: "Player 2", Result: "*" },
    orientation: "w",
    settings: { sound: true, evalBar: true, coords: true, arrows: true,
      theme: "gray", engineOn: true },
    selected: null, legal: [],
    pos: null, status: null,
    pendingPromo: null,
    shapes: [],           // user drawings
    engineLines: [], engineInfo: null, engineRunning: false,
    threat: false, detached: true,
    evalDisplay: "cp",
    blurred: false, tableView: false, showComments: true, showVariations: true,
    panelTab: "analysis", vtab: "engines",
    split: 0.44,
    anim: null,
    logs: [],
  };

  let searchToken = 0, searchJob = null, searchTimer = null, saveTimer = null;

  /* ── tree helpers ──────────────────────────────────── */
  function nodeAt(path) {
    let n = state.root;
    for (const i of path) {
      if (!n.children[i]) break;
      n = n.children[i];
    }
    return n;
  }
  const curNode = () => nodeAt(state.path);
  const ply = () => state.path.length;

  function sanPath() {
    const out = [];
    let n = state.root;
    for (const i of state.path) { n = n.children[i]; if (n) out.push(n.san); }
    return out;
  }

  function repetitionCount() {
    const key = C.posKey(curNode().fen);
    let count = 0;
    let n = state.root;
    if (C.posKey(n.fen) === key) count++;
    for (const i of state.path) {
      n = n.children[i];
      if (!n) break;
      if (C.posKey(n.fen) === key) count++;
    }
    return count;
  }

  function setPosition() {
    state.pos = C.posFromFen(curNode().fen);
    state.legal = C.legalMoves(state.pos);
    state.status = C.status(state.pos, repetitionCount());
    state.selected = null;
    state.pendingPromo = null;
    hidePromo();
  }

  const gameOver = () => !!state.status;

  function log(msg) {
    const d = new Date();
    state.logs.push(
      String(d.getHours()).padStart(2, "0") + ":" +
      String(d.getMinutes()).padStart(2, "0") + ":" +
      String(d.getSeconds()).padStart(2, "0") + "  " + msg);
    if (state.logs.length > 300) state.logs.shift();
  }

  /* ── sounds ────────────────────────────────────────── */
  const audio = {};
  function playSound(kind) {
    if (!state.settings.sound) return;
    try {
      if (!audio[kind]) { audio[kind] = new Audio(SOUND_ASSETS[kind]); audio[kind].volume = 0.6; }
      audio[kind].currentTime = 0;
      audio[kind].play().catch(() => {});
    } catch (e) { /* ignore */ }
  }

  /* ── rendering: board ──────────────────────────────── */
  const boardEl = $("board"), sqLayer = $("sqLayer"), piecesEl = $("pieces"),
    shapesEl = $("shapes");

  function visualXY(sq) {
    const f = C.fileOf(sq), r = C.rankOf(sq);
    return state.orientation === "w" ? [f, 7 - r] : [7 - f, r];
  }
  function realSq(vx, vy) {
    if (state.orientation === "w") return vx + (7 - vy) * 16;
    return (7 - vx) + vy * 16;
  }
  const tf = (sq) => {
    const [x, y] = visualXY(sq);
    return `translate(${x * 100}%, ${y * 100}%)`;
  };

  function buildSquares() {
    sqLayer.innerHTML = "";
    const coordsOn = state.settings.coords;
    for (let vy = 0; vy < 8; vy++) {
      for (let vx = 0; vx < 8; vx++) {
        const sq = realSq(vx, vy);
        const d = document.createElement("div");
        d.className = "sq";
        d.dataset.sq = sq;
        d.style.left = vx * 12.5 + "%";
        d.style.top = vy * 12.5 + "%";
        const light = (C.fileOf(sq) + C.rankOf(sq)) % 2 === 1;
        if (coordsOn) {
          if (vy === 7) {
            const c = document.createElement("span");
            c.className = "coord file " + (light ? "on-light" : "on-dark");
            c.textContent = "abcdefgh"[C.fileOf(sq)];
            d.appendChild(c);
          }
          if (vx === 0) {
            const c = document.createElement("span");
            c.className = "coord rank " + (light ? "on-light" : "on-dark");
            c.textContent = String(C.rankOf(sq) + 1);
            d.appendChild(c);
          }
        }
        sqLayer.appendChild(d);
      }
    }
  }

  function highlightPass() {
    const lastMove = curNode().move;
    const checkSq = C.inCheck(state.pos)
      ? C.findKing(state.pos, state.pos.turn) : -1;
    const dests = new Map();
    if (state.selected !== null) {
      for (const m of state.legal) {
        if (m.from === state.selected)
          dests.set(m.to, !!(m.captured || (m.flags & C.FLAG_EP)));
      }
    }
    for (const d of sqLayer.children) {
      const sq = +d.dataset.sq;
      d.classList.remove("last", "sel", "check", "dest", "cap", "light");
      const light = (C.fileOf(sq) + C.rankOf(sq)) % 2 === 1;
      if (light) d.classList.add("light");
      if (lastMove && (sq === lastMove.from || sq === lastMove.to)) d.classList.add("last");
      if (sq === state.selected) d.classList.add("sel");
      if (sq === checkSq) d.classList.add("check");
      if (dests.has(sq)) { d.classList.add("dest"); if (dests.get(sq)) d.classList.add("cap"); }
    }
  }

  function pieceAsset(p) {
    const color = p === p.toUpperCase() ? "w" : "b";
    return PIECE_ASSETS[color + p.toUpperCase()];
  }

  function renderPieces() {
    piecesEl.innerHTML = "";
    const anim = state.anim;
    let capGhost = null;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = state.pos.board[sq];
      if (!p) continue;
      if (anim && sq === anim.to && anim.piece === p) continue; // placed below
      piecesEl.appendChild(makePieceEl(p, sq));
    }
    if (anim) {
      // moving piece starts at `from`, slides to `to`
      const el = makePieceEl(anim.piece, anim.to);
      el.classList.add("no-anim");
      el.style.transform = tf(anim.from);
      piecesEl.appendChild(el);
      // captured ghost
      if (anim.captured && anim.capSq >= 0) {
        capGhost = makePieceEl(anim.captured, anim.capSq);
        capGhost.style.zIndex = 3;
        piecesEl.appendChild(capGhost);
      }
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.classList.remove("no-anim");
        el.style.transform = tf(anim.to);
        if (capGhost) {
          capGhost.style.transition = "opacity .13s";
          capGhost.style.opacity = "0";
          setTimeout(() => capGhost && capGhost.remove(), 160);
        }
      }));
      state.anim = null;
    }
  }
  function makePieceEl(p, sq) {
    const el = document.createElement("div");
    el.className = "piece";
    el.dataset.sq = sq;
    el.style.backgroundImage = `url("${pieceAsset(p)}")`;
    el.style.transform = tf(sq);
    return el;
  }
  function pieceElAt(sq) {
    return piecesEl.querySelector(`.piece[data-sq="${sq}"]`);
  }

  function renderShapes() {
    let html = "";
    const arrow = (from, to, color, w) => {
      const [x1, y1] = visualXY(from), [x2, y2] = visualXY(to);
      let ax = x1 * 100 + 50, ay = y1 * 100 + 50;
      let bx = x2 * 100 + 50, by = y2 * 100 + 50;
      const dx = bx - ax, dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const sx = ax + ux * 22, sy = ay + uy * 22;
      const tipx = bx - ux * 8, tipy = by - uy * 8;
      const baseX = tipx - ux * 26, baseY = tipy - uy * 26;
      const hw = 15;
      const px = -uy * hw, py = ux * hw;
      return (
        `<line x1="${sx}" y1="${sy}" x2="${baseX}" y2="${baseY}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>` +
        `<polygon points="${tipx},${tipy} ${baseX + px},${baseY + py} ${baseX - px},${baseY - py}" fill="${color}"/>`
      );
    };
    const square = (sq, color) => {
      const [x, y] = visualXY(sq);
      return `<rect x="${x * 100}" y="${y * 100}" width="100" height="100" fill="${color}"/>`;
    };
    // user shapes
    for (const s of state.shapes) {
      if (s.type === "arrow") html += arrow(s.from, s.to, USER_ARROW, 11);
      else html += square(s.sq, USER_SQUARE);
    }
    // engine arrows
    if (state.settings.arrows && state.engineLines.length) {
      state.engineLines.forEach((line, i) => {
        const u = line.uci && line.uci[0];
        if (!u || u.length < 4) return;
        const from = C.nameSq(u.slice(0, 2)), to = C.nameSq(u.slice(2, 4));
        if (from < 0 || to < 0) return;
        html += arrow(from, to, ARROW_COLORS[i % 3], 11);
      });
    }
    shapesEl.innerHTML = html;
  }

  function renderMaterial() {
    const el = $("material");
    const counts = { w: { p:0,n:0,b:0,r:0,q:0 }, b: { p:0,n:0,b:0,r:0,q:0 } };
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = state.pos.board[sq];
      if (!p) continue;
      const t = p.toLowerCase();
      if (t in counts.w) counts[p === p.toUpperCase() ? "w" : "b"][t]++;
    }
    const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    let diff = 0;
    const net = {};
    for (const t of ["p", "n", "b", "r", "q"]) {
      net[t] = counts.w[t] - counts.b[t];
      diff += net[t] * VAL_MAT(t);
    }
    if (diff === 0) { el.innerHTML = ""; return; }
    const showWhite = diff > 0;
    const view = showWhite ? net : Object.fromEntries(
      Object.entries(net).map(([k, v]) => [k, -v]));
    let html = '<span class="mat-pieces">';
    for (const t of ["q", "r", "b", "n", "p"]) {
      const n = Math.abs(view[t]);
      for (let i = 0; i < n; i++) {
        html += `<img src="${pieceAsset(showWhite ? t.toUpperCase() : t)}" alt="">`;
      }
    }
    html += "</span>";
    html += `<span>+${Math.abs(diff)}</span>`;
    el.innerHTML = html;
  }
  const VAL_MAT = (t) => ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[t]);

  function renderEvalBar() {
    const bar = $("evalbar");
    bar.style.display = state.settings.evalBar ? "flex" : "none";
    if (!state.settings.evalBar) return;
    const line = state.engineLines[0];
    let whitePct = 50, text = "0.00", showTop = false;
    if (gameOver()) {
      const r = state.status.result;
      whitePct = r === "1-0" ? 100 : r === "0-1" ? 0 : 50;
      text = r === "1/2-1/2" ? "0.00" : r === "1-0" ? "+M0" : "-M0";
      if (r === "1/2-1/2") { whitePct = 50; text = "0.00"; }
    } else if (line) {
      const sc = line.score;
      if (sc.type === "mate") {
        whitePct = sc.value > 0 ? 100 : 0;
        text = S.formatScore(sc);
      } else {
        whitePct = Math.max(4, Math.min(96, S.getWinChance(sc.value)));
        if (state.evalDisplay === "wdl") {
          text = Math.round(whitePct) + "%";
        } else text = S.formatScore(sc);
      }
      showTop = sc.value < 0;
    } else {
      text = state.evalDisplay === "wdl" ? "50%" : "0.00";
    }
    $("evBlack").style.height = (100 - whitePct) + "%";
    $("evWhite").style.height = whitePct + "%";
    $("evBlackTxt").textContent = showTop ? text : "";
    $("evWhiteTxt").textContent = showTop ? "" : text;
  }

  /* ── rendering: notation ───────────────────────────── */
  function moveCellHTML(node, pathArr, startsLine) {
    const movedWhite = node.fen.split(" ")[1] === "b"; // side that just moved
    const full = parseInt(node.fen.split(" ")[5], 10) || 1;
    const num = movedWhite ? full : full - 1;
    let prefix = "";
    if (movedWhite) prefix = `<span class="move-num">${num}.</span>`;
    else if (startsLine) prefix = `<span class="move-num">${num}...</span>`;
    const color = node.annotation ? ANN_COLORS[node.annotation] : null;
    const cls = "move-cell" + (isSamePath(pathArr) ? " current" : "") +
      (color ? " ann" : "");
    const style = color ? ` style="color:${color}"` : "";
    const glyph = node.annotation || "";
    const pathStr = pathArr.join(",");
    let html = `<span class="${cls}" data-path="${pathStr}"${style}>` +
      `${prefix}${node.san}${glyph}</span>`;
    if (state.showComments && node.comment) {
      html += `<span class="comment">${escapeHtml(node.comment)}</span>`;
    }
    return html;
  }
  const isSamePath = (p) =>
    p.length === state.path.length && p.every((v, i) => v === state.path[i]);

  function lineLen(node) {
    let n = node, len = 0;
    while (n) { len++; n = n.children[0]; }
    return len;
  }
  function inlineVariation(node) {
    // short single alternative chain: ≤6 plies, no branching, no comments
    const chain = [];
    let n = node;
    for (let i = 0; i < 6; i++) {
      if (n.children.length > 1 || (state.showComments && n.comment)) return null;
      chain.push(n);
      if (!n.children.length) return chain.length <= 6 ? chain : null;
      n = n.children[0];
    }
    return null;
  }

  function renderNotation() {
    const inner = $("movesInner");
    inner.classList.toggle("blurred", state.blurred);
    if (state.tableView) renderTableView(inner);
    else renderFlowTree(inner);

    // opening name
    $("openingName").textContent = openingName();

    // result
    const res = state.headers.Result || "*";
    $("resultBlock").innerHTML = res !== "*"
      ? res + '<span class="winner">' +
        (res === "1-0" ? "White wins" : res === "0-1" ? "Black wins" : "Draw") +
        "</span>" : "";

    // branch choices
    const node = curNode();
    const bc = $("branchChoices");
    if (node.children.length > 1) {
      bc.classList.remove("hidden");
      let h = "";
      node.children.forEach((c, i) => {
        h += `<button class="choice${i === 0 ? " first" : ""}" data-choice="${i}">` +
          `${c.san}${c.annotation || ""}</button>`;
      });
      bc.innerHTML = h;
    } else {
      bc.classList.add("hidden");
      bc.innerHTML = "";
    }

    // auto-scroll current move into view
    const cur = inner.querySelector(".move-cell.current");
    if (cur) cur.scrollIntoView({ block: "nearest" });
  }

  function renderFlowTree(inner) {
    let html = "";
    let afterBlock = false;
    function line(node, pathArr, first) {
      const kids = node.children;
      if (!kids.length) return;
      const starts = first || afterBlock;
      afterBlock = false;
      html += moveCellHTML(kids[0], pathArr.concat(0), starts);
      if (state.showVariations && kids.length > 1) {
        const inlineEligible =
          kids.length === 2 &&
          pathArr.length >= 2 &&
          !pathArr.some((i) => i !== 0) &&
          !kids[0].branch && !kids[0].comment &&
          lineLen(kids[1]) <= 6;
        const alt = inlineEligible ? inlineVariation(kids[1]) : null;
        if (alt) {
          html += '<span class="alternative">(';
          alt.forEach((n, i) => {
            const p = pathArr.concat([1]).concat(new Array(i).fill(0));
            html += (i ? " " : "") + moveCellHTML(n, p, i === 0);
          });
          html += ")</span>";
        } else {
          html += '<div class="variations">';
          for (let j = 1; j < kids.length; j++) {
            html += '<span class="var-line">';
            html += moveCellHTML(kids[j], pathArr.concat(j), true);
            line(kids[j], pathArr.concat(j), false);
            html += "</span>";
          }
          html += "</div>";
          afterBlock = true;
        }
      }
      line(kids[0], pathArr.concat(0), false);
    }
    line(state.root, [], true);
    inner.innerHTML = html;
  }

  function renderTableView(inner) {
    const main = [];
    let n = state.root;
    while (n.children.length) { n = n.children[0]; main.push(n); }
    const rows = [];
    for (let k = 0; k < main.length; k += 2) {
      rows.push(`<tr><td class="n">${Math.floor(k / 2) + 1}.</td>` +
        `<td>${cellSpan(main[k])}</td>` +
        `<td>${main[k + 1] ? cellSpan(main[k + 1]) : ""}</td></tr>`);
    }
    inner.innerHTML = `<table class="mv-table"><tbody>${rows.join("")}</tbody></table>`;
  }
  function cellSpan(node) {
    const color = node.annotation ? ANN_COLORS[node.annotation] : null;
    const cls = "move-cell" + (isSamePath(pathOf(node)) ? " current" : "") +
      (color ? " ann" : "");
    return `<span class="${cls}" data-path="${pathOf(node).join(",")}"` +
      (color ? ` style="color:${color}"` : "") + `>${node.san}${node.annotation || ""}</span>`;
  }
  function pathOf(target) {
    const path = [];
    let n = target;
    while (n.parent) {
      path.unshift(n.parent.children.indexOf(n));
      n = n.parent;
    }
    return path;
  }

  function openingName() {
    if (!state.path.length) return "Starting position";
    const sans = sanPath();
    let best = "";
    for (const [seq, name] of OPENINGS) {
      const parts = seq.split(" ");
      if (parts.length <= sans.length &&
          parts.every((p, i) => p === sans[i])) {
        if (seq.length > best.length) best = seq;
      }
    }
    if (!best) return "";
    return OPENINGS.find(([s]) => s === best)[1];
  }

  const escapeHtml = (s) => String(s).replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ── rendering: engine ─────────────────────────────── */
  function renderEngine() {
    const area = $("engineArea");
    if (state.vtab === "logs") {
      area.innerHTML = '<div class="ec-empty" style="text-align:left;padding:8px 12px;' +
        'font-family:ui-monospace,monospace;font-size:12px;line-height:1.8;color:#909296">' +
        state.logs.slice().reverse().map(escapeHtml).join("<br>") + "</div>";
      return;
    }
    if (state.vtab === "report") {
      area.innerHTML = '<div class="empty-state"><div><b>Game report</b></div>' +
        "<div>Reports are generated in the desktop app (F12).</div></div>";
      return;
    }
    const on = state.settings.engineOn;
    const over = gameOver();
    const info = state.engineInfo;
    const lines = state.engineLines;
    const fmtSc = (sc) => S.formatScore(sc);
    let html = '<div class="engine-card">';
    html += '<div class="ec-header"><div class="ec-play">';
    html += `<button id="engToggle" class="${on ? "on" : ""}" title="${on ? "Pause" : "Play"}">` +
      (on
        ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><polygon points="7,4 20,12 7,20"/></svg>') +
      "</button></div>";
    html += '<div class="ec-body"><div class="ec-details">';
    html += '<span class="ec-name">Minimax</span>';
    if (over) html += '<span class="ec-eval">—</span>';
    else if (lines[0]) html += `<span class="ec-eval">${fmtSc(lines[0].score)}</span>`;
    else html += '<span class="ec-eval" style="color:#5c5f66">—</span>';
    html += '<div class="ec-stats">';
    if (over) html += "<span>Game over</span>";
    else if (info) {
      html += `<span>Depth <strong>${info.depth}</strong></span>` +
        `<span>Nodes <strong>${S.formatNodes(info.nodes, 2)}</strong></span>` +
        (state.engineRunning ? `<span>${S.formatNodes(info.nps, 1)} n/s</span>` : "");
    } else if (on) html += "<span>Loading…</span>";
    else html += "<span>Inactive engine</span>";
    html += "</div></div></div>";
    html += '<div class="ec-actions">';
    html += `<button id="threatBtn" class="${state.threat ? "red" : ""}" title="Check the opponent's threat">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg></button>`;
    html += `<button id="pinBtn" class="${state.detached ? "" : ""}" title="${state.detached ? "Unpin from notation" : "Pin above notation"}">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/></svg></button>`;
    html += `<button title="Reorder" style="cursor:grab">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg></button>`;
    html += "</div></div>"; // header
    const pct = info ? Math.min(100, (info.depth / 4) * 100) : 0;
    html += `<div class="ec-progress"><div class="bar${state.threat ? " red" : ""}" style="width:${state.engineRunning ? Math.max(8, pct) : pct}%"></div></div>`;
    html += '<div style="padding:4px 6px 8px">';
    if (over) {
      html += '<div class="ec-empty">Game is over</div>';
    } else if (!on) {
      html += '<div class="ec-empty">Engine paused — press play to analyse</div>';
    } else if (!lines.length) {
      html += '<div class="ec-skel"></div><div class="ec-skel" style="width:80%"></div>';
    } else {
      html += '<table class="ec-table"><tbody>';
      lines.forEach((line, i) => {
        const cls = line.score.value >= 0 ? "pos" : "neg";
        html += "<tr>";
        html += `<td width="76" style="padding-top:6px"><div class="score-bubble ${cls}" data-line="${i}" title="Play best move">${fmtSc(line.score)}</div></td>`;
        html += `<td><div class="ec-pv">` +
          line.sans.slice(0, 12).map((s, j) =>
            `<span class="pv-move" data-line="${i}" data-ply="${j}">${j % 2 === 0 ? Math.floor(j / 2) + 1 + "." : ""} ${s}</span>`
          ).join("") + "</div></td>";
        html += `<td class="ec-chevron" data-chevron="${i}">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></td>`;
        html += "</tr>";
      });
      html += "</tbody></table>";
    }
    html += "</div></div>";
    area.innerHTML = html;

    // detached strip
    const de = $("detachedEval");
    if (state.detached) {
      const line0 = lines[0];
      de.innerHTML = '<div class="de-strip">' +
        `<button class="de-play ${on ? "on" : ""}" id="deToggle" title="${on ? "Pause" : "Play"}">` +
        (on
          ? '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
          : '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><polygon points="7,4 20,12 7,20"/></svg>') +
        "</button>" +
        '<span class="de-name">Minimax</span>' +
        (line0
          ? `<span class="score-bubble ${line0.score.value >= 0 ? "pos" : "neg"}" style="width:3.5rem;height:1.6rem;font-size:13px" id="deScore">${fmtSc(line0.score)}</span>` +
            `<span class="de-pv">${line0.sans.slice(0, 8).join(" ")}</span>`
          : '<span class="de-pv">' + (over ? "Game over" : "—") + "</span>") +
        '<button class="de-close" id="deClose" title="Unpin">' +
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
        "</div>";
    } else de.innerHTML = "";

    // wire events
    $("engToggle") && ($("engToggle").onclick = toggleEngine);
    $("deToggle") && ($("deToggle").onclick = toggleEngine);
    $("deClose") && ($("deClose").onclick = () => { state.detached = false; renderEngine(); save(); });
    $("pinBtn") && ($("pinBtn").onclick = () => { state.detached = !state.detached; renderEngine(); save(); });
    $("threatBtn") && ($("threatBtn").onclick = () => {
      state.threat = !state.threat; renderEngine(); scheduleEngine(); save();
    });
    $("deScore") && ($("deScore").onclick = () => {
      state.evalDisplay = state.evalDisplay === "cp" ? "wdl" : "cp";
      renderEvalBar();
    });
    area.querySelectorAll(".score-bubble").forEach((el) => {
      el.onclick = () => {
        const i = +el.dataset.line;
        state.evalDisplay = state.evalDisplay === "cp" ? "wdl" : "cp";
        renderEvalBar();
        void i;
      };
    });
    area.querySelectorAll(".pv-move").forEach((el) => {
      el.onclick = () => {
        const i = +el.dataset.line, j = +el.dataset.ply;
        const line = state.engineLines[i];
        if (!line) return;
        for (let k = 0; k <= j && line.uci[k]; k++) {
          if (!playUci(line.uci[k])) break;
        }
      };
    });
    area.querySelectorAll("[data-chevron]").forEach((el) => {
      el.onclick = () => {
        const pv = el.closest("tr").querySelector(".ec-pv");
        pv.classList.toggle("open");
      };
    });
  }

  function toggleEngine() {
    state.settings.engineOn = !state.settings.engineOn;
    if (state.settings.engineOn) scheduleEngine();
    else { searchToken++; clearTimeout(searchTimer); state.engineRunning = false; }
    renderEngine(); renderEvalBar(); save();
  }

  /* ── engine runner ─────────────────────────────────── */
  function searchFen() {
    let fen = curNode().fen;
    if (state.threat) {
      const p = fen.split(" ");
      p[1] = p[1] === "w" ? "b" : "w";
      fen = p.join(" ");
    }
    return fen;
  }

  function scheduleEngine() {
    clearTimeout(searchTimer);
    searchToken++;
    state.engineRunning = false;
    if (!state.settings.engineOn || gameOver()) {
      state.engineLines = []; state.engineInfo = null;
      renderEngine(); renderEvalBar(); renderShapes();
      return;
    }
    searchTimer = setTimeout(startEngine, 90);
  }

  function startEngine() {
    const token = ++searchToken;
    const job = S.createSearch(searchFen(),
      { maxDepth: 4, multiPV: 3, budget: 520 });
    if (!job) return;
    searchJob = job;
    state.engineRunning = true;
    renderEngine();
    const tick = () => {
      if (token !== searchToken) return;
      let r;
      try { r = job.step(); } catch (e) { state.engineRunning = false; return; }
      if (r.lines && r.lines.length) {
        state.engineLines = r.lines;
        state.engineInfo = { depth: r.depth, nodes: r.nodes, nps: r.nps };
        renderEngine(); renderEvalBar(); renderShapes();
      }
      if (!r.done) searchTimer = setTimeout(tick, 0);
      else { state.engineRunning = false; renderEngine(); }
    };
    tick();
  }

  function playUci(uci) {
    if (uci.length < 4) return;
    const from = C.nameSq(uci.slice(0, 2)), to = C.nameSq(uci.slice(2, 4));
    const promo = uci[4] || null;
    tryMove(from, to, promo);
  }

  /* ── moves ─────────────────────────────────────────── */
  function tryMove(from, to, promo) {
    if (gameOver()) return false;
    const candidates = state.legal.filter(
      (m) => m.from === from && m.to === to && (!m.promo || !promo || m.promo === promo));
    if (!candidates.length) return false;
    if (candidates[0].promo && !promo) { showPromo(from, to); return true; }
    const m = candidates.find((x) => !promo || x.promo === promo) || candidates[0];
    commitMove(m);
    return true;
  }

  function commitMove(m) {
    const pos = state.pos;
    const san = C.moveToSan(pos, m);
    const captured = m.captured ? pos.board[
      (m.flags & C.FLAG_EP) ? (pos.turn === "w" ? m.to - 16 : m.to + 16) : m.to
    ] : null;
    C.make(pos, m);
    const fenAfter = C.fenFromPos(pos);
    C.unmake(pos);

    // tree: follow existing child or create variation
    const node = curNode();
    const uci = C.uciOf(m);
    let idx = node.children.findIndex((c) => c.move && C.uciOf(c.move) === uci);
    if (idx < 0) {
      const child = C.makeNode(m, san, fenAfter);
      child.parent = node;
      node.children.push(child);
      idx = node.children.length - 1;
    }
    state.path.push(idx);

    // sound
    const afterPos = C.posFromFen(fenAfter);
    if (captured) playSound("capture");
    else if (C.inCheck(afterPos)) playSound("check");
    else playSound("move");

    // animation
    const capSq = (m.flags & C.FLAG_EP)
      ? (pos.turn === "w" ? m.to - 16 : m.to + 16)
      : (m.captured ? m.to : -1);
    state.anim = { from: m.from, to: m.to, piece: m.promo
      ? (pos.turn === "w" ? m.promo.toUpperCase() : m.promo) : m.piece,
      captured, capSq };

    log(`${sanPath().length}. ${san}`);
    afterPositionChange();
  }

  function afterPositionChange() {
    setPosition();
    renderAll();
    checkGameEnd();
    scheduleEngine();
    save();
  }

  function checkGameEnd() {
    if (state.status && (state.headers.Result === "*" || !state.headers.Result)) {
      state.headers.Result = state.status.result;
      const kind = state.status.mate ? "red" : "green";
      const title = state.status.reason === "checkmate" ? "Checkmate"
        : state.status.reason === "stalemate" ? "Stalemate" : "Draw";
      const who = state.status.result === "1-0" ? "White wins"
        : state.status.result === "0-1" ? "Black wins" : "Draw";
      toast(title, who + " — " + state.status.reason, kind);
      log(`Game over: ${state.status.result} (${state.status.reason})`);
      if (state.status.mate) playSound("check");
    }
  }

  function showPromo(from, to) {
    state.pendingPromo = { from, to };
    const ov = $("promoOverlay"), col = $("promoCol");
    const white = state.pos.turn === "w";
    const [, vy] = visualXY(to);
    const top = vy <= 3; // target in upper half → column on top
    col.style.left = visualXY(to)[0] * 12.5 + "%";
    col.style.top = top ? "0" : "50%";
    col.style.height = "50%";
    let order = ["q", "n", "r", "b"];
    if (!top) order = order.slice().reverse();
    col.innerHTML = order.map((t) =>
      `<div class="pr" data-promo="${t}" style="background-image:url(&quot;${pieceAsset(white ? t.toUpperCase() : t)}&quot;)"></div>`
    ).join("");
    ov.classList.add("show");
    col.querySelectorAll(".pr").forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const p = state.pendingPromo;
        hidePromo();
        if (p) tryMove(p.from, p.to, el.dataset.promo);
      };
    });
  }
  function hidePromo() {
    $("promoOverlay").classList.remove("show");
    state.pendingPromo = null;
  }
  $("promoOverlay").addEventListener("pointerdown", (e) => {
    if (e.target.id === "promoOverlay") { hidePromo(); state.selected = null; renderAll(); }
  });

  /* ── navigation ────────────────────────────────────── */
  function nav(delta) {
    if (delta < 0) {
      if (!state.path.length) return;
      state.path.pop();
      soundForNav(false);
    } else {
      const node = curNode();
      if (!node.children.length) return;
      state.path.push(0);
      soundForNav(true);
    }
    afterPositionChange();
  }
  function navStart() {
    if (!state.path.length) return;
    state.path = [];
    afterPositionChange();
  }
  function navEnd() {
    let node = curNode(), added = false;
    while (node.children.length) { state.path.push(0); node = node.children[0]; added = true; }
    if (added) soundForNav(true);
    afterPositionChange();
  }
  function soundForNav(forward) {
    if (!forward) return;
    const node = curNode();
    if (!node.move) return;
    if (node.san.includes("x")) playSound("capture");
    else if (/[+#]/.test(node.san)) playSound("check");
    else playSound("move");
  }
  function branchStart() {
    while (state.path.length && state.path[state.path.length - 1] === 0) state.path.pop();
    if (state.path.length) state.path.pop();
    afterPositionChange();
  }
  function branchEnd() {
    let node = curNode();
    while (node.children.length) { state.path.push(0); node = node.children[0]; }
    afterPositionChange();
  }
  function deleteCurrentMove() {
    if (!state.path.length) return;
    const idx = state.path.pop();
    const parent = curNode();
    const removed = parent.children.splice(idx, 1)[0];
    log(`Deleted ${removed.san}`);
    afterPositionChange();
  }

  /* ── full render ───────────────────────────────────── */
  function renderAll() {
    buildSquares();
    highlightPass();
    renderPieces();
    renderShapes();
    renderMaterial();
    renderEvalBar();
    renderNotation();
    renderEngine();
    boardEl.classList.toggle("own-turn", !gameOver());
    renderInfo();
    updateNavButtons();
  }
  function updateNavButtons() {
    $("navPrev").disabled = !state.path.length;
    $("navStart").disabled = !state.path.length;
    const node = curNode();
    $("navNext").disabled = !node.children.length;
    $("navEnd").disabled = !node.children.length;
  }
  function renderInfo() {
    const w = $("infoWhite"), b = $("infoBlack");
    if (document.activeElement !== w) w.value = state.headers.White || "Player 1";
    if (document.activeElement !== b) b.value = state.headers.Black || "Player 2";
    $("curFenBox").textContent = curNode().fen;
  }

  /* ── board pointer interaction ─────────────────────── */
  let drag = null, rightDrag = null;

  function sqFromEvent(e) {
    const r = boardEl.getBoundingClientRect();
    const vx = Math.floor(((e.clientX - r.left) / r.width) * 8);
    const vy = Math.floor(((e.clientY - r.top) / r.height) * 8);
    if (vx < 0 || vx > 7 || vy < 0 || vy > 7) return -1;
    return realSq(vx, vy);
  }

  boardEl.addEventListener("contextmenu", (e) => e.preventDefault());

  boardEl.addEventListener("pointerdown", (e) => {
    if ($("promoOverlay").classList.contains("show")) return;
    const sq = sqFromEvent(e);
    if (sq < 0) return;
    if (e.button === 2) {
      rightDrag = { from: sq, moved: false, preview: null };
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    const piece = state.pos.board[sq];
    // clicking a destination while selected → move
    if (state.selected !== null) {
      const dest = state.legal.find(
        (m) => m.from === state.selected && m.to === sq);
      if (dest) { tryMove(state.selected, sq, null); return; }
    }
    if (piece && C.colorOf(piece) === state.pos.turn && !gameOver()) {
      state.selected = sq;
      highlightPass();
      drag = { from: sq, x: e.clientX, y: e.clientY, active: false,
        el: pieceElAt(sq) };
      try { boardEl.setPointerCapture(e.pointerId); } catch (_) {}
    } else {
      state.selected = null;
      highlightPass();
    }
  });

  boardEl.addEventListener("pointermove", (e) => {
    if (rightDrag) {
      const sq = sqFromEvent(e);
      if (sq >= 0 && sq !== rightDrag.from) {
        rightDrag.moved = true;
        rightDrag.preview = sq;
        // live preview: temporarily add arrow
        state.shapes = state.shapes.filter((s) => s._tmp);
        state.shapes.push({ type: "arrow", from: rightDrag.from, to: sq, _tmp: true });
        renderShapes();
      }
      return;
    }
    if (!drag) return;
    const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
    if (!drag.active && dist > 5) {
      drag.active = true;
      if (drag.el) {
        drag.el.classList.add("dragging");
        drag.el.style.zIndex = 12;
      }
    }
    if (drag.active && drag.el) {
      const r = boardEl.getBoundingClientRect();
      const size = r.width / 8;
      const px = e.clientX - r.left - size / 2;
      const py = e.clientY - r.top - size / 2;
      drag.el.style.transform = `translate(${px}px, ${py}px)`;
    }
  });

  boardEl.addEventListener("pointerup", (e) => {
    if (rightDrag) {
      const sq = sqFromEvent(e);
      state.shapes = state.shapes.filter((s) => !s._tmp);
      if (sq >= 0) {
        if (!rightDrag.moved) {
          // toggle square highlight
          const i = state.shapes.findIndex(
            (s) => s.type === "square" && s.sq === rightDrag.from);
          if (i >= 0) state.shapes.splice(i, 1);
          else state.shapes.push({ type: "square", sq: rightDrag.from });
        } else {
          const to = rightDrag.preview || sq;
          // one arrow per origin (replace), toggle exact
          const exists = state.shapes.find(
            (s) => s.type === "arrow" && s.from === rightDrag.from && s.to === to);
          state.shapes = state.shapes.filter(
            (s) => !(s.type === "arrow" && s.from === rightDrag.from));
          if (!exists) state.shapes.push({ type: "arrow", from: rightDrag.from, to });
        }
      }
      rightDrag = null;
      renderShapes();
      save();
      return;
    }
    if (!drag) return;
    const wasActive = drag.active;
    const el = drag.el;
    const from = drag.from;
    drag = null;
    if (wasActive) {
      if (el) { el.classList.remove("dragging"); el.style.zIndex = ""; }
      const to = sqFromEvent(e);
      if (to >= 0 && to !== from) {
        const legal = state.legal.find((m) => m.from === from && m.to === to);
        if (legal) { tryMove(from, to, null); return; }
      }
      // snap back — re-render pieces to restore transform
      renderPieces();
    }
    // plain click: selection persists (set at pointerdown)
    highlightPass();
  });

  boardEl.addEventListener("pointercancel", () => {
    drag = null; rightDrag = null;
    state.shapes = state.shapes.filter((s) => !s._tmp);
    renderShapes(); renderPieces();
  });

  /* ── panel & control wiring ────────────────────────── */
  document.querySelectorAll(".ptab").forEach((t) => {
    t.onclick = () => setPanelTab(t.dataset.ptab);
  });
  function setPanelTab(name) {
    state.panelTab = name;
    document.querySelectorAll(".ptab").forEach((t) =>
      t.classList.toggle("active", t.dataset.ptab === name));
    document.querySelectorAll(".ptab-panel").forEach((p) =>
      p.classList.toggle("active", p.dataset.panel === name));
    if (name === "annotate") refreshAnnotate();
    save();
  }
  document.querySelectorAll(".vtab").forEach((t) => {
    t.onclick = () => {
      state.vtab = t.dataset.vtab;
      document.querySelectorAll(".vtab").forEach((x) =>
        x.classList.toggle("active", x === t));
      renderEngine();
      save();
    };
  });

  // notation header icons
  $("nhEye").onclick = () => {
    state.blurred = !state.blurred;
    $("nhEye").classList.toggle("on", state.blurred);
    renderNotation(); save();
  };
  $("nhTable").onclick = () => {
    state.tableView = !state.tableView;
    $("nhTable").classList.toggle("on", state.tableView);
    renderNotation(); save();
  };
  $("nhComment").onclick = () => {
    state.showComments = !state.showComments;
    $("nhComment").classList.toggle("on", !state.showComments);
    renderNotation(); save();
  };
  $("nhVariations").onclick = () => {
    state.showVariations = !state.showVariations;
    $("nhVariations").classList.toggle("on", !state.showVariations);
    renderNotation(); save();
  };

  // move cell clicks (event delegation)
  $("movesInner").addEventListener("click", (e) => {
    const cell = e.target.closest(".move-cell");
    if (!cell) return;
    const path = cell.dataset.path.split(",").filter((s) => s !== "").map(Number);
    state.path = path;
    afterPositionChange();
  });
  $("branchChoices").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-choice]");
    if (!btn) return;
    state.path.push(+btn.dataset.choice);
    soundForNav(true);
    afterPositionChange();
  });

  // nav buttons
  $("navStart").onclick = navStart;
  $("navPrev").onclick = () => nav(-1);
  $("navNext").onclick = () => nav(1);
  $("navEnd").onclick = navEnd;

  // board controls
  $("bcNew").onclick = () => newGameConfirm();
  $("bcFlip").onclick = flip;
  $("bcErase").onclick = () => { state.shapes = []; renderShapes(); save(); };
  $("bcSave").onclick = savePgnFile;
  $("bcCamera").onclick = snapshotBoard;

  function flip() {
    state.orientation = state.orientation === "w" ? "b" : "w";
    renderAll(); save();
  }

  /* ── annotate tab ──────────────────────────────────── */
  function refreshAnnotate() {
    const row = $("glyphRow");
    const node = curNode();
    row.innerHTML = GLYPHS.map((g) =>
      `<button class="glyph-btn${node.annotation === g ? " on" : ""}" data-glyph="${g}"` +
      ` style="color:${ANN_COLORS[g]}">${g}</button>`).join("") +
      `<button class="glyph-btn" data-glyph="" title="Clear">✕</button>`;
    row.querySelectorAll("[data-glyph]").forEach((b) => {
      b.onclick = () => {
        const n = curNode();
        if (!n.move) { toast("No move", "Select a move to annotate", ""); return; }
        n.annotation = b.dataset.glyph || null;
        refreshAnnotate();
        renderNotation();
        save();
      };
    });
    const ci = $("commentInput");
    if (document.activeElement !== ci) ci.value = curNode().comment || "";
    const ri = $("rootCommentInput");
    if (document.activeElement !== ri) ri.value = state.root.comment || "";
  }
  $("commentInput").addEventListener("input", () => {
    const n = curNode();
    n.comment = $("commentInput").value || null;
    renderNotation(); saveDebounced();
  });
  $("rootCommentInput").addEventListener("input", () => {
    state.root.comment = $("rootCommentInput").value || null;
    renderNotation(); saveDebounced();
  });
  $("clearAnnot").onclick = () => {
    const n = curNode();
    n.annotation = null; n.comment = null;
    refreshAnnotate(); renderNotation(); save();
  };

  /* ── info tab ──────────────────────────────────────── */
  $("infoWhite").addEventListener("change", () => {
    state.headers.White = $("infoWhite").value || "Player 1"; save();
  });
  $("infoBlack").addEventListener("change", () => {
    state.headers.Black = $("infoBlack").value || "Player 2"; save();
  });
  $("fenToggle").onclick = () => $("startFenBox").classList.toggle("show");
  $("copyStartFen").onclick = () => copyText(C.START_FEN, "Starting FEN copied");
  $("copyCurFen").onclick = () => copyText(curNode().fen, "FEN copied");

  /* ── sidebar ───────────────────────────────────────── */
  document.querySelectorAll(".side-link[data-nav]").forEach((a) => {
    a.onclick = () => {
      const nav = a.dataset.nav;
      if (nav === "board") return;
      toast("Not in this build",
        "The " + nav + " section is part of the full en-croissant desktop app.", "");
    };
  });
  $("settingsBtn").onclick = openSettings;

  /* ── tab strip ─────────────────────────────────────── */
  $("tabClose").onclick = () => newGameConfirm();
  $("tabAdd").onclick = () => newGameConfirm();

  function newGameConfirm() {
    if (!state.path.length && !state.root.children.length) { freshGame(); return; }
    modal("New game",
      "<p>The current game will be lost. Start a new game?</p>",
      [
        { label: "Cancel", act: closeModal },
        { label: "New Game", primary: true, act: () => { closeModal(); freshGame(); } },
      ]);
  }

  function freshGame() {
    state.root = C.makeNode(null, null, C.START_FEN);
    state.path = [];
    state.headers = { White: "Player 1", Black: "Player 2", Result: "*" };
    state.shapes = [];
    state.threat = false;
    state.engineLines = []; state.engineInfo = null;
    log("New game");
    afterPositionChange();
  }

  /* ── menus ─────────────────────────────────────────── */
  let openMenu = null;
  document.querySelectorAll(".menubar-item").forEach((item) => {
    item.onclick = (e) => {
      e.stopPropagation();
      const name = item.dataset.menu;
      if (openMenu === name) { closeDropdown(); return; }
      closeDropdown();
      openMenu = name;
      item.classList.add("open");
      const dd = document.createElement("div");
      dd.className = "dropdown";
      dd.id = "activeDropdown";
      const r = item.getBoundingClientRect();
      dd.style.left = r.left + "px";
      dd.style.top = r.bottom + 4 + "px";
      dd.innerHTML = menuHtml(name);
      document.body.appendChild(dd);
      wireMenu(dd, name);
    };
  });
  function closeDropdown() {
    const dd = $("activeDropdown");
    if (dd) dd.remove();
    document.querySelectorAll(".menubar-item.open")
      .forEach((i) => i.classList.remove("open"));
    openMenu = null;
  }
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest(".dropdown") && !e.target.closest(".menubar-item"))
      closeDropdown();
  });

  function menuHtml(name) {
    if (name === "file") {
      return [
        item("new", "New game", "Ctrl+N"),
        sep(),
        item("loadpgn", "Load PGN…", "Ctrl+O"),
        item("loadfen", "Load FEN…", ""),
        sep(),
        item("savepgn", "Save PGN", "Ctrl+S"),
        item("copypgn", "Copy PGN", "Ctrl+K"),
        item("copyfen", "Copy FEN", ""),
      ].join("");
    }
    if (name === "view") {
      return [
        item("flip", "Flip board", "F"),
        item("coords", "Coordinates", "", state.settings.coords),
        item("evalbar", "Eval bar", "Z", state.settings.evalBar),
        item("arrows", "Engine arrows", "", state.settings.arrows),
        item("sound", "Sound", "", state.settings.sound),
        sep(),
        '<div class="dd-label">Board theme</div>',
        ...["gray", "brown", "green", "blue"].map((t) =>
          item("theme:" + t, t[0].toUpperCase() + t.slice(1), "",
            state.settings.theme === t)),
      ].join("");
    }
    return [
      item("keys", "Keyboard shortcuts", ""),
      item("about", "About en-croissant…", ""),
    ].join("");
  }
  const item = (id, label, hint, check) =>
    `<button class="dd-item" data-act="${id}">` +
    `<span class="check">${check ? "✓" : ""}</span>${label}` +
    (hint ? `<span class="hint">${hint}</span>` : "") + "</button>";
  const sep = () => '<div class="dd-sep"></div>';

  function wireMenu(dd, name) {
    dd.querySelectorAll("[data-act]").forEach((b) => {
      b.onclick = () => {
        const act = b.dataset.act;
        closeDropdown();
        menuAction(act, name);
      };
    });
  }
  function menuAction(act) {
    switch (act) {
      case "new": newGameConfirm(); break;
      case "loadpgn": openLoadPgn(); break;
      case "loadfen": openLoadFen(); break;
      case "savepgn": savePgnFile(); break;
      case "copypgn": copyText(exportPgn(), "PGN copied"); break;
      case "copyfen": copyText(curNode().fen, "FEN copied"); break;
      case "flip": flip(); break;
      case "coords":
        state.settings.coords = !state.settings.coords;
        renderAll(); save(); break;
      case "evalbar":
        state.settings.evalBar = !state.settings.evalBar;
        renderEvalBar(); save(); break;
      case "arrows":
        state.settings.arrows = !state.settings.arrows;
        renderShapes(); save(); break;
      case "sound":
        state.settings.sound = !state.settings.sound; save(); break;
      case "keys": openKeys(); break;
      case "about": openAbout(); break;
      default:
        if (act.startsWith("theme:")) {
          state.settings.theme = act.slice(6);
          applyTheme(); renderAll(); save();
        }
    }
  }

  function applyTheme() {
    const t = state.settings.theme;
    boardEl.style.backgroundImage = `url("${BOARD_ASSETS[t]}")`;
    boardEl.style.backgroundSize = THEME_BG_SIZE[t] || "100% 100%";
  }

  /* ── modals ────────────────────────────────────────── */
  function modal(title, bodyHtml, buttons) {
    const m = $("modal");
    m.innerHTML =
      `<div class="m-header">${title}<button class="m-x" id="mX">✕</button></div>` +
      `<div class="m-body">${bodyHtml}</div>` +
      (buttons && buttons.length
        ? `<div class="m-footer">${buttons.map((b, i) =>
            `<button class="btn${b.primary ? " primary" : ""}" data-mb="${i}">${b.label}</button>`
          ).join("")}</div>` : "");
    $("modalOverlay").classList.add("show");
    $("mX").onclick = closeModal;
    if (buttons) {
      m.querySelectorAll("[data-mb]").forEach((el) => {
        el.onclick = () => buttons[+el.dataset.mb].act();
      });
    }
  }
  function closeModal() { $("modalOverlay").classList.remove("show"); }
  $("modalOverlay").addEventListener("pointerdown", (e) => {
    if (e.target.id === "modalOverlay") closeModal();
  });

  function openLoadPgn() {
    modal("Load PGN",
      '<textarea class="comment-input" id="pgnIn" rows="8" ' +
      'placeholder="Paste PGN here…"></textarea>',
      [
        { label: "Cancel", act: closeModal },
        { label: "Load", primary: true, act: () => {
          const txt = $("pgnIn").value;
          try {
            const { root, headers } = C.parsePGN(txt);
            state.root = root;
            state.path = [];
            for (const k of ["White", "Black", "Result", "Event", "Site", "Date"])
              if (headers[k]) state.headers[k] = headers[k];
            state.shapes = [];
            closeModal();
            log("Loaded PGN");
            afterPositionChange();
            toast("PGN loaded", root.children.length + " main-line moves", "green");
          } catch (e) {
            toast("Invalid PGN", String(e.message || e), "red");
          }
        } },
      ]);
  }
  function openLoadFen() {
    modal("Load FEN",
      '<input class="info-input" id="fenIn" value="' + escapeHtml(curNode().fen) + '">',
      [
        { label: "Cancel", act: closeModal },
        { label: "Load", primary: true, act: () => {
          const fen = $("fenIn").value.trim();
          const pos = C.posFromFen(fen);
          if (!pos) { toast("Invalid FEN", "Could not parse position", "red"); return; }
          state.root = C.makeNode(null, null, fen);
          state.path = [];
          state.headers.Result = "*";
          state.shapes = [];
          closeModal();
          log("Loaded FEN");
          afterPositionChange();
        } },
      ]);
  }
  function openKeys() {
    const rows = [
      ["Next / previous move", "→ / ←"],
      ["Start / end of game", "Home / End"],
      ["Branch start / end", "↑ / ↓"],
      ["Flip board", "F"],
      ["Delete current move", "Delete"],
      ["Copy PGN", "Ctrl+K"],
      ["Blur moves", "Ctrl+B"],
      ["Toggle eval bar & arrows", "Z"],
      ["Annotate move", "1 – 6"],
      ["Switch panel tab", "A / B / D / I"],
      ["Clear drawings", "Ctrl+L"],
      ["New game", "Ctrl+N"],
    ];
    modal("Keyboard shortcuts",
      '<table class="keys-table"><tbody>' +
      rows.map(([a, b]) => `<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`).join("") +
      "</tbody></table>",
      [{ label: "Close", act: closeModal }]);
  }
  function openAbout() {
    modal("About",
      "<p><b>en-croissant replica</b> — a local, offline, single-file build " +
      "modeled on <b>en-croissant</b>, the open-source chess GUI by " +
      "Francisco Salgueiro.</p>" +
      "<p>Pieces: cburnett (lichess). Board themes and sounds from the " +
      "en-croissant project (GPL-3.0).</p>" +
      "<p>This build runs entirely in your browser — no network required. " +
      "Play is local two-player analysis, with a small built-in engine " +
      "(Minimax) powering the eval bar and arrows.</p>",
      [{ label: "Close", act: closeModal }]);
  }

  function openSettings() {
    const s = state.settings;
    const sw = (key, label, sub) =>
      `<div class="settings-row"><div class="s-label">${label}` +
      (sub ? `<div class="s-sub">${sub}</div>` : "") + `</div>` +
      `<div class="switch${s[key] ? " on" : ""}" data-toggle="${key}"></div></div>`;
    modal("Settings",
      sw("sound", "Sound", "Move, capture and check sounds") +
      sw("evalBar", "Eval bar", "Show evaluation left of the board") +
      sw("coords", "Coordinates", "File and rank labels on the board") +
      sw("arrows", "Engine arrows", "Draw best-move arrows for engine lines") +
      '<div class="settings-row"><div class="s-label">Board theme</div></div>' +
      '<div class="theme-swatches">' +
      ["gray", "brown", "green", "blue"].map((t) =>
        `<div class="theme-sw${s.theme === t ? " on" : ""}" data-theme="${t}" ` +
        `style="background-image:url('${BOARD_ASSETS[t]}')" title="${t}"></div>`
      ).join("") + "</div>",
      [{ label: "Done", primary: true, act: closeModal }]);
    $("modal").querySelectorAll("[data-toggle]").forEach((el) => {
      el.onclick = () => {
        const k = el.dataset.toggle;
        s[k] = !s[k];
        el.classList.toggle("on", s[k]);
        if (k === "evalBar") renderEvalBar();
        if (k === "coords") renderAll();
        if (k === "arrows") renderShapes();
        save();
      };
    });
    $("modal").querySelectorAll("[data-theme]").forEach((el) => {
      el.onclick = () => {
        s.theme = el.dataset.theme;
        applyTheme();
        $("modal").querySelectorAll("[data-theme]").forEach((x) =>
          x.classList.toggle("on", x === el));
        save();
      };
    });
  }

  /* ── toasts ────────────────────────────────────────── */
  function toast(title, msg, kind) {
    const el = document.createElement("div");
    el.className = "toast" + (kind ? " " + kind : "");
    el.innerHTML = `<div class="t-title">${escapeHtml(title)}</div>` +
      (msg ? `<div class="t-msg">${escapeHtml(msg)}</div>` : "");
    $("toasts").appendChild(el);
    setTimeout(() => {
      el.style.transition = "opacity .3s, transform .3s";
      el.style.opacity = "0";
      el.style.transform = "translateX(20px)";
      setTimeout(() => el.remove(), 320);
    }, 3400);
  }

  /* ── clipboard / files ─────────────────────────────── */
  function copyText(text, okMsg) {
    const done = () => toast("Copied", okMsg || "Copied to clipboard", "green");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallback());
    } else fallback();
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); }
      catch (e) { toast("Copy failed", "Select and copy manually", "red"); }
      ta.remove();
    }
  }
  function exportPgn() {
    return C.exportPgn
      ? C.exportPgn(state.root, state.headers)
      : C.exportPGN(state.root, state.headers);
  }
  function savePgnFile() {
    const blob = new Blob([exportPgn()], { type: "application/x-chess-pgn" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "game.pgn";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("Saved", "game.pgn downloaded", "green");
  }

  /* ── board snapshot ────────────────────────────────── */
  function snapshotBoard() {
    const px = boardEl.clientWidth * 2;
    const cv = document.createElement("canvas");
    cv.width = cv.height = px;
    const ctx = cv.getContext("2d");
    const u = px / 8;
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, px, px);
      // last-move highlight
      const lm = curNode().move;
      const hl = (sq, color) => {
        const [x, y] = visualXY(sq);
        ctx.fillStyle = color;
        ctx.fillRect(x * u, y * u, u, u);
      };
      if (lm) {
        const lightF = (sq) => (C.fileOf(sq) + C.rankOf(sq)) % 2 === 1;
        hl(lm.from, lightF(lm.from) ? "rgba(165,216,255,.4)" : "rgba(51,154,240,.4)");
        hl(lm.to, lightF(lm.to) ? "rgba(165,216,255,.4)" : "rgba(51,154,240,.4)");
      }
      // pieces
      const draws = [];
      for (let sq = 0; sq < 128; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = state.pos.board[sq];
        if (!p) continue;
        draws.push(new Promise((res) => {
          const im = new Image();
          im.onload = () => {
            const [x, y] = visualXY(sq);
            ctx.drawImage(im, x * u, y * u, u, u);
            res();
          };
          im.onerror = () => res();
          im.src = pieceAsset(p);
        }));
      }
      // coords
      if (state.settings.coords) {
        ctx.font = `bold ${Math.round(u * 0.16)}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let v = 0; v < 8; v++) {
          const sqF = realSq(v, 7), sqR = realSq(0, v);
          const lightF = (C.fileOf(sqF) + C.rankOf(sqF)) % 2 === 1;
          const lightR = (C.fileOf(sqR) + C.rankOf(sqR)) % 2 === 1;
          ctx.fillStyle = lightF ? "rgba(72,72,72,.8)" : "rgba(255,255,255,.8)";
          ctx.fillText("abcdefgh"[C.fileOf(sqF)], (v + 0.5) * u, px - u * 0.09);
          ctx.fillStyle = lightR ? "rgba(72,72,72,.8)" : "rgba(255,255,255,.8)";
          ctx.fillText(String(C.rankOf(sqR) + 1), u * 0.07, (v + 0.5) * u);
        }
      }
      // shapes
      ctx.globalAlpha = 0.6;
      for (const s of state.shapes) {
        if (s.type === "square") {
          const [x, y] = visualXY(s.sq);
          ctx.fillStyle = USER_SQUARE;
          ctx.fillRect(x * u, y * u, u, u);
        } else drawArrow(ctx, s.from, s.to, USER_ARROW, u);
      }
      if (state.settings.arrows) {
        state.engineLines.forEach((line, i) => {
          const uc = line.uci && line.uci[0];
          if (uc && uc.length >= 4)
            drawArrow(ctx, C.nameSq(uc.slice(0, 2)), C.nameSq(uc.slice(2, 4)),
              ARROW_COLORS[i % 3], u);
        });
      }
      ctx.globalAlpha = 1;
      Promise.all(draws).then(() => {
        cv.toBlob((b) => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(b);
          a.download = "board.png";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
          toast("Saved", "board.png downloaded", "green");
        });
      });
    };
    img.onerror = () => toast("Snapshot failed", "Could not load board theme", "red");
    img.src = BOARD_ASSETS[state.settings.theme] || BOARD_ASSETS.gray;
  }
  function drawArrow(ctx, from, to, color, u) {
    const [x1, y1] = visualXY(from), [x2, y2] = visualXY(to);
    const ax = (x1 + 0.5) * u, ay = (y1 + 0.5) * u;
    const bx = (x2 + 0.5) * u, by = (y2 + 0.5) * u;
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const sx = ax + ux * u * 0.24, sy = ay + uy * u * 0.24;
    const tipx = bx - ux * u * 0.08, tipy = by - uy * u * 0.08;
    const baseX = tipx - ux * u * 0.26, baseY = tipy - uy * u * 0.26;
    const hw = u * 0.15;
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = u * 0.11; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(baseX, baseY); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tipx, tipy);
    ctx.lineTo(baseX - uy * hw, baseY + ux * hw);
    ctx.lineTo(baseX + uy * hw, baseY - ux * hw);
    ctx.closePath(); ctx.fill();
  }

  /* ── keyboard ──────────────────────────────────────── */
  document.addEventListener("keydown", (e) => {
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea";
    if (e.key === "Escape") {
      if ($("modalOverlay").classList.contains("show")) { closeModal(); return; }
      if ($("promoOverlay").classList.contains("show")) { hidePromo(); return; }
      closeDropdown();
      if (state.selected !== null) { state.selected = null; highlightPass(); }
      return;
    }
    if (typing || $("modalOverlay").classList.contains("show")) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === "k" || e.key === "K")) {
      e.preventDefault(); copyText(exportPgn(), "PGN copied"); return;
    }
    if (mod && (e.key === "b" || e.key === "B")) {
      e.preventDefault();
      state.blurred = !state.blurred;
      $("nhEye").classList.toggle("on", state.blurred);
      renderNotation(); return;
    }
    if (mod && (e.key === "l" || e.key === "L")) {
      e.preventDefault(); state.shapes = []; renderShapes(); save(); return;
    }
    if (mod && (e.key === "n" || e.key === "N")) {
      e.preventDefault(); newGameConfirm(); return;
    }
    if (mod && (e.key === "s" || e.key === "S")) {
      e.preventDefault(); savePgnFile(); return;
    }
    if (mod && (e.key === "o" || e.key === "O")) {
      e.preventDefault(); openLoadPgn(); return;
    }
    if (mod) return;
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        if (e.shiftKey) navEnd(); else nav(1);
        break;
      case "ArrowLeft":
        e.preventDefault();
        if (e.shiftKey) navStart(); else nav(-1);
        break;
      case "ArrowUp": e.preventDefault(); branchStart(); break;
      case "ArrowDown": e.preventDefault(); branchEnd(); break;
      case "Home": e.preventDefault(); navStart(); break;
      case "End": e.preventDefault(); navEnd(); break;
      case "Delete": case "Backspace":
        e.preventDefault(); deleteCurrentMove(); break;
      case "f": case "F": flip(); break;
      case "z": case "Z":
        state.settings.evalBar = !state.settings.evalBar;
        state.settings.arrows = state.settings.evalBar;
        renderEvalBar(); renderShapes(); save();
        break;
      case "a": setPanelTab("analysis"); break;
      case "b": setPanelTab("database"); break;
      case "d": setPanelTab("annotate"); break;
      case "i": setPanelTab("info"); break;
      case "1": case "2": case "3": case "4": case "5": case "6":
      case "!": case "?": {
        const n = curNode();
        if (!n.move) break;
        const g = e.key === "!" ? "!" : e.key === "?" ? "?"
          : GLYPHS[+e.key - 1];
        n.annotation = n.annotation === g ? null : g;
        renderNotation(); refreshAnnotate(); save();
        break;
      }
      default: break;
    }
  });

  /* ── splitter ──────────────────────────────────────── */
  (function splitter() {
    const sp = $("splitter"), right = $("right"), bottom = $("bottomRight");
    let dragging = false;
    sp.addEventListener("pointerdown", (e) => {
      dragging = true; sp.classList.add("dragging");
      try { sp.setPointerCapture(e.pointerId); } catch (_) {}
    });
    sp.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const r = right.getBoundingClientRect();
      const ratio = 1 - (e.clientY - r.top) / r.height;
      state.split = Math.max(0.2, Math.min(0.75, ratio));
      applySplit();
    });
    sp.addEventListener("pointerup", () => {
      dragging = false; sp.classList.remove("dragging"); save();
    });
  })();
  function applySplit() {
    const r = $("right").getBoundingClientRect();
    $("bottomRight").style.height = Math.round(state.split * r.height) + "px";
    $("bottomRight").style.flex = "0 0 auto";
  }

  /* ── eval bar interaction ──────────────────────────── */
  $("evalbar").addEventListener("click", () => {
    state.evalDisplay = state.evalDisplay === "cp" ? "wdl" : "cp";
    renderEvalBar();
    renderEngine();
    save();
  });
  $("evalbar").addEventListener("contextmenu", (e) => {
    e.preventDefault();
    state.settings.evalBar = false;
    renderEvalBar();
    save();
    toast("Eval bar hidden", "Enable it in View menu or press Z", "");
  });

  /* ── persistence ───────────────────────────────────── */
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(doSave, 300);
  }
  function saveDebounced() { save(); }
  function doSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        tree: C.serializeTree(state.root),
        path: state.path,
        headers: state.headers,
        orientation: state.orientation,
        settings: state.settings,
        shapes: state.shapes.filter((s) => !s._tmp),
        detached: state.detached,
        panelTab: state.panelTab, vtab: state.vtab,
        blurred: state.blurred, tableView: state.tableView,
        showComments: state.showComments, showVariations: state.showVariations,
        evalDisplay: state.evalDisplay, threat: state.threat,
        split: state.split,
      }));
    } catch (e) { /* storage may be unavailable */ }
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const o = JSON.parse(raw);
      if (!o.tree) return false;
      state.root = C.deserializeTree(o.tree);
      state.path = Array.isArray(o.path) ? o.path : [];
      Object.assign(state.headers, o.headers || {});
      state.orientation = o.orientation || "w";
      Object.assign(state.settings, o.settings || {});
      state.shapes = o.shapes || [];
      state.detached = o.detached !== false;
      state.panelTab = o.panelTab || "analysis";
      state.vtab = o.vtab || "engines";
      state.blurred = !!o.blurred;
      state.tableView = !!o.tableView;
      state.showComments = o.showComments !== false;
      state.showVariations = o.showVariations !== false;
      state.evalDisplay = o.evalDisplay || "cp";
      state.threat = !!o.threat;
      state.split = o.split || 0.44;
      return true;
    } catch (e) { return false; }
  }

  /* ── resize ────────────────────────────────────────── */
  function resize() {
    const left = $("left");
    const r = left.getBoundingClientRect();
    const size = Math.floor(Math.min(r.height - 56, r.width - 60));
    const s = Math.max(240, size);
    boardEl.style.width = s + "px";
    boardEl.style.height = s + "px";
    applySplit();
  }
  window.addEventListener("resize", resize);

  /* ── init ──────────────────────────────────────────── */
  function init() {
    $("appLogo").src = LOGO_URI;
    if (!loadSave()) {
      state.root = C.makeNode(null, null, C.START_FEN);
      state.path = [];
    }
    // sanitize loaded path
    {
      let n = state.root;
      const clean = [];
      for (const i of state.path) {
        if (n.children[i]) { clean.push(i); n = n.children[i]; }
        else break;
      }
      state.path = clean;
    }
    applyTheme();
    setPosition();
    setPanelTab(state.panelTab);
    document.querySelectorAll(".vtab").forEach((x) =>
      x.classList.toggle("active", x.dataset.vtab === state.vtab));
    $("nhEye").classList.toggle("on", state.blurred);
    $("nhTable").classList.toggle("on", state.tableView);
    $("nhComment").classList.toggle("on", !state.showComments);
    $("nhVariations").classList.toggle("on", !state.showVariations);
    log("Session started");
    resize();
    renderAll();
    scheduleEngine();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
