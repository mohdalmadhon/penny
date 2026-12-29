import { details } from '../api/fixtures';
import { canApprovePolicy, canApproveRequest } from './permissions';

const userWith = (...policies: string[]) => ({ id: 'u', orgCode: 'org-alpha', policies });

describe('canApprovePolicy', () => {
	it.each(['cr_a_u', 'cr_a_w', 'cr_a_o'])('allows a user with %s', (policy) => {
		expect(canApprovePolicy(userWith('cr_r_o', policy))).toBe(true);
	});

	it('refuses users who can only read or apply', () => {
		expect(canApprovePolicy(userWith('cr_r_o'))).toBe(false);
		expect(canApprovePolicy(userWith('cr_r_o', 'cr_x_o'))).toBe(false);
		expect(canApprovePolicy(userWith())).toBe(false);
	});
});

describe('canApproveRequest', () => {
	const cr = details['CR-1'];

	it.each(['cr_a_w', 'cr_a_o'])('lets a user with %s approve a request from someone else', (policy) => {
		expect(canApproveRequest(userWith(policy), cr)).toBe(true);
	});

	it('lets a user with cr_a_u approve only the requests they created', () => {
		expect(canApproveRequest({ ...userWith('cr_a_u'), id: 'alice' }, cr)).toBe(true);
		expect(canApproveRequest({ ...userWith('cr_a_u'), id: 'zed' }, cr)).toBe(false);
	});

	it('refuses a user with cr_a_u when the creator is unknown', () => {
		expect(canApproveRequest(userWith('cr_a_u'), { ...cr, audit: [] })).toBe(false);
	});

	it('refuses the creator when they can only read', () => {
		expect(canApproveRequest({ ...userWith('cr_r_o'), id: 'alice' }, cr)).toBe(false);
	});
});
