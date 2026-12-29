import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CrDetailComponent } from './cr-detail.component';
import { CrApiService } from '../../api/cr-api.service';
import { SessionService } from '../../session/session.service';
import { users } from '../../api/fixtures';
import { CrDetail, ReqUser } from '../../models/cr.models';

const flush = () => new Promise((r) => setTimeout(r, 0));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function render(user: ReqUser, id: string, setup?: (api: CrApiService) => void): Promise<ComponentFixture<CrDetailComponent>> {
	TestBed.configureTestingModule({
		imports: [CrDetailComponent],
		providers: [{ provide: SessionService, useValue: { user } }],
	});
	await TestBed.compileComponents();
	setup?.(TestBed.inject(CrApiService));
	const fixture = TestBed.createComponent(CrDetailComponent);
	fixture.componentInstance.id = id;
	fixture.detectChanges(); // ngOnInit -> load()
	await flush(); // let the mock API resolve
	fixture.detectChanges(); // render the loaded state
	return fixture;
}

type Fixture = ComponentFixture<CrDetailComponent>;

const find = <T extends HTMLElement = HTMLElement>(fixture: Fixture, selector: string): T | null =>
	fixture.nativeElement.querySelector(selector);

const texts = (fixture: Fixture, selector: string): string[] =>
	Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(selector)).map((el) => (el.textContent ?? '').trim());

const button = (fixture: Fixture, selector: string) => find<HTMLButtonElement>(fixture, selector);

const statusOf = (fixture: Fixture) => find(fixture, '.cr-status')?.getAttribute('data-status');

function click(fixture: Fixture, selector: string): void {
	find(fixture, selector)?.click();
	fixture.detectChanges();
}

async function settle(fixture: Fixture, ms = 0): Promise<void> {
	await wait(ms);
	fixture.detectChanges();
}

function typeReason(fixture: Fixture, reason: string): void {
	const box = find<HTMLTextAreaElement>(fixture, '.cr-actions__reason') as HTMLTextAreaElement;
	box.value = reason;
	box.dispatchEvent(new Event('input'));
	fixture.detectChanges();
}

describe('CrDetailComponent', () => {
	beforeEach(() => localStorage.clear());

	it('loads and renders the change request title', async () => {
		const fixture = await render(users.approver, 'CR-1');
		expect(fixture.nativeElement.querySelector('.cr-detail__header h2').textContent).toContain('Add 1 unit of SKU-A');
	});

	it('disables Approve for a read-only viewer on a pending CR', async () => {
		const fixture = await render(users.viewer, 'CR-1'); // viewer: cr_r_o only; CR-1 is PENDING_APPROVAL
		const approveBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.cr-actions__approve');
		expect(approveBtn.disabled).toBe(true);
	});

	describe('states', () => {
		it('shows a loading message until the request arrives', async () => {
			const fixture = await render(users.approver, 'CR-1', (api) => (api.latencyMs = 20));
			expect(find(fixture, '.cr-detail__loading')).not.toBeNull();
			expect(find(fixture, '.cr-actions')).toBeNull();

			await settle(fixture, 40);
			expect(find(fixture, '.cr-detail__loading')).toBeNull();
			expect(find(fixture, '.cr-detail__header')).not.toBeNull();
		});

		it('shows an error and loads again on retry', async () => {
			const fixture = await render(users.approver, 'CR-1', (api) => (api.failNext = true));
			expect(find(fixture, '.cr-detail__error')?.textContent).toContain('Network error');
			expect(find(fixture, '.cr-actions')).toBeNull();

			click(fixture, '.cr-detail__error button');
			await settle(fixture);
			expect(find(fixture, '.cr-detail__error')).toBeNull();
			expect(find(fixture, '.cr-detail__header')).not.toBeNull();
		});

		it('shows an error for a request from another org', async () => {
			const fixture = await render(users.otherOrg, 'CR-1');
			expect(find(fixture, '.cr-detail__error')?.textContent).toContain('Not found');
		});
	});

	describe('proposed changes', () => {
		it('shows the totals and the delta', async () => {
			const fixture = await render(users.approver, 'CR-1');
			const totals = find(fixture, '.cr-detail__totals')?.textContent;
			expect(totals).toContain('USD 8,000.00 → USD 8,500.00');
			expect(find(fixture, '.cr-detail__delta')?.textContent).toContain('+USD 500.00');
		});

		it('shows changed and unchanged lines with their values', async () => {
			const fixture = await render(users.approver, 'CR-1');
			expect(texts(fixture, '.cr-diff__sku')).toEqual(['SKU-A', 'SKU-B']);
			expect(texts(fixture, '.cr-diff__kind')).toEqual(['changed', 'unchanged']);
			expect(texts(fixture, '.cr-diff__value > bdi')).toEqual(['10 × USD 500.00', '11 × USD 500.00', '30 × USD 100.00', '30 × USD 100.00']);
		});

		it('shows a new supplier as a change, with both descriptions', async () => {
			const fixture = await render(users.approver, 'CR-2');
			expect(texts(fixture, '.cr-diff__kind')).toEqual(['changed']);
			expect(texts(fixture, '.cr-diff__description')).toEqual(['Widget B', 'Widget B (new supplier)']);
		});

		it('shows a dash for the missing side of added and removed lines', async () => {
			const fixture = await render(users.approver, 'CR-1');
			const detail = fixture.componentInstance.detail as CrDetail;
			const [skuA] = detail.baselineLineItems;
			const added = { sku: 'SKU-N', description: 'New', quantity: 2, unitPrice: 50 };
			fixture.componentInstance.state = {
				status: 'loaded',
				data: { ...detail, baselineLineItems: [skuA], proposedLineItems: [added] },
			};
			fixture.detectChanges();
			expect(texts(fixture, '.cr-diff__kind')).toEqual(['removed', 'added']);
			expect(texts(fixture, '.cr-diff__value > bdi')).toEqual(['10 × USD 500.00', '—', '—', '2 × USD 50.00']);
		});
	});

	describe('timeline', () => {
		it('lists the entries from oldest to newest', async () => {
			const fixture = await render(users.approver, 'CR-1');
			expect(texts(fixture, '.cr-timeline__action')).toEqual(['CREATE', 'SUBMIT', 'SEND FOR APPROVAL']);
		});

		it('does not reorder the loaded data', async () => {
			const fixture = await render(users.approver, 'CR-1');
			expect(fixture.componentInstance.detail?.audit.map((entry) => entry.action)).toEqual(['SEND_FOR_APPROVAL', 'SUBMIT', 'CREATE']);
		});

		it('highlights only the latest entry', async () => {
			const fixture = await render(users.approver, 'CR-1');
			expect(texts(fixture, '[aria-current="step"] .cr-timeline__action')).toEqual(['SEND FOR APPROVAL']);
		});
	});

	describe('permissions', () => {
		it('lets an approver act on a pending request', async () => {
			const fixture = await render(users.approver, 'CR-1');
			expect(button(fixture, '.cr-actions__approve')?.disabled).toBe(false);
			expect(button(fixture, '.cr-actions__reject-btn')?.disabled).toBe(false);
		});

		it('shows a viewer the data but no way to act', async () => {
			const fixture = await render(users.viewer, 'CR-1');
			expect(find(fixture, '.cr-diff__table')).not.toBeNull();
			expect(find(fixture, '.cr-actions__reject-btn')).toBeNull();
			expect(find(fixture, '.cr-actions__hint')?.textContent).toContain('read-only');
		});

		it('lets a user with own-only permission act on a request they created', async () => {
			const alice = { id: 'alice', orgCode: 'org-alpha', policies: ['cr_r_o', 'cr_a_u'] };
			const fixture = await render(alice, 'CR-1');
			expect(button(fixture, '.cr-actions__approve')?.disabled).toBe(false);
			expect(find(fixture, '.cr-actions__reject-btn')).not.toBeNull();
		});

		it('stops a user with own-only permission on a request from someone else', async () => {
			const zed = { id: 'zed', orgCode: 'org-alpha', policies: ['cr_r_o', 'cr_a_u'] };
			const fixture = await render(zed, 'CR-1');
			const approve = jest.spyOn(TestBed.inject(CrApiService), 'approve');
			expect(button(fixture, '.cr-actions__approve')?.disabled).toBe(true);
			expect(find(fixture, '.cr-actions__reject-btn')).toBeNull();
			expect(find(fixture, '.cr-actions__hint')?.textContent).toContain('your own requests');
			await fixture.componentInstance.approve();
			expect(approve).not.toHaveBeenCalled();
		});

		it.each(['CR-2', 'CR-3'])('does not let an approver act on %s, which is not pending', async (id) => {
			const fixture = await render(users.approver, id);
			expect(button(fixture, '.cr-actions__approve')?.disabled).toBe(true);
			expect(find(fixture, '.cr-actions__reject-btn')).toBeNull();
		});

		it('never calls the API for a viewer, even if approve and reject are called directly', async () => {
			const fixture = await render(users.viewer, 'CR-1');
			const api = TestBed.inject(CrApiService);
			const approve = jest.spyOn(api, 'approve');
			const reject = jest.spyOn(api, 'reject');
			fixture.componentInstance.rejectControl.setValue('Too expensive');
			await fixture.componentInstance.approve();
			await fixture.componentInstance.reject();
			expect(approve).not.toHaveBeenCalled();
			expect(reject).not.toHaveBeenCalled();
		});
	});

	describe('approve', () => {
		it('asks for confirmation first and does nothing when cancelled', async () => {
			const fixture = await render(users.approver, 'CR-1');
			const approve = jest.spyOn(TestBed.inject(CrApiService), 'approve');
			click(fixture, '.cr-actions__approve');
			expect(find(fixture, '.confirm-dialog h2')?.textContent).toContain('Approve this request?');
			expect(find(fixture, '.cr-actions__reason')).toBeNull();

			click(fixture, '.confirm-dialog__cancel');
			expect(find(fixture, '.confirm-dialog')).toBeNull();
			expect(approve).not.toHaveBeenCalled();
		});

		it('updates the status, timeline and actions when it succeeds', async () => {
			const fixture = await render(users.approver, 'CR-1');
			click(fixture, '.cr-actions__approve');
			click(fixture, '.confirm-dialog__confirm');
			await settle(fixture);
			expect(statusOf(fixture)).toBe('APPROVED');
			expect(texts(fixture, '.cr-timeline__action').pop()).toBe('APPROVE');
			expect(find(fixture, '.cr-actions__success')?.textContent).toContain('Request approved.');
			expect(button(fixture, '.cr-actions__approve')?.disabled).toBe(true);
			expect(find(fixture, '.cr-actions__reject-btn')).toBeNull();
		});

		it('blocks both actions while a slow response is on its way', async () => {
			const fixture = await render(users.approver, 'CR-1');
			TestBed.inject(CrApiService).latencyMs = 20;
			click(fixture, '.cr-actions__approve');
			click(fixture, '.confirm-dialog__confirm');
			expect(find(fixture, '.cr-actions__approve')?.textContent).toContain('Approving…');
			expect(button(fixture, '.cr-actions__approve')?.disabled).toBe(true);
			expect(button(fixture, '.cr-actions__reject-btn')?.disabled).toBe(true);
			expect(statusOf(fixture)).toBe('PENDING_APPROVAL');

			await settle(fixture, 40);
			expect(statusOf(fixture)).toBe('APPROVED');
		});

		it('sends only one request when approve is triggered twice', async () => {
			const fixture = await render(users.approver, 'CR-1');
			const approve = jest.spyOn(TestBed.inject(CrApiService), 'approve');
			await Promise.all([fixture.componentInstance.approve(), fixture.componentInstance.approve()]);
			expect(approve).toHaveBeenCalledTimes(1);
		});

		it('shows an error, stays pending and allows another try when it fails', async () => {
			const fixture = await render(users.approver, 'CR-1');
			TestBed.inject(CrApiService).failNext = true;
			click(fixture, '.cr-actions__approve');
			click(fixture, '.confirm-dialog__confirm');
			await settle(fixture);
			expect(find(fixture, '.cr-actions__error')?.textContent).toContain('Network error');
			expect(find(fixture, '.cr-actions__success')).toBeNull();
			expect(statusOf(fixture)).toBe('PENDING_APPROVAL');
			expect(button(fixture, '.cr-actions__approve')?.disabled).toBe(false);

			click(fixture, '.cr-actions__approve');
			click(fixture, '.confirm-dialog__confirm');
			await settle(fixture);
			expect(find(fixture, '.cr-actions__error')).toBeNull();
			expect(statusOf(fixture)).toBe('APPROVED');
		});
	});

	describe('reject', () => {
		it.each(['', '   '])('is blocked when the reason is %p', async (reason) => {
			const fixture = await render(users.approver, 'CR-1');
			const reject = jest.spyOn(TestBed.inject(CrApiService), 'reject');
			click(fixture, '.cr-actions__reject-btn');
			expect(find(fixture, '.cr-actions__reason-error')).toBeNull();

			typeReason(fixture, reason);
			click(fixture, '.confirm-dialog__confirm');
			expect(find(fixture, '.cr-actions__reason-error')?.textContent).toContain('Please enter a reason.');
			expect(find(fixture, '.confirm-dialog')).not.toBeNull();
			expect(reject).not.toHaveBeenCalled();
			expect(statusOf(fixture)).toBe('PENDING_APPROVAL');
		});

		it('is blocked when the reason is over the limit', async () => {
			const fixture = await render(users.approver, 'CR-1');
			const reject = jest.spyOn(TestBed.inject(CrApiService), 'reject');
			fixture.componentInstance.rejectControl.setValue('x'.repeat(301));
			await fixture.componentInstance.reject();
			expect(reject).not.toHaveBeenCalled();
		});

		it('counts the characters and limits the box to 300', async () => {
			const fixture = await render(users.approver, 'CR-1');
			click(fixture, '.cr-actions__reject-btn');
			expect(find(fixture, '.cr-actions__reason')?.getAttribute('maxlength')).toBe('300');
			typeReason(fixture, 'Too expensive');
			expect(find(fixture, '.cr-actions__counter')?.textContent).toContain('13 / 300');
		});

		it('saves the trimmed reason and shows it in the timeline', async () => {
			const fixture = await render(users.approver, 'CR-1');
			click(fixture, '.cr-actions__reject-btn');
			typeReason(fixture, '  Too expensive  ');
			click(fixture, '.confirm-dialog__confirm');
			await settle(fixture);
			expect(statusOf(fixture)).toBe('REJECTED');
			expect(fixture.componentInstance.detail?.audit.slice(-1)[0]?.note).toBe('Too expensive');
			expect(texts(fixture, '.cr-timeline__note')).toEqual(['Too expensive']);
			expect(find(fixture, '.cr-actions__success')?.textContent).toContain('Request rejected.');
		});

		it('keeps the reason when it fails, so it can be sent again', async () => {
			const fixture = await render(users.approver, 'CR-1');
			TestBed.inject(CrApiService).failNext = true;
			click(fixture, '.cr-actions__reject-btn');
			typeReason(fixture, 'Too expensive');
			click(fixture, '.confirm-dialog__confirm');
			await settle(fixture);
			expect(find(fixture, '.cr-actions__error')).not.toBeNull();
			expect(statusOf(fixture)).toBe('PENDING_APPROVAL');

			click(fixture, '.cr-actions__reject-btn');
			expect(find<HTMLTextAreaElement>(fixture, '.cr-actions__reason')?.value).toBe('Too expensive');
		});
	});
});
