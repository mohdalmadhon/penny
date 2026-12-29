import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { CrApiService } from '../api/cr-api.service';

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));

type Fixture = ComponentFixture<AppComponent>;

async function settle(fixture: Fixture, ms = 0): Promise<void> {
	await wait(ms);
	fixture.detectChanges();
}

async function render(): Promise<Fixture> {
	await TestBed.configureTestingModule({ imports: [AppComponent] }).compileComponents();
	const fixture = TestBed.createComponent(AppComponent);
	fixture.detectChanges();
	await settle(fixture);
	return fixture;
}

const find = (fixture: Fixture, selector: string): HTMLElement | null => fixture.nativeElement.querySelector(selector);

const statuses = (fixture: Fixture) =>
	Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.cr-list__row')).map((row) => row.dataset['status']);

function openRequest(fixture: Fixture, index: number): void {
	fixture.nativeElement.querySelectorAll('.cr-list__row')[index].click();
	fixture.detectChanges();
}

async function switchUser(fixture: Fixture, key: string): Promise<void> {
	const select = find(fixture, '.user-switch__select') as HTMLSelectElement;
	select.value = key;
	select.dispatchEvent(new Event('change'));
	fixture.detectChanges();
	await settle(fixture);
	await settle(fixture);
	await settle(fixture);
}

function approve(fixture: Fixture): void {
	find(fixture, '.cr-actions__approve')?.click();
	fixture.detectChanges();
	find(fixture, '.confirm-dialog__confirm')?.click();
	fixture.detectChanges();
}

describe('AppComponent', () => {
	beforeEach(() => {
		localStorage.clear();
		window.matchMedia = jest.fn().mockReturnValue({ matches: false });
	});

	it('opens the clicked request in the detail panel', async () => {
		const fixture = await render();
		openRequest(fixture, 1);
		await settle(fixture);
		expect(find(fixture, '.cr-detail h2')?.textContent).toContain('Replace SKU-B supplier');
	});

	it('updates the list after a request is approved', async () => {
		const fixture = await render();
		expect(statuses(fixture)).toEqual(['PENDING_APPROVAL', 'APPLIED', 'DRAFT']);
		approve(fixture);
		await settle(fixture);
		expect(statuses(fixture)).toEqual(['APPROVED', 'APPLIED', 'DRAFT']);
	});

	it('does not show the result on another request opened while waiting', async () => {
		const fixture = await render();
		TestBed.inject(CrApiService).latencyMs = 20;
		approve(fixture);
		openRequest(fixture, 1);
		await settle(fixture, 60);
		expect(find(fixture, '.cr-detail h2')?.textContent).toContain('Replace SKU-B supplier');
		expect(find(fixture, '.cr-actions__success')).toBeNull();
		expect(statuses(fixture)[0]).toBe('APPROVED');
	});

	it('opens a request the user can see after switching to another org', async () => {
		const fixture = await render();
		await switchUser(fixture, 'otherOrg');
		expect(find(fixture, '.cr-detail__error')).toBeNull();
		expect(find(fixture, '.cr-detail h2')?.textContent).toContain('Beta org change');
		expect(find(fixture, '.cr-list__row')?.getAttribute('aria-selected')).toBe('true');
	});

	it('keeps the open request when switching to a user in the same org', async () => {
		const fixture = await render();
		openRequest(fixture, 1);
		await switchUser(fixture, 'viewer');
		expect(find(fixture, '.cr-detail h2')?.textContent).toContain('Replace SKU-B supplier');
	});

	it('removes the actions after switching to a viewer', async () => {
		const fixture = await render();
		await switchUser(fixture, 'viewer');
		expect((find(fixture, '.cr-actions__approve') as HTMLButtonElement).disabled).toBe(true);
		expect(find(fixture, '.cr-actions__reject-btn')).toBeNull();
	});
});
