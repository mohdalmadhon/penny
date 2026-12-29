import { computeDiff } from './diff.util';
import { LineItem } from '../models/cr.models';

const base: LineItem[] = [
	{ sku: 'SKU-A', description: 'Widget A', quantity: 10, unitPrice: 500 },
	{ sku: 'SKU-B', description: 'Widget B', quantity: 30, unitPrice: 100 },
];

describe('computeDiff', () => {
	it('detects a removed sku', () => {
		expect(computeDiff(base, [base[0]]).find((r) => r.sku === 'SKU-B')?.kind).toBe('removed');
	});

	it('detects an added sku', () => {
		const rows = computeDiff(base, [...base, { sku: 'SKU-C', description: 'C', quantity: 1, unitPrice: 5 }]);
		expect(rows.find((r) => r.sku === 'SKU-C')?.kind).toBe('added');
	});

	it('detects a quantity-only change as changed', () => {
		// SKU-A quantity 10 -> 11 (same unit price) is a real change.
		const rows = computeDiff(base, [{ ...base[0], quantity: 11 }, base[1]]);
		expect(rows.find((r) => r.sku === 'SKU-A')?.kind).toBe('changed');
	});

	it('detects a price-only change as changed', () => {
		const rows = computeDiff(base, [{ ...base[0], unitPrice: 450 }, base[1]]);
		expect(rows.find((r) => r.sku === 'SKU-A')?.kind).toBe('changed');
	});

	it('detects a description-only change as changed', () => {
		const rows = computeDiff(base, [base[0], { ...base[1], description: 'Widget B (new supplier)' }]);
		expect(rows.find((r) => r.sku === 'SKU-B')?.kind).toBe('changed');
	});

	it('reports identical lines as unchanged', () => {
		expect(computeDiff(base, base).map((r) => r.kind)).toEqual(['unchanged', 'unchanged']);
	});

	it('matches lines by sku, not by position', () => {
		expect(computeDiff(base, [base[1], base[0]]).map((r) => r.kind)).toEqual(['unchanged', 'unchanged']);
	});

	it('keeps the before and after values for a changed line', () => {
		const after = { ...base[0], quantity: 11 };
		expect(computeDiff([base[0]], [after])).toEqual([{ sku: 'SKU-A', kind: 'changed', baseline: base[0], proposed: after }]);
	});

	it('handles empty lists', () => {
		expect(computeDiff([], [])).toEqual([]);
		expect(computeDiff([], base).map((r) => r.kind)).toEqual(['added', 'added']);
		expect(computeDiff(base, []).map((r) => r.kind)).toEqual(['removed', 'removed']);
	});
});
