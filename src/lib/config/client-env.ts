import { z } from 'zod';
import { env } from '$env/dynamic/public';

const clientEnvSchema = z.object({
	PUBLIC_API_BASE       : z.string().default( '/api' ),
	PUBLIC_APP_URL        : z.string().url( 'PUBLIC_APP_URL es obligatoria y debe ser una URL válida' ),
	PUBLIC_STOREFRONT_URL : z.string().url( 'PUBLIC_STOREFRONT_URL es obligatoria y debe ser una URL válida' ),
	IS_DEV                : z.boolean().default( true ),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

const parsedClientEnv = clientEnvSchema.safeParse({
	PUBLIC_API_BASE       : env.PUBLIC_API_BASE ?? '/api',
	PUBLIC_APP_URL        : env.PUBLIC_APP_URL,
	PUBLIC_STOREFRONT_URL : env.PUBLIC_STOREFRONT_URL,
	IS_DEV                : Boolean( import.meta.env.DEV ),
});

if ( !parsedClientEnv.success ) {
	console.error( 'Error en variables de entorno cliente (Admin):', parsedClientEnv.error.format() );
	throw new Error( 'Variables de entorno inválidas para el cliente admin.' );
}

export const clientEnv: ClientEnv = parsedClientEnv.data;
