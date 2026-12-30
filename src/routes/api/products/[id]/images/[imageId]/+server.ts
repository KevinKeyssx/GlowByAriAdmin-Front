import type { RequestHandler } from './$types';

import { proxyToBackend, sanitizePathParam } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const DELETE: RequestHandler = async ({ params }): Promise<Response> => {
	const id: string      = sanitizePathParam( params.id, 'id' );
	const imageId: string = sanitizePathParam( params.imageId, 'imageId' );

	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.PRODUCTS.POOL_IMAGE_DETAIL( id, imageId ),
		method       : 'DELETE',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};
