import { Injectable } from '@angular/core';
import { CrStatus } from '../models/cr.models';

export type Lang = 'en' | 'ar';

const LANG_KEY = 'cr-review.lang';

const en = {
	pageTitle: 'Change Request Review',
	switchLanguage: 'العربية',
	actingAs: 'Acting as:',
	resizeList: 'Resize the list',
	listTitle: 'Change Requests',
	status: 'Status',
	title: 'Title',
	delta: 'Delta',
	loadingList: 'Loading change requests…',
	listError: "Couldn't load change requests:",
	listEmpty: 'No change requests to show.',
	noMatch: 'No change requests with this status',
	showAll: 'Show all',
	retry: 'Retry',
	loadingDetail: 'Loading change request…',
	detailError: "Couldn't load this change request:",
	step: 'Step',
	of: 'of',
	proposedChanges: 'Proposed changes',
	change: 'Change',
	before: 'Before',
	after: 'After',
	timeline: 'Timeline',
	approve: 'Approve',
	reject: 'Reject',
	yourDecision: 'Your decision',
	approveHelp: 'Accept these changes to the agreement.',
	rejectHelp: "Turn down these changes.",
	confirmApprove: 'Approve this request?',
	confirmReject: 'Reject this request?',
	confirmNote: "You can't undo this.",
	cancel: 'Cancel',
	approving: 'Approving…',
	rejecting: 'Rejecting…',
	approved: 'Request approved.',
	rejected: 'Request rejected.',
	actionFailed: "Couldn't save your decision. Please try again.",
	rejectReason: 'Reason for rejection',
	reasonPlaceholder: 'Explain why you are rejecting this request',
	reasonRequired: 'Please enter a reason.',
	readOnly: 'You have read-only access.',
	ownOnly: 'You can only approve or reject your own requests.',
	noAction: 'This request needs no action.',
};

export type TextKey = keyof typeof en;

const ar: Record<TextKey, string> = {
	pageTitle: 'مراجعة طلبات التغيير',
	switchLanguage: 'English',
	actingAs: 'المستخدم:',
	resizeList: 'تغيير عرض القائمة',
	listTitle: 'طلبات التغيير',
	status: 'الحالة',
	title: 'العنوان',
	delta: 'الفرق',
	loadingList: 'جارٍ تحميل طلبات التغيير…',
	listError: 'تعذّر تحميل طلبات التغيير:',
	listEmpty: 'لا توجد طلبات تغيير.',
	noMatch: 'لا توجد طلبات بهذه الحالة',
	showAll: 'عرض الكل',
	retry: 'إعادة المحاولة',
	loadingDetail: 'جارٍ تحميل طلب التغيير…',
	detailError: 'تعذّر تحميل طلب التغيير:',
	step: 'الخطوة',
	of: 'من',
	proposedChanges: 'التغييرات المقترحة',
	change: 'التغيير',
	before: 'قبل',
	after: 'بعد',
	timeline: 'السجل الزمني',
	approve: 'موافقة',
	reject: 'رفض',
	yourDecision: 'قرارك',
	approveHelp: 'قبول هذه التغييرات على الاتفاقية.',
	rejectHelp: 'عدم قبول هذه التغييرات.',
	confirmApprove: 'هل تريد الموافقة على هذا الطلب؟',
	confirmReject: 'هل تريد رفض هذا الطلب؟',
	confirmNote: 'لا يمكنك التراجع عن هذا الإجراء.',
	cancel: 'إلغاء',
	approving: 'جارٍ الموافقة…',
	rejecting: 'جارٍ الرفض…',
	approved: 'تمت الموافقة على الطلب.',
	rejected: 'تم رفض الطلب.',
	actionFailed: 'تعذّر حفظ قرارك. يرجى المحاولة مرة أخرى.',
	rejectReason: 'سبب الرفض',
	reasonPlaceholder: 'اشرح سبب رفض هذا الطلب',
	reasonRequired: 'يرجى إدخال السبب.',
	readOnly: 'لديك صلاحية القراءة فقط.',
	ownOnly: 'يمكنك الموافقة على طلباتك أو رفضها فقط.',
	noAction: 'هذا الطلب لا يحتاج إلى إجراء.',
};

const arStatuses: Record<CrStatus | 'ALL', string> = {
	ALL: 'الكل',
	DRAFT: 'مسودة',
	SUBMITTED: 'تم التقديم',
	PENDING_APPROVAL: 'بانتظار الموافقة',
	APPROVED: 'تمت الموافقة',
	APPLIED: 'مطبّق',
	REJECTED: 'مرفوض',
	CANCELLED: 'ملغى',
};

const arCodes: Record<string, string> = {
	...arStatuses,
	CREATE: 'إنشاء',
	SUBMIT: 'تقديم',
	SEND_FOR_APPROVAL: 'إرسال للموافقة',
	APPROVE: 'موافقة',
	REJECT: 'رفض',
	APPLY: 'تطبيق',
	added: 'مضاف',
	removed: 'محذوف',
	changed: 'متغيّر',
	unchanged: 'بدون تغيير',
};

@Injectable({ providedIn: 'root' })
export class I18nService {
	lang: Lang = this.readSavedLang();

	constructor() {
		this.applyToDocument();
	}

	get isRtl(): boolean {
		return this.lang === 'ar';
	}

	t(key: TextKey): string {
		return this.lang === 'ar' ? ar[key] : en[key];
	}

	code(value: string): string {
		return this.lang === 'ar' ? arCodes[value] ?? value : value.replace(/_/g, ' ');
	}

	toggle(): void {
		this.lang = this.lang === 'en' ? 'ar' : 'en';
		this.applyToDocument();
		this.saveLang();
	}

	private applyToDocument(): void {
		document.documentElement.lang = this.lang;
		document.documentElement.dir = this.isRtl ? 'rtl' : 'ltr';
	}

	private readSavedLang(): Lang {
		try {
			return localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en';
		} catch {
			return 'en';
		}
	}

	private saveLang(): void {
		try {
			localStorage.setItem(LANG_KEY, this.lang);
		} catch {
			return;
		}
	}
}
