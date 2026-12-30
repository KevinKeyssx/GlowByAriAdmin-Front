import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.CATEGORIES.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.CATEGORIES.EXPORT_PDF,
		baseFilename : 'categorias',
		errorCode    : 'FG-CAT-005',
		errorMessage : 'Error al exportar categorías desde el servidor central',
		logLabel     : 'Admin Categories Export Error',
	});
};
