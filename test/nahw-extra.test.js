// Extra grammar passages: the answer key marks right, common wrong answers mark wrong. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const src = read('app.js');
const ctx = {};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(read('data/nahw-extra.js'), ctx);
vm.runInContext(src.slice(src.indexOf('const TASHKEEL'), src.indexOf('/* ---------- AI review')) + ';this.grade=grade;', ctx);
const { grade, NAHW_EXTRA: P } = ctx;
const ok = (it, v) => grade(it, v).ok;
const item = (n, q) => [...P[n - 1].irab, ...P[n - 1].extract].find(it => it.q.includes(q));
const all = P.flatMap(p => [...p.irab, ...p.extract].map(it => ({ p, it })));
const plain = s => s.replace(/[ً-ٰٟـ]/g, '');

test('13 passages, and every underlined word has its question in order', () => {
  assert.equal(P.length, 13);
  for (const p of P) {
    const marked = [...p.passage.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]);
    assert.deepEqual([...p.irab].map(it => it.q.match(/«([^»]+)»/)[1]).sort(), marked.sort(), 'passage ' + p.n);
  }
});

test('every model answer is accepted, with and without tashkeel', () => {
  for (const { p, it } of all) if (it.t === 'multi') {
    const v = [...it.fields].map(f => f.ans);
    assert.ok(ok(it, v), p.n + ': ' + it.q);
    assert.ok(ok(it, v.map(plain)), p.n + ' plain: ' + it.q);
  }
});

test('every blank rejects an empty answer and another case or sign', () => {
  const swap = { 'مرفوع': 'منصوب', 'منصوب': 'مجرور', 'مجرور': 'مرفوع', 'الضمة': 'الفتحة', 'الفتحة': 'الكسرة', 'الكسرة': 'الضمة', 'الألف': 'الفتحة', 'الياء': 'الفتحة نيابة عن الكسرة', 'الواو': 'الضمة' };
  for (const { p, it } of all) if (it.t === 'multi') [...it.fields].forEach((f, i) => {
    const v = [...it.fields].map(x => x.ans);
    for (const bad of ['', swap[f.ans]]) if (bad !== undefined) { v[i] = bad; assert.ok(!ok(it, v), `${p.n}: ${it.q} / ${f.l} = ${bad}`); }
  });
});

test('a wrong job in the sentence is rejected', () => {
  const roles = ['مبتدأ', 'خبر', 'فاعل', 'مفعول به', 'مضاف إليه', 'اسم مجرور', 'اسم إنَّ', 'خبر ليس', 'خبر كان', 'اسم أصبح', 'خبر أصبح', 'ظرف مكان', 'نائب فاعل'];
  const bare = s => plain(s).replace(/[أإآ]/g, 'ا');
  const same = { 'خبر تكون': 'خبر كان', 'خبر نكون': 'خبر كان', 'خبر تصبح': 'خبر اصبح' };
  for (const { p, it } of all) if (it.q.startsWith('أعرب')) {
    const i = [...it.fields].findIndex(f => f.l === 'الموقع الإعرابي'), right = bare(it.fields[i].ans);
    for (const r of roles) {
      if (bare(r) === right || bare(r) === same[right] || bare(r) === right.replace('كان', 'ان')) continue;
      const v = [...it.fields].map(f => f.ans); v[i] = r;
      assert.ok(!ok(it, v), `${p.n}: ${it.q} accepted ${r}`);
    }
  }
});

test('words to extract really stand in the passage', () => {
  const n = s => plain(s).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '');
  for (const { p, it } of all) if (it.t === 'ext') {
    const text = ' ' + n(p.passage).replace(/[^\u0621-\u064A]+/g, ' ') + ' ';
    for (const o of it.opts) assert.ok(o.w.some(w => text.includes(' ' + n(w) + ' ')), `${p.n}: ${o.w[0]}`);
  }
});

test('extraction: word and kind must fit each other', () => {
  const two = item(1, 'اسمين معرفةً');
  assert.ok(ok(two, [['الأشخاص', 'معرف بأل'], ['أهدافهم', 'معرفة بالإضافة إلى ضمير']]));
  assert.ok(ok(two, [['هم', 'ضمير'], ['الأولويات', 'معرفة بـ«أل»']]));
  assert.ok(!ok(two, [['الأشخاص', 'اسم إشارة'], ['أهدافهم', 'مضاف إلى ضمير']]), 'wrong kind');
  assert.ok(!ok(two, [['أهدافهم', 'معرف بأل'], ['الأشخاص', 'معرف بأل']]), '«أل» is not «الإضافة»');
  assert.ok(!ok(two, [['الأشخاص', 'معرف بالإضافة'], ['أهدافهم', 'مضاف إلى ضمير']]), '«بالإضافة» is not «بأل»');
  assert.ok(!ok(two, [['الأشخاص', 'معرف بأل'], ['الأشخاص', 'معرف بأل']]), 'repeated word');
  assert.ok(!ok(two, [['الأشخاص', 'معرف بأل']]), 'one of two');
  assert.ok(!ok(two, [['عمل', 'معرف بأل'], ['أهدافهم', 'مضاف إلى ضمير']]), 'indefinite noun');
  assert.ok(ok(item(3, 'خمس معارف'), [['القرار', 'معرف بأل'], ['تلاميذه', 'معرف بالإضافة'], ['هذه', 'اسم إشارة'], ['الذي', 'اسم موصول'], ['أنتم', 'ضمير']]));
  assert.ok(ok(item(7, 'الأسماء الخمسة'), [['ذا', 'مفعول به']]));
  assert.ok(ok(item(7, 'الأسماء الخمسة'), [['فيك', 'اسم مجرور']]));
  assert.ok(!ok(item(7, 'الأسماء الخمسة'), [['ذا', 'اسم مجرور']]));
});

test('extraction: indefinite, own passage only, not the whole passage', () => {
  assert.ok(ok(item(1, 'نكرتين'), [['وقتا'], ['عمل']]));
  assert.ok(!ok(item(4, 'نكرةً'), [['المحاولة']]));
  assert.ok(!ok(item(4, 'نكرةً'), [[P[3].passage]]));
  assert.ok(ok(item(12, 'شبه جملة'), [['في أيديكم']]));
});

/* ---------- drills and tests ---------- */
const DR = ctx.NAHW_DRILLS;
const dItems = DR.flatMap(d => [...d.items].filter(it => it.t).map(it => ({ d, it })));
const dItem = (id, q) => dItems.find(x => x.d.id === id && x.it.q.includes(q)).it;
const answers = it => [...it.fields].map(f => f.ans);

test('drills: 12 sets, unique ids, no source name or page anywhere', () => {
  assert.equal(new Set(DR.map(d => d.id)).size, 12);
  assert.ok(!/النبوي|مذكرة|المصدر/.test(read('data/nahw-extra.js')));
  assert.ok(!/النبوي/.test(src));
  for (const { d, it } of dItems) if (it.t === 'mcq') assert.ok(it.a >= 0 && it.a < it.opts.length, d.id + it.q);
});

test('drills: underlined words of each passage have a question', () => {
  for (const d of DR) if (d.passage) for (const m of d.passage.matchAll(/\[([^\]]+)\]/g)) assert.ok([...d.items].some(it => it.q && it.q.includes(m[1])), d.id + ': ' + m[1]);
});

test('drills: every model answer is accepted, with and without tashkeel', () => {
  for (const { d, it } of dItems) {
    if (it.t === 'multi') for (const v of [answers(it), answers(it).map(plain)]) {
      const g = grade(it, v);
      assert.ok(g.ok, `${d.id}: ${it.q} ${JSON.stringify(v)} ${g.parts}`);
    }
    if (it.t === 'kw') assert.ok(ok(it, it.ans.replace(/^مثل: /, '').split('، أو ')[0]) && ok(it, plain(it.ans.replace(/^مثل: /, '').split('، أو ')[0])), `${d.id}: ${it.q} ${it.ans}`);
  }
});

test('drills: nothing accepts an empty or unrelated answer', () => {
  for (const { d, it } of dItems) {
    if (it.t === 'kw') for (const bad of ['', 'لا أعرف']) assert.ok(!ok(it, bad), `${d.id}: ${it.q} accepted "${bad}"`);
    if (it.t === 'multi') [...it.fields].forEach((f, i) => {
      const v = answers(it); v[i] = 'كلام آخر';
      assert.ok(!ok(it, v), `${d.id}: ${it.q} / ${f.l}`);
    });
    if (it.t === 'ext') assert.ok(!ok(it, [['كلام', 'آخر']]));
  }
});

test('drills: copying the sentence unchanged is not a correction or a khabar', () => {
  for (const { d, it } of dItems) {
    const s = it.q.replace(/[«»\[\]]/g, '').replace(/ \([^)]*\)$/, '');
    if (it.t === 'multi' && !it.q.startsWith('أعرب')) assert.ok(!grade(it, [...it.fields].map((f, i) => i ? f.ans : s)).ok, `${d.id}: ${it.q}`);
    if (it.t === 'kw' && /\[(بفوك|حما|أبوكم|ذا)|مزدحم|مستعد|نائمين/.test(it.q)) assert.ok(!ok(it, s), `${d.id}: ${it.q}`);
  }
});

test('drills: rewriting needs the right vowels', () => {
  const it = dItem('test1', 'الصبرُ مفتاحُ');
  assert.ok(ok(it, ['كان الصبر مفتاح الفرج', 'ضمة', 'فتحة']));
  assert.ok(!ok(it, ['كان الصبر مفتاح الفرج', 'فتحة', 'ضمة']));
  assert.ok(!ok(dItem('test2', 'الطريقُ واضحٌ'), ['صار الطريق واضح', 'الضمة', 'الفتحة']), 'missing alif of tanween');
  assert.ok(!ok(dItem('taraddud', 'الخياراتُ'), ['إن الخيارات كثيرة', 'الفتحة', 'الضمة']), 'feminine plural takes kasra');
});

test('drills: open answers', () => {
  assert.ok(ok(dItem('khabar', 'خبر جملة فعلية'), 'يشرح الدرس'));
  assert.ok(ok(dItem('khabar', 'خبر جملة اسمية'), 'كتبها كثيرة'));
  assert.ok(!ok(dItem('khabar', 'خبر جملة اسمية'), 'كبيرة'));
  assert.ok(ok(dItem('khabar', 'خبر شبه جملة'), 'خلف المنزل'));
  assert.ok(!ok(dItem('khabar', 'خبر شبه جملة'), 'جميلة'));
  assert.ok(ok(dItem('test4', 'الأسماء الخمسة هي'), [['ذو'], ['حمو']]));
  assert.ok(!ok(dItem('test4', 'الأسماء الخمسة هي'), [['ذو'], ['ذو']]));
  assert.ok(ok(dItem('maarif', 'كتابٌ'), 'كتاب المعلم') && ok(dItem('maarif', 'كتابٌ'), 'كتابي') && !ok(dItem('maarif', 'كتابٌ'), 'الكتاب'));
  assert.ok(ok(dItem('taraddud', 'مضافًا إلى معرفة'), [['عدم', 'القدرة']]));
  assert.ok(!ok(dItem('taraddud', 'مضافًا إلى معرفة'), [['كثرة', 'الوقت']]));
});
