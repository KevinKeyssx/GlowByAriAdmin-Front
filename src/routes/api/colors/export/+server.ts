import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.COLORS.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.COLORS.EXPORT_PDF,
		baseFilename : 'colores',
		errorCode    : 'FG-CLR-001',
		errorMessage : 'Error al exportar colores desde el servidor central',
		logLabel     : 'Admin Colors Export Error',
	});
};
