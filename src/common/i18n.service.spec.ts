import { I18nService } from './i18n.service';

describe('I18nService', () => {
	beforeEach(() => localStorage.clear());
	afterEach(() => jest.restoreAllMocks());

	it('starts in English and left to right', () => {
		const i18n = new I18nService();
		expect(i18n.t('approve')).toBe('Approve');
		expect(document.documentElement.dir).toBe('ltr');
	});

	it('switches to Arabic and right to left', () => {
		const i18n = new I18nService();
		i18n.toggle();
		expect(i18n.t('approve')).toBe('موافقة');
		expect(document.documentElement.lang).toBe('ar');
		expect(document.documentElement.dir).toBe('rtl');
	});

	it('remembers the language the next time the page opens', () => {
		new I18nService().toggle();
		expect(new I18nService().lang).toBe('ar');
	});

	it('falls back to English for an unknown saved language', () => {
		localStorage.setItem('cr-review.lang', 'xx');
		expect(new I18nService().lang).toBe('en');
	});

	it('still works when the browser blocks storage', () => {
		jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('blocked');
		});
		const i18n = new I18nService();
		expect(i18n.lang).toBe('en');
		i18n.toggle();
		expect(i18n.lang).toBe('ar');
	});

	it('shows codes without underscores', () => {
		expect(new I18nService().code('PENDING_APPROVAL')).toBe('PENDING APPROVAL');
	});
});
