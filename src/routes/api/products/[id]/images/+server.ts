import type { RequestHandler } from './$types';

import {
	proxyToBackend,
	sanitizePathParam,
	validateImageFormData,
} from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ params }): Promise<Response> => {
	const id: string = sanitizePathParam( params.id, 'id' );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.PRODUCTS.POOL_IMAGES( id ),
		method       : 'GET',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};

export const POST: RequestHandler = async ({ params, request }): Promise<Response> => {
	const id: string         = sanitizePathParam( params.id, 'id' );
	const formData: FormData = await request.formData();
	validateImageFormData( formData );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.PRODUCTS.POOL_IMAGES( id ),
		method       : 'POST',
		body         : formData,
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};
