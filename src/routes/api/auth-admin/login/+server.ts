import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

import { serverEnv } from '$lib/config/server-env';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';
import { sanitizeBackendError, type AppErrorPayload } from '$lib/utils/error-catalog';
import {
	clearAdminSessionCookie,
	setAdminSessionCookie,
} from '$lib/server/admin-session';
import type { LoginAdminResponse } from '$lib/types/user';

export const POST: RequestHandler = async ({ locals, cookies }): Promise<Response> => {
	if ( !locals.authSession || !locals.authEmail ) {
		clearAdminSessionCookie( cookies );
		const payload: AppErrorPayload = {
			code       : 'FG-AUTH-002',
			message    : 'Debes iniciar sesión con Google primero.',
			statusCode : 401,
		};
		return json( payload, { status : 401 });
	}

	const targetUrl: string = `${ serverEnv.BACKEND_API_URL }/${ EXTERNAL_ENDPOINT.AUTH.LOGIN_ADMIN }`;

	try {
		const res: Response = await fetch( targetUrl, {
			method  : 'POST',
			headers : {
				'Content-Type' : 'application/json',
				'x-secret'     : serverEnv.X_SECRET,
			},
			body : JSON.stringify({ email : locals.authEmail }),
		});

		const data: unknown = await res.json().catch( () => ({}) );

		if ( !res.ok ) {
			clearAdminSessionCookie( cookies );
			console.error( `[Admin Login Error ${ res.status }] from ${ targetUrl }:`, data );
			const sanitized: AppErrorPayload = sanitizeBackendError(
				res.status,
				EXTERNAL_ENDPOINT.AUTH.LOGIN_ADMIN,
				data
			);
			return json( sanitized, { status : res.status });
		}

		const result = data as Partial<LoginAdminResponse>;
		const role: string = result.user?.role?.toUpperCase() ?? '';
		const isAllowedRole: boolean = role === 'ADMIN' || role === 'SUPER_ADMIN';
		const isActive: boolean      = result.user?.isActive !== false;

		if ( !result.authorized || !result.user || !isAllowedRole || !isActive ) {
			clearAdminSessionCookie( cookies );
			const forbiddenPayload: AppErrorPayload = {
				code       : 'FG-AUTH-001',
				message    : 'Credenciales no autorizadas para este panel administrativo.',
				statusCode : 403,
			};
			return json( forbiddenPayload, { status : 403 });
		}

		setAdminSessionCookie( cookies, {
			id        : result.user.id,
			email     : result.user.email,
			name      : result.user.name,
			avatarUrl : result.user.avatarUrl ?? null,
			role      : result.user.role,
			isActive  : result.user.isActive,
		});

		return json( result, { status : 200 });
	} catch ( error: unknown ) {
		clearAdminSessionCookie( cookies );
		console.error( `[Admin Login Network Error] No se pudo conectar con ${ targetUrl }:`, error );
		const errorPayload: AppErrorPayload = {
			code       : 'FG-NET-001',
			message    : 'Error de comunicación con el servicio central. Intenta más tarde.',
			statusCode : 503,
		};
		return json( errorPayload, { status : 503 });
	}
};
