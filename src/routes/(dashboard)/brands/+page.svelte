<script lang="ts">
	import {
		Tag,
		Plus,
		Download,
		CircleAlert,
	}               from '@lucide/svelte';
	import {
        createQuery,
        createMutation,
        useQueryClient
    }               from '@tanstack/svelte-query';
	import toast    from 'svelte-5-french-toast';

	import {
        getBrands,
		createBrand,
		updateBrand,
		deleteBrand,
	}                           from '$lib/services/brand.service';
	import type {
        BrandWithCounts,
		BrandFilterState,
		CreateBrandDto,
		UpdateBrandDto,
	}                           from '$lib/types/brand';
    import Button               from '$lib/components/ui/Button.svelte';
    import Skeleton             from '$lib/components/ui/Skeleton.svelte';
	import BrandFilters         from '$lib/components/brands/BrandFilters.svelte';
	import BrandCardAdmin       from '$lib/components/brands/BrandCardAdmin.svelte';
	import BrandDialog          from '$lib/components/brands/BrandDialog.svelte';
	import DeleteBrandDialog    from '$lib/components/brands/DeleteBrandDialog.svelte';
	import ExportBrandsDialog   from '$lib/components/brands/ExportBrandsDialog.svelte';


    const queryClient = useQueryClient();

	// Local Filter State
	let filters = $state<BrandFilterState>({
		query  : '',
		status : 'ALL',
		sort   : 'nombre-asc',
	});

	// Dialog States
	let isBrandDialogOpen   = $state<boolean>( false );
	let selectedBrand       = $state<BrandWithCounts | null>( null );
	let isDeleteDialogOpen  = $state<boolean>( false );
	let brandToDelete       = $state<BrandWithCounts | null>( null );
	let isExportDialogOpen  = $state<boolean>( false );

	// TanStack Query for Brands
	const brandsQuery = createQuery( () => ({
		queryKey : [ 'brands', filters.query, filters.status ],
		queryFn  : async (): Promise<BrandWithCounts[]> => {
			return await getBrands({
				query  : filters.query || undefined,
				status : filters.status,
			});
		},
	}));

	// Mutations
	const createBrandMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateBrandDto ): Promise<void> => {
			await createBrand( dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Marca creada exitosamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'brands' ] });
		},
		onError : ( error: Error ): void => {
			toast.error( error.message || 'Error al crear la marca' );
		},
	}) );


    const updateBrandMutation = createMutation( () => ({
		mutationFn : async ( payload: { id: string; dto: UpdateBrandDto } ): Promise<void> => {
			await updateBrand( payload.id, payload.dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Marca actualizada exitosamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'brands' ] });
		},
		onError : ( error: Error ): void => {
			toast.error( error.message || 'Error al actualizar la marca' );
		},
	}));


    const deleteBrandMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteBrand( id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Marca eliminada exitosamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'brands' ] });
		},
		onError : ( error: Error ): void => {
			toast.error( error.message || 'Error al eliminar la marca' );
		},
	}));

	// Handlers
	const handleOpenCreateBrand = (): void => {
		selectedBrand       = null;
		isBrandDialogOpen   = true;
	};


    const handleOpenEditBrand = ( brand: BrandWithCounts ): void => {
		selectedBrand       = brand;
		isBrandDialogOpen   = true;
	};


	const handleOpenDeleteBrand = ( brand: BrandWithCounts ): void => {
		brandToDelete       = brand;
		isDeleteDialogOpen  = true;
	};


    const handleBrandDialogSubmit = async ( dto: CreateBrandDto | UpdateBrandDto ): Promise<void> => {
		if ( selectedBrand ) {
			await updateBrandMutation.mutateAsync({
				id  : selectedBrand.id,
				dto : dto as UpdateBrandDto,
			});
		} else {
			await createBrandMutation.mutateAsync( dto as CreateBrandDto );
		}
	};

	// Sorted data list
	const rawBrands = $derived<BrandWithCounts[]>( brandsQuery.data ?? [] );
	const sortedBrands = $derived.by<BrandWithCounts[]>( (): BrandWithCounts[] => {
		const list: BrandWithCounts[] = [ ...rawBrands ];

        switch ( filters.sort ) {
			case 'nombre-desc'    : return list.sort( ( a, b ) => b.name.localeCompare( a.name ) );
			case 'recientes'      : return list.sort( ( a, b ) => new Date( b.createdAt ).getTime() - new Date( a.createdAt ).getTime() );
			case 'productos-desc' : return list.sort( ( a, b ) => ( b._count?.products ?? 0 ) - ( a._count?.products ?? 0 ) );
			default               : return list.sort( ( a, b ) => a.name.localeCompare( b.name ) );
		}
	});
</script>

<svelte:head>
	<title>Marcas | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8">
	<!-- Page Header -->
	<div class="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-2">
		<div class="space-y-1">
			<div class="inline-flex items-center gap-2 text-rose-500 font-semibold text-xs tracking-wider uppercase">
				<Tag class="w-4 h-4" />

                <span>Fabricantes y Diseñadores</span>
			</div>

            <h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500">
				Marcas
			</h1>

            <p class="text-xs sm:text-sm text-secondary">
				Gestiona las marcas, fabricantes y casas de diseño asociadas a las prendas de GlowByAri.
			</p>
		</div>

		<!-- Action Buttons -->
		<div class="flex items-center gap-3">
			<Button
				variant = "outline"
				size    = "sm"
				onclick = { () => ( isExportDialogOpen = true ) }
				class   = "gap-2 text-xs"
			>
				<Download class="w-4 h-4" />

                <span>Exportar</span>
			</Button>

			<Button
				variant = "primary"
				size    = "sm"
				onclick = { handleOpenCreateBrand }
				class   = "gap-2 text-xs shadow-md shadow-rose-500/20"
			>
				<Plus class="w-4 h-4" />
				<span>Nueva Marca</span>
			</Button>
		</div>
	</div>

	<!-- Main Layout: Horizontal Filters + 4-Col Cards Grid -->
	<div class="space-y-6">
		<!-- Top Horizontal Filters Bar -->
		<BrandFilters
			{ filters }
			totalCount  = { sortedBrands.length }
			onchange    = { ( updated ) => { filters = { ...filters, ...updated }; } }
			onreset     = { () => { filters = { query: '', status: 'ALL', sort: 'nombre-asc' }; } }
		/>

		<!-- Cards Grid -->
		<div class="space-y-6 w-full">
			{#if ( brandsQuery.isLoading )}
				<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
					{#each [ 1, 2, 3, 4, 5, 6, 7, 8 ] as _ ( _ )}
						<div class="p-5 rounded-3xl bg-subtle border border-border space-y-4">
							<div class="flex items-center gap-3">
								<Skeleton class="w-10 h-10" rounded="2xl" />

                                <div class="space-y-2 flex-1">
									<Skeleton class="w-2/3 h-4" rounded="md" />

                                    <Skeleton class="w-1/3 h-3" rounded="md" />
								</div>
							</div>

                            <div class="space-y-2 pt-2">
								<Skeleton class="w-full h-3" rounded="md" />

                                <Skeleton class="w-3/4 h-3" rounded="md" />
							</div>
						</div>
					{/each}
				</div>
			{:else if ( brandsQuery.isError )}
				<div class="p-12 rounded-3xl bg-subtle border border-rose-500/20 text-center space-y-4">
					<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
						<CircleAlert class="w-6 h-6" />
					</div>

                    <div class="space-y-1">
						<h3 class="font-bold text-gold-500">No se pudieron cargar las marcas</h3>

                        <p class="text-xs text-secondary">
							{ brandsQuery.error instanceof Error ? brandsQuery.error.message : 'Error inesperado al conectar con el servidor.' }
						</p>
					</div>

                    <Button
						variant = "outline"
						size    = "sm"
						onclick = { () => brandsQuery.refetch() }
					>
						Reintentar
					</Button>
				</div>
			{:else if ( sortedBrands.length === 0 )}
				<div class="p-16 rounded-3xl bg-subtle border border-border text-center space-y-4">
					<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
						<Tag class="w-8 h-8 opacity-80" />
					</div>

                    <div class="space-y-1.5 max-w-sm mx-auto">
						<h3 class="font-bold text-gold-500">No hay marcas que coincidan</h3>

                        <p class="text-xs text-secondary leading-relaxed">
							{ filters.query ? 'No se encontraron resultados para tu búsqueda. Prueba con otros términos.' : 'Aún no hay marcas registradas en el catálogo.' }
						</p>
					</div>

                    {#if ( !filters.query )}
						<Button
							variant = "primary"
							size    = "sm"
							onclick = { handleOpenCreateBrand }
							class   = "gap-2 mt-2"
						>
							<Plus class="w-4 h-4" />
							<span>Crear Primera Marca</span>
						</Button>
					{/if}
				</div>
			{:else}
				<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
					{#each sortedBrands as brand ( brand.id )}
						<BrandCardAdmin
							{ brand }
							onEdit={ handleOpenEditBrand }
							onDelete={ handleOpenDeleteBrand }
						/>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</div>

<!-- Brand Create / Edit Dialog -->
<BrandDialog
	open        = { isBrandDialogOpen }
	brand       = { selectedBrand }
	isPending   = { createBrandMutation.isPending || updateBrandMutation.isPending }
	onSubmit    = { handleBrandDialogSubmit }
	onClose     = { () => { isBrandDialogOpen = false; selectedBrand = null; } }
/>

<!-- Delete Brand Dialog (with Option A safe deletion check) -->
<DeleteBrandDialog
	open        = { isDeleteDialogOpen }
	brand       = { brandToDelete }
	isPending   = { deleteBrandMutation.isPending }
	onConfirm   = { async ( id: string ) => { await deleteBrandMutation.mutateAsync( id ); } }
	onClose     = { () => { isDeleteDialogOpen = false; brandToDelete = null; } }
/>

<!-- Export Brands Dialog (Dual Mode) -->
<ExportBrandsDialog
	open            = { isExportDialogOpen }
	onclose         = { () => ( isExportDialogOpen = false ) }
	currentBrands   = { sortedBrands }
	{ filters }
/>
