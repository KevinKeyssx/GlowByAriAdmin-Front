import { error, json } from '@sveltejs/kit';
import { serverEnv } from '$lib/config/server-env';
import {
	sanitizeBackendError,
	type AppErrorCode,
	type AppErrorPayload,
} from '$lib/utils/error-catalog';

export interface ProxyOptions {
	endpoint      : string;
	method?       : 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	body?         : unknown;
	searchParams  : URLSearchParams;
	sendSecret?   : boolean;
	extraHeaders? : Record<string, string>;
}

export interface ProxyBinaryExportOptions {
	url          : URL;
	excelPath    : string;
	pdfPath      : string;
	baseFilename : string;
	errorCode    : AppErrorCode | string;
	errorMessage : string;
	logLabel     : string;
}

const CONTROL_CHAR_REGEX: RegExp = /[\x00-\x1f\x7f]/;
const DEFAULT_MAX_IMAGE_FILES: number = 10;
const DEFAULT_MAX_IMAGE_BYTES: number = 10 * 1024 * 1024;

export const sanitizePathParam = ( value: string, paramName: string = 'id' ): string => {
	const trimmed: string = value.trim();

	if (
		!trimmed
		|| trimmed.includes( '..' )
		|| trimmed.includes( '/' )
		|| trimmed.includes( '\\' )
		|| CONTROL_CHAR_REGEX.test( trimmed )
	) {
		throw error( 400, `Parámetro "${ paramName }" inválido.` );
	}

	return encodeURIComponent( trimmed );
};

export const validateImageFormData = (
	formData : FormData,
	maxFiles : number = DEFAULT_MAX_IMAGE_FILES,
	maxBytes : number = DEFAULT_MAX_IMAGE_BYTES
): void => {
	let fileCount: number = 0;

	for ( const [ , value ] of formData.entries() ) {
		if ( typeof File !== 'undefined' && value instanceof File ) {
			fileCount += 1;

			if ( fileCount > maxFiles ) {
				throw error( 400, `Máximo ${ maxFiles } archivos permitidos por solicitud.` );
			}

			if ( !value.type.startsWith( 'image/' ) ) {
				throw error( 400, `El archivo "${ value.name }" no es una imagen válida.` );
			}

			if ( value.size > maxBytes ) {
				throw error( 400, `El archivo "${ value.name }" supera el tamaño máximo permitido.` );
			}
		}
	}
};

export const proxyToBackend = async ({
	endpoint,
	method = 'GET',
	body,
	searchParams,
	sendSecret = true,
	extraHeaders = {},
}: ProxyOptions ): Promise<Response> => {
	const queryString: string = searchParams && searchParams.toString().length > 0
		? `?${ searchParams.toString() }`
		: '';
	const targetUrl: string = `${ serverEnv.BACKEND_API_URL }/${ endpoint }${ queryString }`;

	try {
		const isFormData: boolean = typeof FormData !== 'undefined' && body instanceof FormData;

		const headers: Record<string, string> = {
			...extraHeaders,
		};

		if ( !isFormData && body !== undefined ) {
			headers[ 'Content-Type' ] = 'application/json';
		}

		if ( sendSecret ) {
			headers[ 'x-secret' ] = serverEnv.X_SECRET;
		}

		const requestBody: BodyInit | undefined = isFormData
			? ( body as FormData )
			: ( body !== undefined ? JSON.stringify( body ) : undefined );

		const res: Response = await fetch( targetUrl, {
			method,
			headers,
			body : requestBody,
		});

		const data: unknown = await res.json().catch( () => ({}) );

		if ( !res.ok ) {
			console.error( `[Backend Proxy Error ${ res.status }] from ${ targetUrl }:`, data );
			const sanitized: AppErrorPayload = sanitizeBackendError( res.status, endpoint, data );
			return json( sanitized, { status : res.status });
		}

		return json( data, { status : res.status });
	} catch ( err: unknown ) {
		console.error( `[Admin BFF Proxy Network Error] No se pudo conectar con ${ targetUrl }:`, err );
		const errorPayload: AppErrorPayload = {
			code       : 'FG-NET-001',
			message    : 'Error de comunicación con el servicio central. Intenta más tarde.',
			statusCode : 503,
		};
		return json( errorPayload, {
			status : 503,
		});
	}
};

export const proxyBinaryExport = async ({
	url,
	excelPath,
	pdfPath,
	baseFilename,
	errorCode,
	errorMessage,
	logLabel,
}: ProxyBinaryExportOptions ): Promise<Response> => {
	const format: string   = url.searchParams.get( 'format' ) || 'excel';
	const endpoint: string = format === 'pdf' ? pdfPath : excelPath;

	const forwardParams: URLSearchParams = new URLSearchParams( url.searchParams );
	forwardParams.delete( 'format' );

	const queryString: string = forwardParams.toString().length > 0
		? `?${ forwardParams.toString() }`
		: '';
	const targetUrl: string = `${ serverEnv.BACKEND_API_URL }/${ endpoint }${ queryString }`;

	try {
		const res: Response = await fetch( targetUrl, {
			method  : 'GET',
			headers : {
				'x-secret' : serverEnv.X_SECRET,
			},
		});

		if ( !res.ok ) {
			return json(
				{
					code       : errorCode,
					message    : errorMessage,
					statusCode : res.status,
				},
				{ status : res.status }
			);
		}

		const blob: Blob          = await res.blob();
		const filename: string    = format === 'pdf' ? `${ baseFilename }.pdf` : `${ baseFilename }.xlsx`;
		const contentType: string = format === 'pdf'
			? 'application/pdf'
			: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

		return new Response( blob, {
			status  : 200,
			headers : {
				'Content-Type'        : contentType,
				'Content-Disposition' : `attachment; filename="${ filename }"`,
			},
		});
	} catch ( err: unknown ) {
		console.error( `[${ logLabel }] Fallo al exportar desde ${ targetUrl }:`, err );
		return json(
			{
				code       : 'FG-NET-001',
				message    : 'Error de red al conectar con el servidor',
				statusCode : 503,
			},
			{ status : 503 }
		);
	}
};
