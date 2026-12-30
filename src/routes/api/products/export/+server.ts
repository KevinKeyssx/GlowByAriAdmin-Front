import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.PRODUCTS.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.PRODUCTS.EXPORT_PDF,
		baseFilename : 'productos-catalogo',
		errorCode    : 'FG-PROD-005',
		errorMessage : 'Error al exportar archivo desde el servidor central',
		logLabel     : 'Admin Export BFF Error',
	});
};
