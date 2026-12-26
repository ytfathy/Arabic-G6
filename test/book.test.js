// Read-only question-and-answer book: both orders hold every question once, nothing printable. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = read('app.js');
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const ctx = {};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext('window.BANK=[];window.PASSAGES={};window.MODELS={};', ctx);
for (const f of [...Array(14)].map((_, i) => `w${i + 1}`).concat('models')) vm.runInContext(read(`data/${f}.js`), ctx);
vm.runInContext(`const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));const AR=String;const wk=String;`
  + cut('const WEEK_LABEL=', 'const TYPE_LABEL=') + cut('function answerText', '/* ---------- state') + cut('const fmtQ=', 'function listenHTML')
  + cut('const BOOK_COL=', 'function vBook') + ';this.BOOKS=BOOKS;this.bookPart=bookPart;', ctx);
const total = ctx.BANK.filter(b => b.id !== 'w6p4').reduce((n, b) => n + b.items.filter(i => i.t).length, 0);

test('both orders show every question of the book once, each with an answer', () => {
  for (const k of ['bookw', 'books']) {
    const blocks = ctx.BOOKS[k].parts.flatMap(p => [...p.blocks]);
    assert.equal(new Set(blocks).size, blocks.length, k + ' repeats a block');
    const html = ctx.BOOKS[k].parts.map(p => ctx.bookPart(k, p)).join('');
    assert.equal(html.split('class="bk-q"').length - 1, total, k);
    assert.equal(html.split('class="bk-al"').length - 1, total, k);
    assert.ok(!/undefined|NaN|\[object/.test(html), k);
  }
  assert.equal(new Set(ctx.BOOKS.books.parts.map(p => p.id)).size, ctx.BOOKS.books.parts.length);
});

test('book pages are hidden when printing', () => {
  assert.match(read('index.html'), /@media print\{body\.read-only>\*\{display:none!important\}/);
});
