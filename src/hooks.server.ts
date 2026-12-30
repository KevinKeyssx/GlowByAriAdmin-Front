import { json, type RequestEvent } from '@sveltejs/kit';
import { building } from '$app/env';
import { svelteKitHandler } from 'better-auth/svelte-kit';

import { auth } from '$lib/server/auth';
import {
	clearAdminSessionCookie,
	getAdminSessionFromCookies,
} from '$lib/server/admin-session';
import type { AppErrorPayload } from '$lib/utils/error-catalog';

export interface HandleInput {
	event   : RequestEvent;
	resolve : ( event: RequestEvent ) => Promise<Response>;
}

const CSP_DIRECTIVES: readonly string[] = [
	"default-src 'self'",
	"script-src 'self' 'unsafe-inline'",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data: blob: https://res.cloudinary.com https://lh3.googleusercontent.com https://images.unsplash.com",
	"font-src 'self' data:",
	"connect-src 'self' https://accounts.google.com",
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self' https://accounts.google.com",
	"frame-ancestors 'none'",
];

const CONTENT_SECURITY_POLICY: string = CSP_DIRECTIVES.join( '; ' );

const SECURITY_HEADERS: Record<string, string> = {
	'X-Content-Type-Options'  : 'nosniff',
	'X-Frame-Options'         : 'DENY',
	'Referrer-Policy'         : 'strict-origin-when-cross-origin',
	'Permissions-Policy'      : 'camera=(), microphone=(), geolocation=()',
	'Content-Security-Policy' : CONTENT_SECURITY_POLICY,
};

const applySecurityHeaders = ( response: Response, isHttps: boolean ): Response => {
	const applyTo = ( headers: Headers ): void => {
		for ( const [ key, value ] of Object.entries( SECURITY_HEADERS ) ) {
			if ( !headers.has( key ) ) {
				headers.set( key, value );
			}
		}
		if ( isHttps && !headers.has( 'Strict-Transport-Security' ) ) {
			headers.set( 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains' );
		}
	};

	try {
		applyTo( response.headers );
		return response;
	} catch {
		const headers: Headers = new Headers( response.headers );
		applyTo( headers );
		return new Response( response.body, {
			status     : response.status,
			statusText : response.statusText,
			headers,
		});
	}
};

const isPublicApiRoute = ( pathname: string ): boolean => {
	return (
		pathname.startsWith( '/api/auth/' )
		|| pathname === '/api/auth-admin/login'
		|| pathname === '/api/auth-admin/logout'
	);
};

export const handle = async ({ event, resolve }: HandleInput ): Promise<Response> => {
	const session = await auth.api.getSession({
		headers : event.request.headers,
	});

	if ( session?.user?.email ) {
		event.locals.authSession = session.session;
		event.locals.authEmail   = session.user.email;

		const adminCookie: App.AdminSessionUser | null = getAdminSessionFromCookies( event.cookies );
		if (
			adminCookie
			&& adminCookie.email.toLowerCase() === session.user.email.toLowerCase()
		) {
			event.locals.adminUser = adminCookie;
		} else {
			if ( adminCookie ) {
				clearAdminSessionCookie( event.cookies );
			}
			event.locals.adminUser = null;
		}
	} else {
		event.locals.authSession = null;
		event.locals.authEmail   = null;
		event.locals.adminUser   = null;
	}

	const isHttps: boolean = event.url.protocol === 'https:';
	const pathname: string = event.url.pathname;
	if ( pathname.startsWith( '/api/' ) && !isPublicApiRoute( pathname ) ) {
		if ( !event.locals.authSession ) {
			const payload: AppErrorPayload = {
				code       : 'FG-AUTH-002',
				message    : 'No autenticado.',
				statusCode : 401,
			};
			return applySecurityHeaders( json( payload, { status : 401 }), isHttps );
		}

		if ( !event.locals.adminUser ) {
			const payload: AppErrorPayload = {
				code       : 'FG-AUTH-001',
				message    : 'No autorizado.',
				statusCode : 403,
			};
			return applySecurityHeaders( json( payload, { status : 403 }), isHttps );
		}
	}

	const response: Response = await svelteKitHandler({
		event,
		resolve,
		auth,
		building,
	});

	return applySecurityHeaders( response, isHttps );
};
