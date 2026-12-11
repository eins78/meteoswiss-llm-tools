/**
 * Property tests for the OGD CSV path (fast-check), Luu trial 1g.
 *
 * Contract under test (see `src/support/ogd-csv-parser.ts` and `ogd-forecast-index.ts`):
 * - `parseCsv` returns rows whose cells are a trimmed string or `null` (`''` and `-` are missing),
 *   or throws a csv-parse `CsvError` (has a `code`); never any other error type.
 * - `parseNumeric` returns a finite number or `null`; only plain decimal text is a number.
 * - A forecast value that leaves `lookupForecastSeries` is a finite number or `null`, never NaN/Infinity.
 * - LF vs CRLF and a leading BOM do not change the result.
 */
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildForecastIndex, lookupForecastSeries } from '../../src/data/ogd-forecast-index.js';
import { parseCsv, parseNumeric } from '../../src/support/ogd-csv-parser.js';

const RUNS = { numRuns: 300 };
const BOM = '﻿';

/** Cells a real or damaged OGD file could contain. */
const nastyCell = fc.oneof(
  fc.constantFrom(
    '',
    ' ',
    '-',
    '--',
    'NaN',
    'Infinity',
    '-Infinity',
    '1e309',
    '-1e309',
    '1e400',
    '9'.repeat(400),
    '0x10',
    '0b11',
    '0o7',
    '1,5',
    '1.5.2',
    '٣',
    '１２',
    '1_000',
    '+5',
    '.5',
    '5.',
    'null',
    'undefined',
    '"a;b"',
    '"unterminated',
    'a"b'
  ),
  fc.double({ noNaN: false }).map(String),
  fc.integer().map(String),
  fc.string({ maxLength: 12 })
);

const headerName = fc.stringMatching(/^[a-z][a-z0-9_]{0,8}$/);

/** CSV text with a unique header row and rows of any width (short, long, empty cells). */
const csvText = fc
  .record({
    header: fc.uniqueArray(headerName, { minLength: 1, maxLength: 5 }),
    rows: fc.array(fc.array(nastyCell, { maxLength: 7 }), { maxLength: 6 }),
    eol: fc.constantFrom('\n', '\r\n'),
    bom: fc.boolean(),
    trailingEol: fc.boolean(),
  })
  .map(
    ({ header, rows, eol, bom, trailingEol }) =>
      (bom ? BOM : '') +
      [header, ...rows].map((r) => r.join(';')).join(eol) +
      (trailingEol ? eol : '')
  );

/** CSV text that is valid by construction: plain cells, no quotes, no separators inside. */
const plainCell = fc.oneof(
  fc.constant(''),
  fc.constant('-'),
  fc.integer({ min: -9999, max: 99999 }).map(String),
  fc.double({ min: -1000, max: 1000, noNaN: true }).map((n) => n.toFixed(2)),
  fc.stringMatching(/^[A-Za-z0-9]{1,10}$/)
);
const validCsv = fc
  .tuple(fc.integer({ min: 1, max: 5 }), fc.integer({ min: 0, max: 8 }))
  .chain(([cols, rowCount]) =>
    fc.record({
      header: fc.uniqueArray(headerName, { minLength: cols, maxLength: cols }),
      rows: fc.array(fc.array(plainCell, { minLength: cols, maxLength: cols }), {
        minLength: rowCount,
        maxLength: rowCount,
      }),
    })
  );

function render(header: string[], rows: string[][], eol: string, bom: boolean): string {
  return (bom ? BOM : '') + [header, ...rows].map((r) => r.join(';')).join(eol) + eol;
}

function isCsvError(error: unknown): boolean {
  return error instanceof Error && typeof (error as Error & { code?: unknown }).code === 'string';
}

describe('parseCsv properties', () => {
  it('(a) returns trimmed string|null cells, or throws a typed CsvError, for any text', () => {
    fc.assert(
      fc.property(csvText, (text) => {
        let rows;
        try {
          rows = parseCsv(text);
        } catch (error) {
          expect(isCsvError(error), `untyped error: ${String(error)}`).toBe(true);
          return;
        }
        for (const row of rows) {
          for (const cell of Object.values(row)) {
            if (cell === null) continue;
            expect(typeof cell).toBe('string');
            expect(cell).not.toBe('');
            expect(cell).not.toBe('-');
            expect(cell).toBe(cell.trim());
          }
        }
      }),
      RUNS
    );
  });

  it('(a) arbitrary strings never raise an untyped error', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 200 }), (text) => {
        try {
          parseCsv(text);
        } catch (error) {
          expect(isCsvError(error), `untyped error: ${String(error)}`).toBe(true);
        }
      }),
      RUNS
    );
  });

  it('(c) a valid file parses the same with LF/CRLF and with/without BOM', () => {
    fc.assert(
      fc.property(validCsv, ({ header, rows }) => {
        const base = parseCsv(render(header, rows, '\n', false));
        expect(parseCsv(render(header, rows, '\r\n', false))).toEqual(base);
        expect(parseCsv(render(header, rows, '\n', true))).toEqual(base);
        expect(parseCsv(render(header, rows, '\r\n', true))).toEqual(base);
      }),
      RUNS
    );
  });

  it('(c) a valid file yields one row per data line, keyed by the header, with missing cells as null', () => {
    fc.assert(
      fc.property(validCsv, ({ header, rows }) => {
        // an all-empty line is a blank line to the parser (skip_empty_lines), so it is not a row
        const dataRows = rows.filter((r) => r.length > 1 || r[0] !== '');
        const parsed = parseCsv(render(header, rows, '\n', false));
        expect(parsed).toHaveLength(dataRows.length);
        parsed.forEach((row, i) => {
          expect(Object.keys(row)).toEqual(header);
          header.forEach((name, c) => {
            const raw = dataRows[i]![c]!;
            expect(row[name]).toBe(raw === '' || raw === '-' ? null : raw);
          });
        });
      }),
      RUNS
    );
  });
});

describe('parseNumeric properties', () => {
  it('(b) returns a finite number or null for any string', () => {
    fc.assert(
      fc.property(fc.oneof(nastyCell, fc.string({ unit: 'binary' })), (cell) => {
        const n = parseNumeric(cell);
        expect(n === null || Number.isFinite(n)).toBe(true);
      }),
      RUNS
    );
  });

  it('round-trips every finite double written as decimal text', () => {
    fc.assert(
      fc.property(fc.double({ noNaN: true, noDefaultInfinity: true }), (x) => {
        // String(-0) is "0", so negative zero cannot survive a text round trip
        expect(parseNumeric(String(x))).toBe(Object.is(x, -0) ? 0 : x);
      }),
      RUNS
    );
  });

  it('(a) rejects text that is not plain decimal: radix prefixes, comma decimals, Unicode digits', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.integer({ min: 0, max: 65535 }).map((n) => `0x${n.toString(16)}`),
          fc.integer({ min: 0, max: 255 }).map((n) => `0b${n.toString(2)}`),
          fc.integer({ min: 0, max: 511 }).map((n) => `0o${n.toString(8)}`),
          fc.tuple(fc.nat(999), fc.nat(99)).map(([a, b]) => `${a},${b}`),
          fc.stringMatching(/^[٠-٩０-９]{1,6}$/)
        ),
        (cell) => {
          expect(parseNumeric(cell), `accepted ${JSON.stringify(cell)}`).toBeNull();
        }
      ),
      RUNS
    );
  });
});

describe('forecast path properties', () => {
  const HEADER = 'point_id;point_type_id;Date;tre200h0';
  const forecastCsv = fc
    .record({
      cells: fc.array(nastyCell, { minLength: 1, maxLength: 8 }),
      eol: fc.constantFrom('\n', '\r\n'),
      bom: fc.boolean(),
    })
    .map(({ cells, eol, bom }) => ({
      cells,
      text: render(
        HEADER.split(';'),
        cells.map((c, i) => ['1', '2', String(202601010000 + i * 100), c]),
        eol,
        bom
      ),
    }));

  it('(b) no value reaching a forecast series is NaN or Infinity, for any cell', () => {
    fc.assert(
      fc.property(forecastCsv, ({ text }) => {
        let index;
        try {
          index = buildForecastIndex(text, 'tre200h0').value;
        } catch (error) {
          expect(isCsvError(error), `untyped error: ${String(error)}`).toBe(true);
          return;
        }
        for (const value of lookupForecastSeries(index, '1', '2').values()) {
          expect(value === null || Number.isFinite(value)).toBe(true);
        }
      }),
      RUNS
    );
  });

  it('(b) a cell that is not plain decimal text is null in the forecast, never a number', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('0x10', '0b11', '0o7', '1,5', '٣', 'NaN', 'Infinity', '1e309', 'abc'),
        (cell) => {
          const text = `${HEADER}\n1;2;202601010000;${cell}\n`;
          const series = lookupForecastSeries(buildForecastIndex(text, 'tre200h0').value, '1', '2');
          expect(series.get('202601010000'), `cell ${cell}`).toBeNull();
        }
      ),
      RUNS
    );
  });

  it('(c) a valid forecast file gives the same series with LF/CRLF and with/without BOM', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            fc.constant(''),
            fc.constant('-'),
            fc.double({ min: -50, max: 50, noNaN: true }).map((n) => n.toFixed(1))
          ),
          { minLength: 1, maxLength: 12 }
        ),
        (cells) => {
          const rows = cells.map((c, i) => ['1', '2', String(202601010000 + i * 100), c]);
          const header = HEADER.split(';');
          const base = lookupForecastSeries(
            buildForecastIndex(render(header, rows, '\n', false), 'tre200h0').value,
            '1',
            '2'
          );
          expect(base.size).toBe(cells.length);
          for (const [eol, bom] of [
            ['\r\n', false],
            ['\n', true],
            ['\r\n', true],
          ] as const) {
            const other = lookupForecastSeries(
              buildForecastIndex(render(header, rows, eol, bom), 'tre200h0').value,
              '1',
              '2'
            );
            expect([...other]).toEqual([...base]);
          }
        }
      ),
      RUNS
    );
  });
});
