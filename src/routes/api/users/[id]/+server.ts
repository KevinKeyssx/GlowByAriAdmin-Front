import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { proxyToBackend, sanitizePathParam } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ params }): Promise<Response> => {
	const id: string = sanitizePathParam( params.id, 'id' );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.AUTH.USER_DETAIL( id ),
		method       : 'GET',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};

export const PATCH: RequestHandler = async ({ params, request, locals }): Promise<Response> => {
	if ( !locals.adminUser ) {
		return json(
			{
				code       : 'FG-AUTH-001',
				message    : 'No autorizado.',
				statusCode : 403,
			},
			{ status : 403 }
		);
	}

	const id: string    = sanitizePathParam( params.id, 'id' );
	const body: unknown = await request.json().catch( () => ({}) );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.AUTH.USER_UPDATE( id ),
		method       : 'PATCH',
		body,
		searchParams : new URLSearchParams(),
		sendSecret   : true,
		extraHeaders : {
			'x-requester-id' : locals.adminUser.id,
		},
	});
};

export const DELETE: RequestHandler = async ({ params, locals }): Promise<Response> => {
	if ( !locals.adminUser ) {
		return json(
			{
				code       : 'FG-AUTH-001',
				message    : 'No autorizado.',
				statusCode : 403,
			},
			{ status : 403 }
		);
	}

	const id: string = sanitizePathParam( params.id, 'id' );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.AUTH.USER_DELETE( id ),
		method       : 'DELETE',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
		extraHeaders : {
			'x-requester-id' : locals.adminUser.id,
		},
	});
};
