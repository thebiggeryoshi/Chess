const fs = require("fs");
const path = require("path");
const { JSDOM } = require("/tmp/jsd/node_modules/jsdom");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const errors = [];

function rect(x, y, w, h) {
  return () => ({ x, y, left: x, top: y, width: w, height: h,
    right: x + w, bottom: y + h, toJSON() {} });
}

const dom = new JSDOM(html, {
  url: "http://localhost:8000/",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  beforeParse(window) {
    window.Element.prototype.scrollIntoView = function () {};
    window.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
    window.HTMLMediaElement.prototype.pause = function () {};
    window.addEventListener("error", (e) => errors.push("window.onerror: " + (e.error ? e.error.stack : e.message)));
    const origCE = window.console.error;
    window.console.error = (...a) => { errors.push("console.error: " + a.join(" ")); origCE.apply(window.console, a); };
  },
});

const { window } = dom;
const { document } = window;

// let scripts + initial timers run
setTimeout(() => {
  try {
    const $ = (id) => document.getElementById(id);
    const check = (label, cond) => console.log((cond ? "PASS " : "FAIL ") + label);

    check("ChessCore defined", typeof window.ChessCore === "object");
    check("ChessSearch defined", typeof window.ChessSearch === "object");

    // board pieces rendered for start position
    const pieces = document.querySelectorAll("#pieces .piece");
    check("32 pieces rendered", pieces.length === 32);
    check("piece bg data uri", (pieces[0].style.backgroundImage || "").startsWith('url("data:image/svg+xml'));

    // squares
    check("64 squares", document.querySelectorAll("#sqLayer .sq").length === 64);

    // notation initial
    check("opening name", $("openingName").textContent === "Starting position");
    check("no move cells initially", document.querySelectorAll("#movesInner .move-cell").length === 0);

    // give layout: board 480px at (100,60); right panel etc.
    $("board").getBoundingClientRect = rect(100, 60, 480, 480);
    $("left").getBoundingClientRect = rect(0, 0, 504, 556);
    $("right").getBoundingClientRect = rect(520, 0, 400, 556);
    window.dispatchEvent(new window.Event("resize"));

    // play 1. e4 by clicking e2 then e4 (white's view: e2 = file 4, rank 6)
    const board = $("board");
    function clickSquare(fileIdx, rankIdx) {
      const fx = fileIdx, fy = 7 - rankIdx;
      const x = 100 + (fx + 0.5) * 60, y = 60 + (fy + 0.5) * 60;
      const ev = (type) => new window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0 });
      board.dispatchEvent(ev("pointerdown"));
      board.dispatchEvent(ev("pointerup"));
    }
    clickSquare(4, 1); // e2
    check("e2 square selected", document.querySelectorAll("#sqLayer .sq.sel").length === 1);
    clickSquare(4, 3); // e4
    const cells = document.querySelectorAll("#movesInner .move-cell");
    check("move 1. e4 recorded", cells.length === 1 && cells[0].textContent.includes("e4"));
    check("e4 piece moved", !!document.querySelector('#pieces .piece[data-sq="52"]'));

    clickSquare(4, 6); // e7
    clickSquare(4, 4); // e5 (black)
    clickSquare(6, 0); // g1
    clickSquare(5, 2); // f3  -> 2. Nf3
    const cells2 = document.querySelectorAll("#movesInner .move-cell");
    check("2. Nf3 recorded (" + Array.from(cells2).map(c=>c.textContent).join("|") + ")",
      cells2.length === 3 && cells2[2].textContent.includes("Nf3"));
    check("move numbers rendered", document.querySelector("#movesInner .move-num").textContent === "1.");

    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    const cur1 = document.querySelector("#movesInner .move-cell.current");
    check("ArrowLeft lands on e5", !!cur1 && cur1.textContent.includes("e5"));
    clickSquare(1, 0); // b1
    clickSquare(2, 2); // c3 -> variation Nc3
    const cells3 = document.querySelectorAll("#movesInner .move-cell");
    check("variation Nc3 created (" + cells3.length + " cells)",
      cells3.length === 4 && !!document.querySelector("#movesInner .alternative"));

    // back to the branch point e5 -> choices visible
    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    check("branch choices visible at branch point", !$("branchChoices").classList.contains("hidden"));

    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true }));
    const cur2 = document.querySelector("#movesInner .move-cell.current");
    check("shift+right -> mainline end Nf3", !!cur2 && cur2.textContent.includes("Nf3"));

    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "!", bubbles: true }));
    const cur3 = document.querySelector("#movesInner .move-cell.current");
    check("annotation ! applied", !!cur3 && cur3.textContent.includes("!"));

    document.querySelector('.ptab[data-ptab="annotate"]').click();
    check("annotate panel active",
      document.querySelector('.ptab[data-ptab="annotate"]').classList.contains("active") &&
      document.querySelector('.ptab-panel[data-panel="annotate"]').classList.contains("active"));
    const colorBtn = document.querySelector('#glyphRow .glyph-btn');
    check("annotate glyphs present", !!colorBtn);

    document.querySelector('.menubar-item[data-menu="view"]').click();
    check("view menu opens", document.querySelector('.menubar-item[data-menu="view"]').classList.contains("open"));
    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    check("escape closes menu", !document.querySelector('.menubar-item.open'));

    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "f", bubbles: true }));
    check("flip keeps 32 pieces", document.querySelectorAll("#pieces .piece").length === 32);
    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "f", bubbles: true }));

    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true }));
    check("ctrl+b blurs notation", $("movesInner").classList.contains("blurred"));
    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true }));
    check("ctrl+b unblurs", !$("movesInner").classList.contains("blurred"));

    $("nhTable").click();
    check("table view rows", document.querySelectorAll("#movesInner .mv-table tr").length >= 2);
    $("nhTable").click();

    // engine: schedule and wait
    setTimeout(() => {
      const engArea = $("engineArea");
      const hasCard = !!engArea.querySelector(".engine-card") || !!engArea.textContent.match(/Minimax/);
      check("engine card appeared", hasCard);
      const evalTxt = $("evalbar").textContent;
      check("eval bar has content: " + JSON.stringify(evalTxt), evalTxt.length > 0);

      // report errors
      if (errors.length) { console.log("PAGE ERRORS:"); errors.forEach((e) => console.log("  " + e)); }
      else console.log("PASS no page errors");

      const fails = 0;
      dom.window.close();
      process.exit(errors.length ? 2 : 0);
    }, 1500);
  } catch (e) {
    console.log("HARNESS ERROR: " + e.stack);
    if (errors.length) errors.forEach((x) => console.log("  " + x));
    process.exit(3);
  }
}, 300);
