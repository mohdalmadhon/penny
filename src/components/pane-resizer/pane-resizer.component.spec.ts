import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaneResizerComponent } from './pane-resizer.component';

function render(width: number, rtl = false): { fixture: ComponentFixture<PaneResizerComponent>; widths: number[] } {
	const fixture = TestBed.createComponent(PaneResizerComponent);
	const widths: number[] = [];
	Object.assign(fixture.componentInstance, { width, rtl, min: 260, max: 640, defaultWidth: 340 });
	fixture.componentInstance.widthChange.subscribe((value) => widths.push(value));
	fixture.detectChanges();
	return { fixture, widths };
}

const press = (fixture: ComponentFixture<PaneResizerComponent>, key: string) =>
	fixture.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key }));

describe('PaneResizerComponent', () => {
	it.each([
		['ArrowRight', 360],
		['ArrowLeft', 320],
		['Home', 260],
		['End', 640],
	])('resizes with %s', (key, expected) => {
		const { fixture, widths } = render(340);
		press(fixture, key);
		expect(widths).toEqual([expected]);
	});

	it('swaps the arrow keys in right-to-left layouts', () => {
		const { fixture, widths } = render(340, true);
		press(fixture, 'ArrowRight');
		expect(widths).toEqual([320]);
	});

	it('never goes past the minimum or maximum', () => {
		const smallest = render(260);
		press(smallest.fixture, 'ArrowLeft');
		expect(smallest.widths).toEqual([260]);

		const largest = render(640);
		press(largest.fixture, 'ArrowRight');
		expect(largest.widths).toEqual([640]);
	});

	it('goes back to the default width on double click', () => {
		const { fixture, widths } = render(600);
		fixture.nativeElement.dispatchEvent(new MouseEvent('dblclick'));
		expect(widths).toEqual([340]);
	});
});
