import type { Component } from 'svelte';
import {
	LayoutDashboard,
	Package,
	FolderTree,
	Tag,
	Palette,
	Sliders,
	Users,
	Database,
	Sparkles,
	Edit2,
} from '@lucide/svelte';

export interface NavItem {
	label    : string;
	href     : string;
	icon     : Component<{ class? : string }>;
	devOnly? : boolean;
}

export interface BreadcrumbItem {
	label : string;
	href? : string;
	icon? : Component<{ class? : string }>;
}

export const SIDEBAR_NAV_ITEMS: NavItem[] = [
	{ label : 'Dashboard',  href : '/dashboard',  icon : LayoutDashboard },
	{ label : 'Productos',  href : '/products',   icon : Package },
	{ label : 'Categorías', href : '/categories', icon : FolderTree },
	{ label : 'Marcas',     href : '/brands',     icon : Tag },
	{ label : 'Colores',    href : '/colors',     icon : Palette },
	{ label : 'Atributos',  href : '/attributes', icon : Sliders },
	{ label : 'Usuarios',   href : '/users',      icon : Users },
	{ label : 'Seed Data',  href : '/seed',       icon : Database, devOnly : true },
];

const SEGMENT_META: Record<string, { label : string; icon? : Component<{ class? : string }> }> = {
	dashboard  : { label : 'Dashboard',  icon : LayoutDashboard },
	products   : { label : 'Productos',  icon : Package },
	categories : { label : 'Categorías', icon : FolderTree },
	brands     : { label : 'Marcas',     icon : Tag },
	colors     : { label : 'Colores',    icon : Palette },
	attributes : { label : 'Atributos',  icon : Sliders },
	users      : { label : 'Usuarios',   icon : Users },
	seed       : { label : 'Seed Data',  icon : Database },
};

export const getSidebarNavItems = ( isDev: boolean ): NavItem[] => {
	return isDev
		? SIDEBAR_NAV_ITEMS
		: SIDEBAR_NAV_ITEMS.filter( ( item: NavItem ): boolean => !item.devOnly );
};

const formatSegmentLabel = ( segment: string ): string => {
	const cleaned: string = decodeURIComponent( segment ).replace( /[-_]+/g, ' ' ).trim();
	if ( !cleaned ) {
		return segment;
	}
	return cleaned.charAt( 0 ).toUpperCase() + cleaned.slice( 1 );
};

export const buildBreadcrumbsFromPath = ( pathname: string ): BreadcrumbItem[] => {
	const segments: string[] = pathname.split( '/' ).filter( ( seg: string ): boolean => seg.length > 0 );

	const dashboardItem: BreadcrumbItem = {
		label : 'Dashboard',
		href  : '/dashboard',
		icon  : LayoutDashboard,
	};

	if ( segments.length === 0 || ( segments.length === 1 && segments[ 0 ] === 'dashboard' ) ) {
		return [ dashboardItem ];
	}

	const items: BreadcrumbItem[] = [ dashboardItem ];
	let accumulatedPath: string   = '';

	for ( let i: number = 0; i < segments.length; i++ ) {
		const segment: string = segments[ i ];
		accumulatedPath      += `/${ segment }`;

		if ( i === 0 && segment === 'dashboard' ) {
			continue;
		}

		// Caso especial: Editor de Productos (/products/editor o /products/editor/[id])
		if ( segments[ 0 ] === 'products' && i === 1 && segment === 'editor' ) {
			const hasProductId: boolean = segments.length > 2 && segments[ 2 ].trim().length > 0;
			items.push({
				label : hasProductId ? 'Editar' : 'Crear',
				icon  : hasProductId ? Edit2 : Sparkles,
			});
			break;
		}

		const meta: { label : string; icon? : Component<{ class? : string }> } | undefined = SEGMENT_META[ segment ];

		items.push({
			label : meta?.label ?? formatSegmentLabel( segment ),
			href  : accumulatedPath,
			icon  : meta?.icon,
		});
	}

	return items;
};
