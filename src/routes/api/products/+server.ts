import type { RequestHandler } from './$types';

import { proxyToBackend, validateImageFormData } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.PRODUCTS.LIST,
		method       : 'GET',
		searchParams : url.searchParams,
		sendSecret   : true,
	});
};

export const POST: RequestHandler = async ({ request }): Promise<Response> => {
	const contentType: string = request.headers.get( 'content-type' ) || '';
	let body: FormData | unknown;

	if ( contentType.includes( 'multipart/form-data' ) ) {
		const formData: FormData = await request.formData();
		validateImageFormData( formData );
		body = formData;
	} else {
		body = await request.json().catch( () => ({}) );
	}

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.PRODUCTS.CREATE,
		method       : 'POST',
		body,
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};
