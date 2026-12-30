<script lang="ts">
	import { page } from '$app/state';
	import { goto, beforeNavigate } from '$app/navigation';
	import {
		ArrowLeft,
		Package,
		Sliders,
		Save,
		Plus,
		Check,
		Loader2,
		Sparkles,
		CircleAlert,
		Eye,
		AlertTriangle,
		X,
		Edit2,
	}                   from '@lucide/svelte';
	import {
		createQuery,
		createMutation,
		useQueryClient,
	}                   from '@tanstack/svelte-query';
	import toast        from 'svelte-5-french-toast';

	import RichTextEditor from '$lib/components/ui/RichTextEditor.svelte';

	import {
		mapDraftPoolToSelectable,
		mapLivePoolToSelectable,
		type DraftPoolImage,
		type DraftVariantItem,
		type SelectablePoolPhoto,
	}                                                       from '$lib/components/products/editor/product-editor.types';
	import {
		getProductById,
		createProduct,
		updateProduct,
		addProductPoolImages,
		removeProductPoolImage,
		deleteAllProductVariants,
		type CreateProductDto,
		type CreateProductFormPayload,
		type UpdateProductDto,
		type CreateExistingVariantPayload,
		type UpdateExistingVariantPayload,
	}                                                       from '$lib/services/product.service';
	import type {
        Gender,
		ProductWithRelations,
		ProductImagePoolItem,
		ProductVariantWithImages,
	}                                                       from '$lib/types/product';
    import { getBrands, createBrand, type CreateBrandDto }  from '$lib/services/brand.service';
    import type {
		AttributeDefinition,
		AttributeOption,
		CreateAttributeDefinitionPayload,
		UpdateAttributeDefinitionPayload,
		CreateAttributeOptionPayload,
		UpdateAttributeOptionPayload,
	}                                                       from '$lib/types/attribute';
    import {
		getCategories,
		createCategory,
		updateCategory,
	}                                                       from '$lib/services/category.service';
	import {
		getSubcategories,
		createSubcategory,
		updateSubcategory,
		setSubcategorySizes,
	}                                                       from '$lib/services/subcategory.service';
	import {
		getColors,
		createColor,
		updateColor,
	}                                                       from '$lib/services/color.service';
	import {
		getSizes,
		createSize,
		updateSize,
	}                                                       from '$lib/services/size.service';
	import {
		getAttributeDefinitions,
		createAttributeDefinition,
		updateAttributeDefinition,
		createAttributeOption,
		updateAttributeOption,
	}                                                       from '$lib/services/attribute.service';
	import type { Brand }                                   from '$lib/types/brand';
    import type {
		Category,
		CategoryWithCounts,
		Subcategory,
		SubcategoryWithRelations,
		CreateCategoryDto,
		UpdateCategoryDto,
		CreateSubcategoryDto,
		UpdateSubcategoryDto,
	}                                                       from '$lib/types/category';
	import type {
		ColorItem,
		CreateColorDto,
		UpdateColorDto,
	}                                                       from '$lib/types/color';
	import type {
		SizeItem,
		CreateSizeDto,
		UpdateSizeDto,
	}                                                       from '$lib/types/size';
	import { resolveProductImageUrl }                       from '$lib/utils/product-images';
    import Button                                           from '$lib/components/ui/Button.svelte';
	import Input                                            from '$lib/components/ui/Input.svelte';
	import InputNumber                                      from '$lib/components/ui/InputNumber.svelte';
	import Select, { type SelectOption }                    from '$lib/components/ui/Select.svelte';
	import Combobox, { type ComboboxOption }                from '$lib/components/ui/Combobox.svelte';
	import Skeleton                                         from '$lib/components/ui/Skeleton.svelte';
	import Switch                                           from '$lib/components/ui/Switch.svelte';
	import Tooltip                                          from '$lib/components/ui/Tooltip.svelte';
	import ProductPoolSection                               from '$lib/components/products/editor/ProductPoolSection.svelte';
	import ProductVariantsSection                           from '$lib/components/products/editor/ProductVariantsSection.svelte';
	import KeywordTagsInput                                 from '$lib/components/products/editor/KeywordTagsInput.svelte';
	import CategoryDialog                                   from '$lib/components/categories/CategoryDialog.svelte';
	import SubcategoryDialog                                from '$lib/components/subcategories/SubcategoryDialog.svelte';
	import AttributeDefinitionDialog                        from '$lib/components/attributes/AttributeDefinitionDialog.svelte';
	import AttributeOptionDialog                            from '$lib/components/attributes/AttributeOptionDialog.svelte';


    const queryClient = useQueryClient();


    const productId     = $derived<string | undefined>( page.params.id );
	const isEditMode    = $derived<boolean>( Boolean( productId ) );

	// Queries de soporte
	const brandsQuery = createQuery( () => ({
		queryKey : [ 'brands' ],
		queryFn  : async (): Promise<Brand[]> => await getBrands(),
	}));


    const categoriesQuery = createQuery( () => ({
		queryKey : [ 'categories' ],
		queryFn  : async (): Promise<CategoryWithCounts[]> => await getCategories(),
	}));


    const subcategoriesQuery = createQuery( () => ({
		queryKey : [ 'subcategories', 'ALL' ],
		queryFn  : async (): Promise<SubcategoryWithRelations[]> => await getSubcategories({ status: 'ALL' }),
	}));


    const colorsQuery = createQuery( () => ({
		queryKey : [ 'colors', 'ACTIVE' ],
		queryFn  : async (): Promise<ColorItem[]> => await getColors({ status: 'ACTIVE' }),
	}));


    const sizesQuery = createQuery( () => ({
		queryKey : [ 'sizes', 'ACTIVE' ],
		queryFn  : async (): Promise<SizeItem[]> => await getSizes({ status: 'ACTIVE' }),
	}));


    const attributesQuery = createQuery( () => ({
		queryKey : [ 'attribute-definitions', 'ACTIVE' ],
		queryFn  : async (): Promise<AttributeDefinition[]> => await getAttributeDefinitions({ status: 'ACTIVE' }),
	}));

	// Query del producto en modo edición
	const productQuery = createQuery( () => ({
		queryKey : [ 'product-editor', productId ],
		enabled  : Boolean( productId ),
		queryFn  : async (): Promise<ProductWithRelations> => {
			return await getProductById( productId as string, true );
		},
	}));

	// Estado de información general
	let name               = $state<string>( '' );
	let description        = $state<string>( '' );
	let gender             = $state<Gender>( 'UNISEX' );
	let basePrice          = $state<string>( '' );
	let discountPrice      = $state<string>( '' );
	let brandId            = $state<string>( '' );
	let selectedCategoryId = $state<string>( '' );
	let subcategoryId      = $state<string>( '' );
	let keywords           = $state<string[]>( [] );
	let isFeatured         = $state<boolean>( false );
	let isActive           = $state<boolean>( true );
	let selectedOptionIds  = $state<string[]>( [] );

	// Estado de creación rápida de marca
	let isCreatingBrand = $state<boolean>( false );
	let newBrandName    = $state<string>( '' );

	// Estado Draft (solo en modo Creación)
	let draftPoolImages = $state<DraftPoolImage[]>( [] );
	let draftVariants   = $state<DraftVariantItem[]>( [] );

	// Estado local diferido (solo en modo Edición: pool físico inmediato, variantes/asignaciones locales)
	let editablePoolImages = $state<ProductImagePoolItem[]>( [] );
	let editableVariants   = $state<ProductVariantWithImages[]>( [] );

	// Detección de cambios sin guardar (Dirty state)
	let initialSnapshot      = $state<string>( '' );
	let isUnsavedModalOpen   = $state<boolean>( false );
	let pendingNavigationUrl = $state<string | null>( null );
	let allowNavigation      = $state<boolean>( false );

	// Control de hidratación única por productId
	let hydratedProductId = $state<string | null>( null );

	// Estados de carga de mutaciones puntuales
	let isUploadingPool   = $state<boolean>( false );
	let deletingImageId   = $state<string | null>( null );
	let isMutatingVariant = $state<boolean>( false );
	let savingVariantId   = $state<string | null>( null );
	let isSavingColor     = $state<boolean>( false );
	let isSavingSize      = $state<boolean>( false );

	// Confirmación al cambiar subcategoría con tallas incompatibles
	let pendingSubcatResetTarget = $state<{ categoryId?: string; subcategoryId: string; subcategoryName: string } | null>( null );
	let isResettingVariants      = $state<boolean>( false );

	// Modales inline de Categoría y Subcategoría
	let isCategoryDialogOpen    = $state<boolean>( false );
	let editingCategoryObj      = $state<CategoryWithCounts | null>( null );
	let isSavingCategory        = $state<boolean>( false );
	let isSubcategoryDialogOpen = $state<boolean>( false );
	let editingSubcategoryObj   = $state<SubcategoryWithRelations | null>( null );
	let fixedCatIdForSubcat     = $state<string | null>( null );
	let isSavingSubcategory     = $state<boolean>( false );

	// Modales inline de Especificaciones (Definiciones y Opciones)
	let isAttrDefDialogOpen     = $state<boolean>( false );
	let editingAttrDefObj       = $state<AttributeDefinition | null>( null );
	let isSavingAttrDef         = $state<boolean>( false );
	let isAttrOptionDialogOpen  = $state<boolean>( false );
	let editingAttrOptionObj    = $state<AttributeOption | null>( null );
	let fixedAttrIdForOption    = $state<string | null>( null );
	let isSavingAttrOption      = $state<boolean>( false );


	const cloneVariant = ( v: ProductVariantWithImages ): ProductVariantWithImages => ({
		...v,
		size         : { ...v.size },
		color        : { ...v.color },
		primaryImage : v.primaryImage ? { ...v.primaryImage } : null,
		images       : ( v.images || [] ).map( ( img ) => ({ ...img }) ),
	});

	const buildEditorSnapshot = (): string => {
		const baseState = {
			name               : name.trim(),
			description        : description.trim(),
			gender,
			basePrice          : basePrice.trim(),
			discountPrice      : discountPrice.trim(),
			brandId,
			subcategoryId,
			keywords           : [ ...keywords ].map( ( k: string ): string => k.trim() ),
			isFeatured,
			isActive,
			selectedOptionIds  : [ ...selectedOptionIds ].sort(),
		};

		if ( isEditMode ) {
			const normalizedVariants = editableVariants.map( ( v: ProductVariantWithImages ) => ({
				id            : v.id,
				sku           : v.sku.trim(),
				sizeId        : v.size.id,
				colorId       : v.color.id,
				stock         : Math.max( 0, Math.round( Number( v.stock ) || 0 ) ),
				price         : v.price !== null && v.price !== undefined ? Math.round( Number( v.price ) ) : null,
				discountPrice : v.discountPrice !== null && v.discountPrice !== undefined ? Math.round( Number( v.discountPrice ) ) : null,
				images        : [ ...( v.images || [] ) ]
					.sort( ( a, b ): number => a.position - b.position )
					.map( ( img, idx: number ) => ({
						imageId   : img.id,
						position  : idx,
						isPrimary : Boolean( img.isPrimary ),
					}) ),
			}) );

			return JSON.stringify({ ...baseState, variants : normalizedVariants });
		}

		const normalizedDraftPool = draftPoolImages.map( ( img: DraftPoolImage ) => ({
			tempId  : img.tempId,
			altText : img.altText.trim(),
		}) );

		const normalizedDraftVariants = draftVariants.map( ( v: DraftVariantItem ) => ({
			localId       : v.localId,
			sku           : v.sku.trim(),
			sizeId        : v.sizeId,
			colorId       : v.colorId,
			stock         : Math.max( 0, Math.round( Number( v.stock ) || 0 ) ),
			price         : v.price,
			discountPrice : v.discountPrice,
			images        : [ ...v.images ]
				.sort( ( a, b ): number => a.position - b.position )
				.map( ( img, idx: number ) => ({
					tempId    : img.tempId,
					position  : idx,
					isPrimary : Boolean( img.isPrimary ),
				}) ),
		}) );

		return JSON.stringify({
			...baseState,
			draftPoolImages : normalizedDraftPool,
			draftVariants   : normalizedDraftVariants,
		});
	};

	const currentSnapshot = $derived<string>( buildEditorSnapshot() );
	const hasUnsavedChanges = $derived<boolean>(
		initialSnapshot !== '' && currentSnapshot !== initialSnapshot
	);

	const requestExitNavigation = ( targetUrl: string ): void => {
		if ( hasUnsavedChanges ) {
			pendingNavigationUrl = targetUrl;
			isUnsavedModalOpen   = true;
			return;
		}

		allowNavigation = true;
		void goto( targetUrl );
	};

	const handleConfirmDiscardAndExit = async (): Promise<void> => {
		const target: string = pendingNavigationUrl || '/products';
		isUnsavedModalOpen   = false;
		pendingNavigationUrl = null;
		allowNavigation      = true;
		await goto( target );
	};

	beforeNavigate( ( navigation ): void => {
		if ( !hasUnsavedChanges || allowNavigation || isSavingGlobal ) {
			return;
		}

		if ( navigation.to?.url ) {
			navigation.cancel();
			pendingNavigationUrl = `${ navigation.to.url.pathname }${ navigation.to.url.search }${ navigation.to.url.hash }`;
			isUnsavedModalOpen   = true;
		}
	});

	$effect( () => {
		if ( typeof window === 'undefined' || !hasUnsavedChanges ) {
			return;
		}

		const onBeforeUnload = ( e: BeforeUnloadEvent ): void => {
			e.preventDefault();
			e.returnValue = '';
		};

		window.addEventListener( 'beforeunload', onBeforeUnload );
		return (): void => {
			window.removeEventListener( 'beforeunload', onBeforeUnload );
		};
	});

    const resetCreateForm = (): void => {
		for ( const img of draftPoolImages ) {
			URL.revokeObjectURL( img.previewUrl );
		}

        name               = '';
		description        = '';
		gender             = 'UNISEX';
		basePrice          = '';
		discountPrice      = '';
		brandId            = '';
		selectedCategoryId = '';
		subcategoryId      = '';
		keywords           = [];
		isFeatured         = false;
		isActive           = true;
		selectedOptionIds  = [];
		draftPoolImages    = [];
		draftVariants      = [];
		editablePoolImages = [];
		editableVariants   = [];
		hydratedProductId  = null;
		allowNavigation    = false;
		initialSnapshot    = buildEditorSnapshot();
	};


    $effect( () => {
		if ( !isEditMode ) {
			if ( hydratedProductId !== null ) {
				resetCreateForm();
			} else if ( initialSnapshot === '' ) {
				initialSnapshot = buildEditorSnapshot();
			}

            return;
		}

		const loaded: ProductWithRelations | undefined = productQuery.data;

        if ( !loaded || hydratedProductId === loaded.id ) {
			return;
		}

		name               = loaded.name;
		description        = loaded.description;
		gender             = loaded.gender;
		basePrice          = String( loaded.basePrice );
		discountPrice      = loaded.discountPrice !== null && loaded.discountPrice !== undefined ? String( loaded.discountPrice ) : '';
		brandId            = loaded.brandId || loaded.brand?.id || '';
		subcategoryId      = loaded.subcategoryId || loaded.subcategory?.id || '';
		selectedCategoryId = loaded.category?.id || loaded.subcategory?.categoryId || '';
		keywords           = [ ...( loaded.searchKeywords || [] ) ];
		isFeatured         = loaded.isFeatured;
		isActive           = loaded.isActive;
		selectedOptionIds  = ( loaded.attributes || [] )
			.map( ( attr ): string | undefined => attr.option?.id )
			.filter( ( id ): id is string => Boolean( id ) );
		editablePoolImages = ( loaded.images || [] ).map( ( img: ProductImagePoolItem ): ProductImagePoolItem => ({ ...img }) );
		editableVariants   = ( loaded.variants || [] ).map( cloneVariant );
		hydratedProductId  = loaded.id;
		allowNavigation    = false;
		initialSnapshot    = buildEditorSnapshot();
	});

	// Si las categorías llegan después de hydrated, asegurar selectedCategoryId desde subcategoryId
	$effect( () => {
		if ( !subcategoryId || selectedCategoryId || !categoriesQuery.data ) {
			return;
		}

		const parentCat: Category | undefined = categoriesQuery.data.find( ( c: Category ): boolean =>
			( c.subcategories || [] ).some( ( s: Subcategory ): boolean => s.id === subcategoryId )
		);

        if ( parentCat ) {
			selectedCategoryId = parentCat.id;
		}
	});

	// Opciones para Select
	const activeBrands = $derived<Brand[]>(
		( brandsQuery.data || [] ).filter( ( b: Brand ): boolean => b.isActive )
	);


    const activeCategories = $derived<CategoryWithCounts[]>(
		( categoriesQuery.data || [] ).filter( ( c: CategoryWithCounts ): boolean => c.isActive )
	);

    const selectedCategoryDetail = $derived<CategoryWithCounts | undefined>(
		( categoriesQuery.data || [] ).find( ( c: CategoryWithCounts ): boolean => c.id === selectedCategoryId )
	);


    const availableSubcategories = $derived.by<Subcategory[]>( (): Subcategory[] => {
		if ( !selectedCategoryId ) {
			return [];
		}

        const cat: Category | undefined = activeCategories.find( ( c: Category ): boolean => c.id === selectedCategoryId );

        return ( cat?.subcategories || [] ).filter( ( s: Subcategory ): boolean => s.isActive );
	});


    const brandComboboxOptions = $derived<ComboboxOption[]>(
		activeBrands.map( ( b: Brand ): ComboboxOption => ({ value: b.id, label: b.name }) )
	);


    const categoryComboboxOptions = $derived<ComboboxOption[]>(
		activeCategories.map( ( c: Category ): ComboboxOption => ({ value: c.id, label: c.name }) )
	);


    const subcategoryComboboxOptions = $derived<ComboboxOption[]>(
		availableSubcategories.map( ( s: Subcategory ): ComboboxOption => ({ value: s.id, label: s.name }) )
	);


    const genderOptions: SelectOption[] = [
		{ value: 'MUJER',  label: 'Mujer' },
		{ value: 'HOMBRE', label: 'Hombre' },
		{ value: 'UNISEX', label: 'Unisex' },
	];


    const livePoolImages = $derived<ProductImagePoolItem[]>( editablePoolImages );


    const liveVariants = $derived<ProductVariantWithImages[]>( editableVariants );


    const poolPhotos = $derived<SelectablePoolPhoto[]>(
		isEditMode
			? mapLivePoolToSelectable( livePoolImages, resolveProductImageUrl, productQuery.data?.slug || '' )
			: mapDraftPoolToSelectable( draftPoolImages )
	);


    const availableColors = $derived<ColorItem[]>(
		[ ...( colorsQuery.data ?? [] ) ].sort( ( a, b ): number => a.name.localeCompare( b.name, 'es' ) )
	);


    const allActiveSizes = $derived<SizeItem[]>(
		[ ...( sizesQuery.data ?? [] ) ].sort( ( a, b ): number => a.sortOrder - b.sortOrder )
	);


    const getSubcategoryDetailById = ( targetSubcatId: string ): SubcategoryWithRelations | undefined => {
		if ( !targetSubcatId ) return undefined;
		return ( subcategoriesQuery.data ?? [] ).find( ( s: SubcategoryWithRelations ): boolean => s.id === targetSubcatId );
	};


    const getAllowedSizesForSubcategory = (
		targetSubcatId : string
	): { hasLinkedSizes: boolean; sizes: SizeItem[] } => {
		if ( !targetSubcatId ) {
			return { hasLinkedSizes: false, sizes: [] };
		}

		const subcatDetail: SubcategoryWithRelations | undefined = getSubcategoryDetailById( targetSubcatId );
		const linkedRels = subcatDetail?.sizes ?? [];

		if ( linkedRels.length > 0 ) {
			const linkedIds: Set<string> = new Set(
				linkedRels.filter( ( rel ): boolean => rel.size.isActive ).map( ( rel ): string => rel.size.id )
			);
			const matched: SizeItem[] = allActiveSizes.filter( ( s: SizeItem ): boolean => linkedIds.has( s.id ) );

			if ( matched.length > 0 ) {
				return { hasLinkedSizes: true, sizes: matched };
			}

			const fallbackFromRel: SizeItem[] = linkedRels
				.filter( ( rel ): boolean => rel.size.isActive )
				.map( ( rel ): SizeItem => ({
					id            : rel.size.id,
					name          : rel.size.name,
					sortOrder     : rel.size.sortOrder,
					isActive      : rel.size.isActive,
					createdAt     : '',
					updatedAt     : '',
					subcategories : [],
					_count        : { variants: 0, subcategories: 1 },
				}) )
				.sort( ( a, b ): number => a.sortOrder - b.sortOrder );

			return { hasLinkedSizes: true, sizes: fallbackFromRel };
		}

		const standardSizes: SizeItem[] = allActiveSizes.filter( ( s: SizeItem ): boolean => {
			const normalized: string = s.name.trim().toLowerCase();
			return normalized === 'único' || normalized === 'unico' || normalized === 'estándar' || normalized === 'estandar';
		});

		return { hasLinkedSizes: false, sizes: standardSizes };
	};


    const selectedSubcategoryDetail = $derived<SubcategoryWithRelations | undefined>(
		getSubcategoryDetailById( subcategoryId )
	);


    const subcategorySizesInfo = $derived(
		getAllowedSizesForSubcategory( subcategoryId )
	);

	// Mutación inline de marca
	const createBrandMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateBrandDto ): Promise<Brand> => await createBrand( dto ),
		onSuccess  : async ( created: Brand ): Promise<void> => {
			toast.success( `Marca "${ created.name }" creada` );
			await queryClient.invalidateQueries({ queryKey: [ 'brands' ] });
			brandId         = created.id;
			isCreatingBrand = false;
			newBrandName    = '';
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'Error al registrar marca' );
		},
	}));


    const generateBrandSlug = ( val: string ): string => {
		return val
			.toLowerCase()
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.replace( /[^a-z0-9\s-]/g, '' )
			.trim()
			.replace( /\s+/g, '-' )
			.replace( /-+/g, '-' );
	};


    const handleSaveNewBrand = async (): Promise<void> => {
		if ( !newBrandName.trim() ) {
			toast.error( 'Ingresa el nombre de la nueva marca' );
			return;
		}

        await createBrandMutation.mutateAsync({
			name     : newBrandName.trim(),
			slug     : generateBrandSlug( newBrandName ),
			isActive : true,
		});
	};

	// Cálculo automático del precio mínimo efectivo
	const computeMinEffectivePrice = (): number => {
		const baseVal: number = Number( basePrice ) || 0;
		const discNum: number = Number( discountPrice ) || 0;
		const fallback: number = discNum > 0 && discNum < baseVal
			? discNum
			: baseVal;

		if ( !isEditMode ) {
			if ( draftVariants.length === 0 ) return fallback;

            const prices: number[] = draftVariants.map( ( v: DraftVariantItem ): number => {
				return v.discountPrice ?? v.price ?? fallback;
			});

            return Math.min( fallback, ...prices );
		}

		if ( liveVariants.length === 0 ) return fallback;

        const prices: number[] = liveVariants.map( ( v: ProductVariantWithImages ): number => {
			return v.discountPrice ?? v.price ?? fallback;
		});

        return Math.min( fallback, ...prices );
	};

	// Mutaciones Create & Update Producto
	const createProductMutation = createMutation( () => ({
		mutationFn : async ( payload: CreateProductFormPayload ): Promise<ProductWithRelations> => {
			return await createProduct( payload );
		},
		onSuccess : async ( created: ProductWithRelations ): Promise<void> => {
			toast.success( `Producto "${ created.name }" creado correctamente` );
			allowNavigation = true;
			await Promise.all([
				queryClient.invalidateQueries({ queryKey : [ 'products' ] }),
				queryClient.invalidateQueries({ queryKey : [ 'dashboard' ] }),
			]);
			await goto( '/products' );
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'No se pudo crear el producto' );
		},
	}));


    const updateProductMutation = createMutation( () => ({
		mutationFn : async ({ id, dto }: { id: string; dto: UpdateProductDto }): Promise<ProductWithRelations> => {
			return await updateProduct( id, dto );
		},
		onSuccess : async ( updated: ProductWithRelations ): Promise<void> => {
			toast.success( `Producto "${ updated.name }" actualizado` );
			queryClient.setQueryData( [ 'product-editor', updated.id ], updated );
			editablePoolImages = ( updated.images || [] ).map( ( img: ProductImagePoolItem ): ProductImagePoolItem => ({ ...img }) );
			editableVariants   = ( updated.variants || [] ).map( cloneVariant );
			initialSnapshot    = buildEditorSnapshot();
			await Promise.all([
				queryClient.invalidateQueries({ queryKey : [ 'products' ] }),
				queryClient.invalidateQueries({ queryKey : [ 'dashboard' ] }),
			]);
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'No se pudo actualizar el producto' );
		},
	}));


    const refreshEditorProduct = async (): Promise<void> => {
		if ( !productId ) return;
		await queryClient.invalidateQueries({ queryKey: [ 'product-editor', productId ] });
		await queryClient.invalidateQueries({ queryKey: [ 'products' ] });
	};


    const hasPlainTextContent = ( html: string ): boolean => {
		const plainText: string = html
			.replace( /<[^>]+>/g, ' ' )
			.replace( /&nbsp;/gi, ' ' )
			.replace( /\s+/g, ' ' )
			.trim();
		return plainText.length > 0;
	};


    const handleSubmitProduct = async (): Promise<void> => {
		const numericBasePrice      : number = Number( basePrice );
		const numericDiscountPrice  : number = Number( discountPrice );

		if ( !name.trim() || !hasPlainTextContent( description ) || !brandId || !subcategoryId || !basePrice.trim() || Number.isNaN( numericBasePrice ) || numericBasePrice <= 0 ) {
			toast.error( 'Completa todos los campos obligatorios en Información General' );
			return;
		}

		const parsedKeywords: string[] = keywords
			.map( ( k: string ): string => k.trim() )
			.filter( ( k: string ): boolean => k.length > 0 );

		const minEffectivePrice : number = computeMinEffectivePrice();
		const hasDiscount       : boolean = discountPrice.trim().length > 0 && !Number.isNaN( numericDiscountPrice ) && numericDiscountPrice > 0;

		if ( !isEditMode ) {
			const dto: CreateProductDto = {
				name               : name.trim(),
				description        : description.trim(),
				gender,
				basePrice          : Math.round( numericBasePrice ),
				discountPrice      : hasDiscount ? Math.round( numericDiscountPrice ) : undefined,
				minEffectivePrice  : Math.round( minEffectivePrice ),
				subcategoryId,
				brandId,
				searchKeywords     : parsedKeywords.length > 0 ? parsedKeywords : [ name.trim().toLowerCase() ],
				isFeatured,
				isActive,
				images             : draftPoolImages.map( ( img: DraftPoolImage ) => ({
					tempId  : img.tempId,
					altText : img.altText.trim() || undefined,
				})),
				variants           : draftVariants.map( ( v: DraftVariantItem ) => ({
					sku           : v.sku.trim(),
					sizeId        : v.sizeId,
					colorId       : v.colorId,
					stock         : Math.max( 0, Math.round( Number( v.stock ) || 0 ) ),
					price         : v.price !== null && v.price >= 0 ? Math.round( v.price ) : undefined,
					discountPrice : v.discountPrice !== null && v.discountPrice >= 0 ? Math.round( v.discountPrice ) : undefined,
					images        : v.images,
				})),
				attributeOptionIds : selectedOptionIds,
			};

			const files: File[] = draftPoolImages.map( ( img: DraftPoolImage ): File => img.file );

            await createProductMutation.mutateAsync({ dto, files });
		} else if ( productId ) {
			const dto: UpdateProductDto = {
				name               : name.trim(),
				description        : description.trim(),
				gender,
				basePrice          : Math.round( numericBasePrice ),
				discountPrice      : hasDiscount ? Math.round( numericDiscountPrice ) : null,
				minEffectivePrice  : Math.round( minEffectivePrice ),
				subcategoryId,
				brandId,
				searchKeywords     : parsedKeywords.length > 0 ? parsedKeywords : [ name.trim().toLowerCase() ],
				isFeatured,
				isActive,
				attributeOptionIds : selectedOptionIds,
				variants           : editableVariants.map( ( v: ProductVariantWithImages ) => ({
					...( v.id.startsWith( 'new_' ) ? {} : { id : v.id } ),
					sku           : v.sku.trim(),
					sizeId        : v.size.id,
					colorId       : v.color.id,
					stock         : Math.max( 0, Math.round( Number( v.stock ) || 0 ) ),
					price         : v.price !== null && v.price !== undefined && v.price >= 0 ? Math.round( Number( v.price ) ) : null,
					discountPrice : v.discountPrice !== null && v.discountPrice !== undefined && v.discountPrice >= 0 ? Math.round( Number( v.discountPrice ) ) : null,
					images        : [ ...( v.images || [] ) ]
						.sort( ( a, b ): number => a.position - b.position )
						.map( ( img, idx: number ) => ({
							imageId   : img.id,
							position  : idx,
							isPrimary : Boolean( img.isPrimary ),
						}) ),
				}) ),
			};

			await updateProductMutation.mutateAsync({ id : productId, dto });
		}
	};

	// Handlers Draft Pool (Creación)
	const handleAddDraftFiles = ( items: DraftPoolImage[] ): void => {
		draftPoolImages = [ ...draftPoolImages, ...items ];
	};


    const handleUpdateDraftAlt = ( tempId: string, altText: string ): void => {
		draftPoolImages = draftPoolImages.map( ( img: DraftPoolImage ): DraftPoolImage =>
			img.tempId === tempId ? { ...img, altText } : img
		);
	};


    const handleRemoveDraftImage = ( tempId: string ): void => {
		const target: DraftPoolImage | undefined = draftPoolImages.find( ( i: DraftPoolImage ): boolean => i.tempId === tempId );

        if ( target ) {
			URL.revokeObjectURL( target.previewUrl );
		}

        draftPoolImages = draftPoolImages.filter( ( i: DraftPoolImage ): boolean => i.tempId !== tempId );

		draftVariants = draftVariants.map( ( v: DraftVariantItem ): DraftVariantItem => {
			const remaining = v.images
				.filter( ( link ): boolean => link.tempId !== tempId )
				.map( ( link, idx: number ) => ({ ...link, position: idx }) );

            if ( remaining.length > 0 && !remaining.some( ( l ): boolean => l.isPrimary ) ) {
				remaining[ 0 ] = { ...remaining[ 0 ], isPrimary: true };
			}

            return { ...v, images: remaining };
		});
	};

	// Handlers Live Pool (Edición — físicos inmediatos contra FileManager/Cloudinary sin perder cambios locales)
	const handleUploadToLivePool = async ( files: File[], altTexts: string[] ): Promise<void> => {
		if ( !productId ) return;

		isUploadingPool = true;

		try {
			const createdImages: ProductImagePoolItem[] = await addProductPoolImages( productId, files, altTexts );
			editablePoolImages = [ ...editablePoolImages, ...createdImages ];
			toast.success( `${ createdImages.length } imagen(es) agregadas al pool` );
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al subir imágenes al pool' );
			throw err;
		} finally {
			isUploadingPool = false;
		}
	};


	const handleDeleteLiveImage = async ( imageId: string ): Promise<void> => {
		if ( !productId ) return;

		deletingImageId = imageId;

		try {
			await removeProductPoolImage( productId, imageId );

			editablePoolImages = editablePoolImages.filter( ( img: ProductImagePoolItem ): boolean => img.id !== imageId );
			editableVariants   = editableVariants.map( ( v: ProductVariantWithImages ): ProductVariantWithImages => {
				const remaining = ( v.images || [] )
					.filter( ( img ): boolean => img.id !== imageId )
					.sort( ( a, b ): number => a.position - b.position )
					.map( ( img, idx: number ) => ({ ...img, position : idx }) );

				if ( remaining.length > 0 && !remaining.some( ( img ): boolean => img.isPrimary ) ) {
					remaining[ 0 ] = { ...remaining[ 0 ], isPrimary : true };
				}

				const primaryImage = remaining.find( ( img ): boolean => img.isPrimary ) ?? remaining[ 0 ] ?? null;
				return {
					...v,
					images : remaining,
					primaryImage,
				};
			});

			toast.success( 'Imagen eliminada del pool y Cloudinary' );
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al eliminar imagen' );
		} finally {
			deletingImageId = null;
		}
	};

	// Handlers Local Variants (Edición — 100% en memoria hasta presionar Guardar cambios)
	const normalizeVariantGallery = ( variantImages: ProductVariantWithImages['images'] ): {
		images       : ProductVariantWithImages['images'];
		primaryImage : ProductVariantWithImages['primaryImage'];
	} => {
		const sorted = [ ...( variantImages || [] ) ]
			.sort( ( a, b ): number => a.position - b.position )
			.map( ( img, idx: number ) => ({ ...img, position : idx }) );

		if ( sorted.length > 0 && !sorted.some( ( img ): boolean => img.isPrimary ) ) {
			sorted[ 0 ] = { ...sorted[ 0 ], isPrimary : true };
		}

		const primaryImage = sorted.find( ( img ): boolean => img.isPrimary ) ?? sorted[ 0 ] ?? null;
		return {
			images : sorted,
			primaryImage,
		};
	};

	const handleCreateLiveVariants = async ( payloads: CreateExistingVariantPayload[] ): Promise<void> => {
		const createdLocal: ProductVariantWithImages[] = [];

		for ( const payload of payloads ) {
			const colorObj: ColorItem | undefined = ( colorsQuery.data ?? [] ).find( ( c: ColorItem ): boolean => c.id === payload.colorId );
			const sizeObj: SizeItem | undefined   = ( sizesQuery.data ?? [] ).find( ( s: SizeItem ): boolean => s.id === payload.sizeId );

			if ( !colorObj || !sizeObj ) {
				continue;
			}

			const rawImages = ( payload.images || [] )
				.map( ( link, idx: number ) => {
					const poolItem: ProductImagePoolItem | undefined = editablePoolImages.find(
						( p: ProductImagePoolItem ): boolean => p.id === link.imageId
					);
					if ( !poolItem ) {
						return null;
					}
					return {
						id        : poolItem.id,
						url       : poolItem.url,
						altText   : poolItem.altText ?? null,
						position  : link.position ?? idx,
						isPrimary : Boolean( link.isPrimary ),
					};
				})
				.filter( ( item ): item is NonNullable<typeof item> => item !== null );

			const { images, primaryImage } = normalizeVariantGallery( rawImages );

			createdLocal.push({
				id            : `new_${ crypto.randomUUID() }`,
				productId     : productId || '',
				sku           : payload.sku,
				size          : {
					id        : sizeObj.id,
					name      : sizeObj.name,
					sortOrder : sizeObj.sortOrder,
				},
				color         : {
					id          : colorObj.id,
					name        : colorObj.name,
					colorFamily : colorObj.colorFamily,
					hex         : colorObj.hex,
				},
				stock         : Math.max( 0, Number( payload.stock ) || 0 ),
				price         : payload.price ?? null,
				discountPrice : payload.discountPrice ?? null,
				primaryImage,
				images,
			});
		}

		if ( createdLocal.length > 0 ) {
			editableVariants = [ ...editableVariants, ...createdLocal ];
			toast.success( `${ createdLocal.length } variante(s) agregada(s) (pendiente de guardar)` );
		}
	};


	const handleUpdateLiveVariant = async (
		variantId : string,
		payload   : UpdateExistingVariantPayload
	): Promise<void> => {
		editableVariants = editableVariants.map( ( v: ProductVariantWithImages ): ProductVariantWithImages => {
			if ( v.id !== variantId ) {
				return v;
			}

			return {
				...v,
				sku           : payload.sku !== undefined ? payload.sku : v.sku,
				stock         : payload.stock !== undefined ? payload.stock : v.stock,
				price         : payload.price !== undefined ? payload.price : v.price,
				discountPrice : payload.discountPrice !== undefined ? payload.discountPrice : v.discountPrice,
			};
		});
	};


	const handleDeleteLiveVariant = async ( variantId: string ): Promise<void> => {
		editableVariants = editableVariants.filter( ( v: ProductVariantWithImages ): boolean => v.id !== variantId );
		toast.success( 'Variante removida (pendiente de guardar)' );
	};


	const handleLinkLiveVariantImg = async (
		variantId : string,
		imageId   : string,
		isPrimary : boolean = false,
		position  : number = 0
	): Promise<void> => {
		const poolItem: ProductImagePoolItem | undefined = editablePoolImages.find(
			( img: ProductImagePoolItem ): boolean => img.id === imageId
		);
		if ( !poolItem ) {
			return;
		}

		editableVariants = editableVariants.map( ( v: ProductVariantWithImages ): ProductVariantWithImages => {
			if ( v.id !== variantId ) {
				return v;
			}

			if ( ( v.images || [] ).some( ( img ): boolean => img.id === imageId ) ) {
				return v;
			}

			const existingImages = isPrimary
				? ( v.images || [] ).map( ( img ) => ({ ...img, isPrimary : false }) )
				: [ ...( v.images || [] ) ];

			const nextRaw = [
				...existingImages,
				{
					id        : poolItem.id,
					url       : poolItem.url,
					altText   : poolItem.altText ?? null,
					position,
					isPrimary : isPrimary || existingImages.length === 0,
				},
			];

			const { images, primaryImage } = normalizeVariantGallery( nextRaw );
			return { ...v, images, primaryImage };
		});
	};


	const handleUpdateLiveVariantImg = async (
		variantId : string,
		imageId   : string,
		payload   : { position? : number; isPrimary? : boolean }
	): Promise<void> => {
		editableVariants = editableVariants.map( ( v: ProductVariantWithImages ): ProductVariantWithImages => {
			if ( v.id !== variantId ) {
				return v;
			}

			let nextRaw = [ ...( v.images || [] ) ].sort( ( a, b ): number => a.position - b.position );

			if ( payload.isPrimary ) {
				nextRaw = nextRaw.map( ( img ) => ({
					...img,
					isPrimary : img.id === imageId,
				}) );
			}

			if ( payload.position !== undefined ) {
				const fromIdx: number            = nextRaw.findIndex( ( img ): boolean => img.id === imageId );
				const toIdx: number              = payload.position;
				const movedToOrFromFirst: boolean = fromIdx >= 0 && toIdx >= 0 && toIdx < nextRaw.length && fromIdx !== toIdx && ( fromIdx === 0 || toIdx === 0 );

				if ( fromIdx >= 0 && toIdx >= 0 && toIdx < nextRaw.length && fromIdx !== toIdx ) {
					const [ moved ] = nextRaw.splice( fromIdx, 1 );
					nextRaw.splice( toIdx, 0, moved );
				}

				nextRaw = nextRaw.map( ( img, idx: number ) => ({
					...img,
					position  : idx,
					isPrimary : movedToOrFromFirst ? idx === 0 : img.isPrimary,
				}) );
			}

			const { images, primaryImage } = normalizeVariantGallery( nextRaw );
			return { ...v, images, primaryImage };
		});
	};


	const handleUnlinkLiveVariantImg = async ( variantId: string, imageId: string ): Promise<void> => {
		editableVariants = editableVariants.map( ( v: ProductVariantWithImages ): ProductVariantWithImages => {
			if ( v.id !== variantId ) {
				return v;
			}

			const remaining = ( v.images || [] ).filter( ( img ): boolean => img.id !== imageId );
			const { images, primaryImage } = normalizeVariantGallery( remaining );
			return { ...v, images, primaryImage };
		});
	};


	const handleApplyImagesToColor = async (
		variantIds     : string[],
		imageIds       : string[],
		primaryImageId : string | null,
		silent         : boolean = false
	): Promise<void> => {
		const targetPrimary: string = primaryImageId && imageIds.includes( primaryImageId )
			? primaryImageId
			: imageIds[ 0 ];

		const variantIdSet: Set<string> = new Set( variantIds );

		editableVariants = editableVariants.map( ( v: ProductVariantWithImages ): ProductVariantWithImages => {
			if ( !variantIdSet.has( v.id ) ) {
				return v;
			}

			const nextRaw = imageIds
				.map( ( imgId: string, idx: number ) => {
					const poolItem: ProductImagePoolItem | undefined = editablePoolImages.find(
						( p: ProductImagePoolItem ): boolean => p.id === imgId
					);
					if ( !poolItem ) {
						return null;
					}
					return {
						id        : poolItem.id,
						url       : poolItem.url,
						altText   : poolItem.altText ?? null,
						position  : idx,
						isPrimary : imgId === targetPrimary,
					};
				})
				.filter( ( item ): item is NonNullable<typeof item> => item !== null );

			const { images, primaryImage } = normalizeVariantGallery( nextRaw );
			return { ...v, images, primaryImage };
		});

		if ( !silent ) {
			toast.success( 'Fotografías aplicadas al color (pendiente de guardar)' );
		}
	};


    const toggleAttributeOption = ( optionId: string ): void => {
		if ( selectedOptionIds.includes( optionId ) ) {
			selectedOptionIds = selectedOptionIds.filter( ( id: string ): boolean => id !== optionId );
		} else {
			selectedOptionIds = [ ...selectedOptionIds, optionId ];
		}
	};


	const handleCreateInlineColor = async ( dto: CreateColorDto ): Promise<ColorItem> => {
		isSavingColor = true;

		try {
			const created: ColorItem = await createColor( dto );

			toast.success( `Color "${ created.name }" creado` );
			await queryClient.invalidateQueries({ queryKey: [ 'colors' ] });

			return created;
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al crear color' );
			throw err;
		} finally {
			isSavingColor = false;
		}
	};


	const handleUpdateInlineColor = async ( id: string, dto: UpdateColorDto ): Promise<ColorItem> => {
		isSavingColor = true;

		try {
			const updated: ColorItem = await updateColor( id, dto );

			toast.success( `Color "${ updated.name }" actualizado` );
			await queryClient.invalidateQueries({ queryKey: [ 'colors' ] });

			if ( isEditMode ) {
				await refreshEditorProduct();
			}

			return updated;
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al actualizar color' );
			throw err;
		} finally {
			isSavingColor = false;
		}
	};


	const handleCreateInlineSize = async ( dto: CreateSizeDto ): Promise<SizeItem> => {
		isSavingSize = true;

		try {
			const created: SizeItem = await createSize( dto );

			if ( subcategoryId ) {
				const subcatDetail: SubcategoryWithRelations | undefined = getSubcategoryDetailById( subcategoryId );
				const currentSizeIds: string[] = ( subcatDetail?.sizes ?? [] ).map( ( rel ): string => rel.size.id );

				if ( !currentSizeIds.includes( created.id ) ) {
					await setSubcategorySizes( subcategoryId, [ ...currentSizeIds, created.id ] );
					await queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] });
				}

				toast.success( `Talla "${ created.name }" creada y vinculada a la subcategoría` );
			} else {
				toast.success( `Talla "${ created.name }" creada` );
			}

			await queryClient.invalidateQueries({ queryKey: [ 'sizes' ] });

			return created;
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al crear talla' );
			throw err;
		} finally {
			isSavingSize = false;
		}
	};


	const handleUpdateInlineSize = async ( id: string, dto: UpdateSizeDto ): Promise<SizeItem> => {
		isSavingSize = true;

		try {
			const updated: SizeItem = await updateSize( id, dto );

			toast.success( `Talla "${ updated.name }" actualizada` );
			await queryClient.invalidateQueries({ queryKey: [ 'sizes' ] });
			await queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] });

			if ( isEditMode ) {
				await refreshEditorProduct();
			}

			return updated;
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al actualizar talla' );
			throw err;
		} finally {
			isSavingSize = false;
		}
	};


	const handleSubcategorySelectionChange = ( nextSubcatId: string ): void => {
		if ( !nextSubcatId || nextSubcatId === subcategoryId ) {
			subcategoryId = nextSubcatId;
			return;
		}

		const nextAllowed     = getAllowedSizesForSubcategory( nextSubcatId );
		const nextAllowedIds  = new Set<string>( nextAllowed.sizes.map( ( s: SizeItem ): string => s.id ) );
		const targetSubcatObj = availableSubcategories.find( ( s: Subcategory ): boolean => s.id === nextSubcatId )
			?? getSubcategoryDetailById( nextSubcatId );
		const targetName      = targetSubcatObj?.name || 'la subcategoría seleccionada';

		if ( isEditMode && liveVariants.length > 0 ) {
			const hasIncompatible: boolean = liveVariants.some( ( v: ProductVariantWithImages ): boolean => !nextAllowedIds.has( v.size.id ) );

			if ( hasIncompatible ) {
				pendingSubcatResetTarget = {
					categoryId      : selectedCategoryId,
					subcategoryId   : nextSubcatId,
					subcategoryName : targetName,
				};
				return;
			}
		}

		if ( !isEditMode && draftVariants.length > 0 ) {
			const compatibleDrafts: DraftVariantItem[] = draftVariants.filter( ( v: DraftVariantItem ): boolean => nextAllowedIds.has( v.sizeId ) );

			if ( compatibleDrafts.length !== draftVariants.length ) {
				const removedCount: number = draftVariants.length - compatibleDrafts.length;
				draftVariants = compatibleDrafts;
				toast.success( `Se removieron ${ removedCount } variante(s) en borrador incompatibles con "${ targetName }"` );
			}
		}

		subcategoryId = nextSubcatId;
	};


	const handleConfirmResetVariantsForSubcategory = async (): Promise<void> => {
		if ( !productId || !pendingSubcatResetTarget ) return;

		isResettingVariants = true;

		try {
			const targetSubcatId: string = pendingSubcatResetTarget.subcategoryId;
			const deleted = await deleteAllProductVariants( productId );

			await updateProductMutation.mutateAsync({
				id  : productId,
				dto : { subcategoryId: targetSubcatId },
			});

			subcategoryId            = targetSubcatId;
			pendingSubcatResetTarget = null;

			toast.success(
				`Se limpiaron ${ deleted.deletedVariantsCount } variante(s) y ${ deleted.deletedImagesCount } imágen(es); subcategoría actualizada`
			);

			await refreshEditorProduct();
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al limpiar variantes y cambiar subcategoría' );
		} finally {
			isResettingVariants = false;
		}
	};


	const generateCategorySlug = ( value: string ): string => {
		return value
			.toLowerCase()
			.trim()
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' );
	};


	const handleOpenNewCategory = (): void => {
		editingCategoryObj   = null;
		isCategoryDialogOpen = true;
	};


	const handleOpenEditCategory = (): void => {
		if ( !selectedCategoryDetail ) {
			toast.error( 'Selecciona una categoría primero para editarla' );
			return;
		}
		editingCategoryObj   = selectedCategoryDetail;
		isCategoryDialogOpen = true;
	};


	const handleSubmitCategoryModal = async (
		dto                  : CreateCategoryDto | UpdateCategoryDto,
		pendingSubcategories : string[] = []
	): Promise<void> => {
		isSavingCategory = true;

		try {
			if ( editingCategoryObj ) {
				const updated: Category = await updateCategory( editingCategoryObj.id, dto as UpdateCategoryDto );
				let firstCreatedSubcat: SubcategoryWithRelations | null = null;

				for ( const subName of pendingSubcategories ) {
					const createdSub: SubcategoryWithRelations = await createSubcategory({
						categoryId : editingCategoryObj.id,
						name       : subName,
						slug       : generateCategorySlug( subName ),
						isActive   : true,
					});
					if ( !firstCreatedSubcat ) firstCreatedSubcat = createdSub;
				}

				await Promise.all([
					queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
					queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
				]);

				if ( firstCreatedSubcat && updated.id === selectedCategoryId ) {
					handleSubcategorySelectionChange( firstCreatedSubcat.id );
				}

				if ( isEditMode ) {
					await refreshEditorProduct();
				}

				toast.success( `Categoría "${ updated.name }" actualizada` );
				isCategoryDialogOpen = false;
				editingCategoryObj   = null;
			} else {
				const created: Category = await createCategory( dto as CreateCategoryDto );
				let firstCreatedSubcat: SubcategoryWithRelations | null = null;

				for ( const subName of pendingSubcategories ) {
					const createdSub: SubcategoryWithRelations = await createSubcategory({
						categoryId : created.id,
						name       : subName,
						slug       : generateCategorySlug( subName ),
						isActive   : true,
					});
					if ( !firstCreatedSubcat ) firstCreatedSubcat = createdSub;
				}

				await Promise.all([
					queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
					queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
				]);

				selectedCategoryId = created.id;
				if ( firstCreatedSubcat ) {
					handleSubcategorySelectionChange( firstCreatedSubcat.id );
				} else {
					subcategoryId = '';
				}

				toast.success( `Categoría "${ created.name }" creada` );
				isCategoryDialogOpen = false;
			}
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al guardar categoría' );
		} finally {
			isSavingCategory = false;
		}
	};


	const handleOpenNewSubcategory = (): void => {
		editingSubcategoryObj   = null;
		fixedCatIdForSubcat     = selectedCategoryId || null;
		isSubcategoryDialogOpen = true;
	};


	const handleOpenEditSubcategory = (): void => {
		if ( !selectedSubcategoryDetail ) {
			toast.error( 'Selecciona una subcategoría primero para editarla' );
			return;
		}
		editingSubcategoryObj   = selectedSubcategoryDetail;
		fixedCatIdForSubcat     = null;
		isSubcategoryDialogOpen = true;
	};


	const handleSubmitSubcategoryModal = async (
		dto : CreateSubcategoryDto | UpdateSubcategoryDto
	): Promise<void> => {
		isSavingSubcategory = true;

		try {
			if ( editingSubcategoryObj ) {
				const updated: SubcategoryWithRelations = await updateSubcategory(
					editingSubcategoryObj.id,
					dto as UpdateSubcategoryDto
				);

				await Promise.all([
					queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
					queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
					queryClient.invalidateQueries({ queryKey: [ 'sizes' ] }),
				]);

				if ( updated.categoryId !== selectedCategoryId ) {
					selectedCategoryId = updated.categoryId;
				}

				if ( isEditMode ) {
					await refreshEditorProduct();
				}

				toast.success( `Subcategoría "${ updated.name }" actualizada` );
				isSubcategoryDialogOpen = false;
				editingSubcategoryObj   = null;
				fixedCatIdForSubcat     = null;
			} else {
				const created: SubcategoryWithRelations = await createSubcategory( dto as CreateSubcategoryDto );

				await Promise.all([
					queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
					queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
					queryClient.invalidateQueries({ queryKey: [ 'sizes' ] }),
				]);

				selectedCategoryId = created.categoryId;
				handleSubcategorySelectionChange( created.id );

				toast.success( `Subcategoría "${ created.name }" creada` );
				isSubcategoryDialogOpen = false;
				fixedCatIdForSubcat     = null;
			}
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al guardar subcategoría' );
		} finally {
			isSavingSubcategory = false;
		}
	};


	const handleOpenNewAttrDef = (): void => {
		editingAttrDefObj   = null;
		isAttrDefDialogOpen = true;
	};


	const handleOpenEditAttrDef = ( definition: AttributeDefinition ): void => {
		editingAttrDefObj   = definition;
		isAttrDefDialogOpen = true;
	};


	const handleSubmitAttrDefModal = async (
		dto : CreateAttributeDefinitionPayload | UpdateAttributeDefinitionPayload
	): Promise<void> => {
		isSavingAttrDef = true;

		try {
			if ( editingAttrDefObj ) {
				const updated: AttributeDefinition = await updateAttributeDefinition(
					editingAttrDefObj.id,
					dto as UpdateAttributeDefinitionPayload
				);

				await queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] });
				if ( isEditMode ) {
					await refreshEditorProduct();
				}

				toast.success( `Especificación "${ updated.name }" actualizada` );
				isAttrDefDialogOpen = false;
				editingAttrDefObj   = null;
			} else {
				const created: AttributeDefinition = await createAttributeDefinition(
					dto as CreateAttributeDefinitionPayload
				);

				await queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] });

				toast.success( `Especificación "${ created.name }" creada` );
				isAttrDefDialogOpen = false;
			}
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al guardar especificación' );
		} finally {
			isSavingAttrDef = false;
		}
	};


	const handleOpenNewAttrOption = ( attributeId: string ): void => {
		editingAttrOptionObj   = null;
		fixedAttrIdForOption   = attributeId;
		isAttrOptionDialogOpen = true;
	};


	const handleOpenEditAttrOption = ( option: AttributeOption ): void => {
		editingAttrOptionObj   = option;
		fixedAttrIdForOption   = null;
		isAttrOptionDialogOpen = true;
	};


	const handleSubmitAttrOptionModal = async (
		dto : CreateAttributeOptionPayload | UpdateAttributeOptionPayload
	): Promise<void> => {
		isSavingAttrOption = true;

		try {
			if ( editingAttrOptionObj ) {
				const updated: AttributeOption = await updateAttributeOption(
					editingAttrOptionObj.id,
					dto as UpdateAttributeOptionPayload
				);

				await queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] });
				if ( isEditMode ) {
					await refreshEditorProduct();
				}

				if ( !updated.isActive ) {
					selectedOptionIds = selectedOptionIds.filter( ( id: string ): boolean => id !== updated.id );
				}

				toast.success( `Opción "${ updated.displayValue }" actualizada` );
				isAttrOptionDialogOpen = false;
				editingAttrOptionObj   = null;
				fixedAttrIdForOption   = null;
			} else {
				const created: AttributeOption = await createAttributeOption(
					dto as CreateAttributeOptionPayload
				);

				await queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] });

				if ( created.isActive && !selectedOptionIds.includes( created.id ) ) {
					selectedOptionIds = [ ...selectedOptionIds, created.id ];
				}

				toast.success( `Opción "${ created.displayValue }" creada` );
				isAttrOptionDialogOpen = false;
				fixedAttrIdForOption   = null;
			}
		} catch ( err: unknown ) {
			toast.error( err instanceof Error ? err.message : 'Error al guardar opción de especificación' );
		} finally {
			isSavingAttrOption = false;
		}
	};

	const isSavingGlobal = $derived<boolean>(
		createProductMutation.isPending || updateProductMutation.isPending
	);
</script>

<svelte:head>
	<title>{ isEditMode ? `Editar: ${ name || 'Producto' }` : 'Nuevo Producto' } | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8 pb-20">
	<!-- Top Navigation & Header -->
	<div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
		<div class="space-y-1.5">
			<button
				type="button"
				onclick={ () => goto( '/products' ) }
				class="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-rose-500 transition-colors cursor-pointer"
			>
				<ArrowLeft class="w-3.5 h-3.5" />
				<span>Volver al catálogo de productos</span>
			</button>

			<div class="flex flex-wrap items-center gap-3">
				<h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500 flex items-center gap-2.5">
					<Sparkles class="w-6 h-6 text-rose-500" />
					<span>{ isEditMode ? ( name || 'Editar Producto' ) : 'Crear Nuevo Producto' }</span>
				</h1>

				{#if ( isEditMode && productQuery.data?.slug )}
					<span class="px-3 py-1 rounded-full bg-elevated border border-border text-[11px] font-mono text-secondary">
						/{ productQuery.data.slug }
					</span>
				{/if}
			</div>

			<p class="text-xs sm:text-sm text-secondary">
				{ isEditMode
					? 'Actualiza los datos principales, gestiona el pool de imágenes en Cloudinary, variantes y atributos.'
					: 'Completa la ficha del producto, sube las imágenes al pool y arma las variantes hacia abajo en una sola vista.' }
			</p>
		</div>

		<div class="flex items-center gap-3 shrink-0">
			<Button
				type="button"
				variant="secondary"
				size="md"
				onclick={ () => goto( '/products' ) }
			>
				Cancelar
			</Button>

			<Button
				type="button"
				variant="primary"
				size="md"
				disabled={ isSavingGlobal || ( isEditMode && productQuery.isLoading ) }
				onclick={ handleSubmitProduct }
				class="gap-2 shadow-lg shadow-rose-500/20 glow-rose"
			>
				{#if ( isSavingGlobal )}
					<Loader2 class="w-4 h-4 animate-spin" />
					<span>{ isEditMode ? 'Guardando...' : 'Creando...' }</span>
				{:else}
					<Save class="w-4 h-4" />
					<span>{ isEditMode ? 'Guardar Información y Atributos' : 'Crear Producto Completo' }</span>
				{/if}
			</Button>
		</div>
	</div>

	<!-- Loading / Error state when editing -->
	{#if ( isEditMode && productQuery.isLoading )}
		<div class="p-8 rounded-3xl bg-subtle border border-border space-y-6">
			<Skeleton class="w-1/3 h-6" rounded="xl" />
			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<Skeleton class="w-full h-12" rounded="2xl" />
				<Skeleton class="w-full h-12" rounded="2xl" />
			</div>
			<Skeleton class="w-full h-32" rounded="2xl" />
		</div>
	{:else if ( isEditMode && productQuery.isError )}
		<div class="p-12 rounded-3xl bg-subtle border border-rose-500/30 text-center space-y-4">
			<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
				<CircleAlert class="w-6 h-6" />
			</div>
			<div class="space-y-1">
				<h2 class="font-bold text-lg text-gold-500">No se pudo cargar el producto</h2>
				<p class="text-xs text-secondary max-w-md mx-auto">
					{ productQuery.error instanceof Error ? productQuery.error.message : 'Verifica que el ID del producto exista.' }
				</p>
			</div>
			<div class="flex justify-center gap-3">
				<Button variant="secondary" size="sm" onclick={ () => goto( '/products' ) }>
					Volver
				</Button>
				<Button variant="primary" size="sm" onclick={ () => productQuery.refetch() }>
					Reintentar
				</Button>
			</div>
		</div>
	{:else}
		<!-- SECCIÓN 1: INFORMACIÓN GENERAL, PRECIOS Y PALABRAS CLAVE -->
		<section class="p-6 rounded-3xl bg-subtle border border-border space-y-5">
			<div class="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
				<h2 class="font-bold sm:text-lg text-gold-500 flex items-center gap-2">
					<Package class="w-4 h-4 text-rose-500" />
					<span>Información General del Producto</span>
				</h2>

				<div class="px-3.5 py-1.5 rounded-full bg-elevated/80 border border-border inline-flex items-center gap-2 text-xs">
					<span class="text-secondary">Slug automático:</span>
					<span class="font-mono text-gold-500 font-semibold">
						{ isEditMode && productQuery.data?.slug ? `/${ productQuery.data.slug }` : 'Se generará al guardar' }
					</span>
				</div>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
				<Input
					id="ed-name"
					type="text"
					label="Nombre de la Prenda *"
					required
					bind:value={ name }
					placeholder="Ej: Vestido Satinado Escote V"
				/>

				<Select
					id="ed-gender"
					label="Género Destino *"
					value={ gender }
					items={ genderOptions }
					onchange={ ( val: string ): void => { gender = val as Gender; } }
				/>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
				<InputNumber
					id="ed-price"
					label="Precio Normal (CLP) *"
					min={ 1 }
					step={ 1000 }
					required
					bind:value={ basePrice }
					placeholder="Ej: 49990"
				/>

				<InputNumber
					id="ed-disc"
					label="Precio Oferta (Opcional)"
					min={ 0 }
					step={ 1000 }
					bind:value={ discountPrice }
					placeholder="Dejar vacío si no tiene descuento"
				/>
			</div>

			<RichTextEditor
				id="ed-desc"
				label="Descripción *"
				bind:value={ description }
				placeholder="Detalles sobre el diseño, caída, materiales, cuidados o tabla de medidas..."
			/>

			<!-- Marca con creación rápida -->
			<div class="p-4 rounded-2xl bg-elevated/40 border border-border space-y-3">
				<div class="flex items-center justify-between">
					<label for="ed-brand" class="block text-xs font-semibold text-secondary leading-4">
						Marca *
					</label>
					<button
						type="button"
						onclick={ () => ( isCreatingBrand = !isCreatingBrand ) }
						class="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
					>
						<Plus class="w-3.5 h-3.5" />
						<span>{ isCreatingBrand ? 'Cancelar' : 'Crear Marca Rápida' }</span>
					</button>
				</div>

				{#if ( isCreatingBrand )}
					<div class="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
						<div class="flex-1">
							<Input
								type="text"
								bind:value={ newBrandName }
								placeholder="Nombre de la nueva marca..."
							/>
						</div>
						<Button
							type="button"
							variant="primary"
							size="md"
							disabled={ createBrandMutation.isPending }
							onclick={ handleSaveNewBrand }
							class="gap-1.5 shrink-0"
						>
							{#if ( createBrandMutation.isPending )}
								<Loader2 class="w-3.5 h-3.5 animate-spin" />
							{:else}
								<Check class="w-3.5 h-3.5" />
							{/if}
							<span>Guardar Marca</span>
						</Button>
					</div>
				{:else}
					<Combobox
						id="ed-brand"
						value={ brandId }
						items={ brandComboboxOptions }
						placeholder="Buscar o seleccionar marca..."
						emptyMessage="No se encontraron marcas"
						onchange={ ( val: string ): void => { brandId = val; } }
					/>
				{/if}
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
				<div class="w-full flex flex-col gap-1.5">
					<div class="flex items-center justify-between gap-2">
						<label for="ed-cat" class="block text-xs font-semibold text-secondary leading-4">
							Categoría Principal *
						</label>

						<div class="flex items-center gap-2 shrink-0">
							{#if ( selectedCategoryDetail )}
								<button
									type="button"
									onclick={ handleOpenEditCategory }
									class="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:text-gold-500 cursor-pointer"
								>
									<Edit2 class="w-3 h-3" />
									<span>Editar</span>
								</button>
							{/if}

							<button
								type="button"
								onclick={ handleOpenNewCategory }
								class="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
							>
								<Plus class="w-3.5 h-3.5" />
								<span>Nueva Categoría</span>
							</button>
						</div>
					</div>

					<Combobox
						id="ed-cat"
						value={ selectedCategoryId }
						items={ categoryComboboxOptions }
						placeholder="Buscar o seleccionar categoría..."
						emptyMessage="No se encontraron categorías"
						onchange={ ( val: string ): void => {
							selectedCategoryId = val;
							subcategoryId      = '';
						} }
					/>
				</div>

				<div class="w-full flex flex-col gap-1.5">
					<div class="flex items-center justify-between gap-2">
						<label for="ed-subcat" class="block text-xs font-semibold text-secondary leading-4">
							Subcategoría *
						</label>

						<div class="flex items-center gap-2 shrink-0">
							{#if ( selectedSubcategoryDetail )}
								<button
									type="button"
									onclick={ handleOpenEditSubcategory }
									class="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:text-gold-500 cursor-pointer"
								>
									<Edit2 class="w-3 h-3" />
									<span>Editar</span>
								</button>
							{/if}

							<button
								type="button"
								onclick={ handleOpenNewSubcategory }
								class="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
							>
								<Plus class="w-3.5 h-3.5" />
								<span>Nueva Subcategoría</span>
							</button>
						</div>
					</div>

					<Combobox
						id="ed-subcat"
						value={ subcategoryId }
						items={ subcategoryComboboxOptions }
						disabled={ !selectedCategoryId || availableSubcategories.length === 0 }
						placeholder={ !selectedCategoryId ? 'Primero elige categoría' : 'Buscar o seleccionar subcategoría...' }
						emptyMessage="No se encontraron subcategorías"
						onchange={ ( val: string ): void => { handleSubcategorySelectionChange( val ); } }
					/>
				</div>
			</div>

			<div class="pt-2 border-t border-border/60">
				<KeywordTagsInput
					id="ed-kw"
					label="Palabras Clave de Búsqueda"
					bind:keywords={ keywords }
				/>
			</div>
		</section>

		<!-- SECCIÓN 2: POOL DE IMÁGENES -->
		<section class="p-6 rounded-3xl bg-subtle border border-border">
			<ProductPoolSection
				{ isEditMode }
				productSlug={ productQuery.data?.slug || '' }
				draftImages={ draftPoolImages }
				{ livePoolImages }
				{ liveVariants }
				{ isUploadingPool }
				{ deletingImageId }
				onAddDraftFiles={ handleAddDraftFiles }
				onUpdateDraftAlt={ handleUpdateDraftAlt }
				onRemoveDraftImage={ handleRemoveDraftImage }
				onUploadToLivePool={ handleUploadToLivePool }
				onDeleteLiveImage={ handleDeleteLiveImage }
			/>
		</section>

		<!-- SECCIÓN 3: VARIANTES Y FOTOS POR COLOR -->
		<section>
			<ProductVariantsSection
				{ isEditMode }
				productId={ productId || '' }
				productName={ name }
				productSlug={ productQuery.data?.slug || '' }
				{ subcategoryId }
				subcategoryName={ selectedSubcategoryDetail?.name || '' }
				hasSubcategorySizes={ subcategorySizesInfo.hasLinkedSizes }
				{ availableColors }
				allowedSizes={ subcategorySizesInfo.sizes }
				{ poolPhotos }
				{ draftVariants }
				{ liveVariants }
				{ isMutatingVariant }
				{ savingVariantId }
				{ isSavingColor }
				{ isSavingSize }
				onCreateColor={ handleCreateInlineColor }
				onUpdateColor={ handleUpdateInlineColor }
				onCreateSize={ handleCreateInlineSize }
				onUpdateSize={ handleUpdateInlineSize }
				onUpdateDraftVariants={ ( next: DraftVariantItem[] ) => { draftVariants = next; } }
				onCreateLiveVariants={ handleCreateLiveVariants }
				onUpdateLiveVariant={ handleUpdateLiveVariant }
				onDeleteLiveVariant={ handleDeleteLiveVariant }
				onLinkLiveVariantImg={ handleLinkLiveVariantImg }
				onUpdateLiveVariantImg={ handleUpdateLiveVariantImg }
				onUnlinkLiveVariantImg={ handleUnlinkLiveVariantImg }
				onApplyImagesToColor={ handleApplyImagesToColor }
			/>
		</section>

		<!-- SECCIÓN 4: ESPECIFICACIONES Y ATRIBUTOS -->
		<section class="p-6 rounded-3xl bg-subtle border border-border space-y-5">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="space-y-1">
					<h2 class="font-bold sm:text-lg text-gold-500 flex items-center gap-2">
						<Sliders class="w-4 h-4 text-rose-500" />
						<span>Especificaciones y Atributos del Producto ({ selectedOptionIds.length })</span>
					</h2>
					<p class="text-xs text-secondary">
						Selecciona las etiquetas de material, corte o estilo para mejorar los filtros en tienda.
					</p>
				</div>

				<button
					type="button"
					onclick={ handleOpenNewAttrDef }
					class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-500 border border-rose-500/30 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer shrink-0"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>Nueva Especificación</span>
				</button>
			</div>

			{#if ( attributesQuery.isLoading )}
				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
					<Skeleton class="w-full h-24" rounded="2xl" />
					<Skeleton class="w-full h-24" rounded="2xl" />
				</div>
			{:else if ( !attributesQuery.data || attributesQuery.data.length === 0 )}
				<div class="p-8 rounded-2xl bg-elevated/60 border border-border text-center space-y-3">
					<p class="text-xs text-secondary">
						No hay definiciones de atributos activas registradas todavía.
					</p>
					<Button
						type="button"
						variant="primary"
						size="sm"
						onclick={ handleOpenNewAttrDef }
						class="gap-1.5"
					>
						<Plus class="w-3.5 h-3.5" />
						<span>Crear Primera Especificación</span>
					</Button>
				</div>
			{:else}
				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
					{#each attributesQuery.data as definition ( definition.id )}
						{@const activeOptions = ( definition.options || [] ).filter( ( o: AttributeOption ): boolean => o.isActive )}
						<div class="p-4 rounded-2xl bg-elevated/50 border border-border space-y-3">
							<div class="flex items-center justify-between gap-2">
								<div class="flex items-center gap-2 min-w-0">
									<span class="text-xs font-bold text-gold-500 uppercase tracking-wider truncate">
										{ definition.name }
									</span>
									<span class="text-[11px] text-muted-text shrink-0">
										({ activeOptions.length })
									</span>
								</div>

								<div class="flex items-center gap-2.5 shrink-0">
									<button
										type="button"
										onclick={ () => handleOpenEditAttrDef( definition ) }
										class="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:text-gold-500 cursor-pointer"
									>
										<Edit2 class="w-3 h-3" />
										<span>Editar</span>
									</button>

									<button
										type="button"
										onclick={ () => handleOpenNewAttrOption( definition.id ) }
										class="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
									>
										<Plus class="w-3.5 h-3.5" />
										<span>Opción</span>
									</button>
								</div>
							</div>

							{#if ( activeOptions.length === 0 )}
								<p class="text-xs text-muted-text">Sin opciones activas.</p>
							{:else}
								<div class="flex flex-wrap gap-2">
									{#each activeOptions as opt ( opt.id )}
										{@const isSelected = selectedOptionIds.includes( opt.id )}
										<div class="glow-interactive inline-flex items-center rounded-xl border { isSelected ? 'glow-pill-active text-white' : 'glow-pill-soft-hover bg-subtle text-secondary border-border hover:text-primary' }">
											<span aria-hidden="true" class="glow-shimmer"></span>
											<button
												type="button"
												onclick={ () => toggleAttributeOption( opt.id ) }
												class="relative z-10 inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 text-xs font-medium cursor-pointer"
											>
												{#if ( isSelected )}
													<Check class="w-3 h-3" />
												{/if}
												<span>{ opt.displayValue }</span>
											</button>

											<Tooltip text="Editar opción">
												{#snippet children()}
													<button
														type="button"
														onclick={ () => handleOpenEditAttrOption( opt ) }
														aria-label="Editar { opt.displayValue }"
														class="relative z-10 pr-2.5 pl-1 py-1.5 cursor-pointer transition-colors { isSelected ? 'text-white/80 hover:text-white' : 'text-muted-text hover:text-gold-500' }"
													>
														<Edit2 class="w-3 h-3" />
													</button>
												{/snippet}
											</Tooltip>
										</div>
									{/each}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</section>

		<!-- Barra final: Visibilidad, resumen y guardado -->
		<div class="p-5 sm:p-6 rounded-3xl bg-subtle border border-border space-y-5">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-elevated/60 border border-border">
					<div class="space-y-0.5">
						<span class="text-xs font-bold text-gold-500 block">Destacar en Portada</span>
						<span class="text-[11px] text-secondary">Mostrar en sección principal del storefront</span>
					</div>
					<Switch bind:checked={ isFeatured } />
				</div>

				<div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-elevated/60 border border-border">
					<div class="space-y-0.5 flex items-center gap-2">
						<Eye class="w-4 h-4 text-rose-500 shrink-0" />
						<div>
							<span class="text-xs font-bold text-primary block">Prenda Activa</span>
							<span class="text-[11px] text-secondary">Visible para clientes en catálogo</span>
						</div>
					</div>
					<Switch bind:checked={ isActive } />
				</div>
			</div>

			<div class="pt-4 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<div class="flex flex-wrap items-center gap-4 text-xs text-secondary">
					<span>
						Fotos en pool: <strong class="text-gold-500">{ isEditMode ? livePoolImages.length : draftPoolImages.length }</strong>
					</span>
					<span>
						Variantes: <strong class="text-gold-500">{ isEditMode ? liveVariants.length : draftVariants.length }</strong>
					</span>
					<span>
						Atributos: <strong class="text-gold-500">{ selectedOptionIds.length }</strong>
					</span>
				</div>

				<div class="flex flex-wrap items-center gap-3 shrink-0">
					{#if ( hasUnsavedChanges )}
						<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[11px] font-bold text-amber-500">
							<AlertTriangle class="w-3.5 h-3.5" />
							<span>Cambios sin guardar</span>
						</span>
					{/if}

					<Button
						type="button"
						variant="secondary"
						size="md"
						onclick={ () => requestExitNavigation( '/products' ) }
					>
						Cancelar
					</Button>

					<Button
						type="button"
						variant="primary"
						size="md"
						disabled={ isSavingGlobal }
						onclick={ handleSubmitProduct }
						class="gap-2 shadow-lg shadow-rose-500/20 glow-rose"
					>
						{#if ( isSavingGlobal )}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>{ isEditMode ? 'Guardando...' : 'Creando...' }</span>
						{:else}
							<Save class="w-4 h-4" />
							<span>{ isEditMode ? 'Guardar cambios' : 'Crear Producto Completo' }</span>
						{/if}
					</Button>
				</div>
			</div>
		</div>
	{/if}
</div>

<!-- Modal de confirmación para cambios sin guardar -->
{#if ( isUnsavedModalOpen )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-5">
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
						<AlertTriangle class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-bold text-lg text-gold-500">
							Cambios sin guardar
						</h3>
						<p class="text-xs text-secondary">
							Tienes modificaciones pendientes en este producto
						</p>
					</div>
				</div>

				<button
					type="button"
					onclick={ () => { isUnsavedModalOpen = false; pendingNavigationUrl = null; } }
					class="p-2 text-secondary hover:text-primary rounded-xl hover:bg-subtle transition-colors cursor-pointer"
					aria-label="Cerrar modal"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<p class="text-xs text-secondary leading-relaxed">
				Si sales ahora sin presionar <strong class="text-gold-500">Guardar cambios</strong>, perderás todas las ediciones realizadas en los datos, variantes y asignación de imágenes.
			</p>

			<div class="flex items-center justify-end gap-3 pt-3 border-t border-border">
				<Button
					type="button"
					variant="secondary"
					size="md"
					onclick={ () => { isUnsavedModalOpen = false; pendingNavigationUrl = null; } }
				>
					Seguir editando
				</Button>

				<Button
					type="button"
					variant="danger"
					size="md"
					onclick={ handleConfirmDiscardAndExit }
				>
					Descartar y salir
				</Button>
			</div>
		</div>
	</div>
{/if}

<!-- Modal de confirmación para limpieza masiva al cambiar a subcategoría incompatible -->
{#if ( pendingSubcatResetTarget )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-5">
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
						<AlertTriangle class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-bold text-lg text-gold-500">
							Tallas Incompatibles
						</h3>
						<p class="text-xs text-secondary">
							Confirmar limpieza de variantes e imágenes
						</p>
					</div>
				</div>

				<button
					type="button"
					disabled={ isResettingVariants }
					onclick={ () => { pendingSubcatResetTarget = null; } }
					class="p-2 text-secondary hover:text-primary rounded-xl hover:bg-subtle transition-colors cursor-pointer"
					aria-label="Cerrar modal"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="space-y-3 text-xs text-secondary leading-relaxed">
				<p>
					Las variantes actuales de este producto tienen tallas incompatibles con <strong class="text-gold-500">{ pendingSubcatResetTarget.subcategoryName }</strong>.
				</p>
				<p class="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
					Si confirmas el cambio, <strong>se eliminarán por completo todas las { liveVariants.length } variante(s) y todas las { livePoolImages.length } imágen(es) actuales</strong> (incluida la carpeta en Cloudinary) y deberás volver a crearlas.
				</p>
			</div>

			<div class="flex items-center justify-end gap-3 pt-3 border-t border-border">
				<Button
					type="button"
					variant="secondary"
					size="md"
					disabled={ isResettingVariants }
					onclick={ () => { pendingSubcatResetTarget = null; } }
				>
					Cancelar
				</Button>

				<Button
					type="button"
					variant="danger"
					size="md"
					disabled={ isResettingVariants }
					onclick={ handleConfirmResetVariantsForSubcategory }
					class="gap-2"
				>
					{#if ( isResettingVariants )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Limpiando y cambiando...</span>
					{:else}
						<span>Eliminar Variantes y Cambiar</span>
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}

<!-- Modales Reutilizables de Categoría y Subcategoría -->
<CategoryDialog
	open={ isCategoryDialogOpen }
	category={ editingCategoryObj }
	isPending={ isSavingCategory }
	onSubmit={ handleSubmitCategoryModal }
	onClose={ () => { isCategoryDialogOpen = false; editingCategoryObj = null; } }
/>

<SubcategoryDialog
	open={ isSubcategoryDialogOpen }
	subcategory={ editingSubcategoryObj }
	categories={ activeCategories }
	fixedCategoryId={ fixedCatIdForSubcat }
	isPending={ isSavingSubcategory }
	onSubmit={ handleSubmitSubcategoryModal }
	onClose={ () => { isSubcategoryDialogOpen = false; editingSubcategoryObj = null; fixedCatIdForSubcat = null; } }
/>

<!-- Modales Reutilizables de Especificaciones y Opciones -->
<AttributeDefinitionDialog
	open={ isAttrDefDialogOpen }
	definition={ editingAttrDefObj }
	isPending={ isSavingAttrDef }
	onSubmit={ handleSubmitAttrDefModal }
	onClose={ () => { isAttrDefDialogOpen = false; editingAttrDefObj = null; } }
/>

<AttributeOptionDialog
	open={ isAttrOptionDialogOpen }
	option={ editingAttrOptionObj }
	definitions={ attributesQuery.data || [] }
	fixedAttributeId={ fixedAttrIdForOption }
	isPending={ isSavingAttrOption }
	onSubmit={ handleSubmitAttrOptionModal }
	onClose={ () => { isAttrOptionDialogOpen = false; editingAttrOptionObj = null; fixedAttrIdForOption = null; } }
/>
