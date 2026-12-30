<script lang="ts">
	import { onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		Package,
		Search,
		Plus,
		Download,
		CircleAlert,
		ChevronLeft,
		ChevronRight,
	}                   from '@lucide/svelte';
	import {
        createQuery,
        createMutation,
        useQueryClient
    }                   from '@tanstack/svelte-query';
	import toast        from 'svelte-5-french-toast';

	import {
		getProducts,
		deleteProduct,
	}                                   from '$lib/services/product.service';
	import type {
        PaginatedProductsResponse,
        ProductWithRelations
    }                                   from '$lib/types/product';
	import type { ProductFilterState }  from '$lib/types/filters';
    import Button                       from '$lib/components/ui/Button.svelte';
	import Skeleton                     from '$lib/components/ui/Skeleton.svelte';
	import ProductCardAdmin             from '$lib/components/products/ProductCardAdmin.svelte';
	import DeleteProductDialog          from '$lib/components/products/DeleteProductDialog.svelte';
	import ProductFilters               from '$lib/components/products/ProductFilters.svelte';
	import ExportProductsDialog         from '$lib/components/products/ExportProductsDialog.svelte';


    let searchQuery     = $state<string>( '' );
	let debouncedSearch = $state<string>( '' );


	let filters = $state<ProductFilterState>({
		query           : '',
		status          : 'ACTIVE',
		genders         : [],
		categorySlug    : undefined,
		subcategorySlug : undefined,
		brandSlugs      : [],
		colorFamilies   : [],
		attributes      : {},
		priceMin        : undefined,
		priceMax        : undefined,
		onlyOnSale      : false,
		onlyInStock     : false,
		sort            : 'recientes',
		page            : 1,
		pageSize        : 12,
	});

	// Modal States
	let isDeleteDialogOpen  = $state<boolean>( false );
	let productToDelete     = $state<ProductWithRelations | null>( null );
	let isExportDialogOpen  = $state<boolean>( false );


	const queryClient = useQueryClient();


    let debounceTimeout: ReturnType<typeof setTimeout> | undefined;

	onDestroy( (): void => {
		clearTimeout( debounceTimeout );
	});


    const handleSearchInput = ( e: Event ): void => {
		const target = e.target as HTMLInputElement;

        searchQuery = target.value;

        clearTimeout( debounceTimeout );

        debounceTimeout = setTimeout( (): void => {
			debouncedSearch = searchQuery;
			filters.query   = debouncedSearch;
			filters.page    = 1;
		}, 300 );
	};

	const productsQuery = createQuery( () => ({
		queryKey : [
			'products',
			{
				page            : filters.page,
				pageSize        : filters.pageSize,
				query           : debouncedSearch,
				status          : filters.status,
				genders         : filters.genders,
				categorySlug    : filters.categorySlug,
				subcategorySlug : filters.subcategorySlug,
				brandSlugs      : filters.brandSlugs,
				colorFamilies   : filters.colorFamilies,
				attributes      : filters.attributes,
				priceMin        : filters.priceMin,
				priceMax        : filters.priceMax,
				onlyOnSale      : filters.onlyOnSale,
				onlyInStock     : filters.onlyInStock,
				sort            : filters.sort,
			},
		],
		queryFn  : async (): Promise<PaginatedProductsResponse> => {
			return await getProducts({
				page            : filters.page,
				pageSize        : filters.pageSize,
				query           : debouncedSearch,
				status          : filters.status,
				genders         : filters.genders,
				categorySlug    : filters.categorySlug,
				subcategorySlug : filters.subcategorySlug,
				brandSlugs      : filters.brandSlugs,
				colorFamilies   : filters.colorFamilies,
				attributes      : filters.attributes,
				priceMin        : filters.priceMin,
				priceMax        : filters.priceMax,
				onlyOnSale      : filters.onlyOnSale,
				onlyInStock     : filters.onlyInStock,
				sort            : filters.sort,
			});
		},
	}));

	const handleFilterChange = ( updated: Partial<ProductFilterState> ): void => {
		filters = {
			...filters,
			...updated,
		};
	};

	const handleResetFilters = (): void => {
		searchQuery = '';
		debouncedSearch = '';
		filters = {
			query           : '',
			status          : 'ACTIVE',
			genders         : [],
			categorySlug    : undefined,
			subcategorySlug : undefined,
			brandSlugs      : [],
			colorFamilies   : [],
			attributes      : {},
			priceMin        : undefined,
			priceMax        : undefined,
			onlyOnSale      : false,
			onlyInStock     : false,
			sort            : 'recientes',
			page            : 1,
			pageSize        : 12,
		};
	};

	const deleteMutationInstance = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteProduct( id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Producto eliminado correctamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'products' ] });
			isDeleteDialogOpen = false;
			productToDelete = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al eliminar el producto';
			toast.error( msg );
		},
	}) );

	// Navigation & Modal Handlers
	const handleOpenCreate = (): void => {
		void goto( '/products/editor' );
	};

	const handleOpenEdit = ( product: ProductWithRelations ): void => {
		void goto( `/products/editor/${ product.id }` );
	};

	const handleOpenDelete = ( product: ProductWithRelations ): void => {
		productToDelete = product;
		isDeleteDialogOpen = true;
	};

	const handleConfirmDelete = async ( id: string ): Promise<void> => {
		await deleteMutationInstance.mutateAsync( id );
	};

	const productsList = $derived<ProductWithRelations[]>(
		productsQuery.data?.items ?? productsQuery.data?.products ?? []
	);

	const totalPages = $derived<number>( productsQuery.data?.totalPages ?? 1 );
	const totalItems = $derived<number>(
		productsQuery.data?.total ?? productsQuery.data?.totalCount ?? productsList.length
	);
</script>

<svelte:head>
	<title>Productos | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
		<div class="space-y-1">
			<div class="inline-flex items-center gap-2 text-rose-500 font-semibold text-xs tracking-wider uppercase">
				<Package class="w-4 h-4" />
				<span>Catálogo</span>
			</div>
			<h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500">
				Productos
			</h1>
			<p class="text-xs sm:text-sm text-secondary">
				Gestiona el inventario, colecciones, precios y disponibilidad de las prendas.
			</p>
		</div>

		<div class="flex items-center gap-3">
			<Button
				variant="secondary"
				size="md"
				onclick={ () => ( isExportDialogOpen = true ) }
				class="gap-2 border-border hover:border-rose-500/50"
			>
				<Download class="w-4 h-4 text-rose-500" />
				<span>Exportar</span>
			</Button>

			<Button
				variant="primary"
				size="md"
				onclick={ handleOpenCreate }
				class="gap-2 shadow-lg shadow-rose-500/20 glow-rose"
			>
				<Plus class="w-4 h-4" />
				<span>Nuevo Producto</span>
			</Button>
		</div>
	</div>

	<!-- Main 2-Column Responsive Layout -->
	<div class="flex flex-col lg:flex-row items-start gap-8">
		<!-- Left Column: Fixed / Sticky Real-Time Filters -->
		<div class="w-full lg:w-72 xl:w-80 shrink-0 lg:sticky lg:top-20 self-start">
			<ProductFilters
				{ filters }
				onchange={ handleFilterChange }
				onreset={ handleResetFilters }
			/>
		</div>

		<!-- Right Column: Search, Product Cards Grid, Pagination -->
		<div class="flex-1 min-w-0 space-y-6 w-full">
			<!-- Search & Stats Bar -->
			<div class="p-4 rounded-3xl bg-subtle border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
				<div class="relative w-full sm:w-96">
					<Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-text pointer-events-none" />
					<input
						type="text"
						value={ searchQuery }
						oninput={ handleSearchInput }
						placeholder="Buscar por prenda, marca o categoría..."
						class="glow-field w-full pl-10 pr-4 py-2.5 rounded-2xl bg-elevated border border-border text-xs sm:text-sm text-primary"
					/>
				</div>

				<div class="text-xs text-secondary w-full sm:w-auto text-right">
					{#if ( productsQuery.isSuccess )}
						Total: <span class="font-bold text-gold-500">{ totalItems }</span> prendas registradas
					{/if}
				</div>
			</div>

			<!-- Content Area: Responsive Grid -->
			{#if ( productsQuery.isLoading )}
				<!-- Loading Skeleton Grid -->
				<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
					{#each [ 1, 2, 3, 4, 5, 6, 7, 8 ] as _ ( _ )}
						<div class="p-4 rounded-3xl bg-subtle border border-border space-y-4">
							<Skeleton class="w-full aspect-3/4" rounded="2xl" />
							<div class="space-y-2">
								<Skeleton class="w-1/3 h-3" rounded="md" />
								<Skeleton class="w-3/4 h-4" rounded="md" />
								<Skeleton class="w-1/2 h-4" rounded="md" />
							</div>
						</div>
					{/each}
				</div>
			{:else if ( productsQuery.isError )}
				<!-- Error State -->
				<div class="p-12 rounded-3xl bg-subtle border border-rose-500/20 text-center space-y-4">
					<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
						<CircleAlert class="w-6 h-6" />
					</div>
					<div class="space-y-1">
						<h3 class="font-bold text-base">No se pudieron cargar los productos</h3>
						<p class="text-xs text-secondary max-w-sm mx-auto">
							{ productsQuery.error instanceof Error ? productsQuery.error.message : 'Error inesperado al conectar con el servidor central.' }
						</p>
					</div>
					<Button
						variant="outline"
						size="sm"
						onclick={ () => productsQuery.refetch() }
					>
						Reintentar
					</Button>
				</div>
			{:else if ( productsList.length === 0 )}
				<!-- Empty State -->
				<div class="p-16 rounded-3xl bg-subtle border border-border text-center space-y-4">
					<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
						<Package class="w-8 h-8 opacity-80" />
					</div>

					<div class="space-y-1.5 max-w-sm mx-auto">
						<h3 class="font-bold text-gold-500">No hay productos con los filtros aplicados</h3>

						<p class="text-xs text-secondary leading-relaxed">
							Prueba ajustando los filtros laterales o los términos de búsqueda para encontrar lo que buscas.
						</p>
					</div>

					<Button
						variant="secondary"
						size="sm"
						onclick={ handleResetFilters }
						class="mt-2"
					>
						Restablecer Filtros
					</Button>
				</div>
			{:else}
				<!-- Responsive Grid with GlowByAri Cards -->
				<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
					{#each productsList as product ( product.id )}
						<ProductCardAdmin
							{ product }
							onEdit={ handleOpenEdit }
							onDelete={ handleOpenDelete }
						/>
					{/each}
				</div>

				<!-- Pagination Footer -->
				{#if ( totalPages > 1 )}
					<div class="p-4 rounded-3xl bg-subtle border border-border flex items-center justify-between">
						<span class="text-xs text-secondary">
							Página <span class="font-bold text-gold-500">{ filters.page }</span> de <span class="font-bold text-gold-500">{ totalPages }</span>
						</span>

						<div class="flex items-center gap-2">
							<Button
								variant="secondary"
								size="sm"
								disabled={ filters.page <= 1 }
								onclick={ () => { filters.page -= 1; } }
								class="gap-1"
							>
								<ChevronLeft class="w-3.5 h-3.5" />
								<span>Anterior</span>
							</Button>

							<Button
								variant="secondary"
								size="sm"
								disabled={ filters.page >= totalPages }
								onclick={ () => { filters.page += 1; } }
								class="gap-1"
							>
								<span>Siguiente</span>
								<ChevronRight class="w-3.5 h-3.5" />
							</Button>
						</div>
					</div>
				{/if}
			{/if}
		</div>
	</div>
</div>

<!-- Delete Confirmation Dialog -->
<DeleteProductDialog
	open={ isDeleteDialogOpen }
	product={ productToDelete }
	isPending={ deleteMutationInstance.isPending }
	onConfirm={ handleConfirmDelete }
	onClose={ () => { isDeleteDialogOpen = false; productToDelete = null; } }
/>

<!-- Export Catalog Dialog (Popup) -->
<ExportProductsDialog
	open={ isExportDialogOpen }
	onclose={ () => ( isExportDialogOpen = false ) }
	currentProducts={ productsList }
	{ filters }
/>
