import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { serverEnv } from '$lib/config/server-env';
import type { UserRole } from '$lib/types/user';

export const ADMIN_SESSION_COOKIE_NAME: string = 'fg_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS: number = 12 * 60 * 60;

export interface AdminSessionPayload {
	id        : string;
	email     : string;
	name      : string;
	avatarUrl : string | null;
	role      : UserRole;
	isActive  : boolean;
	exp       : number;
}

const isAuthorizedAdminRole = ( role: string ): role is 'ADMIN' | 'SUPER_ADMIN' => {
	const normalized: string = role.toUpperCase();
	return normalized === 'ADMIN' || normalized === 'SUPER_ADMIN';
};

const signPayload = ( encodedPayload: string ): string => {
	return createHmac( 'sha256', serverEnv.BETTER_AUTH_SECRET )
		.update( encodedPayload )
		.digest( 'base64url' );
};

const parseVerifiedPayload = ( token: string ): AdminSessionPayload | null => {
	const parts: string[] = token.split( '.' );
	if ( parts.length !== 2 ) {
		return null;
	}

	const [ encodedPayload, providedSignature ]: string[] = parts;
	if ( !encodedPayload || !providedSignature ) {
		return null;
	}

	const expectedSignature: string = signPayload( encodedPayload );
	const providedBuffer: Buffer    = Buffer.from( providedSignature, 'utf8' );
	const expectedBuffer: Buffer    = Buffer.from( expectedSignature, 'utf8' );

	if ( providedBuffer.length !== expectedBuffer.length ) {
		return null;
	}

	if ( !timingSafeEqual( providedBuffer, expectedBuffer ) ) {
		return null;
	}

	try {
		const decoded: string = Buffer.from( encodedPayload, 'base64url' ).toString( 'utf8' );
		const parsed: unknown = JSON.parse( decoded );

		if ( !parsed || typeof parsed !== 'object' ) {
			return null;
		}

		const candidate = parsed as Partial<AdminSessionPayload>;

		if (
			typeof candidate.id !== 'string'
			|| typeof candidate.email !== 'string'
			|| typeof candidate.name !== 'string'
			|| typeof candidate.role !== 'string'
			|| typeof candidate.isActive !== 'boolean'
			|| typeof candidate.exp !== 'number'
		) {
			return null;
		}

		if ( candidate.exp <= Date.now() ) {
			return null;
		}

		if ( !isAuthorizedAdminRole( candidate.role ) || !candidate.isActive ) {
			return null;
		}

		return {
			id        : candidate.id,
			email     : candidate.email,
			name      : candidate.name,
			avatarUrl : typeof candidate.avatarUrl === 'string' ? candidate.avatarUrl : null,
			role      : candidate.role.toUpperCase() as UserRole,
			isActive  : candidate.isActive,
			exp       : candidate.exp,
		};
	} catch {
		return null;
	}
};

export const setAdminSessionCookie = (
	cookies : Cookies,
	user    : App.AdminSessionUser
): void => {
	const payload: AdminSessionPayload = {
		id        : user.id,
		email     : user.email,
		name      : user.name,
		avatarUrl : user.avatarUrl ?? null,
		role      : user.role.toUpperCase() as UserRole,
		isActive  : user.isActive,
		exp       : Date.now() + ADMIN_SESSION_MAX_AGE_SECONDS * 1000,
	};

	const encodedPayload: string = Buffer.from( JSON.stringify( payload ), 'utf8' ).toString( 'base64url' );
	const signature: string      = signPayload( encodedPayload );
	const token: string          = `${ encodedPayload }.${ signature }`;

	cookies.set( ADMIN_SESSION_COOKIE_NAME, token, {
		path     : '/',
		httpOnly : true,
		sameSite : 'lax',
		secure   : !serverEnv.IS_DEV,
		maxAge   : ADMIN_SESSION_MAX_AGE_SECONDS,
	});
};

export const getAdminSessionFromCookies = (
	cookies : Cookies
): App.AdminSessionUser | null => {
	const rawToken: string | undefined = cookies.get( ADMIN_SESSION_COOKIE_NAME );
	if ( !rawToken ) {
		return null;
	}

	const verified: AdminSessionPayload | null = parseVerifiedPayload( rawToken );
	if ( !verified ) {
		return null;
	}

	return {
		id        : verified.id,
		email     : verified.email,
		name      : verified.name,
		avatarUrl : verified.avatarUrl,
		role      : verified.role,
		isActive  : verified.isActive,
	};
};

export const clearAdminSessionCookie = ( cookies: Cookies ): void => {
	cookies.delete( ADMIN_SESSION_COOKIE_NAME, {
		path     : '/',
		httpOnly : true,
		sameSite : 'lax',
		secure   : !serverEnv.IS_DEV,
	});
};
