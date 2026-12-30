import { clientEnv } from '$lib/config/client-env';
import { INTERNAL_ENDPOINT } from '$lib/utils/endpoints';
import { formatAppError, type AppErrorPayload } from '$lib/utils/error-catalog';
import type {
	User,
	UserFilterState,
	CreateUserDto,
	UpdateUserDto,
} from '$lib/types/user';

export interface GetUsersParams {
	query?  : string;
	status? : 'ALL' | 'ACTIVE' | 'INACTIVE';
	role?   : 'ALL' | 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';
}

export const getUsers = async ( params?: GetUsersParams ): Promise<User[]> => {
	const searchParams: URLSearchParams = new URLSearchParams();

	if ( params?.query && params.query.trim().length > 0 ) {
		searchParams.set( 'query', params.query.trim() );
	}

	if ( params?.status ) {
		searchParams.set( 'status', params.status );
	}

	if ( params?.role ) {
		searchParams.set( 'role', params.role );
	}

	const queryString: string = searchParams.toString().length > 0
		? `?${ searchParams.toString() }`
		: '';

	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.USERS.LIST }${ queryString }` );

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-USR-001', message: '', statusCode: 500 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const createUser = async ( dto: CreateUserDto, _requesterId?: string ): Promise<User> => {
	const headers: Record<string, string> = {
		'Content-Type' : 'application/json',
	};

	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.USERS.CREATE }`, {
		method : 'POST',
		headers,
		body   : JSON.stringify( dto ),
	});

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-USR-002', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const updateUser = async (
	id           : string,
	dto          : UpdateUserDto,
	_requesterId : string | undefined
): Promise<User> => {
	const headers: Record<string, string> = {
		'Content-Type' : 'application/json',
	};

	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.USERS.UPDATE( id ) }`, {
		method : 'PATCH',
		headers,
		body   : JSON.stringify( dto ),
	});

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-USR-003', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const deleteUser = async ( id: string, _requesterId?: string ): Promise<void> => {
	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.USERS.DELETE( id ) }`, {
		method : 'DELETE',
	});

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-USR-004', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}
};
