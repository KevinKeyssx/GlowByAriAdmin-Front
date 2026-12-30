import { clientEnv } from '$lib/config/client-env';
import { INTERNAL_ENDPOINT } from '$lib/utils/endpoints';
import { formatAppError, type AppErrorPayload } from '$lib/utils/error-catalog';
import type {
	AttributeDefinition,
	AttributeOption,
	CreateAttributeDefinitionPayload,
	UpdateAttributeDefinitionPayload,
	FilterAttributeDefinitionsParams,
	CreateAttributeOptionPayload,
	UpdateAttributeOptionPayload,
	FilterAttributeOptionsParams,
} from '$lib/types/attribute';

export const getAttributeDefinitions = async (
	params?: FilterAttributeDefinitionsParams
): Promise<AttributeDefinition[]> => {
	const searchParams: URLSearchParams = new URLSearchParams();

	if ( params?.query && params.query.trim().length > 0 ) {
		searchParams.set( 'query', params.query.trim() );
	}

	if ( params?.status ) {
		searchParams.set( 'status', params.status );
	}

	if ( params?.isFilterable && params.isFilterable !== 'ALL' ) {
		searchParams.set( 'isFilterable', params.isFilterable );
	}

	if ( params?.sort ) {
		searchParams.set( 'sort', params.sort );
	}

	const queryString: string = searchParams.toString().length > 0
		? `?${ searchParams.toString() }`
		: '';

	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.LIST }${ queryString }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTR-001',
			message    : '',
			statusCode : 500,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const getAttributeDefinitionById = async (
	idOrSlug: string
): Promise<AttributeDefinition> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.DETAIL( idOrSlug ) }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTR-001',
			message    : '',
			statusCode : 404,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const createAttributeDefinition = async (
	payload: CreateAttributeDefinitionPayload
): Promise<AttributeDefinition> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.CREATE }`,
		{
			method  : 'POST',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( payload ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTR-002',
			message    : '',
			statusCode : 400,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const updateAttributeDefinition = async (
	id: string,
	payload: UpdateAttributeDefinitionPayload
): Promise<AttributeDefinition> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.UPDATE( id ) }`,
		{
			method  : 'PATCH',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( payload ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTR-003',
			message    : '',
			statusCode : 400,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const deleteAttributeDefinition = async (
	id           : string,
	_requesterId?: string
): Promise<void> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.DELETE( id ) }`,
		{
			method : 'DELETE',
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTR-004',
			message    : '',
			statusCode : 400,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}
};

export const getAttributeOptions = async (
	params?: FilterAttributeOptionsParams
): Promise<AttributeOption[]> => {
	const searchParams: URLSearchParams = new URLSearchParams();

	if ( params?.query && params.query.trim().length > 0 ) {
		searchParams.set( 'query', params.query.trim() );
	}

	if ( params?.attributeId && params.attributeId !== 'ALL' ) {
		searchParams.set( 'attributeId', params.attributeId );
	}

	if ( params?.status ) {
		searchParams.set( 'status', params.status );
	}

	if ( params?.sort ) {
		searchParams.set( 'sort', params.sort );
	}

	const queryString: string = searchParams.toString().length > 0
		? `?${ searchParams.toString() }`
		: '';

	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.LIST }${ queryString }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTROPT-001',
			message    : '',
			statusCode : 500,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const getAttributeOptionById = async (
	id: string
): Promise<AttributeOption> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.DETAIL( id ) }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTROPT-001',
			message    : '',
			statusCode : 404,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const createAttributeOption = async (
	payload: CreateAttributeOptionPayload
): Promise<AttributeOption> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.CREATE }`,
		{
			method  : 'POST',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( payload ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTROPT-002',
			message    : '',
			statusCode : 400,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const updateAttributeOption = async (
	id: string,
	payload: UpdateAttributeOptionPayload
): Promise<AttributeOption> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.UPDATE( id ) }`,
		{
			method  : 'PATCH',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( payload ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTROPT-003',
			message    : '',
			statusCode : 400,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const deleteAttributeOption = async ( id: string ): Promise<void> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.DELETE( id ) }`,
		{
			method : 'DELETE',
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTROPT-004',
			message    : '',
			statusCode : 400,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}
};

export const exportAttributeDefinitions = async (
	format: 'excel' | 'pdf',
	params?: FilterAttributeDefinitionsParams
): Promise<Blob> => {
	const searchParams: URLSearchParams = new URLSearchParams();
	searchParams.set( 'format', format );

	if ( params?.query && params.query.trim().length > 0 ) {
		searchParams.set( 'query', params.query.trim() );
	}

	if ( params?.status ) {
		searchParams.set( 'status', params.status );
	}

	if ( params?.isFilterable && params.isFilterable !== 'ALL' ) {
		searchParams.set( 'isFilterable', params.isFilterable );
	}

	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_DEFINITIONS.LIST }/export?${ searchParams.toString() }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTR-005',
			message    : '',
			statusCode : 500,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.blob();
};

export const exportAttributeOptions = async (
	format: 'excel' | 'pdf',
	params?: FilterAttributeOptionsParams
): Promise<Blob> => {
	const searchParams: URLSearchParams = new URLSearchParams();
	searchParams.set( 'format', format );

	if ( params?.query && params.query.trim().length > 0 ) {
		searchParams.set( 'query', params.query.trim() );
	}

	if ( params?.attributeId && params.attributeId !== 'ALL' ) {
		searchParams.set( 'attributeId', params.attributeId );
	}

	if ( params?.status ) {
		searchParams.set( 'status', params.status );
	}

	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.ATTRIBUTE_OPTIONS.LIST }/export?${ searchParams.toString() }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({
			code       : 'FG-ATTROPT-005',
			message    : '',
			statusCode : 500,
		}) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.blob();
};
