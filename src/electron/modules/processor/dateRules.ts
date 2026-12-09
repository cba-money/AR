import { PyValue, PY_WHITESPACE, pyStr, toAsciiDigits } from './pyCompat.js';

/*
    Date detection for the Commission+1 (Commission Report Date) and Commission+4
    (Week Adjusted / column I) cells. Port of find_dates() / earliest_date() in ar-app/app.py.

    Python:
        _DATE_RE = re.compile(r'(?<!\d)(\d{1,2})\s*[/-]+\s*(\d{1,2})\s*[/-]+\s*(\d{4}|\d{2})(?!\d)')

    Python's \d and \s are Unicode-aware for str patterns, so they are reproduced with
    \p{Nd} and the str.isspace() set rather than JS's ASCII-ish \d / \s.
*/

const S = `[${PY_WHITESPACE}]*`;
const D = '\\p{Nd}';
const DATE_RE = new RegExp(
    `(?<!${D})(${D}{1,2})${S}[/-]+${S}(${D}{1,2})${S}[/-]+${S}(${D}{4}|${D}{2})(?!${D})`,
    'gu'
);

/** datetime(year, month, day) or null where Python raises ValueError. */
function makeDate(year: number, month: number, day: number): Date | null {
    if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) return null;
    const date = new Date(Date.UTC(2000, month - 1, day));
    date.setUTCFullYear(year);
    if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return date;
}

/**
 * Every valid date in a cell: real Excel dates as well as free text such as
 * "CANCELLED 03/04/2025", "DEDUCTEDD 3/4/25", "DEDUCTED 01/02/25 - PAID BACK 02/03/25",
 * or typos like "11//10/26".
 */
export function findDates(value: PyValue): Date[] {
    // if value is None: return []
    if (value === null) return [];

    // if isinstance(value, datetime): return [value.replace(hour=0, minute=0, second=0, microsecond=0)]
    if (value instanceof Date) {
        const midnight = makeDate(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate());
        return midnight ? [midnight] : [];
    }

    // for month, day, year in _DATE_RE.findall(str(value)):
    const dates: Date[] = [];
    for (const match of pyStr(value).matchAll(DATE_RE)) {
        const month = parseInt(toAsciiDigits(match[1]), 10);
        const day = parseInt(toAsciiDigits(match[2]), 10);
        let year = parseInt(toAsciiDigits(match[3]), 10);
        if (match[3].length < 4) year += 2000; // `if year < 100: year += 2000` (2-digit match)
        const date = makeDate(year, month, day);
        if (date) dates.push(date); // except ValueError: pass
    }
    return dates;
}

/** Earliest date in the cell, or null if the cell has no dates. */
export function earliestDate(value: PyValue): Date | null {
    const dates = findDates(value);
    if (dates.length === 0) return null;
    return dates.reduce((min, d) => (d.getTime() < min.getTime() ? d : min));
}
