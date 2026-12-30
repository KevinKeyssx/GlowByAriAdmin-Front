import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export interface DashboardLayoutData {
	user : App.AdminSessionUser;
}

export const load: LayoutServerLoad = async ({ locals }): Promise<DashboardLayoutData> => {
	if ( !locals.adminUser ) {
		throw redirect( 303, '/login' );
	}

	return {
		user : locals.adminUser,
	};
};
