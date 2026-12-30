import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }): Promise<void> => {
	throw redirect( 303, locals.adminUser ? '/dashboard' : '/login' );
};
