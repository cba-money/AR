import { describe, expect, it } from 'vitest';

import { earliestDate, findDates } from './dateRules.js';
import { pyStrftimeMDY } from './pyCompat.js';

// Mirrors tests/test_col_i_dates.py in ar-app.
const mdy = (value: Parameters<typeof earliestDate>[0]) => {
    const d = earliestDate(value);
    return d ? pyStrftimeMDY(d) : null;
};

describe('earliestDate – Commission+1 / Commission+4 date rule', () => {
    it.each([
        ['DEDUCTED 03/04/25', '03/04/2025'],
        ['DEDUCTED 03/04/2025', '03/04/2025'],
        ['DEDUCTEDD 3/4/25', '03/04/2025'],
        ['DEDUTCED 11/27/26', '11/27/2026'],
        ['CANCELLED 12/01/2024', '12/01/2024'],
        ['CANCELLED 12/1/24', '12/01/2024'],
        ['CANCELLED 11/10/26 (-$800.00)', '11/10/2026'],
        ['DEDUCTED 05/10/25 - PAID BACK 02/03/25', '02/03/2025'],
        ['DEDUCTED 01/02/25 - PAID BACK 02/03/25', '01/02/2025'],
        ['deducted1/2/25', '01/02/2025'],
        ['11//10/26', '11/10/2026'],
        ['11/ 10/26', '11/10/2026']
    ])('%j -> %s', (value, expected) => {
        expect(mdy(value)).toBe(expected);
    });

    it('uses a real date cell as a calendar date', () => {
        expect(mdy(new Date(Date.UTC(2025, 5, 7, 15, 30)))).toBe('06/07/2025');
    });

    it.each([null, '', 'DEDUCTED', 'VOID', 123.45, '13/45/25', '2/30/26', 46346])('%j has no date', value => {
        expect(findDates(value)).toEqual([]);
    });
});
