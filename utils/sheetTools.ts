import type { Cell, SheetData } from '../types';

export interface CellChange {
  row: number;
  col: number;
  before: Cell['value'];
  after: Cell['value'];
}

export interface Issue {
  title: string;
  description: string;
  rows: number[];
}

export interface Analysis {
  title: string;
  rows: number[];
  groups: { name: string; value: number; rows: number[] }[];
  omitted: number;
}

export function validateChanges(sheet: SheetData, input: unknown): CellChange[] {
  if (!Array.isArray(input) || input.length > 1000) throw new Error('An edit can contain up to 1,000 cells.');
  const seen = new Set<string>();
  return input.flatMap((item) => {
    if (!item || typeof item !== 'object') throw new Error('Invalid edit returned.');
    const { row, col, value } = item;
    const key = [row, col].join(':');
    if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || col < 0 ||
        col >= sheet.columns.length || !sheet.rows[row]?.[col] || seen.has(key) ||
        !(typeof value === 'string' && value.length <= 8192 || typeof value === 'number' && Number.isFinite(value))) {
      throw new Error('An edit referenced an invalid cell or value.');
    }
    seen.add(key);
    const before = sheet.rows[row][col].value;
    return before === value ? [] : [{ row, col, before, after: value }];
  });
}

export function applyChanges(sheet: SheetData, changes: CellChange[]): SheetData {
  const rows = [...sheet.rows];
  const updated = new Set<number>();
  for (const { row, col, after } of changes) {
    if (!updated.has(row)) {
      rows[row] = [...rows[row]];
      updated.add(row);
    }
    rows[row][col] = { ...rows[row][col], value: after };
  }
  return { ...sheet, rows, lastModified: new Date().toISOString() };
}

export function findIssues(sheet: SheetData): Issue[] {
  const blanks = new Set<number>();
  const duplicates = new Set<number>();
  const labels = new Set<number>();
  const variants = new Map<string, { value: string; row: number }[]>();
  const originalRows = new Map<string, number>();
  for (const [rowIndex, row] of sheet.rows.entries()) {
    const values = row.map((cell) => String(cell.value).trim());
    if (values.some((value) => value === '') || values.length < sheet.columns.length) blanks.add(rowIndex);
    const key = JSON.stringify(values);
    const original = originalRows.get(key);
    if (original !== undefined) {
      duplicates.add(original);
      duplicates.add(rowIndex);
    } else if (values.some(Boolean)) {
      originalRows.set(key, rowIndex);
    }
    row.forEach((cell, col) => {
      if (typeof cell.value !== 'string' || !/[a-z]/i.test(cell.value)) return;
      const key = JSON.stringify([col, cell.value.trim().toLowerCase()]);
      const group = variants.get(key) ?? [];
      group.push({ value: cell.value, row: rowIndex });
      variants.set(key, group);
    });
  }
  for (const group of variants.values()) {
    if (new Set(group.map(({ value }) => value)).size > 1) {
      group.forEach(({ row }) => labels.add(row));
    }
  }
  return [
    { title: 'Missing values', description: 'At least one cell is blank in each flagged row.', rows: [...blanks] },
    { title: 'Repeated rows', description: 'These rows have matching values across every column.', rows: [...duplicates] },
    { title: 'Inconsistent labels', description: 'These labels differ only in capitalization or surrounding spaces.', rows: [...labels] },
  ];
}

function numericValue(value: Cell['value'] | undefined): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  if (!/^[+-]?(?:[$₹€£]\s*)?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(text)) return undefined;
  const numeric = Number(text.replace(/[,$₹€£\s]/g, ''));
  return Number.isFinite(numeric) ? numeric : undefined;
}

const operations = ['sum', 'average', 'max', 'min', 'count'] as const;
type Operation = typeof operations[number];

export function runAnalysis(sheet: SheetData, query: unknown): Analysis {
  if (!query || typeof query !== 'object') throw new Error('Invalid calculation.');
  const { operation, column, groupBy, order } = query as Record<string, unknown>;
  if (!operations.includes(operation as Operation) ||
      !(column === null && operation === 'count' || Number.isInteger(column) && Number(column) >= 0 && Number(column) < sheet.columns.length) ||
      !(groupBy === null || Number.isInteger(groupBy) && Number(groupBy) >= 0 && Number(groupBy) < sheet.columns.length) ||
      !['ascending', 'descending'].includes(String(order))) throw new Error('Invalid calculation.');
  const groups = new Map<string, { name: string; rows: number[]; total: number; min: number; max: number }>();
  let omitted = 0;
  for (const [rowIndex, row] of sheet.rows.entries()) {
    const cell = column === null ? undefined : row[Number(column)]?.value;
    const number = operation === 'count' ? (column === null || String(cell ?? '').trim() ? 1 : undefined) : numericValue(cell);
    if (number === undefined) {
      omitted += 1;
      continue;
    }
    const name = groupBy === null ? 'All rows' : String(row[Number(groupBy)]?.value ?? '').trim() || '(blank)';
    const group = groups.get(name) ?? { name, rows: [], total: 0, min: Infinity, max: -Infinity };
    group.rows.push(rowIndex);
    group.total += number;
    group.min = Math.min(group.min, number);
    group.max = Math.max(group.max, number);
    groups.set(name, group);
  }
  if (groups.size === 0 && operation !== 'count') throw new Error('No numeric values matched that calculation.');
  const results = [...groups.values()].map(({ name, rows, total, min, max }) => ({
    name, rows, value: operation === 'max' ? max : operation === 'min' ? min :
      operation === 'average' ? total / rows.length : total,
  }));
  if (results.some(({ value }) => !Number.isFinite(value))) throw new Error('The result is outside the supported numeric range.');
  if (!results.length) results.push({ name: 'All rows', rows: [], value: 0 });
  results.sort((a, b) => order === 'ascending' ? a.value - b.value : b.value - a.value);
  const label = { sum: 'Total', average: 'Average', max: 'Maximum', min: 'Minimum', count: 'Count' }[operation as Operation];
  const name = column === null ? 'rows' : sheet.columns[Number(column)];
  return {
    title: label + ' · ' + name + (groupBy === null ? '' : ' by ' + sheet.columns[Number(groupBy)]),
    rows: results.flatMap((group) => group.rows),
    groups: results,
    omitted,
  };
}

export function localRequest(sheet: SheetData, prompt: string) {
  const normalized = prompt.trim().toLowerCase().replace(/[?.!]+$/, '');
  const findColumn = (name: string) => sheet.columns.findIndex((column) => column.toLowerCase().trim() === name.trim());
  const standardize = normalized.match(/^(?:standardize|normalise|normalize) (?:the )?(.+?)(?: labels?)?$/);
  if (standardize) {
    const col = findColumn(standardize[1]);
    if (col === -1) return null;
    return {
      type: 'changes' as const,
      changes: validateChanges(sheet, sheet.rows.flatMap((row, index) => {
        const before = row[col]?.value;
        if (typeof before !== 'string') return [];
        const value = before.trim().toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, space, char) => space + char.toUpperCase());
        return value === before ? [] : [{ row: index, col, value }];
      })),
    };
  }
  const match = normalized.match(/^(sum|total|average|count|max|minimum|min|maximum|highest|lowest)(?: of)? (.+?)(?: (?:by|per) (.+))?$/);
  if (!match) return null;
  const [, verb, columnName, groupName] = match;
  const column = verb === 'count' && columnName === 'rows' ? null : findColumn(columnName);
  const groupBy = groupName ? findColumn(groupName) : null;
  if (column === -1 || groupBy === -1) return null;
  const operation = ({ total: 'sum', maximum: 'max', highest: 'max', minimum: 'min', lowest: 'min' } as Record<string, string>)[verb] ?? verb;
  return {
    type: 'analysis' as const,
    analysis: runAnalysis(sheet, { operation, column, groupBy, order: /^(lowest|min|minimum)$/.test(verb) ? 'ascending' : 'descending' }),
  };
}

export function makeSample(): SheetData {
  const columns = ['Order', 'Region', 'Product', 'Revenue'];
  const values = [
    ['1001', 'North', 'Notebook', 1240],
    ['1002', 'South', 'Planner', 2100],
    ['1003', 'south', 'Notebook', 640],
    ['1004', 'West', 'Pen set', 980],
    ['1005', 'SOUTH', 'Planner', 1520],
    ['1006', 'North', 'Pen set', 760],
    ['1007', 'West', '', 420],
    ['1008', 'East', 'Notebook', 1840],
    ['1009', 'East', 'Planner', 1060],
    ['1010', 'South', 'Notebook', 1340],
    ['1002', 'South', 'Planner', 2100],
  ];
  return {
    id: crypto.randomUUID(), name: 'Sample Sales.csv', columns,
    rows: values.map((row, r) => row.map((value, c) => ({ row: r, col: c, value }))),
    lastModified: new Date().toISOString(),
  };
}
