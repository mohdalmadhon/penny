import { Component, EventEmitter, HostBinding, HostListener, Input, Output } from '@angular/core';

const KEY_STEP = 20;

@Component({
	selector: 'app-pane-resizer',
	standalone: true,
	template: '',
})
export class PaneResizerComponent {
	@Input() @HostBinding('attr.aria-valuenow') width = 0;
	@Input() @HostBinding('attr.aria-valuemin') min = 0;
	@Input() @HostBinding('attr.aria-valuemax') max = 0;
	@Input() @HostBinding('attr.aria-label') label = '';
	@Input() defaultWidth = 0;
	@Input() rtl = false;
	@Output() widthChange = new EventEmitter<number>();

	@HostBinding('attr.role') readonly role = 'separator';
	@HostBinding('attr.aria-orientation') readonly orientation = 'vertical';
	@HostBinding('attr.tabindex') readonly tabindex = 0;
	@HostBinding('class.pane-resizer') readonly baseClass = true;
	@HostBinding('class.pane-resizer--dragging') dragging = false;

	private startX = 0;
	private startWidth = 0;

	@HostListener('pointerdown', ['$event'])
	onPointerDown(event: PointerEvent): void {
		if (event.button !== 0) return;
		this.dragging = true;
		this.startX = event.clientX;
		this.startWidth = this.width;
		(event.target as HTMLElement).setPointerCapture(event.pointerId);
	}

	@HostListener('pointermove', ['$event'])
	onPointerMove(event: PointerEvent): void {
		if (!this.dragging) return;
		this.resizeTo(this.startWidth + (event.clientX - this.startX) * this.direction);
	}

	@HostListener('pointerup')
	@HostListener('pointercancel')
	onPointerUp(): void {
		this.dragging = false;
	}

	@HostListener('dblclick')
	reset(): void {
		this.resizeTo(this.defaultWidth);
	}

	@HostListener('keydown', ['$event'])
	onKeydown(event: KeyboardEvent): void {
		const widths: Record<string, number> = {
			ArrowRight: this.width + KEY_STEP * this.direction,
			ArrowLeft: this.width - KEY_STEP * this.direction,
			Home: this.min,
			End: this.max,
		};
		if (!(event.key in widths)) return;
		event.preventDefault();
		this.resizeTo(widths[event.key]);
	}

	private get direction(): number {
		return this.rtl ? -1 : 1;
	}

	private resizeTo(width: number): void {
		this.widthChange.emit(Math.round(Math.min(this.max, Math.max(this.min, width))));
	}
}
