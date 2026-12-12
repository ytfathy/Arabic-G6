// Read aloud: language choice, voice choice and sentence splitting. Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const voices = src.slice(src.indexOf('const VOICE_CFG='), src.indexOf('function itemSpeech'));
const chunksSrc = src.match(/ chunks\((t)\)(\{.*\}),\r?\n/)[2];
const { pickVoice, speechLang, cleanSpeak } = new Function(voices + ';return {pickVoice,speechLang,cleanSpeak};')();
const chunks = new Function('t', chunksSrc.slice(1, -1));

const V = (name, lang) => ({ name, lang });
test('Arabic text only ever gets an Arabic voice, formal Arabic first', () => {
  const all = [V('Zira', 'en-US'), V('Hoda', 'ar-EG'), V('Naayf', 'ar-SA')];
  assert.equal(pickVoice('ar', all).name, 'Naayf');
  assert.equal(pickVoice('ar', [...all, V('Salma Online (Natural)', 'ar-EG')]).name, 'Salma Online (Natural)');
  assert.equal(pickVoice('ar', [V('Zira', 'en-US')]), null);
  assert.equal(pickVoice('en', all).name, 'Zira');
});
test('language is detected from the text', () => {
  assert.equal(speechLang('الاسمُ النكرة'), 'ar');
  assert.equal(speechLang('٢٥'), 'ar');
  assert.equal(speechLang('International Education Egypt'), 'en');
  assert.equal(speechLang('موقع homebase'), 'ar');
});
test('long text is split without losing words', () => {
  const t = 'كلمة طويلة، '.repeat(80) + 'نهاية. جملة ثانية؟ نعم.';
  const parts = chunks(t);
  assert.ok(parts.every(p => p.length <= 181));
  assert.equal(parts.join('').replace(/\s/g, ''), t.replace(/\s/g, ''));
});
test('symbols are not read out', () => {
  assert.equal(cleanSpeak('🎯 [الفعل] ← عرف / فهم'), 'الفعل ، عرف أو فهم');
});
