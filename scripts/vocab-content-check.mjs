// Structural pedagogy checks for Core vocabulary: translations, abbreviation expansions, contextual examples.
import assert from 'node:assert/strict';
import { coreCatalog } from './core-catalog.mjs';
const catalog = await coreCatalog();
const lessons = catalog.flatMap(entry => entry.data.lessons);
assert.equal(lessons.length, 98);
const abbreviation = /^[A-Z][A-Z&]{1,5}$/;
let rich = 0, examples = 0, abbreviations = 0;
for (const lesson of lessons) {
  assert(lesson.learn.length > 0, lesson.id + ' has no vocabulary');
  const seen = new Set();
  for (const item of lesson.learn) {
    assert(Array.isArray(item) && item[0] && item[1], lesson.id + ': item without translation');
    assert.notEqual(String(item[0]).trim(), String(item[1]).trim(), lesson.id + ': translation equals source: ' + item[0]);
    assert(!/^\w+ = /.test(String(item[1])) , lesson.id + ': English-style "x = y" in the Portuguese column: ' + item[1]);
    assert(!seen.has(item[0]), lesson.id + ': duplicated item ' + item[0]);
    seen.add(item[0]);
    if (abbreviation.test(item[0].trim())) {
      abbreviations++;
      assert(item[2], lesson.id + ': abbreviation without full English expression: ' + item[0]);
    }
    if (item.length > 2) {
      rich++;
      assert(Array.isArray(item[3]) && item[3].length === 2, lesson.id + ': ' + item[0] + ' needs exactly two examples');
      for (const example of item[3]) {
        examples++;
        assert(example[0] && example[1] && example[0] !== example[1], lesson.id + ': example without translation');
        assert(/[.?!]$/.test(example[0]), lesson.id + ': example is not a sentence: ' + example[0]);
      }
    }
  }
}
const l16 = lessons.find(l => l.id === '1.6');
const wanted = ['EOD', 'COB', 'EOB', 'FYI', 'ASAP', 'AOB', 'TBD', 'RSVP', 'Q&A'];
assert.deepEqual(l16.learn.map(x => x[0]), wanted);
assert(l16.learn.every(x => x[2] && x[3].length === 2), 'every 1.6 abbreviation needs the full expression and two examples');
assert.equal(l16.learn.find(x => x[0] === 'FYI')[2], 'For Your Information');
console.log(`Vocabulary content check passed: ${abbreviations} abbreviations expanded, ${rich} enriched entries, ${examples} translated examples.`);
