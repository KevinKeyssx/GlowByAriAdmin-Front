import type { RequestHandler } from './$types';
import { proxyBinaryExport } from '$lib/server/api-proxy';
import { EXTERNAL_ENDPOINT } from '$lib/utils/endpoints';

export const GET: RequestHandler = async ({ url }): Promise<Response> => {
	return proxyBinaryExport({
		url,
		excelPath    : EXTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.EXPORT_EXCEL,
		pdfPath      : EXTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.EXPORT_PDF,
		baseFilename : 'atributos',
		errorCode    : 'FG-ATTR-005',
		errorMessage : 'Error al exportar atributos desde el servidor central',
		logLabel     : 'Admin Attributes Export Error',
	});
};
