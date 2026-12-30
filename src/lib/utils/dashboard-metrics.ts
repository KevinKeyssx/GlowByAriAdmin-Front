import type {
	Gender,
	ProductVariantWithImages,
	ProductWithRelations,
} from '$lib/types/product';
import type { ColorItem } from '$lib/types/color';
import type { User } from '$lib/types/user';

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

export interface DashboardSummaryResponse extends DashboardComputedData {
	generatedAt : string;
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
	const base: number            = Number( product.basePrice ) || 0;
	const discount: number | null = product.discountPrice !== null && product.discountPrice !== undefined
		? Number( product.discountPrice )
		: null;
	const hasDiscount: boolean    = discount !== null && discount > 0 && discount < base;

	return {
		base,
		discount,
		hasDiscount,
	};
};
