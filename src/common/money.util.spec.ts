import { formatMoney, formatSignedMoney } from './money.util';

describe('formatMoney', () => {
	it('adds the currency, thousands separators and two decimals', () => {
		expect(formatMoney(8500, 'USD')).toBe('USD 8,500.00');
		expect(formatMoney(1234567.5, 'BHD')).toBe('BHD 1,234,567.50');
	});
});

describe('formatSignedMoney', () => {
	it.each([
		[500, '+USD 500.00'],
		[-1500, '-USD 1,500.00'],
		[0, 'USD 0.00'],
	])('formats %p as %p', (amount, expected) => {
		expect(formatSignedMoney(amount, 'USD')).toBe(expected);
	});
});
