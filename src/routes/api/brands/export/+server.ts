import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.BRANDS.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.BRANDS.EXPORT_PDF,
		baseFilename : 'marcas',
		errorCode    : 'FG-BRD-005',
		errorMessage : 'Error al exportar marcas desde el servidor central',
		logLabel     : 'Admin Brands Export Error',
	});
};
