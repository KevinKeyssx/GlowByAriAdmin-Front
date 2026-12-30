import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { proxyToBackend } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.AUTH.USERS,
		method       : 'GET',
		searchParams : url.searchParams,
		sendSecret   : true,
	});
};

export const POST: RequestHandler = async ({ request, locals }): Promise<Response> => {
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

	const body: unknown = await request.json().catch( () => ({}) );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.AUTH.USERS,
		method       : 'POST',
		body,
		searchParams : new URLSearchParams(),
		sendSecret   : true,
		extraHeaders : {
			'x-requester-id' : locals.adminUser.id,
		},
	});
};
