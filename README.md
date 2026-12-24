# Chess

A single-file chess analysis GUI inspired by [en-croissant](https://github.com/franciscoBSalgueiro/en-croissant) (GPL-3.0).

**Open `index.html` in any browser — no build, no server required.**

## Features

- **Full chess engine** — rules, legal-move generation, SAN/PEGN/0x88, perft-verified
  (all standard perft positions pass to depth 5). Negamax search with material + piece-square
  tables, quiescence, MVV-LVA ordering, iterative deepening, multi-PV (3 lines), ~500 ms
  time-sliced analysis with live depth/nodes/nps.
- **Interactive board** — click-to-move and drag-and-drop, promotion dialog, move animations,
  last-move / selection / destination / check highlights, right-click arrows and square
  highlights, board flip, PNG snapshot.
- **Analysis panel** — live eval bar (cp ⇄ win-chance %), engine card with score bubbles
  (click to toggle cp/wdl), principal variations with clickable moves, best-move arrows
  (blue/green/red/yellow), threat mode (shift+F).
- **Notation** — move tree with inline `(variations)` and variation blocks, branch choice
  buttons, annotations (`!` `?` `!!` `??` `!?` `?!` via keys 1–6 or `!`/`?`),
  comments, table view, opening name detection, material balance, game result banner.
- **Navigation & keybinds** — arrow keys (shift = jump to start/end), `Home`/`End`,
  `c`/`x` branch navigation, `f` flip, `a`/`b`/`d`/`i`/`p` panels, `Ctrl+K` copy PGN,
  `Ctrl+S` save, `Ctrl+O` open, `Ctrl+B` blur, `Z` eval bar, `Delete` remove move.
- **Files** — import/export PGN (variations, comments, NAGs, headers), FEN load,
  autosave to `localStorage`, multi-keyboard-move input, settings (arrows, eval bar,
  auto-flip, sounds).
- **Boards & pieces** — four board themes (gray / brown / green / blue) and cburnett
  pieces, all inlined as data URIs; move/capture/check sounds inlined as data URIs.

## Project layout

```
index.html     ← the deliverable: HTML + CSS + JS all inline (~195 KB)
assets/        ← source SVG/PNG/mp3 assets (inlined into index.html at build time)
build/         ← build pipeline and tests
  gen_assets.js   inlines assets → assets.js
  style.css       stylesheet source
  body.html       DOM source
  chess.js        chess core (rules, SAN, FEN, PGN, perft)
  search.js       engine (eval, search, time slicing)
  app.js          UI controller
  assemble.js     concatenates sources → index.html
  perft_test.js / extracted_test.js   perft suites
  pgn_test.js     PGN round-trip tests
  smoke_test.js   jsdom end-to-end UI test (30 checks)
image-search/  ← reference screenshots
```

## Build & test

```sh
node build/gen_assets.js    # regenerate build/assets.js from assets/
node build/assemble.js      # regenerate index.html
node build/extracted_test.js
node build/pgn_test.js
node build/smoke_test.js    # requires jsdom
```

## Credits

UI and design after **en-croissant** by Francisco Salgueiro (GPL-3.0).
Pieces by David Merrell (cburnett), SVG from Wikimedia Commons.
