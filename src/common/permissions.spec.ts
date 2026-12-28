import { canApprovePolicy } from './permissions';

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
