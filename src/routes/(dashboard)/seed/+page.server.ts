import { redirect } from '@sveltejs/kit';
import { serverEnv } from '$lib/config/server-env';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (): Promise<void> => {
	if ( !serverEnv.IS_DEV ) {
		throw redirect( 303, '/dashboard' );
	}
};
