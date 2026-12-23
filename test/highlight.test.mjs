// Run: node --test test/*.test.mjs
// Checks which cells get shaded when a number is picked, using the board from a real game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const shared = src.slice(src.indexOf('/* ===== Shared'), src.indexOf('/* ===== Web app'));
const { blockedBy } = new Function(shared + '\nreturn { blockedBy };')();

// Hard game, 7 picked. Placed (green) numbers are in the board string like givens.
const board =
  '809002400' + '005600721' + '700000000' +
  '000007200' + '000200070' + '000901006' +
  '008020900' + '200093057' + '000040032';
const at = (r, c) => (r - 1) * 9 + (c - 1);

test('picking 7 shades every row, column and box that holds a 7', () => {
  const lit = blockedBy(board, 7);
  const open = [];
  for (let i = 0; i < 81; i++) if (!lit.has(i)) open.push(i);
  const expected = [
    at(1, 4), at(1, 5),
    at(6, 2), at(6, 3),
    at(7, 2), at(7, 3), at(7, 4), at(7, 5),
    at(9, 2), at(9, 3), at(9, 4), at(9, 5),
  ].sort((a, b) => a - b);
  assert.deepEqual(open, expected);
  // The top-left box holds a 7 (row 3, column 1), so its top row is shaded too.
  assert.ok(lit.has(at(1, 2)) && lit.has(at(1, 3)));
  // The middle box holds a 7 (row 4, column 6), so row 6 columns 4 and 5 are shaded.
  assert.ok(lit.has(at(6, 4)) && lit.has(at(6, 5)));
});

test('every digit uses the same rule', () => {
  for (let d = 1; d <= 9; d++) {
    const lit = blockedBy(board, d);
    for (let i = 0; i < 81; i++) {
      const r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      let hit = false;
      for (let j = 0; j < 81; j++) {
        if (board[j] !== String(d)) continue;
        const rj = (j / 9) | 0, cj = j % 9, bj = ((rj / 3) | 0) * 3 + ((cj / 3) | 0);
        if (rj === r || cj === c || bj === b) hit = true;
      }
      assert.equal(lit.has(i), hit, `digit ${d}, cell R${r + 1} C${c + 1}`);
    }
  }
});

test('a digit not on the board shades nothing', () => {
  assert.equal(blockedBy('0'.repeat(81), 5).size, 0);
});
