import { Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CrApiService } from '../../api/cr-api.service';
import { SessionService } from '../../session/session.service';
import { CrDetail, CrStatus, TimelineEntry } from '../../models/cr.models';
import { idle, loading, ViewState } from '../../common/view-state';
import { computeDiff, DiffRow } from '../diff.util';
import { formatMoney, formatSignedMoney } from '../../common/money.util';
import { canApprovePolicy, canApproveRequest } from '../../common/permissions';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { I18nService, TextKey } from '../../common/i18n.service';

type CrAction = 'approve' | 'reject';

/**
 * Change Request DETAIL page: loads a CR and renders the diff/preview, the approval timeline, and
 * permission-aware Approve/Reject actions. `load`, the diff binding, and the template skeleton are
 * provided; the timeline ordering, permission gating, actions, and reject validation are yours.
 */
@Component({
	selector: 'app-cr-detail',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule, ConfirmDialogComponent],
	templateUrl: './cr-detail.component.html',
})
export class CrDetailComponent implements OnInit, OnChanges {
	@Input() id!: string;
	@Output() changed = new EventEmitter<CrDetail>();
	@ViewChild('reasonBox') private readonly reasonBox?: ElementRef<HTMLTextAreaElement>;

	state: ViewState<CrDetail> = idle();
	readonly steps: CrStatus[] = ['DRAFT', 'SUBMITTED', 'PENDING_APPROVAL', 'APPROVED', 'APPLIED'];
	submitting = false;
	confirmingAction?: CrAction;
	pendingAction?: CrAction;
	completedAction?: CrAction;
	actionError?: string;
	readonly reasonLimit = 300;
	rejectControl = new FormControl('', {
		nonNullable: true,
		validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(this.reasonLimit)],
	});

	constructor(private readonly api: CrApiService, private readonly session: SessionService, public readonly i18n: I18nService) {}

	ngOnInit(): void {
		void this.load();
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['id'] && !changes['id'].firstChange) {
			this.rejectControl.reset();
			void this.load();
		}
	}

	async load(): Promise<void> {
		const id = this.id;
		this.state = loading();
		this.actionError = undefined;
		this.completedAction = undefined;
		try {
			const detail = await this.api.getChangeRequest(this.session.user, id);
			if (id !== this.id) return;
			this.state = { status: 'loaded', data: detail };
		} catch (err) {
			if (id !== this.id) return;
			this.state = { status: 'error', data: null, error: (err as Error).message };
		}
	}

	get detail(): CrDetail | null {
		return this.state.data;
	}

	get stepIndex(): number {
		return this.detail ? this.steps.indexOf(this.detail.status) : -1;
	}

	get showReasonError(): boolean {
		return this.rejectControl.invalid && this.rejectControl.touched;
	}

	get diff(): DiffRow[] {
		return this.detail ? computeDiff(this.detail.baselineLineItems, this.detail.proposedLineItems) : [];
	}

	/** Approval timeline, oldest-first. */
	get timeline(): TimelineEntry[] {
		return [...(this.detail?.audit ?? [])].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
	}

	/** Whether the current user may approve the loaded CR. */
	get canApprove(): boolean {
		return this.detail?.status === 'PENDING_APPROVAL' && canApproveRequest(this.session.user, this.detail);
	}

	get canReject(): boolean {
		return this.canApprove;
	}

	get blockedReason(): TextKey {
		if (this.detail?.status !== 'PENDING_APPROVAL') return 'noAction';
		return canApprovePolicy(this.session.user) ? 'ownOnly' : 'readOnly';
	}

	fmt(amount: number): string {
		return this.detail ? formatMoney(amount, this.detail.currency) : String(amount);
	}

	fmtDelta(cr: CrDetail): string {
		return formatSignedMoney(cr.delta, cr.currency);
	}

	askToConfirm(action: CrAction): void {
		if (!this.canApprove || this.submitting) return;
		this.confirmingAction = action;
	}

	cancelConfirm(): void {
		this.confirmingAction = undefined;
		this.rejectControl.markAsUntouched();
	}

	showMissingReason(): void {
		this.rejectControl.markAsTouched();
		this.reasonBox?.nativeElement.focus();
	}

	async confirmAction(): Promise<void> {
		const action = this.confirmingAction;
		this.confirmingAction = undefined;
		await (action === 'approve' ? this.approve() : this.reject());
	}

	async approve(): Promise<void> {
		if (!this.canApprove) return;
		await this.submit('approve', (at) => this.api.approve(this.session.user, this.id, at));
	}

	async reject(): Promise<void> {
		this.rejectControl.markAsTouched();
		if (!this.canReject || this.rejectControl.invalid) return;
		const reason = this.rejectControl.value.trim();
		await this.submit('reject', (at) => this.api.reject(this.session.user, this.id, at, reason));
	}

	private async submit(action: CrAction, send: (at: string) => Promise<CrDetail>): Promise<void> {
		if (this.submitting) return;
		const id = this.id;
		this.submitting = true;
		this.pendingAction = action;
		this.actionError = undefined;
		try {
			const updated = await send(new Date().toISOString());
			this.changed.emit(updated);
			if (id !== this.id) return;
			this.state = { status: 'loaded', data: updated };
			this.completedAction = action;
			this.rejectControl.reset();
		} catch (err) {
			if (id === this.id) this.actionError = (err as Error).message;
		} finally {
			this.submitting = false;
			this.pendingAction = undefined;
		}
	}
}
