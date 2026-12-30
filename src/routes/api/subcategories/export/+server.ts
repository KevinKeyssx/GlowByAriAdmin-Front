import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.SUBCATEGORIES.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.SUBCATEGORIES.EXPORT_PDF,
		baseFilename : 'subcategorias',
		errorCode    : 'FG-SUBCAT-005',
		errorMessage : 'Error al exportar subcategorías desde el servidor central',
		logLabel     : 'Admin Subcategories Export Error',
	});
};
