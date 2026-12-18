# Pocket Sudoku (branch `pocket-sudoku`)

Single-file Sudoku web app, matching the Pocket Sudoku iPhone widget:

- Pick a number, then tap cells to place it (tap again to clear). Notes and Erase modes, undo.
- A number that matches the solution turns green and locks.
- Tapping the chosen number again highlights every row and column that holds it.
- Hints use the widget's logic engine: singles, pointing and box-line, naked and hidden pairs/triples, X-Wing, XY-Wing, Swordfish. Each technique takes 3 steps in words with the cells shaded; nothing is placed until you tap "Place it".
- Easy, Medium and Hard come from the widget's checked puzzle bank (solvable by those techniques); Expert is generated.
- Timer, and top 10 scores per level, stored in the browser.

Static site, no build step: serve `index.html` (Vercel, or Render "Static Site" with publish directory `.`).
