import { CrDetail, ReqUser } from '../models/cr.models';

/** Policy-string helpers. Policies are `cr_{action}_{scope}` (see README). */
export function hasPolicy(user: ReqUser, policy: string): boolean {
	return !!user && user.policies.includes(policy);
}

/** Any approve-scope policy. */
export function canApprovePolicy(user: ReqUser): boolean {
	return ['cr_a_u', 'cr_a_w', 'cr_a_o'].some((p) => hasPolicy(user, p));
}

export function canApproveRequest(user: ReqUser, cr: CrDetail): boolean {
	if (hasPolicy(user, 'cr_a_o') || hasPolicy(user, 'cr_a_w')) return true;
	const creator = cr.audit.find((entry) => entry.action === 'CREATE')?.byUserId;
	return hasPolicy(user, 'cr_a_u') && creator === user.id;
}
