import { z } from 'zod';

const clientEnvSchema = z.object({
	PUBLIC_API_BASE            : z.string().default( '/api' ),
	PUBLIC_APP_URL             : z.string().url( 'PUBLIC_APP_URL debe ser una URL válida' ).default( 'http://localhost:5174' ),
	PUBLIC_STOREFRONT_URL : z.string().url( 'PUBLIC_STOREFRONT_URL debe ser una URL válida' ).default( 'http://localhost:5173' ),
	IS_DEV                : z.boolean().default( true ),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

const parsedClientEnv = clientEnvSchema.safeParse({
	PUBLIC_API_BASE            : import.meta.env.PUBLIC_API_BASE ?? '/api',
	PUBLIC_APP_URL             : import.meta.env.PUBLIC_APP_URL ?? 'http://localhost:5174',
	PUBLIC_STOREFRONT_URL : import.meta.env.PUBLIC_STOREFRONT_URL ?? 'http://localhost:5173',
	IS_DEV                : Boolean( import.meta.env.DEV ),
});

if ( !parsedClientEnv.success ) {
	console.error( 'Error en variables de entorno cliente (Admin):', parsedClientEnv.error.format() );
	throw new Error( 'Variables de entorno inválidas para el cliente admin.' );
}

export const clientEnv: ClientEnv = parsedClientEnv.data;
