import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CrListComponent } from '../components/cr-list/cr-list.component';
import { CrDetailComponent } from '../components/cr-detail/cr-detail.component';
import { PaneResizerComponent } from '../components/pane-resizer/pane-resizer.component';
import { I18nService } from '../common/i18n.service';
import { SessionService } from '../session/session.service';
import { users } from '../api/fixtures';
import { CrSummary } from '../models/cr.models';

/**
 * Demo app shell that hosts the list + detail screens so you can click through the UI in a browser
 * (run `npm start`). The "Acting as" switcher changes the current user via SessionService and reloads
 * both panes — handy for demoing permission-aware action states in your walkthrough video.
 *
 * This shell is just glue for the demo; the exercise is the list/detail components and their templates.
 */
@Component({
	selector: 'app-root',
	standalone: true,
	imports: [CommonModule, CrListComponent, CrDetailComponent, PaneResizerComponent],
	templateUrl: './app.component.html',
})
export class AppComponent {
	readonly users = users;
	readonly userKeys = Object.keys(users);
	selectedId: string | null = 'CR-1';
	show = true;
	readonly minListWidth = 260;
	readonly maxListWidth = 640;
	readonly defaultListWidth = 340;
	listWidth = this.defaultListWidth;

	constructor(public readonly session: SessionService, public readonly i18n: I18nService) {}

	switchUser(key: string): void {
		const user = users[key];
		if (user.orgCode !== this.session.user.orgCode) {
			this.selectedId = null;
		}
		this.session.user = user;
		this.reload();
	}

	onListLoaded(rows: CrSummary[]): void {
		this.selectedId ??= rows[0]?.id ?? null;
	}

	onSelect(id: string, detailPane: HTMLElement): void {
		this.selectedId = id;
		if (window.matchMedia('(max-width: 760px)').matches) {
			detailPane.scrollIntoView();
		}
	}

	/** Destroy + recreate the panes so they re-load as the newly selected user. */
	private reload(): void {
		this.show = false;
		setTimeout(() => (this.show = true));
	}
}
