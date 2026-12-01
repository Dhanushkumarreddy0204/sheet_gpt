import assert from 'node:assert/strict';
import test from 'node:test';
import { applyChanges, findIssues, localRequest, makeSample, runAnalysis, validateChanges } from '../utils/sheetTools.ts';

test('flags missing, duplicate and inconsistent sample rows', () => {
  const [missing, duplicates, labels] = findIssues(makeSample());
  assert.deepEqual(missing.rows, [6]);
  assert.deepEqual(duplicates.rows, [1, 10]);
  assert.deepEqual(labels.rows, [1, 2, 4, 9, 10]);
});

test('preview changes only the expected cells after Apply and preserves the source for Undo', () => {
  const sheet = makeSample();
  const proposal = localRequest(sheet, 'Standardize Region labels');
  assert.equal(proposal.type, 'changes');
  assert.deepEqual(proposal.changes.map(({ row, col, before, after }) => [row, col, before, after]), [
    [2, 1, 'south', 'South'], [4, 1, 'SOUTH', 'South'],
  ]);
  const revised = applyChanges(sheet, proposal.changes);
  assert.equal(revised.rows[2][1].value, 'South');
  assert.equal(sheet.rows[2][1].value, 'south');
  assert.equal(findIssues(revised)[2].rows.length, 0);
});

test('grouped totals use rows beyond the Gemini sample and expose source indices', () => {
  const sheet = makeSample();
  const template = sheet.rows;
  sheet.rows = Array.from({ length: 5 }, () => template).flat();
  const result = localRequest(sheet, 'Total Revenue by Region');
  assert.equal(result.type, 'analysis');
  assert.deepEqual(result.analysis.groups[0], {
    name: 'South', value: 27700, rows: [1, 9, 10, 12, 20, 21, 23, 31, 32, 34, 42, 43, 45, 53, 54],
  });
  assert.equal(result.analysis.rows.length, 55);
  assert.equal(runAnalysis(sheet, { operation: 'count', column: null, groupBy: null, order: 'descending' }).groups[0].value, 55);
});

test('rejects invalid model output without modifying the sheet', () => {
  const sheet = makeSample();
  for (const changes of [
    [{ row: -1, col: 0, value: 'a' }], [{ row: 0, col: 99, value: 'a' }],
    [{ row: 1, col: 1, value: {} }], [{ row: 1, col: 0, value: Infinity }],
    [{ row: 0, col: 0, value: 'a' }, { row: 0, col: 0, value: 'b' }],
  ]) assert.throws(() => validateChanges(sheet, changes), /invalid cell or value/);
  assert.equal(sheet.rows[0][0].value, '1001');
});

test('numeric analysis keeps zero and skips empty and non-numeric values', () => {
  const sheet = {
    ...makeSample(),
    columns: ['Value'],
    rows: [0, '0', '', 'N/A', '₹1,500.50'].map((value, row) => [{ row, col: 0, value }]),
  };
  const result = localRequest(sheet, 'Total Value').analysis;
  assert.equal(result.groups[0].value, 1500.5);
  assert.equal(result.omitted, 2);
  assert.deepEqual(result.rows, [0, 1, 4]);
});
