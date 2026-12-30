import type { RequestHandler } from './$types';
import { proxyToBackend } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async (): Promise<Response> => {
	return proxyToBackend({
		endpoint     : EXTERNAL_ENDPOINT.DASHBOARD.SUMMARY,
		method       : 'GET',
		searchParams : new URLSearchParams(),
		sendSecret   : true,
	});
};
