<script lang="ts">
	import {
		FolderTree,
		Tag,
		Ruler,
		Plus,
		Download,
		CircleAlert,
		Sparkles,
	}                   from '@lucide/svelte';
	import {
        createQuery,
        createMutation,
        useQueryClient
    }                   from '@tanstack/svelte-query';
	import toast        from 'svelte-5-french-toast';

	import {
		getCategories,
		createCategory,
		updateCategory,
		deleteCategory,
	}                                   from '$lib/services/category.service';
	import {
		getSubcategories,
		createSubcategory,
		updateSubcategory,
		setSubcategorySizes,
		deleteSubcategory,
	}                                   from '$lib/services/subcategory.service';
	import {
		getSizes,
		createSize,
		updateSize,
		deleteSize,
		downloadSizesExportServer,
	}                                   from '$lib/services/size.service';
	import type {
		CategoryWithCounts,
		SubcategoryWithRelations,
		Subcategory,
		CategoryFilterState,
		SubcategoryFilterState,
		CreateCategoryDto,
		UpdateCategoryDto,
		CreateSubcategoryDto,
		UpdateSubcategoryDto,
	}                                   from '$lib/types/category';
	import type {
		SizeItem,
		SizeFilterState,
		CreateSizeDto,
		UpdateSizeDto,
	}                                   from '$lib/types/size';
    import Button                       from '$lib/components/ui/Button.svelte';
	import Skeleton                     from '$lib/components/ui/Skeleton.svelte';
	import ExportDialog                 from '$lib/components/ui/ExportDialog.svelte';
	import CategoryCardAdmin            from '$lib/components/categories/CategoryCardAdmin.svelte';
	import CategoryFilters              from '$lib/components/categories/CategoryFilters.svelte';
	import CategoryDialog               from '$lib/components/categories/CategoryDialog.svelte';
	import DeleteCategoryDialog         from '$lib/components/categories/DeleteCategoryDialog.svelte';
	import ExportCategoriesDialog       from '$lib/components/categories/ExportCategoriesDialog.svelte';
	import SubcategoryCardAdmin         from '$lib/components/subcategories/SubcategoryCardAdmin.svelte';
	import SubcategoryFilters           from '$lib/components/subcategories/SubcategoryFilters.svelte';
	import SubcategoryDialog            from '$lib/components/subcategories/SubcategoryDialog.svelte';
	import SubcategorySizesDialog       from '$lib/components/subcategories/SubcategorySizesDialog.svelte';
	import DeleteSubcategoryDialog      from '$lib/components/subcategories/DeleteSubcategoryDialog.svelte';
	import ExportSubcategoriesDialog    from '$lib/components/subcategories/ExportSubcategoriesDialog.svelte';
	import SizeCardAdmin                from '$lib/components/sizes/SizeCardAdmin.svelte';
	import SizeFilters                  from '$lib/components/sizes/SizeFilters.svelte';
	import SizeDialog                   from '$lib/components/sizes/SizeDialog.svelte';
	import DeleteSizeDialog             from '$lib/components/sizes/DeleteSizeDialog.svelte';


    type ActiveTab = 'categories' | 'subcategories' | 'sizes';


    let activeTab = $state<ActiveTab>( 'categories' );

	// Filter states
	let categoryFilters = $state<CategoryFilterState>({
		query            : '',
		status           : 'ALL',
		hasSubcategories : 'ALL',
		sort             : 'nombre-asc',
	});


    let subcategoryFilters = $state<SubcategoryFilterState>({
		query      : '',
		categoryId : undefined,
		status     : 'ALL',
		sort       : 'nombre-asc',
	});


    let sizeFilters = $state<SizeFilterState>({
		query         : '',
		status        : 'ALL',
		subcategoryId : 'ALL',
		sort          : 'orden-asc',
	});

	// Dialog states: Categories
	let isCategoryDialogOpen        = $state<boolean>( false );
	let selectedCategory            = $state<CategoryWithCounts | null>( null );
	let isDeleteCategoryDialogOpen  = $state<boolean>( false );
	let categoryToDelete            = $state<CategoryWithCounts | null>( null );
	let isExportCatDialogOpen       = $state<boolean>( false );

	// Dialog states: Subcategories
	let isSubcategoryDialogOpen     = $state<boolean>( false );
	let selectedSubcategory         = $state<SubcategoryWithRelations | null>( null );
	let fixedCategoryIdForSubcat    = $state<string | null>( null );
	let isDeleteSubcatDialogOpen    = $state<boolean>( false );
	let subcategoryToDelete         = $state<SubcategoryWithRelations | null>( null );
	let isExportSubcatDialogOpen    = $state<boolean>( false );
	let isSubcatSizesDialogOpen     = $state<boolean>( false );
	let subcatForSizes              = $state<SubcategoryWithRelations | null>( null );

	// Dialog states: Sizes
	let isSizeDialogOpen            = $state<boolean>( false );
	let selectedSize                = $state<SizeItem | null>( null );
	let isDeleteSizeDialogOpen      = $state<boolean>( false );
	let sizeToDelete                = $state<SizeItem | null>( null );
	let isExportSizesDialogOpen     = $state<boolean>( false );


	const queryClient = useQueryClient();

	// Queries
	const categoriesQuery = createQuery( () => ({
		queryKey : [
			'categories',
			{
				query            : categoryFilters.query,
				status           : categoryFilters.status,
				hasSubcategories : categoryFilters.hasSubcategories,
			},
		],
		queryFn  : async (): Promise<CategoryWithCounts[]> => {
			return await getCategories({
				query            : categoryFilters.query,
				status           : categoryFilters.status,
				hasSubcategories : categoryFilters.hasSubcategories,
			});
		},
	}));


    const subcategoriesQuery = createQuery( () => ({
		queryKey : [
			'subcategories',
			{
				query      : subcategoryFilters.query,
				categoryId : subcategoryFilters.categoryId,
				status     : subcategoryFilters.status,
			},
		],
		queryFn  : async (): Promise<SubcategoryWithRelations[]> => {
			return await getSubcategories({
				query      : subcategoryFilters.query,
				categoryId : subcategoryFilters.categoryId,
				status     : subcategoryFilters.status,
			});
		},
	}));


    const sizesQuery = createQuery( () => ({
		queryKey : [
			'sizes',
			{
				query         : sizeFilters.query,
				status        : sizeFilters.status,
				subcategoryId : sizeFilters.subcategoryId,
			},
		],
		queryFn  : async (): Promise<SizeItem[]> => {
			return await getSizes({
				query         : sizeFilters.query || undefined,
				status        : sizeFilters.status,
				subcategoryId : sizeFilters.subcategoryId,
			});
		},
	}));

	// Category Mutations
	const createCategoryMutation = createMutation( () => ({
		mutationFn : async ({ dto, pendingSubcategories }: { dto: CreateCategoryDto; pendingSubcategories?: string[] }): Promise<void> => {
			const created = await createCategory( dto );

            if ( pendingSubcategories && pendingSubcategories.length > 0 ) {
				for ( const subName of pendingSubcategories ) {
					const slug: string = subName.toLowerCase().trim().replace( /[^a-z0-9]+/g, '-' );

                    await createSubcategory({
						categoryId : created.id,
						name       : subName,
						slug,
						isActive   : true,
					});
				}
			}
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Categoría creada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
			]);

            isCategoryDialogOpen    = false;
			selectedCategory        = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al registrar categoría';
			toast.error( msg );
		},
	}));


    const updateCategoryMutation = createMutation( () => ({
		mutationFn : async ({ id, dto, pendingSubcategories }: { id: string; dto: UpdateCategoryDto; pendingSubcategories?: string[] }): Promise<void> => {
			await updateCategory( id, dto );

            if ( pendingSubcategories && pendingSubcategories.length > 0 ) {
				for ( const subName of pendingSubcategories ) {

                    const slug: string = subName.toLowerCase().trim().replace( /[^a-z0-9]+/g, '-' );

                    await createSubcategory({
						categoryId : id,
						name       : subName,
						slug,
						isActive   : true,
					});
				}
			}
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Categoría actualizada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
			]);

            isCategoryDialogOpen    = false;
			selectedCategory        = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al actualizar categoría';
			toast.error( msg );
		},
	}));


    const deleteCategoryMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteCategory( id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Categoría eliminada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
			]);

            isDeleteCategoryDialogOpen  = false;
			categoryToDelete            = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al eliminar categoría';
			toast.error( msg );
		},
	}));

	// Subcategory Mutations
	const createSubcatMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateSubcategoryDto ): Promise<void> => {
			await createSubcategory( dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Subcategoría creada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
			]);

            isSubcategoryDialogOpen     = false;
			selectedSubcategory         = null;
			fixedCategoryIdForSubcat    = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al crear subcategoría';
			toast.error( msg );
		},
	}));


    const updateSubcatMutation = createMutation( () => ({
		mutationFn : async ({ id, dto }: { id: string; dto: UpdateSubcategoryDto }): Promise<void> => {
			await updateSubcategory( id, dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Subcategoría actualizada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
			]);

            isSubcategoryDialogOpen     = false;
			selectedSubcategory         = null;
			fixedCategoryIdForSubcat    = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al actualizar subcategoría';
			toast.error( msg );
		},
	}));


    const deleteSubcatMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteSubcategory( id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Subcategoría eliminada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
			]);

            isDeleteSubcatDialogOpen    = false;
			subcategoryToDelete         = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al eliminar subcategoría';
			toast.error( msg );
		},
	}));


    const setSubcatSizesMutation = createMutation( () => ({
		mutationFn : async ({ id, sizeIds }: { id: string; sizeIds: string[] }): Promise<void> => {
			await setSubcategorySizes( id, sizeIds );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Tallas de la subcategoría actualizadas' );
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'sizes' ] }),
			]);
			isSubcatSizesDialogOpen = false;
			subcatForSizes          = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al actualizar tallas de la subcategoría';
			toast.error( msg );
		},
	}));

	// Size Mutations
	const createSizeMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateSizeDto ): Promise<void> => {
			await createSize( dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Talla creada exitosamente' );
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'sizes' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
			]);
			isSizeDialogOpen = false;
			selectedSize     = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al crear talla';
			toast.error( msg );
		},
	}));


    const updateSizeMutation = createMutation( () => ({
		mutationFn : async ({ id, dto }: { id: string; dto: UpdateSizeDto }): Promise<void> => {
			await updateSize( id, dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Talla actualizada exitosamente' );
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'sizes' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
			]);
			isSizeDialogOpen = false;
			selectedSize     = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al actualizar talla';
			toast.error( msg );
		},
	}));


    const deleteSizeMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteSize( id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Talla eliminada correctamente' );
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'sizes' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
			]);
			isDeleteSizeDialogOpen = false;
			sizeToDelete           = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al eliminar talla';
			toast.error( msg );
		},
	}));

	// Handlers: Category
	const handleOpenCreateCategory = (): void => {
		selectedCategory        = null;
		isCategoryDialogOpen    = true;
	};


    const handleOpenEditCategory = ( cat: CategoryWithCounts ): void => {
		selectedCategory        = cat;
		isCategoryDialogOpen    = true;
	};


    const handleOpenDeleteCategory = ( cat: CategoryWithCounts ): void => {
		categoryToDelete            = cat;
		isDeleteCategoryDialogOpen  = true;
	};


    const handleCategoryDialogSubmit = async (
		dto                  : CreateCategoryDto | UpdateCategoryDto,
		pendingSubcategories : string[] = []
	): Promise<void> => {
		if ( selectedCategory ) {
			await updateCategoryMutation.mutateAsync({
				id  : selectedCategory.id,
				dto : dto as UpdateCategoryDto,
				pendingSubcategories,
			});
		} else {
			await createCategoryMutation.mutateAsync({
				dto : dto as CreateCategoryDto,
				pendingSubcategories,
			});
		}
	};

	// Handlers: Subcategory
	const handleOpenCreateSubcategory = ( categoryId?: string ): void => {
		selectedSubcategory         = null;
		fixedCategoryIdForSubcat    = categoryId ?? null;
		isSubcategoryDialogOpen     = true;
	};


    const handleOpenEditSubcategory = (
        sub: Subcategory | SubcategoryWithRelations
    ): void => {
		selectedSubcategory         = sub as SubcategoryWithRelations;
		fixedCategoryIdForSubcat    = sub.categoryId;
		isSubcategoryDialogOpen     = true;
	};


    const handleOpenDeleteSubcategory = (
        sub: Subcategory | SubcategoryWithRelations
    ): void => {
		subcategoryToDelete         = sub as SubcategoryWithRelations;
		isDeleteSubcatDialogOpen    = true;
	};


    const handleSubcategoryDialogSubmit = async (
        dto: CreateSubcategoryDto | UpdateSubcategoryDto
    ): Promise<void> => {
		if ( selectedSubcategory ) {
			await updateSubcatMutation.mutateAsync({
				id  : selectedSubcategory.id,
				dto : dto as UpdateSubcategoryDto,
			});
		} else {
			await createSubcatMutation.mutateAsync( dto as CreateSubcategoryDto );
		}
	};


    const handleOpenManageSubcatSizes = (
		sub: SubcategoryWithRelations
	): void => {
		subcatForSizes          = sub;
		isSubcatSizesDialogOpen = true;
	};

	// Handlers: Sizes
	const handleOpenCreateSize = (): void => {
		selectedSize     = null;
		isSizeDialogOpen = true;
	};


    const handleOpenEditSize = ( size: SizeItem ): void => {
		selectedSize     = size;
		isSizeDialogOpen = true;
	};


    const handleOpenDeleteSize = ( size: SizeItem ): void => {
		sizeToDelete           = size;
		isDeleteSizeDialogOpen = true;
	};


    const handleSizeDialogSubmit = async ( dto: CreateSizeDto | UpdateSizeDto ): Promise<void> => {
		if ( selectedSize ) {
			await updateSizeMutation.mutateAsync({
				id  : selectedSize.id,
				dto : dto as UpdateSizeDto,
			});
		} else {
			await createSizeMutation.mutateAsync( dto as CreateSizeDto );
		}
	};

	// Sorted data lists
	const rawCategories     = $derived<CategoryWithCounts[]>( categoriesQuery.data ?? [] );
	const sortedCategories  = $derived.by<CategoryWithCounts[]>( (): CategoryWithCounts[] => {
		const list: CategoryWithCounts[] = [ ...rawCategories ];

        switch ( categoryFilters.sort ) {
			case 'nombre-desc'        : return list.sort( ( a, b ) => b.name.localeCompare( a.name ) );
			case 'recientes'          : return list.sort( ( a, b ) => new Date( b.createdAt ).getTime() - new Date( a.createdAt ).getTime() );
			case 'subcategorias-desc' : return list.sort( ( a, b ) => ( b.subcategories?.length || 0 ) - ( a.subcategories?.length || 0 ) );
			default                   : return list.sort( ( a, b ) => a.name.localeCompare( b.name ) );
		}
	});


    const rawSubcategories = $derived<SubcategoryWithRelations[]>( subcategoriesQuery.data ?? [] );
	const sortedSubcategories = $derived.by<SubcategoryWithRelations[]>( (): SubcategoryWithRelations[] => {
		const list: SubcategoryWithRelations[] = [ ...rawSubcategories ];

        switch ( subcategoryFilters.sort ) {
			case 'nombre-desc'   : return list.sort( ( a, b ) => b.name.localeCompare( a.name ) );
			case 'recientes'     : return list.sort( ( a, b ) => new Date( b.createdAt ).getTime() - new Date( a.createdAt ).getTime() );
			case 'categoria-asc' : return list.sort( ( a, b ) => ( a.category?.name || '' ).localeCompare( b.category?.name || '' ) );
			default              : return list.sort( ( a, b ) => a.name.localeCompare( b.name ) );
		}
	});


    const rawSizes = $derived<SizeItem[]>( sizesQuery.data ?? [] );
	const sortedSizes = $derived.by<SizeItem[]>( (): SizeItem[] => {
		const list: SizeItem[] = [ ...rawSizes ];

		switch ( sizeFilters.sort ) {
			case 'nombre-asc'     : return list.sort( ( a, b ) => a.name.localeCompare( b.name, 'es' ) );
			case 'nombre-desc'    : return list.sort( ( a, b ) => b.name.localeCompare( a.name, 'es' ) );
			case 'variantes-desc' : return list.sort( ( a, b ) => ( b._count?.variants ?? 0 ) - ( a._count?.variants ?? 0 ) );
			case 'orden-asc'      :
			default               : return list.sort( ( a, b ) => a.sortOrder - b.sortOrder || a.name.localeCompare( b.name, 'es' ) );
		}
	});
</script>

<svelte:head>
	<title>Categorías y Subcategorías | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8">
	<!-- Page Header with Floating Capsule Tabs -->
	<div class="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-2">
		<div class="space-y-1">
			<div class="inline-flex items-center gap-2 text-rose-500 font-semibold text-xs tracking-wider uppercase">
				<FolderTree class="w-4 h-4" />

                <span>Estructura Taxonómica</span>
			</div>

            <h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500">
				Categorías y Subcategorías
			</h1>

            <p class="text-xs sm:text-sm text-secondary">
				Organiza las divisiones jerárquicas y ramas de colección de las prendas.
			</p>
		</div>

		<!-- Action Buttons -->
		<div class="flex items-center gap-3">
			{#if ( activeTab === 'categories' )}
				<Button
					variant = "secondary"
					size    = "md"
					onclick = { () => ( isExportCatDialogOpen = true ) }
					class   = "gap-2 border-border hover:border-rose-500/50"
				>
					<Download class="w-4 h-4 text-rose-500" />

                    <span>Exportar</span>
				</Button>

				<Button
					variant = "primary"
					size    = "md"
					onclick = { handleOpenCreateCategory }
					class   = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
				>
					<Plus class="w-4 h-4" />

                    <span>Nueva Categoría</span>
				</Button>
			{:else if ( activeTab === 'subcategories' )}
				<Button
					variant = "secondary"
					size    = "md"
					onclick = { () => ( isExportSubcatDialogOpen = true ) }
					class   = "gap-2 border-border hover:border-rose-500/50"
				>
					<Download class="w-4 h-4 text-rose-500" />
					<span>Exportar</span>
				</Button>

				<Button
					variant = "primary"
					size    = "md"
					onclick = { () => handleOpenCreateSubcategory() }
					class   = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
				>
					<Plus class="w-4 h-4" />
					<span>Nueva Subcategoría</span>
				</Button>
			{:else}
				<Button
					variant = "secondary"
					size    = "md"
					onclick = { () => ( isExportSizesDialogOpen = true ) }
					class   = "gap-2 border-border hover:border-rose-500/50"
				>
					<Download class="w-4 h-4 text-rose-500" />
					<span>Exportar</span>
				</Button>

				<Button
					variant = "primary"
					size    = "md"
					onclick = { handleOpenCreateSize }
					class   = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
				>
					<Plus class="w-4 h-4" />
					<span>Nueva Talla</span>
				</Button>
			{/if}
		</div>
	</div>

	<!-- Floating Elegant Tabs Bar -->
	<div class="flex items-center justify-between border-b border-border pb-4 gap-3 flex-wrap">
		<div class="bg-subtle p-1.5 rounded-full border border-border inline-flex items-center gap-1.5 shadow-inner flex-wrap">
			<button
				type    = "button"
				onclick = { () => ( activeTab = 'categories' ) }
				class   = "glow-interactive group inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs cursor-pointer select-none border { activeTab === 'categories' ? 'glow-pill-active text-white font-bold' : 'glow-pill-soft-hover border-transparent text-secondary hover:text-primary font-semibold' }"
			>
				<span aria-hidden="true" class="glow-shimmer"></span>
				<span class="glow-icon-box relative z-10 w-6 h-6 rounded-xl flex items-center justify-center shrink-0 { activeTab === 'categories' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-elevated/90 dark:bg-white/5 border border-border/80 dark:border-white/10 text-secondary group-hover:text-rose-500 dark:group-hover:text-rose-400' }">
					<FolderTree class="w-3.5 h-3.5" />
				</span>
				<span class="relative z-10">Categorías</span>
				<span class="relative z-10 px-2 py-0.5 rounded-full text-[10px] font-semibold { activeTab === 'categories' ? 'bg-white/20 border border-amber-200/40 text-white' : 'bg-elevated border border-border/70 text-secondary' }">
					{ rawCategories.length }
				</span>
				{#if ( activeTab === 'categories' )}
					<span aria-hidden="true" class="glow-sparkle relative z-10 inline-flex items-center justify-center text-amber-200">
						<Sparkles class="w-3 h-3" />
					</span>
				{:else}
					<span aria-hidden="true" class="glow-dot-hover relative z-10 w-1.5 h-1.5 rounded-full bg-rose-400/80 shrink-0"></span>
				{/if}
			</button>

			<button
				type    = "button"
				onclick = { () => ( activeTab = 'subcategories' ) }
				class   = "glow-interactive group inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs cursor-pointer select-none border { activeTab === 'subcategories' ? 'glow-pill-active text-white font-bold' : 'glow-pill-soft-hover border-transparent text-secondary hover:text-primary font-semibold' }"
			>
				<span aria-hidden="true" class="glow-shimmer"></span>
				<span class="glow-icon-box relative z-10 w-6 h-6 rounded-xl flex items-center justify-center shrink-0 { activeTab === 'subcategories' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-elevated/90 dark:bg-white/5 border border-border/80 dark:border-white/10 text-secondary group-hover:text-rose-500 dark:group-hover:text-rose-400' }">
					<Tag class="w-3.5 h-3.5" />
				</span>
				<span class="relative z-10">Todas las Subcategorías</span>
				<span class="relative z-10 px-2 py-0.5 rounded-full text-[10px] font-semibold { activeTab === 'subcategories' ? 'bg-white/20 border border-amber-200/40 text-white' : 'bg-elevated border border-border/70 text-secondary' }">
					{ rawSubcategories.length }
				</span>
				{#if ( activeTab === 'subcategories' )}
					<span aria-hidden="true" class="glow-sparkle relative z-10 inline-flex items-center justify-center text-amber-200">
						<Sparkles class="w-3 h-3" />
					</span>
				{:else}
					<span aria-hidden="true" class="glow-dot-hover relative z-10 w-1.5 h-1.5 rounded-full bg-rose-400/80 shrink-0"></span>
				{/if}
			</button>

			<button
				type    = "button"
				onclick = { () => ( activeTab = 'sizes' ) }
				class   = "glow-interactive group inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs cursor-pointer select-none border { activeTab === 'sizes' ? 'glow-pill-active text-white font-bold' : 'glow-pill-soft-hover border-transparent text-secondary hover:text-primary font-semibold' }"
			>
				<span aria-hidden="true" class="glow-shimmer"></span>
				<span class="glow-icon-box relative z-10 w-6 h-6 rounded-xl flex items-center justify-center shrink-0 { activeTab === 'sizes' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-elevated/90 dark:bg-white/5 border border-border/80 dark:border-white/10 text-secondary group-hover:text-rose-500 dark:group-hover:text-rose-400' }">
					<Ruler class="w-3.5 h-3.5" />
				</span>
				<span class="relative z-10">Tallas (Sizes)</span>
				<span class="relative z-10 px-2 py-0.5 rounded-full text-[10px] font-semibold { activeTab === 'sizes' ? 'bg-white/20 border border-amber-200/40 text-white' : 'bg-elevated border border-border/70 text-secondary' }">
					{ rawSizes.length }
				</span>
				{#if ( activeTab === 'sizes' )}
					<span aria-hidden="true" class="glow-sparkle relative z-10 inline-flex items-center justify-center text-amber-200">
						<Sparkles class="w-3 h-3" />
					</span>
				{:else}
					<span aria-hidden="true" class="glow-dot-hover relative z-10 w-1.5 h-1.5 rounded-full bg-rose-400/80 shrink-0"></span>
				{/if}
			</button>
		</div>

		<div class="text-xs text-secondary hidden sm:block">
			{#if ( activeTab === 'categories' )}
				Mostrando <span class="font-bold text-gold-500">{ sortedCategories.length }</span> categorías
			{:else if ( activeTab === 'subcategories' )}
				Mostrando <span class="font-bold text-gold-500">{ sortedSubcategories.length }</span> subcategorías
			{:else}
				Mostrando <span class="font-bold text-gold-500">{ sortedSizes.length }</span> tallas
			{/if}
		</div>
	</div>

	<!-- TAB 1: CATEGORIES -->
	{#if ( activeTab === 'categories' )}
		<div class="space-y-6">
			<!-- Horizontal Filters Bar -->
			<CategoryFilters
				filters     = { categoryFilters }
				totalCount  = { sortedCategories.length }
				onchange    = { ( updated ) => { categoryFilters = { ...categoryFilters, ...updated }; } }
				onreset     = { () => { categoryFilters = { query: '', status: 'ALL', hasSubcategories: 'ALL', sort: 'nombre-asc' }; } }
			/>

			<!-- Cards Grid -->
			<div class="space-y-6 w-full">
				{#if ( categoriesQuery.isLoading )}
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

                                <div class="flex gap-2 pt-3 border-t border-border">
									<Skeleton class="w-16 h-6" rounded="full" />
									<Skeleton class="w-20 h-6" rounded="full" />
								</div>
							</div>
						{/each}
					</div>
				{:else if ( categoriesQuery.isError )}
					<div class="p-12 rounded-3xl bg-subtle border border-rose-500/20 text-center space-y-4">
						<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<CircleAlert class="w-6 h-6" />
						</div>

                        <div class="space-y-1">
							<h3 class="font-bold text-gold-500">No se pudieron cargar las categorías</h3>

                            <p class="text-xs text-secondary">
								{ categoriesQuery.error instanceof Error ? categoriesQuery.error.message : 'Error inesperado al conectar con el servidor.' }
							</p>
						</div>

                        <Button
							variant="outline"
							size="sm"
							onclick={ () => categoriesQuery.refetch() }
						>
							Reintentar
						</Button>
					</div>
				{:else if ( sortedCategories.length === 0 )}
					<div class="p-16 rounded-3xl bg-subtle border border-border text-center space-y-4">
						<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<FolderTree class="w-8 h-8 opacity-80" />
						</div>

                        <div class="space-y-1.5 max-w-sm mx-auto">
							<h3 class="font-bold text-gold-500">No hay categorías que coincidan</h3>

                            <p class="text-xs text-secondary leading-relaxed">
								{ categoryFilters.query ? 'No se encontraron resultados para tu búsqueda. Prueba con otros términos.' : 'Aún no hay categorías registradas en el catálogo.' }
							</p>
						</div>
						{#if ( !categoryFilters.query )}
							<Button
								variant="primary"
								size="sm"
								onclick={ handleOpenCreateCategory }
								class="gap-2 mt-2"
							>
								<Plus class="w-4 h-4" />
								<span>Crear Primera Categoría</span>
							</Button>
						{/if}
					</div>
				{:else}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each sortedCategories as cat ( cat.id )}
							<CategoryCardAdmin
								category            = { cat }
								onEdit              = { handleOpenEditCategory }
								onDelete            = { handleOpenDeleteCategory }
								onAddSubcategory    = { ( c ) => handleOpenCreateSubcategory( c.id ) }
								onEditSubcategory   = { handleOpenEditSubcategory }
								onDeleteSubcategory = { handleOpenDeleteSubcategory }
							/>
						{/each}
					</div>
				{/if}
			</div>
		</div>

	<!-- TAB 2: SUBCATEGORIES -->
	{:else if ( activeTab === 'subcategories' )}
		<div class="space-y-6">
			<!-- Horizontal Filters Bar -->
			<SubcategoryFilters
				filters     = { subcategoryFilters }
				categories  = { rawCategories }
				totalCount  = { sortedSubcategories.length }
				onchange    = { ( updated ) => { subcategoryFilters = { ...subcategoryFilters, ...updated }; } }
				onreset     = { () => { subcategoryFilters = { query: '', categoryId: undefined, status: 'ALL', sort: 'nombre-asc' }; } }
			/>

			<!-- Subcategories Cards Grid -->
			<div class="space-y-6 w-full">
				{#if ( subcategoriesQuery.isLoading )}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each [ 1, 2, 3, 4, 5, 6, 7, 8 ] as _ ( _ )}
							<div class="p-4 rounded-3xl bg-subtle border border-border space-y-3">
								<Skeleton class="w-1/3 h-4" rounded="md" />
								<Skeleton class="w-3/4 h-5" rounded="md" />
								<Skeleton class="w-1/2 h-4" rounded="md" />
							</div>
						{/each}
					</div>
				{:else if ( subcategoriesQuery.isError )}
					<div class="p-12 rounded-3xl bg-subtle border border-rose-500/20 text-center space-y-4">
						<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<CircleAlert class="w-6 h-6" />
						</div>

                        <div class="space-y-1">
							<h3 class="font-bold text-gold-500">No se pudieron cargar las subcategorías</h3>

                            <p class="text-xs text-secondary">
								{ subcategoriesQuery.error instanceof Error ? subcategoriesQuery.error.message : 'Error inesperado al conectar con el servidor.' }
							</p>
						</div>

                        <Button
							variant = "outline"
							size    = "sm"
							onclick = { () => subcategoriesQuery.refetch() }
						>
							Reintentar
						</Button>
					</div>
				{:else if ( sortedSubcategories.length === 0 )}
					<div class="p-16 rounded-3xl bg-subtle border border-border text-center space-y-4">
						<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<Tag class="w-8 h-8 opacity-80" />
						</div>

                        <div class="space-y-1.5 max-w-sm mx-auto">
							<h3 class="font-bold text-gold-500">No hay subcategorías que coincidan</h3>

                            <p class="text-xs text-secondary leading-relaxed">
								Ajusta los filtros o crea una nueva subcategoría en el catálogo.
							</p>
						</div>

                        <Button
							variant = "primary"
							size    = "sm"
							onclick = { () => handleOpenCreateSubcategory() }
							class   = "gap-2 mt-2"
						>
							<Plus class="w-4 h-4" />

                            <span>Crear Primera Subcategoría</span>
						</Button>
					</div>
				{:else}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each sortedSubcategories as sub ( sub.id )}
							<SubcategoryCardAdmin
								subcategory   = { sub }
								onEdit        = { handleOpenEditSubcategory }
								onDelete      = { handleOpenDeleteSubcategory }
								onManageSizes = { handleOpenManageSubcatSizes }
							/>
						{/each}
					</div>
				{/if}
			</div>
		</div>

	<!-- TAB 3: SIZES -->
	{:else}
		<div class="space-y-6">
			<SizeFilters
				filters       = { sizeFilters }
				subcategories = { rawSubcategories }
				totalCount    = { sortedSizes.length }
				onchange      = { ( updated ) => { sizeFilters = { ...sizeFilters, ...updated }; } }
				onreset       = { () => { sizeFilters = { query: '', status: 'ALL', subcategoryId: 'ALL', sort: 'orden-asc' }; } }
			/>

			<div class="space-y-6 w-full">
				{#if ( sizesQuery.isLoading )}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each [ 1, 2, 3, 4, 5, 6, 7, 8 ] as _ ( _ )}
							<div class="p-5 rounded-3xl bg-subtle border border-border space-y-3">
								<Skeleton class="w-1/2 h-5" rounded="md" />
								<Skeleton class="w-full h-10" rounded="xl" />
							</div>
						{/each}
					</div>
				{:else if ( sizesQuery.isError )}
					<div class="p-12 rounded-3xl bg-subtle border border-rose-500/20 text-center space-y-4">
						<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<CircleAlert class="w-6 h-6" />
						</div>
						<div class="space-y-1">
							<h3 class="font-bold text-gold-500">No se pudieron cargar las tallas</h3>
							<p class="text-xs text-secondary">
								{ sizesQuery.error instanceof Error ? sizesQuery.error.message : 'Error inesperado al conectar con el servidor.' }
							</p>
						</div>
						<Button variant="outline" size="sm" onclick={ () => sizesQuery.refetch() }>
							Reintentar
						</Button>
					</div>
				{:else if ( sortedSizes.length === 0 )}
					<div class="p-16 rounded-3xl bg-subtle border border-border text-center space-y-4">
						<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<Ruler class="w-8 h-8 opacity-80" />
						</div>
						<div class="space-y-1.5 max-w-sm mx-auto">
							<h3 class="font-bold text-gold-500">No hay tallas que coincidan</h3>
							<p class="text-xs text-secondary leading-relaxed">
								Ajusta los filtros o crea una nueva talla global para asociarla a tus subcategorías.
							</p>
						</div>
						<Button variant="primary" size="sm" onclick={ handleOpenCreateSize } class="gap-2">
							<Plus class="w-4 h-4" />
							<span>Crear Primera Talla</span>
						</Button>
					</div>
				{:else}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each sortedSizes as size ( size.id )}
							<SizeCardAdmin
								{ size }
								onEdit={ handleOpenEditSize }
								onDelete={ handleOpenDeleteSize }
							/>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>

<!-- Category Modals -->
<CategoryDialog
	open        = { isCategoryDialogOpen }
	category    = { selectedCategory }
	isPending   = { createCategoryMutation.isPending || updateCategoryMutation.isPending }
	onSubmit    = { handleCategoryDialogSubmit }
	onClose     = { () => { isCategoryDialogOpen = false; selectedCategory = null; } }
/>

<DeleteCategoryDialog
	open        = { isDeleteCategoryDialogOpen }
	category    = { categoryToDelete }
	isPending   = { deleteCategoryMutation.isPending }
	onConfirm   = { async ( id: string ) => { await deleteCategoryMutation.mutateAsync( id ); } }
	onClose     = { () => { isDeleteCategoryDialogOpen = false; categoryToDelete = null; } }
/>

<ExportCategoriesDialog
	open                = { isExportCatDialogOpen }
	onclose             = { () => ( isExportCatDialogOpen = false ) }
	currentCategories   = { sortedCategories }
	filters             = { categoryFilters }
/>

<!-- Subcategory Modals -->
<SubcategoryDialog
	open            = { isSubcategoryDialogOpen }
	subcategory     = { selectedSubcategory }
	categories      = { rawCategories }
	fixedCategoryId = { fixedCategoryIdForSubcat }
	isPending       = { createSubcatMutation.isPending || updateSubcatMutation.isPending }
	onSubmit        = { handleSubcategoryDialogSubmit }
	onClose         = { () => { isSubcategoryDialogOpen = false; selectedSubcategory = null; fixedCategoryIdForSubcat = null; } }
/>

<DeleteSubcategoryDialog
	open        = { isDeleteSubcatDialogOpen }
	subcategory = { subcategoryToDelete }
	isPending   = { deleteSubcatMutation.isPending }
	onConfirm   = { async ( id: string ) => { await deleteSubcatMutation.mutateAsync( id ); } }
	onClose     = { () => { isDeleteSubcatDialogOpen = false; subcategoryToDelete = null; } }
/>

<ExportSubcategoriesDialog
	open                    = { isExportSubcatDialogOpen }
	onclose                 = { () => ( isExportSubcatDialogOpen = false ) }
	currentSubcategories    = { sortedSubcategories }
	filters                 = { subcategoryFilters }
/>

<SubcategorySizesDialog
	open        = { isSubcatSizesDialogOpen }
	subcategory = { subcatForSizes }
	isPending   = { setSubcatSizesMutation.isPending }
	onSubmit    = { async ( id: string, sizeIds: string[] ) => { await setSubcatSizesMutation.mutateAsync({ id, sizeIds }); } }
	onClose     = { () => { isSubcatSizesDialogOpen = false; subcatForSizes = null; } }
/>

<!-- Size Modals -->
<SizeDialog
	open      = { isSizeDialogOpen }
	size      = { selectedSize }
	isPending = { createSizeMutation.isPending || updateSizeMutation.isPending }
	onSubmit  = { handleSizeDialogSubmit }
	onClose   = { () => { isSizeDialogOpen = false; selectedSize = null; } }
/>

<DeleteSizeDialog
	open      = { isDeleteSizeDialogOpen }
	size      = { sizeToDelete }
	isPending = { deleteSizeMutation.isPending }
	onConfirm = { async ( id: string ) => { await deleteSizeMutation.mutateAsync( id ); } }
	onClose   = { () => { isDeleteSizeDialogOpen = false; sizeToDelete = null; } }
/>

<ExportDialog
	open           = { isExportSizesDialogOpen }
	title          = "Exportar Tallas del Catálogo"
	description    = "Descarga el listado de tallas con su orden y subcategorías vinculadas."
	totalCurrent   = { sortedSizes.length }
	onclose        = { () => ( isExportSizesDialogOpen = false ) }
	onExportServer = { async ( format ) => {
		await downloadSizesExportServer( format, {
			query         : sizeFilters.query || undefined,
			status        : sizeFilters.status !== 'ALL' ? sizeFilters.status : undefined,
			subcategoryId : sizeFilters.subcategoryId !== 'ALL' ? sizeFilters.subcategoryId : undefined,
		});
	} }
/>
