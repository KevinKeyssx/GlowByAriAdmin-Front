import type {
	ProductWithRelations,
	ProductVariantWithImages,
	VariantImageResponse,
} from '$lib/types/product';

export interface ResolvedProductImage {
	url     : string;
	altText : string;
}

export interface ColorGroupWithImages {
	colorId      : string;
	colorFamily  : string;
	colorName    : string;
	colorHex     : string;
	variants     : ProductVariantWithImages[];
	primaryImage : ResolvedProductImage | null;
	hasImage     : boolean;
	totalStock   : number;
}

export const resolveProductImageUrl = (
	rawUrl?      : string | null,
	_productSlug?: string | null
): string => {
	if ( !rawUrl ) {
		return '';
	}

	return rawUrl.trim();
};

export const getVariantPrimaryImage = (
	variant      : ProductVariantWithImages,
	fallbackAlt  : string = 'Imagen de prenda',
	productSlug? : string
): ResolvedProductImage | null => {
	if ( variant.primaryImage?.url ) {
		return {
			url     : resolveProductImageUrl( variant.primaryImage.url, productSlug ),
			altText : variant.primaryImage.altText || fallbackAlt,
		};
	}

	const firstGalleryImage: VariantImageResponse | undefined = variant.images?.find(
		( img: VariantImageResponse ): boolean => Boolean( img?.url )
	);

	if ( firstGalleryImage ) {
		return {
			url     : resolveProductImageUrl( firstGalleryImage.url, productSlug ),
			altText : firstGalleryImage.altText || fallbackAlt,
		};
	}

	return null;
};

export const getProductCoverImage = (
	product : ProductWithRelations
): ResolvedProductImage | null => {
	const variants: ProductVariantWithImages[] = product.variants || [];

	for ( const variant of variants ) {
		if ( variant.primaryImage?.url ) {
			return {
				url     : resolveProductImageUrl( variant.primaryImage.url, product.slug ),
				altText : variant.primaryImage.altText || product.name,
			};
		}
	}

	for ( const variant of variants ) {
		const fallbackImg: ResolvedProductImage | null = getVariantPrimaryImage( variant, product.name, product.slug );
		if ( fallbackImg ) {
			return fallbackImg;
		}
	}

	if ( product.images && product.images.length > 0 && product.images[ 0 ].url ) {
		return {
			url     : resolveProductImageUrl( product.images[ 0 ].url, product.slug ),
			altText : product.images[ 0 ].altText || product.name,
		};
	}

	return null;
};

export const groupVariantsByColor = (
	product : ProductWithRelations
): ColorGroupWithImages[] => {
	const variants: ProductVariantWithImages[] = product.variants || [];
	const map: Map<string, ColorGroupWithImages> = new Map();

	for ( const variant of variants ) {
		const colorFamily: string = variant.color?.colorFamily || 'BLACK';
		const colorName: string   = variant.color?.name || colorFamily || 'Único';
		const colorHex: string    = variant.color?.hex || '#71717A';
		const key: string         = ( variant.color?.id || colorFamily || colorHex || colorName ).trim().toLowerCase();

		let group: ColorGroupWithImages | undefined = map.get( key );
		const variantImg: ResolvedProductImage | null = getVariantPrimaryImage(
			variant,
			`${ product.name } - ${ colorName }`,
			product.slug
		);

		if ( !group ) {
			group = {
				colorId      : variant.color?.id || key,
				colorFamily,
				colorName,
				colorHex,
				variants     : [],
				primaryImage : variantImg,
				hasImage     : variantImg !== null,
				totalStock   : 0,
			};
			map.set( key, group );
		} else if ( !group.hasImage && variantImg ) {
			group.primaryImage = variantImg;
			group.hasImage = true;
		}

		group.variants.push( variant );
		group.totalStock += Number( variant.stock ) || 0;
	}

	const groups: ColorGroupWithImages[] = Array.from( map.values() );
	for ( const g of groups ) {
		g.variants.sort( ( a: ProductVariantWithImages, b: ProductVariantWithImages ): number =>
			( a.size?.sortOrder ?? 0 ) - ( b.size?.sortOrder ?? 0 )
		);
	}

	return groups;
};

export const countVariantsWithoutImages = (
	variants : ProductVariantWithImages[] | undefined
): number => {
	if ( !variants || variants.length === 0 ) {
		return 0;
	}

	return variants.filter( ( variant: ProductVariantWithImages ): boolean => {
		const hasPrimary: boolean = Boolean( variant.primaryImage?.url );
		const hasGallery: boolean = Boolean( variant.images && variant.images.some( ( img ): boolean => Boolean( img?.url ) ) );
		return !hasPrimary && !hasGallery;
	}).length;
};
