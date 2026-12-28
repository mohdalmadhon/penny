import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

@Component({
	selector: 'app-confirm-dialog',
	standalone: true,
	templateUrl: './confirm-dialog.component.html',
})
export class ConfirmDialogComponent implements AfterViewInit {
	@Input() heading = '';
	@Input() confirmLabel = '';
	@Input() cancelLabel = '';
	@Input() danger = false;
	@Input() canConfirm = true;
	@Output() confirmed = new EventEmitter<void>();
	@Output() blocked = new EventEmitter<void>();
	@Output() cancelled = new EventEmitter<void>();
	@ViewChild('dialog') private readonly dialog!: ElementRef<HTMLDialogElement>;

	ngAfterViewInit(): void {
		this.dialog.nativeElement.showModal?.();
	}

	confirm(): void {
		if (!this.canConfirm) {
			this.blocked.emit();
			return;
		}
		this.dialog.nativeElement.close?.();
		this.confirmed.emit();
	}

	cancel(): void {
		this.dialog.nativeElement.close?.();
		this.cancelled.emit();
	}

	onBackdropPress(event: MouseEvent): void {
		if (event.target === this.dialog.nativeElement) this.cancel();
	}
}
