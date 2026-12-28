import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CrListComponent } from './cr-list.component';
import { CrApiService } from '../../api/cr-api.service';
import { SessionService } from '../../session/session.service';
import { users } from '../../api/fixtures';
import { ReqUser } from '../../models/cr.models';

const flush = () => new Promise((r) => setTimeout(r, 0));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function render(user: ReqUser, setup?: (api: CrApiService) => void): Promise<ComponentFixture<CrListComponent>> {
	TestBed.configureTestingModule({
		imports: [CrListComponent],
		providers: [{ provide: SessionService, useValue: { user } }],
	});
	await TestBed.compileComponents();
	setup?.(TestBed.inject(CrApiService));
	const fixture = TestBed.createComponent(CrListComponent);
	fixture.detectChanges(); // ngOnInit -> load()
	await flush(); // let the mock API resolve
	fixture.detectChanges(); // render the loaded/empty state
	return fixture;
}

const find = (fixture: ComponentFixture<CrListComponent>, selector: string): HTMLElement | null =>
	fixture.nativeElement.querySelector(selector);

const rows = (fixture: ComponentFixture<CrListComponent>): HTMLElement[] =>
	Array.from(fixture.nativeElement.querySelectorAll('.cr-list__row'));

const ids = (fixture: ComponentFixture<CrListComponent>) =>
	rows(fixture).map((row) => row.querySelector('.cr-list__id')?.textContent?.trim());

function filterBy(fixture: ComponentFixture<CrListComponent>, status: string): void {
	const select = find(fixture, '.cr-list__filter') as HTMLSelectElement;
	select.value = status;
	select.dispatchEvent(new Event('change'));
	fixture.detectChanges();
}

function press(fixture: ComponentFixture<CrListComponent>, row: HTMLElement, key: string): void {
	row.dispatchEvent(new KeyboardEvent('keydown', { key }));
	fixture.detectChanges();
}

describe('CrListComponent', () => {
	beforeEach(() => localStorage.clear());

	it('renders a row per change request in the user org', async () => {
		const fixture = await render(users.approver);
		expect(fixture.nativeElement.querySelectorAll('.cr-list__row').length).toBe(3); // org-alpha: CR-1, CR-2, CR-3
	});

	it('shows the empty state when the org has no change requests', async () => {
		const fixture = await render({ id: 'x', orgCode: 'org-empty', policies: ['cr_r_o'] });
		expect(fixture.nativeElement.querySelector('.cr-list__empty')).not.toBeNull();
		expect(fixture.nativeElement.querySelector('.cr-list__table')).toBeNull();
	});

	describe('states', () => {
		it('shows a loading message until the requests arrive', async () => {
			const fixture = await render(users.approver, (api) => (api.latencyMs = 20));
			expect(find(fixture, '.cr-list__loading')).not.toBeNull();
			expect(find(fixture, '.cr-list__table')).toBeNull();

			await wait(40);
			fixture.detectChanges();
			expect(find(fixture, '.cr-list__loading')).toBeNull();
			expect(rows(fixture).length).toBe(3);
		});

		it('shows an error and loads again on retry', async () => {
			const fixture = await render(users.approver, (api) => (api.failNext = true));
			expect(find(fixture, '.cr-list__error')?.textContent).toContain('Network error');
			expect(find(fixture, '.cr-list__table')).toBeNull();

			find(fixture, '.cr-list__error button')?.click();
			await flush();
			fixture.detectChanges();
			expect(find(fixture, '.cr-list__error')).toBeNull();
			expect(rows(fixture).length).toBe(3);
		});

		it('only shows requests from the user org', async () => {
			expect(ids(await render(users.otherOrg))).toEqual(['CR-9']);
		});
	});

	describe('status filter', () => {
		it('shows only the matching requests', async () => {
			const fixture = await render(users.approver);
			filterBy(fixture, 'DRAFT');
			expect(ids(fixture)).toEqual(['CR-3']);
			filterBy(fixture, 'PENDING_APPROVAL');
			expect(ids(fixture)).toEqual(['CR-1']);
		});

		it('shows everything again with ALL', async () => {
			const fixture = await render(users.approver);
			filterBy(fixture, 'DRAFT');
			filterBy(fixture, 'ALL');
			expect(ids(fixture)).toEqual(['CR-1', 'CR-2', 'CR-3']);
		});

		it('explains when nothing matches and can show all again', async () => {
			const fixture = await render(users.approver);
			filterBy(fixture, 'REJECTED');
			expect(rows(fixture).length).toBe(0);
			expect(find(fixture, '.cr-list__no-match')).not.toBeNull();
			expect(find(fixture, '.cr-list__empty')).toBeNull();

			find(fixture, '.cr-list__show-all')?.click();
			fixture.detectChanges();
			expect(find(fixture, '.cr-list__no-match')).toBeNull();
			expect(rows(fixture).length).toBe(3);
			expect((find(fixture, '.cr-list__filter') as HTMLSelectElement).value).toBe('ALL');
		});
	});

	describe('rows', () => {
		it('shows the delta with its sign and currency', async () => {
			const fixture = await render(users.approver);
			expect(rows(fixture).map((row) => row.querySelector('.cr-list__delta')?.textContent?.trim())).toEqual([
				'+USD 500.00',
				'USD 0.00',
				'USD 0.00',
			]);
		});

		it('marks the selected request', async () => {
			const fixture = await render(users.approver);
			fixture.componentInstance.selectedId = 'CR-2';
			fixture.detectChanges();
			expect(rows(fixture).map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
		});

		it('selects a request with a click, Enter or Space', async () => {
			const fixture = await render(users.approver);
			const selected: string[] = [];
			fixture.componentInstance.select.subscribe((id) => selected.push(id));
			rows(fixture)[0].click();
			press(fixture, rows(fixture)[1], 'Enter');
			press(fixture, rows(fixture)[2], ' ');
			expect(selected).toEqual(['CR-1', 'CR-2', 'CR-3']);
		});

		it('moves between requests with the arrow keys', async () => {
			const fixture = await render(users.approver);
			document.body.appendChild(fixture.nativeElement);
			const [first, second, third] = rows(fixture);
			first.focus();
			press(fixture, first, 'ArrowDown');
			expect(document.activeElement).toBe(second);
			press(fixture, second, 'End');
			expect(document.activeElement).toBe(third);
			press(fixture, third, 'ArrowDown');
			expect(document.activeElement).toBe(third);
			press(fixture, third, 'Home');
			expect(document.activeElement).toBe(first);
		});
	});
});
