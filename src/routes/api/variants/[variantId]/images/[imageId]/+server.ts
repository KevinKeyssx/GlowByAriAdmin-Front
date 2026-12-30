import type { RequestHandler } from './$types';

import { proxyToBackend, sanitizePathParam } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const PATCH: RequestHandler = async ({ params, request }): Promise<Response> => {
	const variantId: string = sanitizePathParam( params.variantId, 'variantId' );
	const imageId: string   = sanitizePathParam( params.imageId, 'imageId' );
	const body: unknown     = await request.json().catch( () => ({}) );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.VARIANTS.IMAGE_DETAIL( variantId, imageId ),
		method       : 'PATCH',
		body,
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};

export const DELETE: RequestHandler = async ({ params }): Promise<Response> => {
	const variantId: string = sanitizePathParam( params.variantId, 'variantId' );
	const imageId: string   = sanitizePathParam( params.imageId, 'imageId' );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.VARIANTS.IMAGE_DETAIL( variantId, imageId ),
		method       : 'DELETE',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};
