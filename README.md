# Pocket Sudoku (branch `pocket-sudoku`)

Single-file Sudoku web app, matching the Pocket Sudoku iPhone widget:

- Pick a number, then tap cells to place it (tap again to clear). Notes and Erase modes, undo.
- Keyboard: click a cell or move with the arrow keys, then type 1 to 9; Backspace, Delete or 0 clears. Only digits are entered.
- Continue shows whenever a game is saved (on this device for guests, in the account when signed in), and is hidden when there is none.
- Home Screen app: icon, manifest and an offline copy (`sw.js`, network first so updates show at once; Supabase requests are never cached). On iPhone the home screen shows a tip: Safari → Share → Add to Home Screen.
- How to play: a short guide for newcomers at `#how-to-play` (linked from the home screen; the link can be shared).
- A number that matches the solution turns green and locks.
- Tapping the chosen number again highlights every row, column and 3x3 box that holds it.
- Tapping a given number, or a green one, on the board chooses that number and highlights every cell that holds it (and their rows, columns and boxes), like the widget. The cell itself can't be changed.
- Hints use the widget's logic engine: singles, pointing and box-line, naked and hidden pairs/triples, X-Wing, XY-Wing, Swordfish. Each technique takes 3 steps in words with the cells shaded; nothing is placed until you tap "Place it".
- Easy, Medium and Hard come from the widget's checked puzzle bank (solvable by those techniques); Expert is generated.
- Every game is a newly made puzzle, graded by the hint engine so it needs exactly its level's techniques (Easy: singles; Medium: up to pointing/box-line; Hard: pairs and triples; Expert: X-Wing, XY-Wing, Swordfish). Hints never have to guess.
- Timer, and top 10 scores per level. Score = base × time factor × share of cells you filled yourself × (1 − 2% per hint step); a puzzle filled by hints scores 0.
- Accounts (Supabase email + password, same project as SudokuPro): the game in progress and scores sync across devices. Guests play with everything saved on the device; their game and scores move into the account the first time they sign in.

## One-time setup

Run `supabase/pocket_sudoku.sql` in Supabase → SQL Editor. It adds `pocket_saves` and `pocket_scores` with row level security (each player sees only their own rows). SudokuPro's `game_states` is untouched.

In Supabase → Authentication → URL Configuration, add the deployed site address to Redirect URLs, so confirmation and password-reset links come back to it.

Visitor counts: Vercel Web Analytics, loaded by one script tag in `index.html` from `/_vercel/insights/script.js` on this site (cookieless, no package needed). Turn it on in Vercel → project → Analytics → Enable; until then that address is empty and nothing is counted.

Privacy page: `privacy.html`, linked from the home screen and the sign-in form. Update it (and its date) whenever the app stores something new or a new company receives data. Visit counts have the part after `#` cut from the address (`cleanVisit` in `app.js`), because confirmation and reset links carry sign-in keys there.

Static site, no build step: `index.html`, `app.js` and `vendor/supabase.js` (supabase-js 2.45.4, served from this site). `vercel.json` sets a strict Content-Security-Policy (scripts only from this site, network only to the Supabase project) and other security headers.
