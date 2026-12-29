import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CrApiService } from '../../api/cr-api.service';
import { SessionService } from '../../session/session.service';
import { CrStatus, CrSummary } from '../../models/cr.models';
import { idle, loading, ViewState } from '../../common/view-state';
import { formatSignedMoney } from '../../common/money.util';
import { I18nService } from '../../common/i18n.service';

/**
 * Change Request LIST page. Loads the caller's CRs and renders loading / loaded / empty / error
 * states, plus a status filter. The load + state handling are provided as the pattern; the status
 * filter (`visibleRows`) is yours to complete.
 */
@Component({
	selector: 'app-cr-list',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './cr-list.component.html',
})
export class CrListComponent implements OnInit {
	@Input() selectedId: string | null = null;
	@Output() select = new EventEmitter<string>();
	@Output() loaded = new EventEmitter<CrSummary[]>();

	state: ViewState<CrSummary[]> = idle();
	statusFilter: CrStatus | 'ALL' = 'ALL';
	readonly statuses: (CrStatus | 'ALL')[] = ['ALL', 'DRAFT', 'SUBMITTED', 'PENDING_APPROVAL', 'APPROVED', 'APPLIED', 'REJECTED', 'CANCELLED'];

	constructor(private readonly api: CrApiService, private readonly session: SessionService, public readonly i18n: I18nService) {}

	ngOnInit(): void {
		void this.load();
	}

	async load(): Promise<void> {
		this.state = loading();
		try {
			const rows = await this.api.listChangeRequests(this.session.user);
			this.state = { status: rows.length ? 'loaded' : 'empty', data: rows };
			this.loaded.emit(rows);
		} catch (err) {
			this.state = { status: 'error', data: null, error: (err as Error).message };
		}
	}

	updateRow(updated: CrSummary): void {
		const data = this.state.data?.map((cr) => (cr.id === updated.id ? updated : cr)) ?? null;
		this.state = { ...this.state, data };
	}

	onFilterChange(value: string): void {
		this.statusFilter = value as CrStatus | 'ALL';
	}

	/** Rows to render, after applying the active status filter. */
	get visibleRows(): CrSummary[] {
		const rows = this.state.data ?? [];
		// TODO: narrow `rows` by `this.statusFilter` ('ALL' shows everything).
		if (this.statusFilter === 'ALL') {
			return rows;
		}
		return rows.filter((cr) => cr.status === this.statusFilter);
	}

	get tabStopId(): string | undefined {
		const rows = this.visibleRows;
		return (rows.find((cr) => cr.id === this.selectedId) ?? rows[0])?.id;
	}

	onRowKeydown(event: KeyboardEvent, id: string): void {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			this.select.emit(id);
			return;
		}
		const row = event.currentTarget as HTMLElement;
		const targets: Record<string, Element | null | undefined> = {
			ArrowDown: row.nextElementSibling,
			ArrowUp: row.previousElementSibling,
			Home: row.parentElement?.firstElementChild,
			End: row.parentElement?.lastElementChild,
		};
		if (!(event.key in targets)) return;
		event.preventDefault();
		(targets[event.key] as HTMLElement | null)?.focus();
	}

	formatDelta(cr: CrSummary): string {
		return formatSignedMoney(cr.delta, cr.currency);
	}
}
