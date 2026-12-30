import { clientEnv } from '$lib/config/client-env';
import { INTERNAL_ENDPOINT } from '$lib/utils/endpoints';
import type { LoginAdminResponse } from '$lib/types/user';

export const loginAdminBackend = async (): Promise<LoginAdminResponse> => {
	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.AUTH.LOGIN_ADMIN }`, {
		method : 'POST',
	});

	if ( !res.ok ) {
		const errorData: { message? : string } = await res.json().catch( () => ({ message : 'Error de autenticación' }) );
		throw new Error( errorData.message || 'No autorizado' );
	}

	return await res.json();
};

export const logoutAdminBackend = async (): Promise<void> => {
	await fetch( `${ clientEnv.PUBLIC_API_BASE }/auth-admin/logout`, {
		method : 'POST',
	});
};
