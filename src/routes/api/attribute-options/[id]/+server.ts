import type { RequestHandler } from './$types';
import { proxyToBackend, sanitizePathParam } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ params }): Promise<Response> => {
	const id: string = sanitizePathParam( params.id, 'id' );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.DETAIL( id ),
		method       : 'GET',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};

export const PATCH: RequestHandler = async ({ params, request }): Promise<Response> => {
	const id: string    = sanitizePathParam( params.id, 'id' );
	const body: unknown = await request.json().catch( () => ({}) );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.UPDATE( id ),
		method       : 'PATCH',
		body,
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};

export const DELETE: RequestHandler = async ({ params }): Promise<Response> => {
	const id: string = sanitizePathParam( params.id, 'id' );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.DELETE( id ),
		method       : 'DELETE',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};
