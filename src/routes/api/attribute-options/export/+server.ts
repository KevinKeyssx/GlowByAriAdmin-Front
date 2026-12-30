import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.EXPORT_PDF,
		baseFilename : 'opciones-atributos',
		errorCode    : 'FG-ATTROPT-005',
		errorMessage : 'Error al exportar opciones de atributos desde el servidor central',
		logLabel     : 'Admin Attribute Options Export Error',
	});
};
