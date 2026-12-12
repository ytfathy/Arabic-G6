// Infographic: every lesson with content gets a poster that carries every piece of text on its card. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(new URL('../data/revision.js', import.meta.url), 'utf8'));
const src = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const line = start => { const i = src.indexOf(start); assert.ok(i >= 0, start); return src.slice(i, src.indexOf('\n', i)); };
const code = line('const hl=') + '\n' + line('const vocabExtra=') + '\n' + src.slice(src.indexOf('const infoMark='), src.indexOf('function vInfo'));
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const poster = new Function('AR', 'esc', code + ';return infoPoster;')(AR, String);

const strings = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => k === 'type' ? [] : strings(x)) : [];
const clean = s => s.replace(/[\[\]]/g, '').replace(/\s+/g, ' ').trim();

const lessons = Object.entries(REVISION).filter(([, r]) => !r.sections.every(x => x.type === 'flag'));

test('no text from the card is missing in the infographic', () => {
  assert.equal(lessons.length, 30);
  for (const [id, r] of lessons) {
    const text = clean(poster(r, { c: '#000', g: 'ن' }).replace(/<[^>]+>/g, ''));
    assert.ok(!text.includes('undefined'), id);
    for (const s of strings(r.sections)) {
      // markers («أ–», «١–»), point labels («label: text») and «المراد:» are drawn as separate elements
      const parts = [clean(s)], cut = clean(s).replace(/^(?:[٠-٩]+|[أ-ي]ـ?)– ?/, '').replace(/^المرادُ?:\s*/, '');
      const ok = [...parts, cut, cut.replace(/: ?/, '')].some(p => text.includes(p));
      assert.ok(ok, `${id}: ${s}`);
    }
  }
});
