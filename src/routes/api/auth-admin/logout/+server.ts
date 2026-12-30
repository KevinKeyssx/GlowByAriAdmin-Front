import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

import { clearAdminSessionCookie } from '$lib/server/admin-session';

export interface LogoutResponse {
	ok : boolean;
}

export const POST: RequestHandler = async ({ cookies }): Promise<Response> => {
	clearAdminSessionCookie( cookies );
	const payload: LogoutResponse = { ok : true };
	return json( payload, { status : 200 });
};
