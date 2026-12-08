import { getProducts } from '$lib/services/product.service';
import { countVariantsWithoutImages } from '$lib/utils/product-images';
import type {
	Gender,
	PaginatedProductsResponse,
	ProductVariantWithImages,
	ProductWithRelations,
} from '$lib/types/product';
import type { CategoryWithCounts, SubcategoryWithRelations } from '$lib/types/category';
import type { BrandWithCounts } from '$lib/types/brand';
import type { ColorItem } from '$lib/types/color';
import type { SizeItem } from '$lib/types/size';
import type { AttributeDefinition } from '$lib/types/attribute';
import type { User } from '$lib/types/user';

export const DASHBOARD_LOW_STOCK_THRESHOLD: number = 3;

export interface DashboardProductsBundle {
	products   : ProductWithRelations[];
	totalCount : number;
}

export interface DashboardKpiSummary {
	totalProducts       : number;
	activeProducts      : number;
	inactiveProducts    : number;
	featuredProducts    : number;
	onSaleProducts      : number;
	totalCategories     : number;
	activeCategories    : number;
	totalSubcategories  : number;
	activeSubcategories : number;
	totalBrands         : number;
	activeBrands        : number;
	totalAdmins         : number;
	activeAdmins        : number;
	totalCustomers      : number;
	totalUsers          : number;
	totalStock          : number;
	outOfStockVariants  : number;
	lowStockVariants    : number;
}

export interface DashboardAlertItem {
	id          : string;
	severity    : 'danger' | 'warning' | 'gold' | 'info';
	title       : string;
	description : string;
	count       : number;
	href        : string;
	actionLabel : string;
}

export interface DashboardProductAlertRow {
	id         : string;
	name       : string;
	brandName  : string;
	issueLabel : string;
	severity   : 'danger' | 'warning';
	href       : string;
}

export interface GenderBreakdownItem {
	gender   : Gender;
	label    : string;
	count    : number;
	percent  : number;
	barClass : string;
}

export interface RankedCountItem {
	id       : string;
	name     : string;
	slug     : string;
	count    : number;
	percent  : number;
	isActive : boolean;
}

export interface TaxonomySummary {
	activeColors         : number;
	totalColors          : number;
	sampleColors         : ColorItem[];
	activeSizes          : number;
	totalSizes           : number;
	totalAttributes      : number;
	filterableAttributes : number;
}

export interface DashboardEffectivePrice {
	base        : number;
	discount    : number | null;
	hasDiscount : boolean;
}

export interface DashboardComputedData {
	kpis              : DashboardKpiSummary;
	alerts            : DashboardAlertItem[];
	productIssues     : DashboardProductAlertRow[];
	genderBreakdown   : GenderBreakdownItem[];
	topCategories     : RankedCountItem[];
	topBrands         : RankedCountItem[];
	taxonomy          : TaxonomySummary;
	recentProducts    : ProductWithRelations[];
	highlightProducts : ProductWithRelations[];
	adminUsers        : User[];
}

export interface BuildDashboardDataInput {
	productsBundle : DashboardProductsBundle;
	categories     : CategoryWithCounts[];
	subcategories  : SubcategoryWithRelations[];
	brands         : BrandWithCounts[];
	colors         : ColorItem[];
	sizes          : SizeItem[];
	attributes     : AttributeDefinition[];
	users          : User[];
}

export const formatCurrencyCLP = ( amount: number | null | undefined ): string => {
	if ( amount === null || amount === undefined ) {
		return '$0';
	}

	return new Intl.NumberFormat( 'es-CL', {
		style                 : 'currency',
		currency              : 'CLP',
		maximumFractionDigits : 0,
	}).format( amount );
};

export const getProductTotalStock = ( product: ProductWithRelations ): number => {
	return ( product.variants ?? [] ).reduce(
		( sum: number, variant: ProductVariantWithImages ): number => sum + ( Number( variant.stock ) || 0 ),
		0
	);
};

export const getEffectiveProductPrice = ( product: ProductWithRelations ): DashboardEffectivePrice => {
	const base: number               = Number( product.basePrice ) || 0;
	const discount: number | null    = product.discountPrice !== null && product.discountPrice !== undefined
		? Number( product.discountPrice )
		: null;
	const hasDiscount: boolean       = discount !== null && discount > 0 && discount < base;

	return {
		base,
		discount,
		hasDiscount,
	};
};

export const fetchDashboardProducts = async (): Promise<DashboardProductsBundle> => {
	const pageSize: number                  = 50;
	const firstPage: PaginatedProductsResponse = await getProducts({
		page     : 1,
		pageSize,
		status   : 'ALL',
		sort     : 'recientes',
	});

	const firstItems: ProductWithRelations[] = firstPage.products ?? firstPage.items ?? [];
	const totalCount: number                 = firstPage.totalCount ?? firstPage.total ?? firstItems.length;
	const totalPages: number                 = Math.min( firstPage.totalPages ?? 1, 10 );

	if ( totalPages <= 1 ) {
		return {
			products : firstItems,
			totalCount,
		};
	}

	const pageRequests: Promise<PaginatedProductsResponse>[] = [];
	for ( let p: number = 2; p <= totalPages; p++ ) {
		pageRequests.push(
			getProducts({
				page     : p,
				pageSize,
				status   : 'ALL',
				sort     : 'recientes',
			})
		);
	}

	const restPages: PaginatedProductsResponse[] = await Promise.all( pageRequests );
	const allProducts: ProductWithRelations[]    = [ ...firstItems ];

	for ( const res of restPages ) {
		const list: ProductWithRelations[] = res.products ?? res.items ?? [];
		allProducts.push( ...list );
	}

	return {
		products : allProducts,
		totalCount,
	};
};

export const buildDashboardData = ( input: BuildDashboardDataInput ): DashboardComputedData => {
	const {
		productsBundle,
		categories,
		subcategories,
		brands,
		colors,
		sizes,
		attributes,
		users,
	} = input;

	const products: ProductWithRelations[] = productsBundle.products;

	let activeProducts: number       = 0;
	let inactiveProducts: number     = 0;
	let featuredProducts: number     = 0;
	let onSaleProducts: number       = 0;
	let totalStock: number           = 0;
	let outOfStockVariants: number   = 0;
	let lowStockVariants: number     = 0;
	let productsMissingPhoto: number = 0;
	let productsNoVariants: number   = 0;
	let productsStockIssue: number   = 0;

	const genderCounts: Record<Gender, number> = {
		MUJER  : 0,
		HOMBRE : 0,
		UNISEX : 0,
	};

	const productIssues: DashboardProductAlertRow[] = [];

	for ( const product of products ) {
		if ( product.isActive ) {
			activeProducts += 1;
		} else {
			inactiveProducts += 1;
		}

		if ( product.isFeatured ) {
			featuredProducts += 1;
		}

		const priceInfo: DashboardEffectivePrice = getEffectiveProductPrice( product );
		if ( priceInfo.hasDiscount ) {
			onSaleProducts += 1;
		}

		if ( product.gender in genderCounts ) {
			genderCounts[ product.gender ] += 1;
		}

		const variants: ProductVariantWithImages[] = product.variants ?? [];
		const missingImgCount: number              = countVariantsWithoutImages( variants );

		if ( missingImgCount > 0 ) {
			productsMissingPhoto += 1;
		}

		if ( variants.length === 0 ) {
			productsNoVariants += 1;
		}

		let productOutCount: number = 0;
		let productLowCount: number = 0;

		for ( const variant of variants ) {
			const stock: number = Number( variant.stock ) || 0;
			totalStock += stock;

			if ( stock <= 0 ) {
				outOfStockVariants += 1;
				productOutCount    += 1;
			} else if ( stock <= DASHBOARD_LOW_STOCK_THRESHOLD ) {
				lowStockVariants += 1;
				productLowCount  += 1;
			}
		}

		if ( productOutCount > 0 || productLowCount > 0 ) {
			productsStockIssue += 1;
		}

		if ( productIssues.length < 8 ) {
			if ( variants.length === 0 ) {
				productIssues.push({
					id         : product.id,
					name       : product.name,
					brandName  : product.brand?.name ?? 'Sin marca',
					issueLabel : 'Sin variantes creadas',
					severity   : 'danger',
					href       : `/products/editor/${ product.id }`,
				});
			} else if ( missingImgCount > 0 ) {
				productIssues.push({
					id         : product.id,
					name       : product.name,
					brandName  : product.brand?.name ?? 'Sin marca',
					issueLabel : `${ missingImgCount } ${ missingImgCount === 1 ? 'variante sin foto' : 'variantes sin foto' }`,
					severity   : 'warning',
					href       : `/products/editor/${ product.id }`,
				});
			} else if ( productOutCount > 0 ) {
				productIssues.push({
					id         : product.id,
					name       : product.name,
					brandName  : product.brand?.name ?? 'Sin marca',
					issueLabel : `${ productOutCount } ${ productOutCount === 1 ? 'variante agotada' : 'variantes agotadas' }`,
					severity   : 'danger',
					href       : `/products/editor/${ product.id }`,
				});
			} else if ( productLowCount > 0 ) {
				productIssues.push({
					id         : product.id,
					name       : product.name,
					brandName  : product.brand?.name ?? 'Sin marca',
					issueLabel : `${ productLowCount } ${ productLowCount === 1 ? 'variante con stock bajo' : 'variantes con stock bajo' }`,
					severity   : 'warning',
					href       : `/products/editor/${ product.id }`,
				});
			}
		}
	}

	const activeCategories: number    = categories.filter( ( c: CategoryWithCounts ): boolean => c.isActive ).length;
	const activeSubcategories: number = subcategories.filter( ( s: SubcategoryWithRelations ): boolean => s.isActive ).length;
	const activeBrands: number        = brands.filter( ( b: BrandWithCounts ): boolean => b.isActive ).length;

	const adminUsers: User[] = users
		.filter( ( u: User ): boolean => u.role === 'SUPER_ADMIN' || u.role === 'ADMIN' )
		.sort( ( a: User, b: User ): number => {
			if ( a.role !== b.role ) {
				return a.role === 'SUPER_ADMIN' ? -1 : 1;
			}
			if ( a.isActive !== b.isActive ) {
				return a.isActive ? -1 : 1;
			}
			return a.name.localeCompare( b.name, 'es' );
		});

	const activeAdmins: number   = adminUsers.filter( ( u: User ): boolean => u.isActive ).length;
	const totalCustomers: number = users.filter( ( u: User ): boolean => u.role === 'CUSTOMER' ).length;

	const subcategoriesWithoutSizes: number = subcategories.filter(
		( s: SubcategoryWithRelations ): boolean => ( s._count?.sizes ?? s.sizes?.length ?? 0 ) === 0
	).length;

	const emptyCategories: number = categories.filter( ( c: CategoryWithCounts ): boolean => {
		const count: number = ( c.subcategories ?? [] ).reduce(
			( sum: number, sub ): number => sum + ( sub._count?.products ?? 0 ),
			0
		);
		return count === 0;
	}).length;

	const emptyBrands: number = brands.filter(
		( b: BrandWithCounts ): boolean => ( b._count?.products ?? 0 ) === 0
	).length;

	const alerts: DashboardAlertItem[] = [];

	if ( productsMissingPhoto > 0 ) {
		alerts.push({
			id          : 'missing-photos',
			severity    : 'warning',
			title       : 'Productos con variantes sin foto',
			description : 'Prendas que tienen variantes creadas sin imagen principal ni galería.',
			count       : productsMissingPhoto,
			href        : '/products',
			actionLabel : 'Revisar prendas',
		});
	}

	if ( outOfStockVariants > 0 || lowStockVariants > 0 ) {
		alerts.push({
			id          : 'stock-alerts',
			severity    : outOfStockVariants > 0 ? 'danger' : 'warning',
			title       : 'Alertas de inventario',
			description : `${ outOfStockVariants } variantes agotadas y ${ lowStockVariants } con stock ≤ ${ DASHBOARD_LOW_STOCK_THRESHOLD } u. en ${ productsStockIssue } prenda(s).`,
			count       : outOfStockVariants + lowStockVariants,
			href        : '/products',
			actionLabel : 'Ver stock',
		});
	}

	if ( productsNoVariants > 0 || inactiveProducts > 0 ) {
		alerts.push({
			id          : 'draft-products',
			severity    : 'gold',
			title       : 'Prendas inactivas o sin variantes',
			description : `${ inactiveProducts } prenda(s) inactivas y ${ productsNoVariants } sin variantes registradas.`,
			count       : productsNoVariants + inactiveProducts,
			href        : '/products',
			actionLabel : 'Ir al catálogo',
		});
	}

	if ( subcategoriesWithoutSizes > 0 || emptyCategories > 0 || emptyBrands > 0 ) {
		alerts.push({
			id          : 'taxonomy-gaps',
			severity    : 'info',
			title       : 'Taxonomía pendiente de completar',
			description : `${ subcategoriesWithoutSizes } subcategoría(s) sin tallas, ${ emptyCategories } categoría(s) y ${ emptyBrands } marca(s) sin prendas.`,
			count       : subcategoriesWithoutSizes + emptyCategories + emptyBrands,
			href        : '/categories',
			actionLabel : 'Configurar',
		});
	}

	const totalGenderBase: number = Math.max( products.length, 1 );
	const genderBreakdown: GenderBreakdownItem[] = [
		{
			gender   : 'MUJER',
			label    : 'Mujer',
			count    : genderCounts.MUJER,
			percent  : Math.round( ( genderCounts.MUJER / totalGenderBase ) * 100 ),
			barClass : 'from-rose-600 via-rose-500 to-pink-400',
		},
		{
			gender   : 'HOMBRE',
			label    : 'Hombre',
			count    : genderCounts.HOMBRE,
			percent  : Math.round( ( genderCounts.HOMBRE / totalGenderBase ) * 100 ),
			barClass : 'from-gold-600 via-gold-500 to-amber-400',
		},
		{
			gender   : 'UNISEX',
			label    : 'Unisex',
			count    : genderCounts.UNISEX,
			percent  : Math.round( ( genderCounts.UNISEX / totalGenderBase ) * 100 ),
			barClass : 'from-violet-600 via-purple-500 to-fuchsia-400',
		},
	];

	const categoryTotals: RankedCountItem[] = categories
		.map( ( cat: CategoryWithCounts ): RankedCountItem => {
			const count: number = ( cat.subcategories ?? [] ).reduce(
				( sum: number, sub ): number => sum + ( sub._count?.products ?? 0 ),
				0
			);
			return {
				id       : cat.id,
				name     : cat.name,
				slug     : cat.slug,
				count,
				percent  : 0,
				isActive : cat.isActive,
			};
		})
		.sort( ( a: RankedCountItem, b: RankedCountItem ): number => b.count - a.count )
		.slice( 0, 5 );

	const maxCategoryCount: number = Math.max( ...categoryTotals.map( ( c: RankedCountItem ): number => c.count ), 1 );
	const topCategories: RankedCountItem[] = categoryTotals.map( ( c: RankedCountItem ): RankedCountItem => ({
		...c,
		percent : Math.round( ( c.count / maxCategoryCount ) * 100 ),
	}) );

	const brandTotals: RankedCountItem[] = brands
		.map( ( b: BrandWithCounts ): RankedCountItem => ({
			id       : b.id,
			name     : b.name,
			slug     : b.slug,
			count    : b._count?.products ?? 0,
			percent  : 0,
			isActive : b.isActive,
		}) )
		.sort( ( a: RankedCountItem, b: RankedCountItem ): number => b.count - a.count )
		.slice( 0, 5 );

	const maxBrandCount: number = Math.max( ...brandTotals.map( ( b: RankedCountItem ): number => b.count ), 1 );
	const topBrands: RankedCountItem[] = brandTotals.map( ( b: RankedCountItem ): RankedCountItem => ({
		...b,
		percent : Math.round( ( b.count / maxBrandCount ) * 100 ),
	}) );

	const activeColors: number         = colors.filter( ( c: ColorItem ): boolean => c.isActive ).length;
	const sampleColors: ColorItem[]    = [ ...colors ]
		.filter( ( c: ColorItem ): boolean => c.isActive )
		.sort( ( a: ColorItem, b: ColorItem ): number => ( b._count?.variants ?? 0 ) - ( a._count?.variants ?? 0 ) )
		.slice( 0, 10 );
	const activeSizes: number          = sizes.filter( ( s: SizeItem ): boolean => s.isActive ).length;
	const filterableAttributes: number = attributes.filter( ( a: AttributeDefinition ): boolean => a.isFilterable ).length;

	const recentProducts: ProductWithRelations[] = [ ...products ]
		.sort( ( a: ProductWithRelations, b: ProductWithRelations ): number =>
			new Date( b.createdAt ).getTime() - new Date( a.createdAt ).getTime()
		)
		.slice( 0, 6 );

	const highlightProducts: ProductWithRelations[] = [ ...products ]
		.filter( ( p: ProductWithRelations ): boolean =>
			p.isActive && ( p.isFeatured || getEffectiveProductPrice( p ).hasDiscount )
		)
		.sort( ( a: ProductWithRelations, b: ProductWithRelations ): number => {
			if ( a.isFeatured !== b.isFeatured ) {
				return a.isFeatured ? -1 : 1;
			}
			return new Date( b.createdAt ).getTime() - new Date( a.createdAt ).getTime();
		})
		.slice( 0, 4 );

	return {
		kpis : {
			totalProducts       : productsBundle.totalCount,
			activeProducts,
			inactiveProducts,
			featuredProducts,
			onSaleProducts,
			totalCategories     : categories.length,
			activeCategories,
			totalSubcategories  : subcategories.length,
			activeSubcategories,
			totalBrands         : brands.length,
			activeBrands,
			totalAdmins         : adminUsers.length,
			activeAdmins,
			totalCustomers,
			totalUsers          : users.length,
			totalStock,
			outOfStockVariants,
			lowStockVariants,
		},
		alerts,
		productIssues,
		genderBreakdown,
		topCategories,
		topBrands,
		taxonomy : {
			activeColors,
			totalColors          : colors.length,
			sampleColors,
			activeSizes,
			totalSizes           : sizes.length,
			totalAttributes      : attributes.length,
			filterableAttributes,
		},
		recentProducts,
		highlightProducts,
		adminUsers,
	};
};
