import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.SIZES.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.SIZES.EXPORT_PDF,
		baseFilename : 'tallas',
		errorCode    : 'FG-SIZ-001',
		errorMessage : 'Error al exportar tallas desde el servidor central',
		logLabel     : 'Admin Sizes Export Error',
	});
};
