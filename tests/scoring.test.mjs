import test from 'node:test';
import assert from 'node:assert/strict';
import { score, maxPoints, isAnswered, isComplete, allocate, drawSimulation, drawFullBank, summarize, scaled, makePerm, rngFrom, emptyResponse } from '../assets/js/scoring.js';

const single = { id: 's', domain: 'd1', type: 'single', options: ['a', 'b', 'c', 'd'], answer: [2] };
const multi = { id: 'm', domain: 'd1', type: 'multiple', options: ['a', 'b', 'c', 'd', 'e'], answer: [0, 3] };
const yn = { id: 'y', domain: 'd2', type: 'yesno', statements: [{ text: 'x', answer: true }, { text: 'y', answer: false }, { text: 'z', answer: true }] };
const seq = { id: 'q', domain: 'd2', type: 'sequence', items: ['one', 'two', 'three'], distractors: ['nope'] };
const match = { id: 'ma', domain: 'd1', type: 'match', targets: [{ text: 't1', answer: 'A' }, { text: 't2', answer: 'B' }], values: ['A', 'B', 'C'] };
const dc = { id: 'dc', domain: 'd2', type: 'dragcode', exhibit: { code: '[[1]] [[2]]' }, blanks: ['needs', 'if'], values: ['needs', 'if', 'uses'] };
const dd = { id: 'dd', domain: 'd2', type: 'dropdown', exhibit: { code: '[[1]]' }, blanks: [{ options: ['x', 'y'], answer: 1 }] };

test('max points per type', () => {
  assert.equal(maxPoints(single), 1);
  assert.equal(maxPoints(multi), 2);
  assert.equal(maxPoints(yn), 3);
  assert.equal(maxPoints(seq), 1);
  assert.equal(maxPoints(match), 2);
  assert.equal(maxPoints(dc), 2);
  assert.equal(maxPoints(dd), 1);
});

test('single choice is all-or-nothing', () => {
  assert.deepEqual(score(single, [2]), { earned: 1, possible: 1, full: true });
  assert.equal(score(single, [1]).earned, 0);
  assert.equal(score(single, []).earned, 0);
  assert.equal(score(single, undefined).earned, 0);
});

test('multiple answer gives partial credit and caps selections', () => {
  assert.equal(score(multi, [0, 3]).earned, 2);
  assert.equal(score(multi, [0, 1]).earned, 1);
  assert.equal(score(multi, [1, 2]).earned, 0);
  // selecting everything cannot earn full marks: only the first N selections count
  assert.equal(score(multi, [1, 2, 0, 3]).earned, 0);
});

test('yes/no partial credit', () => {
  assert.equal(score(yn, [true, false, true]).earned, 3);
  assert.equal(score(yn, [true, true, null]).earned, 1);
});

test('sequence must be exactly right', () => {
  assert.equal(score(seq, ['one', 'two', 'three']).earned, 1);
  assert.equal(score(seq, ['one', 'three', 'two']).earned, 0);
  assert.equal(score(seq, ['one', 'two', 'three', 'nope']).earned, 0);
});

test('match, dragcode, dropdown partial credit', () => {
  assert.equal(score(match, ['A', 'C']).earned, 1);
  assert.equal(score(dc, ['needs', 'if']).earned, 2);
  assert.equal(score(dc, ['uses', 'if']).earned, 1);
  assert.equal(score(dd, [1]).earned, 1);
  assert.equal(score(dd, [0]).earned, 0);
});

test('answered vs complete', () => {
  assert.equal(isAnswered(yn, emptyResponse(yn)), false);
  assert.equal(isAnswered(yn, [true, null, null]), true);
  assert.equal(isComplete(yn, [true, null, null]), false);
  assert.equal(isComplete(multi, [0]), false);
  assert.equal(isComplete(multi, [0, 4]), true);
});

test('allocation follows weights and sums to total', () => {
  const domains = [{ id: 'd1', weightMid: 27.5 }, { id: 'd2', weightMid: 12.5 }, { id: 'd3', weightMid: 7.5 }];
  const a = allocate(domains, 40);
  assert.equal(a.d1 + a.d2 + a.d3, 40);
  assert.ok(a.d1 > a.d2 && a.d2 > a.d3);
});

test('simulation draws by weight and appends one case study last', () => {
  const exam = { domains: [{ id: 'd1', weightMid: 60 }, { id: 'd2', weightMid: 40 }] };
  const qs = [];
  for (let i = 0; i < 30; i++) qs.push({ id: `a${i}`, domain: 'd1', type: 'single', options: ['a', 'b'], answer: [0] });
  for (let i = 0; i < 30; i++) qs.push({ id: `b${i}`, domain: 'd2', type: 'single', options: ['a', 'b'], answer: [0] });
  for (let i = 0; i < 4; i++) qs.push({ id: `c${i}`, domain: 'd1', type: 'single', options: ['a', 'b'], answer: [0], caseStudy: 'cs1' });
  const bank = { questions: qs, caseStudies: [{ id: 'cs1', title: 'X', sections: [] }] };
  const sim = drawSimulation(exam, bank, { total: 24, rng: rngFrom(7) });
  assert.equal(sim.questionIds.length, 24);
  assert.equal(new Set(sim.questionIds).size, 24);
  assert.deepEqual(sim.questionIds.slice(-4), ['c0', 'c1', 'c2', 'c3']);
  const d1 = sim.questionIds.slice(0, 20).filter((id) => id.startsWith('a')).length;
  assert.equal(d1, 12);
  const full = drawFullBank(bank, { rng: rngFrom(1) });
  assert.equal(full.questionIds.length, 64);
});

test('summary scales to 1000 and applies the 700 pass mark', () => {
  const exam = { passingScore: 700, domains: [{ id: 'd1', title: 'One' }, { id: 'd2', title: 'Two' }] };
  const questions = [single, multi, yn, seq, match, dc, dd];
  const perfect = { s: [2], m: [0, 3], y: [true, false, true], q: ['one', 'two', 'three'], ma: ['A', 'B'], dc: ['needs', 'if'], dd: [1] };
  const r = summarize(exam, questions, perfect);
  assert.equal(r.score, 1000);
  assert.equal(r.passed, true);
  assert.equal(r.fullyCorrect, 7);
  const none = summarize(exam, questions, {});
  assert.equal(none.score, 0);
  assert.equal(none.passed, false);
  assert.equal(scaled(7, 10), 700);
});

test('permutations keep every option exactly once', () => {
  const p = makePerm(multi, rngFrom(3));
  assert.deepEqual([...p.options].sort(), [0, 1, 2, 3, 4]);
  const s = makePerm(seq, rngFrom(3));
  assert.equal(s.pool.length, 4);
});
