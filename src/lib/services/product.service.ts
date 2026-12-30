import { clientEnv } from '$lib/config/client-env';
import { INTERNAL_ENDPOINT } from '$lib/utils/endpoints';
import { formatAppError, type AppErrorPayload } from '$lib/utils/error-catalog';
import type {
	PaginatedProductsResponse,
	ProductWithRelations,
	ProductImagePoolItem,
	ProductVariantWithImages,
	VariantImagesPayload,
	RemoveProductImageResult,
	DeleteVariantResult,
	DeleteAllVariantsResult,
	Gender,
} from '$lib/types/product';
import type { ColorFamily } from '$lib/types/color';

export interface GetProductsParams {
	page?            : number;
	pageSize?        : number;
	query?           : string;
	status?          : 'ALL' | 'ACTIVE' | 'INACTIVE';
	genders?         : Gender[];
	categorySlug?    : string;
	subcategorySlug? : string;
	brandSlugs?      : string[];
	colorFamilies?   : ColorFamily[];
	attributes?      : Record<string, string[]>;
	priceMin?        : number;
	priceMax?        : number;
	onlyOnSale?      : boolean;
	onlyInStock?     : boolean;
	sort?            : string;
}

export interface CreateProductImageMeta {
	tempId   : string;
	altText? : string;
}

export interface CreateVariantImageFile {
	tempId    : string;
	position  : number;
	isPrimary : boolean;
}

export interface CreateProductVariantPayload {
	sku            : string;
	sizeId         : string;
	colorId        : string;
	stock          : number;
	price?         : number;
	discountPrice? : number;
	images?        : CreateVariantImageFile[];
}

export interface CreateProductDto {
	name                : string;
	description         : string;
	gender              : Gender;
	basePrice           : number;
	discountPrice?      : number;
	minEffectivePrice   : number;
	subcategoryId       : string;
	brandId             : string;
	searchKeywords      : string[];
	isFeatured?         : boolean;
	isActive?           : boolean;
	images?             : CreateProductImageMeta[];
	variants?           : CreateProductVariantPayload[];
	attributeOptionIds? : string[];
}

export interface CreateProductFormPayload {
	dto   : CreateProductDto;
	files : File[];
}

export interface UpdateVariantImageItemPayload {
	imageId   : string;
	position  : number;
	isPrimary : boolean;
}

export interface UpdateProductVariantPayload {
	id?            : string;
	sku            : string;
	sizeId         : string;
	colorId        : string;
	stock          : number;
	price?         : number | null;
	discountPrice? : number | null;
	images?        : UpdateVariantImageItemPayload[];
}

export interface UpdateProductDto {
	name?               : string;
	description?        : string;
	gender?             : Gender;
	basePrice?          : number;
	discountPrice?      : number | null;
	minEffectivePrice?  : number;
	subcategoryId?      : string;
	brandId?            : string;
	searchKeywords?     : string[];
	isFeatured?         : boolean;
	isActive?           : boolean;
	attributeOptionIds? : string[];
	variants?           : UpdateProductVariantPayload[];
}

export interface CreateExistingVariantImagePayload {
	imageId    : string;
	position?  : number;
	isPrimary? : boolean;
}

export interface CreateExistingVariantPayload {
	productId      : string;
	sku            : string;
	sizeId         : string;
	colorId        : string;
	stock          : number;
	price?         : number | null;
	discountPrice? : number | null;
	images?        : CreateExistingVariantImagePayload[];
}

export interface UpdateExistingVariantPayload {
	sku?           : string;
	sizeId?        : string;
	colorId?       : string;
	stock?         : number;
	price?         : number | null;
	discountPrice? : number | null;
}

export interface AddVariantImagePayload {
	imageId    : string;
	position?  : number;
	isPrimary? : boolean;
}

export interface UpdateVariantImagePayload {
	position?  : number;
	isPrimary? : boolean;
}

export const getProducts = async ( params?: GetProductsParams ): Promise<PaginatedProductsResponse> => {
	const searchParams: URLSearchParams = new URLSearchParams();

	if ( params?.page ) {
		searchParams.set( 'page', String( params.page ) );
	}

	if ( params?.pageSize ) {
		searchParams.set( 'pageSize', String( params.pageSize ) );
	}

	if ( params?.query && params.query.trim().length > 0 ) {
		searchParams.set( 'query', params.query.trim() );
	}

	if ( params?.status ) {
		searchParams.set( 'status', params.status );
	}

	if ( params?.genders && params.genders.length > 0 ) {
		searchParams.set( 'genders', params.genders.join( ',' ) );
	}

	if ( params?.brandSlugs && params.brandSlugs.length > 0 ) {
		searchParams.set( 'brandSlugs', params.brandSlugs.join( ',' ) );
	}

	if ( params?.colorFamilies && params.colorFamilies.length > 0 ) {
		searchParams.set( 'colorFamilies', params.colorFamilies.join( ',' ) );
	}

	if ( params?.attributes && Object.keys( params.attributes ).length > 0 ) {
		searchParams.set( 'attributes', JSON.stringify( params.attributes ) );
	}

	if ( params?.categorySlug ) {
		searchParams.set( 'categorySlug', params.categorySlug );
	}

	if ( params?.subcategorySlug ) {
		searchParams.set( 'subcategorySlug', params.subcategorySlug );
	}

	if ( params?.priceMin !== undefined && params.priceMin !== null ) {
		searchParams.set( 'priceMin', String( params.priceMin ) );
	}

	if ( params?.priceMax !== undefined && params.priceMax !== null ) {
		searchParams.set( 'priceMax', String( params.priceMax ) );
	}

	if ( params?.onlyOnSale ) {
		searchParams.set( 'onlyOnSale', 'true' );
	}

	if ( params?.onlyInStock ) {
		searchParams.set( 'onlyInStock', 'true' );
	}

	if ( params?.sort ) {
		searchParams.set( 'sort', params.sort );
	}

	const queryString: string = searchParams.toString().length > 0
		? `?${ searchParams.toString() }`
		: '';

	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.LIST }${ queryString }` );

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-001', message: '', statusCode: 500 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const getProductById = async (
	idOrSlug     : string,
	includePool? : boolean
): Promise<ProductWithRelations> => {
	const searchParams: URLSearchParams = new URLSearchParams();
	if ( includePool ) {
		searchParams.set( 'includePool', 'true' );
	}

	const queryString: string = searchParams.toString().length > 0
		? `?${ searchParams.toString() }`
		: '';

	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.DETAIL( idOrSlug ) }${ queryString }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-001', message: '', statusCode: 404 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const createProduct = async ({ dto, files }: CreateProductFormPayload ): Promise<ProductWithRelations> => {
	const formData: FormData = new FormData();

	for ( const file of files ) {
		formData.append( 'files', file );
	}

	formData.append( 'data', JSON.stringify( dto ) );

	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.CREATE }`, {
		method : 'POST',
		body   : formData,
	});

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-002', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const updateProduct = async ( id: string, dto: UpdateProductDto ): Promise<ProductWithRelations> => {
	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.UPDATE( id ) }`, {
		method  : 'PATCH',
		headers : {
			'Content-Type' : 'application/json',
		},
		body : JSON.stringify( dto ),
	});

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-003', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const deleteProduct = async ( id: string ): Promise<void> => {
	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.DELETE( id ) }`, {
		method : 'DELETE',
	});

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-004', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}
};

export const getProductPoolImages = async ( productId: string ): Promise<ProductImagePoolItem[]> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.POOL_IMAGES( productId ) }`
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-001', message: '', statusCode: 404 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const addProductPoolImages = async (
	productId : string,
	files     : File[],
	altTexts? : string[]
): Promise<ProductImagePoolItem[]> => {
	const formData: FormData = new FormData();

	for ( const file of files ) {
		formData.append( 'files', file );
	}

	if ( altTexts && altTexts.length > 0 ) {
		formData.append( 'altTexts', JSON.stringify( altTexts ) );
	}

	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.POOL_IMAGES( productId ) }`,
		{
			method : 'POST',
			body   : formData,
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-IMG-002', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const removeProductPoolImage = async (
	productId : string,
	imageId   : string
): Promise<RemoveProductImageResult> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.POOL_IMAGE_DETAIL( productId, imageId ) }`,
		{
			method : 'DELETE',
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-004', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const createVariant = async (
	dto : CreateExistingVariantPayload
): Promise<ProductVariantWithImages> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.VARIANTS.CREATE }`,
		{
			method  : 'POST',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( dto ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-VAR-001', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const updateVariant = async (
	variantId : string,
	dto       : UpdateExistingVariantPayload
): Promise<ProductVariantWithImages> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.VARIANTS.DETAIL( variantId ) }`,
		{
			method  : 'PATCH',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( dto ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-VAR-002', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const deleteAllProductVariants = async (
	productId : string
): Promise<DeleteAllVariantsResult> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.PRODUCTS.VARIANTS( productId ) }`,
		{
			method : 'DELETE',
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-004', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const deleteVariant = async (
	variantId : string
): Promise<DeleteVariantResult> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.VARIANTS.DETAIL( variantId ) }`,
		{
			method : 'DELETE',
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-VAR-002', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const addVariantImage = async (
	variantId : string,
	dto       : AddVariantImagePayload
): Promise<VariantImagesPayload> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.VARIANTS.IMAGES( variantId ) }`,
		{
			method  : 'POST',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( dto ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-VAR-003', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const updateVariantImage = async (
	variantId : string,
	imageId   : string,
	dto       : UpdateVariantImagePayload
): Promise<VariantImagesPayload> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.VARIANTS.IMAGE_DETAIL( variantId, imageId ) }`,
		{
			method  : 'PATCH',
			headers : {
				'Content-Type' : 'application/json',
			},
			body : JSON.stringify( dto ),
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-VAR-003', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const removeVariantImage = async (
	variantId : string,
	imageId   : string
): Promise<VariantImagesPayload> => {
	const res: Response = await fetch(
		`${ clientEnv.PUBLIC_API_BASE }/${ INTERNAL_ENDPOINT.VARIANTS.IMAGE_DETAIL( variantId, imageId ) }`,
		{
			method : 'DELETE',
		}
	);

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-VAR-003', message: '', statusCode: 400 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	return await res.json();
};

export const downloadProductsExportServer = async (
	format : 'excel' | 'pdf',
	params : GetProductsParams = {}
): Promise<void> => {
	const searchParams: URLSearchParams = new URLSearchParams();
	searchParams.set( 'format', format );

	if ( params.status ) searchParams.set( 'status', params.status );
	if ( params.query?.trim() ) searchParams.set( 'query', params.query.trim() );
	if ( params.categorySlug ) searchParams.set( 'categorySlug', params.categorySlug );
	if ( params.subcategorySlug ) searchParams.set( 'subcategorySlug', params.subcategorySlug );
	if ( params.genders && params.genders.length > 0 ) searchParams.set( 'genders', params.genders.join( ',' ) );
	if ( params.brandSlugs && params.brandSlugs.length > 0 ) searchParams.set( 'brandSlugs', params.brandSlugs.join( ',' ) );
	if ( params.colorFamilies && params.colorFamilies.length > 0 ) searchParams.set( 'colorFamilies', params.colorFamilies.join( ',' ) );
	if ( params.attributes && Object.keys( params.attributes ).length > 0 ) searchParams.set( 'attributes', JSON.stringify( params.attributes ) );
	if ( params.priceMin !== undefined && params.priceMin !== null ) searchParams.set( 'priceMin', String( params.priceMin ) );
	if ( params.priceMax !== undefined && params.priceMax !== null ) searchParams.set( 'priceMax', String( params.priceMax ) );
	if ( params.onlyOnSale ) searchParams.set( 'onlyOnSale', 'true' );
	if ( params.onlyInStock ) searchParams.set( 'onlyInStock', 'true' );
	if ( params.sort ) searchParams.set( 'sort', params.sort );

	const res: Response = await fetch( `${ clientEnv.PUBLIC_API_BASE }/products/export?${ searchParams.toString() }` );

	if ( !res.ok ) {
		const err: AppErrorPayload = await res.json().catch( () => ({ code: 'FG-PROD-001', message: '', statusCode: 500 }) );
		throw new Error( formatAppError( err.code, err.message ) );
	}

	const blob: Blob = await res.blob();
	const downloadUrl: string = window.URL.createObjectURL( blob );
	const a: HTMLAnchorElement = document.createElement( 'a' );
	a.href = downloadUrl;
	a.download = format === 'pdf' ? 'productos-catalogo.pdf' : 'productos-catalogo.xlsx';
	document.body.appendChild( a );
	a.click();
	window.URL.revokeObjectURL( downloadUrl );
	document.body.removeChild( a );
};
