import type { RequestHandler } from './$types';

import {
	proxyToBackend,
	sanitizePathParam,
	validateImageFormData,
} from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const POST: RequestHandler = async ({ params, request }): Promise<Response> => {
	const variantId: string   = sanitizePathParam( params.variantId, 'variantId' );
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
		endpoint     : EXTERNAL_ENDPOINT.VARIANTS.IMAGES( variantId ),
		method       : 'POST',
		body,
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};
