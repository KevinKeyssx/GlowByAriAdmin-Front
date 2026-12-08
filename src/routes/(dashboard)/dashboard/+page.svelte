<script lang="ts">
	import type { Component } from 'svelte';
	import {
		Package,
		FolderTree,
		Tag,
		Users,
		Plus,
		Sparkles,
		ArrowRight,
		ExternalLink,
		Boxes,
		AlertTriangle,
		CheckCircle2,
		RotateCcw,
		Palette,
		Ruler,
		Sliders,
		Crown,
		Shield,
		Edit2,
		ImageOff,
		Percent,
		Layers,
	} from '@lucide/svelte';
	import { createQuery, useQueryClient } from '@tanstack/svelte-query';
	import toast from 'svelte-5-french-toast';

	import { authStore } from '$lib/stores/auth.svelte';
	import { clientEnv } from '$lib/config/client-env';
	import { getCategories } from '$lib/services/category.service';
	import { getSubcategories } from '$lib/services/subcategory.service';
	import { getBrands } from '$lib/services/brand.service';
	import { getColors } from '$lib/services/color.service';
	import { getSizes } from '$lib/services/size.service';
	import { getAttributeDefinitions } from '$lib/services/attribute.service';
	import { getUsers } from '$lib/services/user.service';
	import { getProductCoverImage, type ResolvedProductImage } from '$lib/utils/product-images';
	import {
		buildDashboardData,
		fetchDashboardProducts,
		formatCurrencyCLP,
		getEffectiveProductPrice,
		getProductTotalStock,
		type DashboardAlertItem,
		type DashboardComputedData,
		type DashboardEffectivePrice,
		type DashboardProductsBundle,
	} from '$lib/utils/dashboard-metrics';
	import type { CategoryWithCounts, SubcategoryWithRelations } from '$lib/types/category';
	import type { BrandWithCounts } from '$lib/types/brand';
	import type { ColorItem } from '$lib/types/color';
	import type { SizeItem } from '$lib/types/size';
	import type { AttributeDefinition } from '$lib/types/attribute';
	import type { ProductWithRelations } from '$lib/types/product';
	import type { User } from '$lib/types/user';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Skeleton from '$lib/components/ui/Skeleton.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';

	interface QuickActionItem {
		label : string;
		href  : string;
		icon  : Component<{ class? : string }>;
	}

	interface KpiCardItem {
		id       : string;
		title    : string;
		value    : string | number;
		subtitle : string;
		href     : string;
		icon     : Component<{ class? : string }>;
		gradient : string;
	}

	const queryClient = useQueryClient();

	const productsQuery = createQuery<DashboardProductsBundle>( () => ({
		queryKey : [ 'dashboard', 'products' ],
		queryFn  : fetchDashboardProducts,
	}) );

	const categoriesQuery = createQuery<CategoryWithCounts[]>( () => ({
		queryKey : [ 'dashboard', 'categories' ],
		queryFn  : () => getCategories({ status : 'ALL' }),
	}) );

	const subcategoriesQuery = createQuery<SubcategoryWithRelations[]>( () => ({
		queryKey : [ 'dashboard', 'subcategories' ],
		queryFn  : () => getSubcategories({ status : 'ALL' }),
	}) );

	const brandsQuery = createQuery<BrandWithCounts[]>( () => ({
		queryKey : [ 'dashboard', 'brands' ],
		queryFn  : () => getBrands({ status : 'ALL' }),
	}) );

	const colorsQuery = createQuery<ColorItem[]>( () => ({
		queryKey : [ 'dashboard', 'colors' ],
		queryFn  : () => getColors({ status : 'ALL' }),
	}) );

	const sizesQuery = createQuery<SizeItem[]>( () => ({
		queryKey : [ 'dashboard', 'sizes' ],
		queryFn  : () => getSizes({ status : 'ALL' }),
	}) );

	const attributesQuery = createQuery<AttributeDefinition[]>( () => ({
		queryKey : [ 'dashboard', 'attributes' ],
		queryFn  : () => getAttributeDefinitions({ status : 'ALL' }),
	}) );

	const usersQuery = createQuery<User[]>( () => ({
		queryKey : [ 'dashboard', 'users' ],
		queryFn  : () => getUsers({ status : 'ALL' }),
	}) );

	const isInitialLoading = $derived<boolean>(
		productsQuery.isLoading
		|| categoriesQuery.isLoading
		|| subcategoriesQuery.isLoading
		|| brandsQuery.isLoading
		|| colorsQuery.isLoading
		|| sizesQuery.isLoading
		|| attributesQuery.isLoading
		|| usersQuery.isLoading
	);

	const isRefreshing = $derived<boolean>(
		productsQuery.isFetching
		|| categoriesQuery.isFetching
		|| subcategoriesQuery.isFetching
		|| brandsQuery.isFetching
		|| colorsQuery.isFetching
		|| sizesQuery.isFetching
		|| attributesQuery.isFetching
		|| usersQuery.isFetching
	);

	const hasAnyError = $derived<boolean>(
		productsQuery.isError
		|| categoriesQuery.isError
		|| subcategoriesQuery.isError
		|| brandsQuery.isError
		|| colorsQuery.isError
		|| sizesQuery.isError
		|| attributesQuery.isError
		|| usersQuery.isError
	);

	const dashboardData = $derived.by<DashboardComputedData>( (): DashboardComputedData => {
		return buildDashboardData({
			productsBundle : productsQuery.data ?? { products : [], totalCount : 0 },
			categories     : categoriesQuery.data ?? [],
			subcategories  : subcategoriesQuery.data ?? [],
			brands         : brandsQuery.data ?? [],
			colors         : colorsQuery.data ?? [],
			sizes          : sizesQuery.data ?? [],
			attributes     : attributesQuery.data ?? [],
			users          : usersQuery.data ?? [],
		});
	});

	const kpiCards = $derived.by<KpiCardItem[]>( (): KpiCardItem[] => [
		{
			id       : 'products',
			title    : 'Productos',
			value    : dashboardData.kpis.totalProducts,
			subtitle : `${ dashboardData.kpis.activeProducts } activos · ${ dashboardData.kpis.onSaleProducts } en oferta · ${ dashboardData.kpis.featuredProducts } Glow`,
			href     : '/products',
			icon     : Package,
			gradient : 'from-rose-600 via-rose-500 to-pink-500',
		},
		{
			id       : 'categories',
			title    : 'Categorías',
			value    : dashboardData.kpis.totalCategories,
			subtitle : `${ dashboardData.kpis.activeCategories } activas · ${ dashboardData.kpis.activeSubcategories } subcategorías`,
			href     : '/categories',
			icon     : FolderTree,
			gradient : 'from-pink-500 via-rose-400 to-amber-400',
		},
		{
			id       : 'brands',
			title    : 'Marcas',
			value    : dashboardData.kpis.totalBrands,
			subtitle : `${ dashboardData.kpis.activeBrands } activas · ${ dashboardData.kpis.totalBrands - dashboardData.kpis.activeBrands } inactivas`,
			href     : '/brands',
			icon     : Tag,
			gradient : 'from-gold-600 via-gold-500 to-amber-400',
		},
		{
			id       : 'users',
			title    : 'Usuarios',
			value    : dashboardData.kpis.totalAdmins,
			subtitle : `${ dashboardData.kpis.activeAdmins } admins activos · ${ dashboardData.kpis.totalCustomers } clientes`,
			href     : '/users',
			icon     : Users,
			gradient : 'from-violet-600 via-purple-500 to-rose-400',
		},
		{
			id       : 'stock',
			title    : 'Inventario',
			value    : dashboardData.kpis.totalStock,
			subtitle : `${ dashboardData.kpis.outOfStockVariants } agotadas · ${ dashboardData.kpis.lowStockVariants } stock bajo`,
			href     : '/products',
			icon     : Boxes,
			gradient : 'from-emerald-600 via-emerald-500 to-teal-400',
		},
	] );

	const baseQuickActions: QuickActionItem[] = [
		{ label : 'Crear Producto',      href : '/products/editor', icon : Plus },
		{ label : 'Categorías y Tallas', href : '/categories',      icon : FolderTree },
		{ label : 'Gestionar Marcas',    href : '/brands',          icon : Tag },
		{ label : 'Colores',             href : '/colors',          icon : Palette },
		{ label : 'Atributos',           href : '/attributes',      icon : Sliders },
	];

	const quickActions: QuickActionItem[] = clientEnv.IS_DEV
		? [ ...baseQuickActions, { label : 'Gestionar Seed', href : '/seed', icon : Sparkles } ]
		: baseQuickActions;

	const getAlertBadgeVariant = ( severity: DashboardAlertItem['severity'] ): 'danger' | 'gold' | 'rose' | 'neutral' => {
		switch ( severity ) {
			case 'danger':
				return 'danger';
			case 'warning':
				return 'gold';
			case 'gold':
				return 'rose';
			case 'info':
			default:
				return 'neutral';
		}
	};

	const getUserInitials = ( name: string ): string => {
		if ( !name ) return 'GA';
		const parts: string[] = name.trim().split( ' ' );
		if ( parts.length >= 2 ) {
			return `${ parts[ 0 ][ 0 ] }${ parts[ 1 ][ 0 ] }`.toUpperCase();
		}
		return name.slice( 0, 2 ).toUpperCase();
	};

	const handleRefreshAll = async (): Promise<void> => {
		await queryClient.invalidateQueries({ queryKey : [ 'dashboard' ] });
		toast.success( 'Métricas del panel actualizadas' );
	};
</script>

<svelte:head>
	<title>Dashboard | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8 pb-6">
	<!-- 1. Welcome Banner -->
	<section
		class="glow-surface-panel relative overflow-hidden rounded-3xl bg-linear-to-r from-rose-600 via-rose-500 to-gold-500 border border-gold-400/50 p-6 sm:p-8 text-white"
	>
		<div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
			<div class="max-w-xl space-y-4">
				<div class="space-y-2.5">
					<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-amber-200/40 backdrop-blur-md text-[11px] font-semibold tracking-wider uppercase shadow-[0_0_14px_rgba(255,255,255,0.2)]">
						<span class="glow-sparkle inline-flex items-center justify-center text-amber-200">
							<Sparkles class="w-3.5 h-3.5" />
						</span>
						<span>Panel de Administración</span>
					</div>

					<h1 class="font-display font-bold text-3xl sm:text-4xl leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)]">
						Hola, { authStore.user?.name ?? 'Administrador' }
					</h1>

					<p class="text-white/90 text-xs sm:text-sm leading-relaxed">
						{#if ( isInitialLoading )}
							Cargando resumen en tiempo real del catálogo, inventario y taxonomía de GlowByAri...
						{:else}
							Tienes <strong class="text-white">{ dashboardData.kpis.activeProducts }</strong> prendas activas, <strong class="text-white">{ dashboardData.kpis.totalStock }</strong> unidades en inventario y <strong class="text-amber-100">{ dashboardData.alerts.length }</strong> grupo(s) de atención operativa.
						{/if}
					</p>
				</div>

				<div class="flex flex-wrap items-center gap-3 pt-1">
					<button
						type="button"
						onclick={ handleRefreshAll }
						disabled={ isRefreshing }
						class="glow-interactive group inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/20 hover:bg-white/30 border border-amber-200/50 backdrop-blur-md text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<RotateCcw class="relative z-10 w-3.5 h-3.5 { isRefreshing ? 'animate-spin' : '' }" />
						<span class="relative z-10">{ isRefreshing ? 'Actualizando...' : 'Actualizar métricas' }</span>
					</button>

					<a
						href="/products/editor"
						class="glow-interactive group inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/25 hover:bg-black/40 border border-white/25 backdrop-blur-md text-xs font-semibold text-white cursor-pointer"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<Plus class="relative z-10 w-3.5 h-3.5 text-amber-200" />
						<span class="relative z-10">Nueva Prenda</span>
					</a>
				</div>
			</div>

			<!-- Brand Showcase (GlowByAri Logos) -->
			<div class="glow-interactive group relative overflow-hidden self-start lg:self-center flex items-center gap-4 px-5 py-4 sm:px-6 sm:py-5 rounded-3xl bg-black/35 hover:bg-black/45 border border-amber-200/45 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.28),0_0_24px_rgba(253,230,138,0.2)] shrink-0">
				<span aria-hidden="true" class="glow-shimmer"></span>

				<img
					src="/logo.avif"
					alt="Emblema GlowByAri"
					class="glow-icon-box relative z-10 w-16 h-16 sm:w-18 sm:h-18 object-contain shrink-0 drop-shadow-[0_0_16px_rgba(244,114,182,0.55)]"
				/>

				<div class="relative z-10 flex flex-col items-center">
					<img
						src="/glowbyari.avif"
						alt="GlowByAri"
						class="w-44 sm:w-52 h-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-102"
					/>
					<span class="text-[10px] tracking-[0.28em] uppercase font-bold text-amber-200/95 text-center mt-1 glow-gold-text">
						Panel de Control
					</span>
				</div>
			</div>
		</div>

		<!-- Decorative sparkles in background -->
		<div class="absolute -right-8 -bottom-8 w-64 h-64 rounded-full bg-white/15 blur-2xl pointer-events-none"></div>
		<div class="absolute right-10 top-6 w-20 h-20 rounded-full bg-amber-200/20 blur-xl pointer-events-none"></div>
	</section>

	{#if ( hasAnyError )}
		<div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-3 text-xs text-rose-500">
			<div class="flex items-center gap-2.5">
				<AlertTriangle class="w-4 h-4 shrink-0" />
				<span>Algunos módulos no pudieron sincronizarse. Puedes reintentar actualizando las métricas.</span>
			</div>
			<button
				type="button"
				onclick={ handleRefreshAll }
				class="px-3 py-1 rounded-full bg-rose-500 text-white font-semibold cursor-pointer hover:bg-rose-600 transition-colors"
			>
				Reintentar
			</button>
		</div>
	{/if}

	<!-- 2. KPIs Grid (1A - 1E) -->
	<section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
		{#if ( isInitialLoading )}
			{#each [ 1, 2, 3, 4, 5 ] as item ( item )}
				<div class="p-5 rounded-3xl bg-subtle border border-border space-y-3">
					<div class="flex items-center justify-between">
						<Skeleton class="h-3 w-20" />
						<Skeleton class="h-11 w-11 rounded-2xl" />
					</div>
					<Skeleton class="h-7 w-16" />
					<Skeleton class="h-3 w-full" />
				</div>
			{/each}
		{:else}
			{#each kpiCards as card ( card.id )}
				{@const CardIcon = card.icon}
				<a
					href={ card.href }
					class="glow-card group p-5 rounded-3xl bg-subtle border border-border flex flex-col justify-between gap-3"
				>
					<div class="relative z-10 flex items-start justify-between gap-3">
						<div class="space-y-1 min-w-0">
							<span class="text-[11px] font-semibold text-muted-text uppercase tracking-wider block">
								{ card.title }
							</span>
							<span class="font-display font-bold text-3xl text-gold-500 group-hover:text-rose-500 transition-colors block">
								{ card.value }
							</span>
						</div>

						<div class="glow-icon-box relative z-10 w-11 h-11 rounded-2xl bg-linear-to-tr { card.gradient } border border-white/25 text-white flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(236,72,153,0.28)]">
							<CardIcon class="w-5 h-5" />
						</div>
					</div>

					<p class="relative z-10 text-[11px] text-secondary leading-relaxed line-clamp-2 pt-2 border-t border-border/50">
						{ card.subtitle }
					</p>
				</a>
			{/each}
		{/if}
	</section>

	<!-- 3. Quick Actions (5A) -->
	<section class="space-y-4">
		<div class="flex items-center justify-between">
			<h2 class="font-display font-bold text-lg text-gold-500">
				Acciones Rápidas
			</h2>
			<span class="text-xs text-muted-text hidden sm:inline">
				Accesos directos a creación y configuración
			</span>
		</div>

		<div class="grid grid-cols-2 sm:grid-cols-3 { clientEnv.IS_DEV ? 'lg:grid-cols-6' : 'lg:grid-cols-5' } gap-3">
			{#each quickActions as action ( action.label )}
				{@const ActionIcon = action.icon}
				<a
					href={ action.href }
					class="glow-interactive glow-pill-soft-hover group p-4 rounded-2xl bg-subtle border border-border flex flex-col items-center justify-center gap-2.5 text-center"
				>
					<span aria-hidden="true" class="glow-shimmer"></span>
					<div class="glow-icon-box glow-icon-box-inactive relative z-10 w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-400/25 text-rose-500 flex items-center justify-center">
						<ActionIcon class="w-4 h-4" />
					</div>
					<span class="relative z-10 text-xs font-semibold text-primary group-hover:text-gold-500 transition-colors">
						{ action.label }
					</span>
				</a>
			{/each}
		</div>
	</section>

	<!-- 4. Alertas Operativas ("Requiere Atención" 2A - 2D) -->
	<section class="grid grid-cols-1 lg:grid-cols-12 gap-6">
		<!-- Summary Alerts -->
		<div class="lg:col-span-7 glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-5">
			<div class="flex items-center justify-between gap-3 pb-3 border-b border-border/70">
				<div class="flex items-center gap-2.5">
					<span class="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-500 flex items-center justify-center">
						<AlertTriangle class="w-4 h-4" />
					</span>
					<div>
						<h2 class="font-display font-bold text-gold-500">
							Centro de Alertas del Catálogo
						</h2>
						<p class="text-[11px] text-secondary">
							Pendientes detectados en fotos, inventario, estados y taxonomía
						</p>
					</div>
				</div>

				<Badge variant={ dashboardData.alerts.length > 0 ? 'rose' : 'success' } size="sm" glow>
					{ dashboardData.alerts.length } { dashboardData.alerts.length === 1 ? 'alerta' : 'alertas' }
				</Badge>
			</div>

			{#if ( isInitialLoading )}
				<div class="space-y-3">
					{#each [ 1, 2, 3 ] as item ( item )}
						<Skeleton class="h-18 w-full rounded-2xl" />
					{/each}
				</div>
			{:else if ( dashboardData.alerts.length === 0 )}
				<div class="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-4">
					<span class="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
						<CheckCircle2 class="w-5 h-5" />
					</span>
					<div class="space-y-0.5">
						<p class="text-sm font-bold text-emerald-500">
							Todo el catálogo luce impecable
						</p>
						<p class="text-xs text-secondary">
							No hay variantes sin fotografía, sin stock o brechas en categorías y marcas.
						</p>
					</div>
				</div>
			{:else}
				<div class="space-y-3">
					{#each dashboardData.alerts as alert ( alert.id )}
						<div class="glow-interactive glow-pill-soft-hover group p-4 rounded-2xl bg-elevated/60 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
							<span aria-hidden="true" class="glow-shimmer"></span>
							<div class="relative z-10 space-y-1 min-w-0">
								<div class="flex items-center gap-2 flex-wrap">
									<span class="text-xs font-bold text-primary">
										{ alert.title }
									</span>
									<Badge variant={ getAlertBadgeVariant( alert.severity ) } size="sm">
										{ alert.count }
									</Badge>
								</div>
								<p class="text-[11px] text-secondary leading-relaxed">
									{ alert.description }
								</p>
							</div>

							<a
								href={ alert.href }
								class="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-subtle border border-border hover:border-rose-400/50 text-[11px] font-semibold text-rose-500 shrink-0 transition-colors"
							>
								<span>{ alert.actionLabel }</span>
								<ArrowRight class="w-3 h-3" />
							</a>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Specific Products Needing Attention -->
		<div class="lg:col-span-5 glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-5">
			<div class="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
				<div>
					<h2 class="font-display font-bold text-gold-500">
						Prendas por Revisar
					</h2>
					<p class="text-[11px] text-secondary">
						Acceso directo al editor para corregir faltantes
					</p>
				</div>
				<a
					href="/products"
					class="text-[11px] font-semibold text-rose-500 hover:underline inline-flex items-center gap-1"
				>
					<span>Ver todas</span>
					<ArrowRight class="w-3 h-3" />
				</a>
			</div>

			{#if ( isInitialLoading )}
				<div class="space-y-2.5">
					{#each [ 1, 2, 3, 4 ] as item ( item )}
						<Skeleton class="h-13 w-full rounded-2xl" />
					{/each}
				</div>
			{:else if ( dashboardData.productIssues.length === 0 )}
				<div class="py-10 text-center space-y-2">
					<span class="glow-sparkle inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 mx-auto">
						<Sparkles class="w-5 h-5" />
					</span>
					<p class="text-xs font-semibold text-primary">
						Sin prendas con alertas pendientes
					</p>
					<p class="text-[11px] text-muted-text">
						Todas las variantes tienen stock y fotografía asignada.
					</p>
				</div>
			{:else}
				<div class="space-y-2.5">
					{#each dashboardData.productIssues as issue ( issue.id )}
						<a
							href={ issue.href }
							class="glow-interactive glow-pill-hover group p-3 rounded-2xl bg-elevated/60 border border-border flex items-center justify-between gap-3"
						>
							<span aria-hidden="true" class="glow-shimmer"></span>
							<div class="relative z-10 min-w-0 space-y-0.5">
								<p class="text-xs font-bold text-primary truncate group-hover:text-rose-500 transition-colors">
									{ issue.name }
								</p>
								<div class="flex items-center gap-2 text-[10px] text-secondary">
									<span class="truncate">{ issue.brandName }</span>
									<span>·</span>
									<span class="font-semibold { issue.severity === 'danger' ? 'text-rose-500' : 'text-amber-500' }">
										{ issue.issueLabel }
									</span>
								</div>
							</div>

							<span class="relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-subtle border border-border text-[10px] font-semibold text-secondary group-hover:text-rose-500 group-hover:border-rose-400/40 shrink-0 transition-colors">
								<Edit2 class="w-3 h-3" />
								<span>Editar</span>
							</span>
						</a>
					{/each}
				</div>
			{/if}
		</div>
	</section>

	<!-- 5. Distribución y Salud del Catálogo (3A - 3D) -->
	<section class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
		<!-- 3A. Distribución por Género -->
		<div class="glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-5">
			<div class="flex items-center justify-between pb-3 border-b border-border/70">
				<div>
					<h2 class="font-display font-bold text-gold-500">
						Distribución por Género
					</h2>
					<p class="text-[11px] text-secondary">
						Composición actual del catálogo
					</p>
				</div>
				<Layers class="w-4 h-4 text-rose-500" />
			</div>

			{#if ( isInitialLoading )}
				<div class="space-y-4">
					{#each [ 1, 2, 3 ] as item ( item )}
						<Skeleton class="h-9 w-full rounded-xl" />
					{/each}
				</div>
			{:else}
				<div class="space-y-4">
					{#each dashboardData.genderBreakdown as item ( item.gender )}
						<div class="space-y-1.5">
							<div class="flex items-center justify-between text-xs">
								<span class="font-semibold text-primary">{ item.label }</span>
								<span class="text-secondary font-mono">
									<strong class="text-gold-500">{ item.count }</strong> ({ item.percent }%)
								</span>
							</div>
							<div class="h-2.5 w-full rounded-full bg-elevated border border-border/70 overflow-hidden">
								<div
									class="h-full rounded-full bg-linear-to-r { item.barClass } shadow-[0_0_12px_rgba(244,114,182,0.4)] transition-all duration-500"
									style="width: { item.percent }%;"
								></div>
							</div>
						</div>
					{/each}
				</div>

				<!-- 3D. Mini Salud de Taxonomía -->
				<div class="pt-4 border-t border-border/70 space-y-3">
					<div class="flex items-center justify-between">
						<span class="text-xs font-bold text-gold-500">
							Salud de Taxonomía
						</span>
						<a href="/colors" class="text-[11px] font-semibold text-rose-500 hover:underline">
							Ver colores
						</a>
					</div>

					<div class="grid grid-cols-3 gap-2 text-center">
						<a
							href="/colors"
							class="p-2.5 rounded-2xl bg-elevated/70 border border-border hover:border-rose-400/40 transition-colors"
						>
							<Palette class="w-3.5 h-3.5 text-rose-500 mx-auto mb-1" />
							<span class="block text-xs font-bold text-primary">{ dashboardData.taxonomy.activeColors }/{ dashboardData.taxonomy.totalColors }</span>
							<span class="block text-[10px] text-muted-text">Colores</span>
						</a>

						<a
							href="/categories"
							class="p-2.5 rounded-2xl bg-elevated/70 border border-border hover:border-rose-400/40 transition-colors"
						>
							<Ruler class="w-3.5 h-3.5 text-gold-500 mx-auto mb-1" />
							<span class="block text-xs font-bold text-primary">{ dashboardData.taxonomy.activeSizes }/{ dashboardData.taxonomy.totalSizes }</span>
							<span class="block text-[10px] text-muted-text">Tallas</span>
						</a>

						<a
							href="/attributes"
							class="p-2.5 rounded-2xl bg-elevated/70 border border-border hover:border-rose-400/40 transition-colors"
						>
							<Sliders class="w-3.5 h-3.5 text-rose-500 mx-auto mb-1" />
							<span class="block text-xs font-bold text-primary">{ dashboardData.taxonomy.filterableAttributes }/{ dashboardData.taxonomy.totalAttributes }</span>
							<span class="block text-[10px] text-muted-text">Filtrables</span>
						</a>
					</div>

					{#if ( dashboardData.taxonomy.sampleColors.length > 0 )}
						<div class="flex items-center gap-1.5 flex-wrap pt-1">
							{#each dashboardData.taxonomy.sampleColors as color ( color.id )}
								<Tooltip text="{ color.name } ({ color._count?.variants ?? 0 } variantes)">
									<span
										class="w-5 h-5 rounded-full border border-white/30 shadow-sm hover:scale-115 transition-transform cursor-default"
										style="background-color: { color.hex };"
									></span>
								</Tooltip>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</div>

		<!-- 3B. Top 5 Categorías -->
		<div class="glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-5">
			<div class="flex items-center justify-between pb-3 border-b border-border/70">
				<div>
					<h2 class="font-display font-bold text-gold-500">
						Top Categorías
					</h2>
					<p class="text-[11px] text-secondary">
						Categorías con mayor cantidad de prendas
					</p>
				</div>
				<a href="/categories" class="text-[11px] font-semibold text-rose-500 hover:underline">
					Gestionar
				</a>
			</div>

			{#if ( isInitialLoading )}
				<div class="space-y-3.5">
					{#each [ 1, 2, 3, 4, 5 ] as item ( item )}
						<Skeleton class="h-8 w-full rounded-xl" />
					{/each}
				</div>
			{:else if ( dashboardData.topCategories.length === 0 )}
				<p class="text-xs text-muted-text py-8 text-center">
					Sin categorías registradas todavía.
				</p>
			{:else}
				<div class="space-y-3.5">
					{#each dashboardData.topCategories as cat ( cat.id )}
						<div class="space-y-1.5">
							<div class="flex items-center justify-between text-xs gap-2">
								<div class="flex items-center gap-2 min-w-0">
									<span class="w-1.5 h-1.5 rounded-full shrink-0 { cat.isActive ? 'bg-rose-400 shadow-[0_0_8px_rgba(244,114,182,0.8)]' : 'bg-zinc-400' }"></span>
									<span class="font-semibold text-primary truncate">{ cat.name }</span>
								</div>
								<span class="font-mono text-gold-500 font-bold shrink-0">
									{ cat.count } { cat.count === 1 ? 'prenda' : 'prendas' }
								</span>
							</div>
							<div class="h-2 w-full rounded-full bg-elevated border border-border/60 overflow-hidden">
								<div
									class="h-full rounded-full bg-linear-to-r from-rose-600 via-rose-500 to-pink-400 shadow-[0_0_10px_rgba(244,114,182,0.38)] transition-all duration-500"
									style="width: { cat.count > 0 ? Math.max( cat.percent, 6 ) : 0 }%;"
								></div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<!-- 3C. Top 5 Marcas -->
		<div class="glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-5 md:col-span-2 xl:col-span-1">
			<div class="flex items-center justify-between pb-3 border-b border-border/70">
				<div>
					<h2 class="font-display font-bold text-gold-500">
						Top Marcas
					</h2>
					<p class="text-[11px] text-secondary">
						Diseñadores y marcas líderes del catálogo
					</p>
				</div>
				<a href="/brands" class="text-[11px] font-semibold text-rose-500 hover:underline">
					Gestionar
				</a>
			</div>

			{#if ( isInitialLoading )}
				<div class="space-y-3.5">
					{#each [ 1, 2, 3, 4, 5 ] as item ( item )}
						<Skeleton class="h-8 w-full rounded-xl" />
					{/each}
				</div>
			{:else if ( dashboardData.topBrands.length === 0 )}
				<p class="text-xs text-muted-text py-8 text-center">
					Sin marcas registradas todavía.
				</p>
			{:else}
				<div class="space-y-3.5">
					{#each dashboardData.topBrands as brand ( brand.id )}
						<div class="space-y-1.5">
							<div class="flex items-center justify-between text-xs gap-2">
								<div class="flex items-center gap-2 min-w-0">
									<span class="w-1.5 h-1.5 rounded-full shrink-0 { brand.isActive ? 'bg-gold-400 shadow-[0_0_8px_rgba(245,158,11,0.8)]' : 'bg-zinc-400' }"></span>
									<span class="font-semibold text-primary truncate">{ brand.name }</span>
								</div>
								<span class="font-mono text-gold-500 font-bold shrink-0">
									{ brand.count } { brand.count === 1 ? 'prenda' : 'prendas' }
								</span>
							</div>
							<div class="h-2 w-full rounded-full bg-elevated border border-border/60 overflow-hidden">
								<div
									class="h-full rounded-full bg-linear-to-r from-gold-600 via-gold-500 to-amber-400 shadow-[0_0_10px_rgba(212,175,55,0.38)] transition-all duration-500"
									style="width: { brand.count > 0 ? Math.max( brand.percent, 6 ) : 0 }%;"
								></div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</section>

	<!-- 6. Últimos Productos (4A) & Destacados/Ofertas (4B) -->
	<section class="grid grid-cols-1 xl:grid-cols-12 gap-6">
		<!-- 4A. Últimos Productos Registrados -->
		<div class="xl:col-span-7 glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-5">
			<div class="flex items-center justify-between pb-3 border-b border-border/70">
				<div>
					<h2 class="font-display font-bold text-gold-500">
						Últimos Productos Registrados
					</h2>
					<p class="text-[11px] text-secondary">
						Prendas creadas más recientemente en el sistema
					</p>
				</div>
				<a
					href="/products"
					class="text-[11px] font-semibold text-rose-500 hover:underline inline-flex items-center gap-1"
				>
					<span>Ir al catálogo</span>
					<ArrowRight class="w-3 h-3" />
				</a>
			</div>

			{#if ( isInitialLoading )}
				<div class="space-y-3">
					{#each [ 1, 2, 3, 4 ] as item ( item )}
						<Skeleton class="h-16 w-full rounded-2xl" />
					{/each}
				</div>
			{:else if ( dashboardData.recentProducts.length === 0 )}
				<div class="py-10 text-center space-y-2">
					<Package class="w-8 h-8 text-muted-text mx-auto opacity-50" />
					<p class="text-xs text-secondary">Aún no hay productos registrados.</p>
				</div>
			{:else}
				<div class="space-y-2.5">
					{#each dashboardData.recentProducts as product ( product.id )}
						{@const coverImg: ResolvedProductImage | null = getProductCoverImage( product )}
						{@const priceInfo: DashboardEffectivePrice = getEffectiveProductPrice( product )}
						{@const stockTotal: number = getProductTotalStock( product )}
						<a
							href="/products/editor/{ product.id }"
							class="glow-interactive glow-pill-soft-hover group p-3 rounded-2xl bg-elevated/60 border border-border flex items-center justify-between gap-3"
						>
							<span aria-hidden="true" class="glow-shimmer"></span>

							<div class="relative z-10 flex items-center gap-3 min-w-0">
								<div class="w-12 h-14 rounded-xl bg-subtle border border-border overflow-hidden shrink-0 flex items-center justify-center">
									{#if ( coverImg )}
										<img
											src={ coverImg.url }
											alt={ coverImg.altText }
											loading="lazy"
											class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
										/>
									{:else}
										<ImageOff class="w-4 h-4 text-muted-text" />
									{/if}
								</div>

								<div class="min-w-0 space-y-1">
									<div class="flex items-center gap-1.5 flex-wrap">
										<p class="text-xs font-bold text-primary group-hover:text-rose-500 transition-colors truncate max-w-52">
											{ product.name }
										</p>
										{#if ( product.isFeatured )}
											<Badge variant="rose" size="sm" class="text-[10px] py-0 px-1.5">Glow</Badge>
										{/if}
										{#if ( !product.isActive )}
											<Badge variant="neutral" size="sm" class="text-[10px] py-0 px-1.5">Inactivo</Badge>
										{/if}
									</div>

									<p class="text-[11px] text-secondary truncate">
										{ product.brand?.name ?? 'Sin marca' } · { product.subcategory?.name ?? product.category?.name ?? 'Catálogo' }
									</p>
								</div>
							</div>

							<div class="relative z-10 flex items-center gap-3 shrink-0">
								<div class="text-right">
									{#if ( priceInfo.hasDiscount && priceInfo.discount !== null )}
										<span class="block text-[10px] text-muted-text line-through font-mono">
											{ formatCurrencyCLP( priceInfo.base ) }
										</span>
										<span class="block text-xs font-bold text-rose-500 font-mono">
											{ formatCurrencyCLP( priceInfo.discount ) }
										</span>
									{:else}
										<span class="block text-xs font-bold text-gold-500 font-mono">
											{ formatCurrencyCLP( priceInfo.base ) }
										</span>
									{/if}
									<span class="block text-[10px] { stockTotal > 0 ? 'text-emerald-500' : 'text-rose-500' } font-semibold">
										{ stockTotal } u. stock
									</span>
								</div>

								<span class="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-xl bg-subtle border border-border text-secondary group-hover:text-rose-500 group-hover:border-rose-400/40 transition-colors">
									<Edit2 class="w-3.5 h-3.5" />
								</span>
							</div>
						</a>
					{/each}
				</div>
			{/if}
		</div>

		<!-- 4B. Destacados (Glow) & Ofertas + 6A. Equipo Admin -->
		<div class="xl:col-span-5 space-y-6">
			<!-- 4B. Destacados y Ofertas -->
			<div class="glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-4">
				<div class="flex items-center justify-between pb-3 border-b border-border/70">
					<div class="flex items-center gap-2">
						<span class="glow-sparkle inline-flex items-center justify-center text-rose-500">
							<Sparkles class="w-4 h-4" />
						</span>
						<div>
							<h2 class="font-display font-bold text-gold-500">
								Destacados Glow y Ofertas
							</h2>
							<p class="text-[11px] text-secondary">
								Prendas promocionadas en vitrina
							</p>
						</div>
					</div>

					<Badge variant="gold" size="sm">
						{ dashboardData.highlightProducts.length }
					</Badge>
				</div>

				{#if ( isInitialLoading )}
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						{#each [ 1, 2 ] as item ( item )}
							<Skeleton class="h-24 w-full rounded-2xl" />
						{/each}
					</div>
				{:else if ( dashboardData.highlightProducts.length === 0 )}
					<p class="text-xs text-muted-text py-6 text-center">
						No hay productos marcados como Glow o con descuento activo.
					</p>
				{:else}
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						{#each dashboardData.highlightProducts as product ( product.id )}
							{@const coverImg: ResolvedProductImage | null = getProductCoverImage( product )}
							{@const priceInfo: DashboardEffectivePrice = getEffectiveProductPrice( product )}
							<a
								href="/products/editor/{ product.id }"
								class="glow-card group p-3 rounded-2xl bg-elevated/60 border border-border flex items-center gap-3"
							>
								<div class="relative z-10 w-12 h-12 rounded-xl bg-subtle border border-border overflow-hidden shrink-0 flex items-center justify-center">
									{#if ( coverImg )}
										<img
											src={ coverImg.url }
											alt={ coverImg.altText }
											loading="lazy"
											class="w-full h-full object-cover"
										/>
									{:else}
										<Sparkles class="w-4 h-4 text-rose-500" />
									{/if}
								</div>

								<div class="relative z-10 min-w-0 flex-1 space-y-1">
									<p class="text-xs font-bold text-primary group-hover:text-rose-500 transition-colors truncate">
										{ product.name }
									</p>
									<div class="flex items-center gap-1.5 flex-wrap">
										{#if ( product.isFeatured )}
											<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase bg-rose-500/15 text-rose-500 border border-rose-400/30">
												<Sparkles class="w-2.5 h-2.5" />
												Glow
											</span>
										{/if}
										{#if ( priceInfo.hasDiscount && priceInfo.discount !== null )}
											<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-gold-500/15 text-gold-500 border border-gold-400/30">
												<Percent class="w-2.5 h-2.5" />
												{ formatCurrencyCLP( priceInfo.discount ) }
											</span>
										{:else}
											<span class="text-[11px] font-mono font-bold text-gold-500">
												{ formatCurrencyCLP( priceInfo.base ) }
											</span>
										{/if}
									</div>
								</div>
							</a>
						{/each}
					</div>
				{/if}
			</div>

			<!-- 6A. Equipo Administrativo -->
			<div class="glow-surface-panel bg-subtle border rounded-3xl p-6 space-y-4">
				<div class="flex items-center justify-between pb-3 border-b border-border/70">
					<div>
						<h2 class="font-display font-bold text-gold-500">
							Equipo Administrativo
						</h2>
						<p class="text-[11px] text-secondary">
							Cuentas con acceso al panel de control
						</p>
					</div>
					<a href="/users" class="text-[11px] font-semibold text-rose-500 hover:underline">
						Ver todos
					</a>
				</div>

				{#if ( isInitialLoading )}
					<div class="space-y-2.5">
						{#each [ 1, 2, 3 ] as item ( item )}
							<Skeleton class="h-12 w-full rounded-2xl" />
						{/each}
					</div>
				{:else if ( dashboardData.adminUsers.length === 0 )}
					<p class="text-xs text-muted-text py-4 text-center">
						Sin administradores registrados.
					</p>
				{:else}
					<div class="space-y-2.5">
						{#each dashboardData.adminUsers.slice( 0, 5 ) as admin ( admin.id )}
							<div class="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-elevated/50 border border-border/80">
								<div class="flex items-center gap-2.5 min-w-0">
									<div class="w-9 h-9 rounded-xl bg-linear-to-br from-rose-500/20 to-gold-500/20 border border-rose-400/30 flex items-center justify-center overflow-hidden shrink-0">
										{#if ( admin.avatarUrl )}
											<img
												src={ admin.avatarUrl }
												alt={ admin.name }
												class="w-full h-full object-cover"
											/>
										{:else}
											<span class="text-xs font-bold text-rose-500">
												{ getUserInitials( admin.name ) }
											</span>
										{/if}
									</div>

									<div class="min-w-0">
										<p class="text-xs font-bold text-primary truncate">
											{ admin.name }
										</p>
										<p class="text-[10px] text-muted-text truncate">
											{ admin.email }
										</p>
									</div>
								</div>

								<div class="flex items-center gap-2 shrink-0">
									{#if ( admin.role === 'SUPER_ADMIN' )}
										<Badge variant="gold" size="sm" class="gap-1 text-[10px]">
											<Crown class="w-3 h-3" />
											<span>Super Admin</span>
										</Badge>
									{:else}
										<Badge variant="rose" size="sm" class="gap-1 text-[10px]">
											<Shield class="w-3 h-3" />
											<span>Admin</span>
										</Badge>
									{/if}

									<span
										title={ admin.isActive ? 'Activo' : 'Inactivo' }
										class="w-2 h-2 rounded-full { admin.isActive ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.85)]' : 'bg-zinc-400' }"
									></span>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	</section>

	<!-- 7. External links / Public Storefront (5B) -->
	<section class="glow-card p-6 rounded-3xl bg-subtle border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
		<div class="relative z-10 space-y-1">
			<span class="text-xs font-bold text-gold-500 block">
				Catálogo Público
			</span>
			<span class="text-xs text-secondary block">
				Visualiza cómo los clientes ven los productos y colecciones en tiempo real.
			</span>
		</div>

		<a
			href="http://localhost:5173"
			target="_blank"
			rel="noreferrer"
			class="glow-interactive glow-pill-soft-hover group relative z-10 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-elevated border border-border text-xs font-semibold text-primary cursor-pointer"
		>
			<span aria-hidden="true" class="glow-shimmer"></span>
			<span class="relative z-10">Abrir Catálogo (5173)</span>
			<ExternalLink class="relative z-10 w-3.5 h-3.5 text-rose-500" />
		</a>
	</section>
</div>
