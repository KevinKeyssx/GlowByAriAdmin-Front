import { clientEnv } from '$lib/config/client-env';
import { INTERNAL_ENDPOINT } from '$lib/utils/endpoints';
import { formatAppError, type AppErrorPayload } from '$lib/utils/error-catalog';
import type { DashboardSummaryResponse } from '$lib/utils/dashboard-metrics';

export const getDashboardSummary = async (): Promise<DashboardSummaryResponse> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.DASHBOARD.SUMMARY }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-SRV-500',
			message    : 'No se pudo cargar el resumen del dashboard.',
			statusCode : 500,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json() as DashboardSummaryResponse;
};
