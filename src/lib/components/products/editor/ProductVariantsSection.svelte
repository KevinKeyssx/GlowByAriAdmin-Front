<script lang="ts">
	import {
		Plus,
		Trash2,
		Star,
		ImagePlus,
		ChevronLeft,
		ChevronRight,
		Layers,
		Sparkles,
		Check,
		Save,
		Loader2,
		Palette,
		Ruler,
		Edit2,
		Info,
		X,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';

	import Button from '$lib/components/ui/Button.svelte';
	import InputNumber from '$lib/components/ui/InputNumber.svelte';
	import Combobox, { type ComboboxOption } from '$lib/components/ui/Combobox.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';
	import ColorDialog from '$lib/components/colors/ColorDialog.svelte';
	import SizeDialog from '$lib/components/sizes/SizeDialog.svelte';
	import { resolveProductImageUrl } from '$lib/utils/product-images';
	import type {
		ProductVariantWithImages,
		VariantImageResponse,
	} from '$lib/types/product';
	import {
		COLOR_FAMILY_OPTIONS,
		COLOR_FAMILY_LABELS,
		type ColorFamily,
		type ColorItem,
		type CreateColorDto,
		type UpdateColorDto,
	} from '$lib/types/color';
	import type {
		SizeItem,
		CreateSizeDto,
		UpdateSizeDto,
	} from '$lib/types/size';
	import type {
		CreateExistingVariantPayload,
		UpdateExistingVariantPayload,
	} from '$lib/services/product.service';
	import {
		buildVariantSku,
		type SelectablePoolPhoto,
		type DraftVariantItem,
		type DraftVariantImageLink,
		type ColorGroupDraftBlock,
		type ColorGroupLiveBlock,
	} from './product-editor.types';

	interface Props {
		isEditMode             : boolean;
		productId              : string;
		productName            : string;
		productSlug            : string;
		subcategoryId          : string;
		subcategoryName        : string;
		hasSubcategorySizes    : boolean;
		availableColors        : ColorItem[];
		allowedSizes           : SizeItem[];
		poolPhotos             : SelectablePoolPhoto[];
		draftVariants          : DraftVariantItem[];
		liveVariants           : ProductVariantWithImages[];
		isMutatingVariant      : boolean;
		savingVariantId        : string | null;
		isSavingColor          : boolean;
		isSavingSize           : boolean;
		onCreateColor          : ( dto: CreateColorDto ) => Promise<ColorItem>;
		onUpdateColor          : ( id: string, dto: UpdateColorDto ) => Promise<ColorItem>;
		onCreateSize           : ( dto: CreateSizeDto ) => Promise<SizeItem>;
		onUpdateSize           : ( id: string, dto: UpdateSizeDto ) => Promise<SizeItem>;
		onUpdateDraftVariants  : ( next: DraftVariantItem[] ) => void;
		onCreateLiveVariants   : ( payloads: CreateExistingVariantPayload[] ) => Promise<void>;
		onUpdateLiveVariant    : ( variantId: string, payload: UpdateExistingVariantPayload ) => Promise<void>;
		onDeleteLiveVariant    : ( variantId: string ) => Promise<void>;
		onLinkLiveVariantImg   : ( variantId: string, imageId: string, isPrimary?: boolean, position?: number ) => Promise<void>;
		onUpdateLiveVariantImg : ( variantId: string, imageId: string, payload: { position?: number; isPrimary?: boolean } ) => Promise<void>;
		onUnlinkLiveVariantImg : ( variantId: string, imageId: string ) => Promise<void>;
		onApplyImagesToColor   : ( variantIds: string[], imageIds: string[], primaryImageId: string | null ) => Promise<void>;
	}

	interface LiveVariantEditBuffer {
		sku           : string;
		stock         : number;
		price         : string;
		discountPrice : string;
	}

	interface GeneratorColorFamilyGroup {
		family    : ColorFamily;
		label     : string;
		sampleHex : string;
		colors    : ColorItem[];
	}

	let {
		isEditMode,
		productId,
		productName,
		productSlug,
		subcategoryId,
		subcategoryName,
		hasSubcategorySizes,
		availableColors,
		allowedSizes,
		poolPhotos,
		draftVariants,
		liveVariants,
		isMutatingVariant,
		savingVariantId,
		isSavingColor,
		isSavingSize,
		onCreateColor,
		onUpdateColor,
		onCreateSize,
		onUpdateSize,
		onUpdateDraftVariants,
		onCreateLiveVariants,
		onUpdateLiveVariant,
		onDeleteLiveVariant,
		onLinkLiveVariantImg,
		onUpdateLiveVariantImg,
		onUnlinkLiveVariantImg,
		onApplyImagesToColor,
	}: Props = $props();

	// Generador rápido state (ColorFamily + ColorId + SizeIds desde API)
	let genColorFamily      = $state<ColorFamily | ''>( '' );
	let genColorId          = $state<string>( '' );
	let genSelectedSizeIds  = $state<string[]>( [] );
	let genStock            = $state<number>( 10 );
	let genPrice            = $state<string>( '' );
	let genDiscountPrice    = $state<string>( '' );
	let genSelectedPhotoIds = $state<string[]>( [] );
	let genPrimaryPhotoId   = $state<string | null>( null );

	// Modales reutilizables de Color y Talla
	let isColorModalOpen      = $state<boolean>( false );
	let editingColorObj       = $state<ColorItem | null>( null );
	let defaultNewColorFamily = $state<ColorFamily>( 'BLACK' );
	let isSizeModalOpen       = $state<boolean>( false );
	let editingSizeObj        = $state<SizeItem | null>( null );
	let hasAutoInitColor      = $state<boolean>( false );

	// Photo selector popover states
	let activeVariantPhotoPickerId = $state<string | null>( null );
	let activeColorPhotoGroupKey   = $state<string | null>( null );
	let batchColorPhotoIds         = $state<string[]>( [] );
	let batchColorPrimaryPhotoId   = $state<string | null>( null );

	// Buffers de edición inline por variante en modo edición
	let editBuffers = $state<Record<string, LiveVariantEditBuffer>>( {} );

	const colorFamilyGroups = $derived.by<GeneratorColorFamilyGroup[]>( (): GeneratorColorFamilyGroup[] => {
		const byFamily: Map<ColorFamily, ColorItem[]> = new Map();

		for ( const color of availableColors ) {
			const current: ColorItem[] = byFamily.get( color.colorFamily ) ?? [];
			current.push( color );
			byFamily.set( color.colorFamily, current );
		}

		const result: GeneratorColorFamilyGroup[] = [];

		for ( const opt of COLOR_FAMILY_OPTIONS ) {
			const groupColors: ColorItem[] = byFamily.get( opt.value ) ?? [];
			result.push({
				family    : opt.value,
				label     : opt.label,
				sampleHex : opt.sampleHex,
				colors    : groupColors,
			});
		}

		return result;
	});

	// Seleccionar primera familia con colores al cargar el catálogo, sin pisar familias vacías elegidas manualmente
	$effect( () => {
		if ( availableColors.length === 0 ) {
			if ( !genColorFamily ) {
				genColorFamily = COLOR_FAMILY_OPTIONS[ 0 ].value;
			}
			genColorId = '';
			return;
		}

		if ( !hasAutoInitColor ) {
			const firstWithColors: GeneratorColorFamilyGroup | undefined = colorFamilyGroups.find(
				( g: GeneratorColorFamilyGroup ): boolean => g.colors.length > 0
			);
			const initialColor: ColorItem = firstWithColors?.colors[ 0 ] ?? availableColors[ 0 ];
			genColorFamily   = initialColor.colorFamily;
			genColorId       = initialColor.id;
			hasAutoInitColor = true;
			return;
		}

		if ( genColorId ) {
			const matched: ColorItem | undefined = availableColors.find( ( c: ColorItem ): boolean => c.id === genColorId );
			if ( matched ) {
				if ( genColorFamily !== matched.colorFamily ) {
					genColorFamily = matched.colorFamily;
				}
			} else {
				const sameFamFirst: ColorItem | undefined = colorFamilyGroups.find(
					( g: GeneratorColorFamilyGroup ): boolean => g.family === genColorFamily
				)?.colors[ 0 ];
				genColorId = sameFamFirst?.id ?? '';
			}
		}
	});

	// Filtrar tallas seleccionadas cuando cambia la subcategoría o tallas permitidas
	$effect( () => {
		const validIds: Set<string> = new Set( allowedSizes.map( ( s: SizeItem ): string => s.id ) );
		const next: string[]        = genSelectedSizeIds.filter( ( id: string ): boolean => validIds.has( id ) );
		if ( next.length !== genSelectedSizeIds.length ) {
			genSelectedSizeIds = next;
		}
	});

	$effect( () => {
		if ( !isEditMode ) {
			return;
		}

		const nextBuffers: Record<string, LiveVariantEditBuffer> = {};
		for ( const variant of liveVariants ) {
			nextBuffers[ variant.id ] = {
				sku           : variant.sku,
				stock         : variant.stock,
				price         : variant.price !== null && variant.price !== undefined ? String( variant.price ) : '',
				discountPrice : variant.discountPrice !== null && variant.discountPrice !== undefined ? String( variant.discountPrice ) : '',
			};
		}
		editBuffers = nextBuffers;
	});

	const selectedGenColor = $derived<ColorItem | undefined>(
		availableColors.find( ( c: ColorItem ): boolean => c.id === genColorId )
	);

	const activeColorFamilyGroup = $derived<GeneratorColorFamilyGroup | undefined>(
		colorFamilyGroups.find( ( g: GeneratorColorFamilyGroup ): boolean => g.family === genColorFamily ) ?? colorFamilyGroups[ 0 ]
	);

	const colorsInSelectedFamily = $derived<ColorItem[]>(
		activeColorFamilyGroup?.colors ?? []
	);

	const selectGeneratorFamily = ( family: ColorFamily ): void => {
		genColorFamily = family;
		const group: GeneratorColorFamilyGroup | undefined = colorFamilyGroups.find(
			( g: GeneratorColorFamilyGroup ): boolean => g.family === family
		);
		genColorId = group && group.colors.length > 0 ? group.colors[ 0 ].id : '';
	};

	const selectGeneratorColor = ( color: ColorItem ): void => {
		genColorFamily = color.colorFamily;
		genColorId     = color.id;
	};

	const colorComboboxOptions = $derived<ComboboxOption[]>(
		availableColors.map( ( c: ColorItem ): ComboboxOption => ({
			value : c.id,
			label : `${ c.name } · ${ COLOR_FAMILY_LABELS[ c.colorFamily ] } (${ c.hex })`,
		}) )
	);

	const sortedAllowedSizes = $derived<SizeItem[]>(
		[ ...allowedSizes ].sort( ( a: SizeItem, b: SizeItem ): number => a.sortOrder - b.sortOrder )
	);

	const toggleGeneratorSize = ( sizeId: string ): void => {
		if ( genSelectedSizeIds.includes( sizeId ) ) {
			genSelectedSizeIds = genSelectedSizeIds.filter( ( id: string ): boolean => id !== sizeId );
		} else {
			genSelectedSizeIds = [ ...genSelectedSizeIds, sizeId ];
		}
	};

	const toggleAllAllowedSizes = (): void => {
		if ( genSelectedSizeIds.length === sortedAllowedSizes.length ) {
			genSelectedSizeIds = [];
		} else {
			genSelectedSizeIds = sortedAllowedSizes.map( ( s: SizeItem ): string => s.id );
		}
	};

	const toggleGenPhoto = ( photoKey: string ): void => {
		if ( genSelectedPhotoIds.includes( photoKey ) ) {
			genSelectedPhotoIds = genSelectedPhotoIds.filter( ( id: string ): boolean => id !== photoKey );
			if ( genPrimaryPhotoId === photoKey ) {
				genPrimaryPhotoId = genSelectedPhotoIds[ 0 ] ?? null;
			}
		} else {
			genSelectedPhotoIds = [ ...genSelectedPhotoIds, photoKey ];
			if ( !genPrimaryPhotoId ) {
				genPrimaryPhotoId = photoKey;
			}
		}
	};

	// Handlers de modales reutilizables ColorDialog & SizeDialog
	const handleOpenNewColor = ( familyOverride?: ColorFamily ): void => {
		editingColorObj       = null;
		defaultNewColorFamily = familyOverride ?? ( activeColorFamilyGroup?.family || 'BLACK' );
		isColorModalOpen      = true;
	};

	const handleOpenEditColor = ( colorItem?: ColorItem ): void => {
		const target: ColorItem | undefined = colorItem ?? selectedGenColor;
		if ( !target ) {
			toast.error( 'Selecciona un color primero para editarlo' );
			return;
		}
		editingColorObj  = target;
		isColorModalOpen = true;
	};

	const handleSubmitColorModal = async ( dto: CreateColorDto | UpdateColorDto ): Promise<void> => {
		if ( editingColorObj ) {
			const updated: ColorItem = await onUpdateColor( editingColorObj.id, dto as UpdateColorDto );
			selectGeneratorColor( updated );
			isColorModalOpen = false;
			editingColorObj  = null;
		} else {
			const created: ColorItem = await onCreateColor( dto as CreateColorDto );
			selectGeneratorColor( created );
			isColorModalOpen = false;
		}
	};

	const handleOpenNewSize = (): void => {
		editingSizeObj  = null;
		isSizeModalOpen = true;
	};

	const handleOpenEditSize = ( sizeItem: SizeItem ): void => {
		editingSizeObj  = sizeItem;
		isSizeModalOpen = true;
	};

	const handleSubmitSizeModal = async ( dto: CreateSizeDto | UpdateSizeDto ): Promise<void> => {
		if ( editingSizeObj ) {
			await onUpdateSize( editingSizeObj.id, dto as UpdateSizeDto );
			isSizeModalOpen = false;
			editingSizeObj  = null;
		} else {
			const created: SizeItem = await onCreateSize( dto as CreateSizeDto );
			if ( !genSelectedSizeIds.includes( created.id ) ) {
				genSelectedSizeIds = [ ...genSelectedSizeIds, created.id ];
			}
			isSizeModalOpen = false;
		}
	};

	const handleGenerateVariants = async (): Promise<void> => {
		if ( !subcategoryId ) {
			toast.error( 'Selecciona primero una subcategoría en la Sección 1' );
			return;
		}

		if ( !selectedGenColor ) {
			toast.error( 'Selecciona o crea un color primero' );
			return;
		}

		if ( genSelectedSizeIds.length === 0 ) {
			toast.error( 'Selecciona al menos una talla permitida para generar variantes' );
			return;
		}

		const parsedPrice: number | null    = genPrice.trim().length > 0 ? Number( genPrice ) : null;
		const parsedDiscount: number | null = genDiscountPrice.trim().length > 0 ? Number( genDiscountPrice ) : null;
		const stockVal: number              = Math.max( 0, Number( genStock ) || 0 );

		const validPhotoKeys: Set<string> = new Set( poolPhotos.map( ( p: SelectablePoolPhoto ): string => p.key ) );
		const chosenPhotos: string[]      = genSelectedPhotoIds.filter( ( id: string ): boolean => validPhotoKeys.has( id ) );
		const primaryKey: string | null   = chosenPhotos.includes( genPrimaryPhotoId || '' )
			? genPrimaryPhotoId
			: ( chosenPhotos[ 0 ] ?? null );

		const chosenSizes: SizeItem[] = sortedAllowedSizes.filter(
			( s: SizeItem ): boolean => genSelectedSizeIds.includes( s.id )
		);

		if ( !isEditMode ) {
			const existingCombos: Set<string> = new Set(
				draftVariants.map( ( v: DraftVariantItem ): string => `${ v.colorId }::${ v.sizeId }` )
			);

			const created: DraftVariantItem[] = [];
			for ( const sizeItem of chosenSizes ) {
				const comboKey: string = `${ selectedGenColor.id }::${ sizeItem.id }`;
				if ( existingCombos.has( comboKey ) ) {
					continue;
				}

				const images: DraftVariantImageLink[] = chosenPhotos.map( ( tempId: string, idx: number ): DraftVariantImageLink => ({
					tempId,
					position  : idx,
					isPrimary : tempId === primaryKey,
				}) );

				created.push({
					localId       : `var_${ crypto.randomUUID().slice( 0, 8 ) }`,
					sku           : buildVariantSku( productName || 'PROD', selectedGenColor.name, sizeItem.name ),
					sizeId        : sizeItem.id,
					sizeName      : sizeItem.name,
					sortOrder     : sizeItem.sortOrder,
					colorId       : selectedGenColor.id,
					colorName     : selectedGenColor.name,
					colorFamily   : selectedGenColor.colorFamily,
					colorHex      : selectedGenColor.hex,
					stock         : stockVal,
					price         : parsedPrice,
					discountPrice : parsedDiscount,
					images,
				});
			}

			if ( created.length === 0 ) {
				toast.error( 'Todas las combinaciones de ese color y tallas ya existen.' );
				return;
			}

			onUpdateDraftVariants( [ ...draftVariants, ...created ] );
			toast.success( `${ created.length } variante(s) agregadas para ${ selectedGenColor.name }` );
		} else {
			const existingCombos: Set<string> = new Set(
				liveVariants.map( ( v: ProductVariantWithImages ): string => `${ v.color.id }::${ v.size.id }` )
			);

			const payloads: CreateExistingVariantPayload[] = [];
			for ( const sizeItem of chosenSizes ) {
				const comboKey: string = `${ selectedGenColor.id }::${ sizeItem.id }`;
				if ( existingCombos.has( comboKey ) ) {
					continue;
				}

				payloads.push({
					productId,
					sku           : buildVariantSku( productName || 'PROD', selectedGenColor.name, sizeItem.name ),
					sizeId        : sizeItem.id,
					colorId       : selectedGenColor.id,
					stock         : stockVal,
					price         : parsedPrice,
					discountPrice : parsedDiscount,
					images        : chosenPhotos.map( ( imageId: string, idx: number ) => ({
						imageId,
						position  : idx,
						isPrimary : imageId === primaryKey,
					}) ),
				});
			}

			if ( payloads.length === 0 ) {
				toast.error( 'Todas las combinaciones seleccionadas ya existen en este producto.' );
				return;
			}

			await onCreateLiveVariants( payloads );
		}
	};

	const draftColorGroups = $derived.by<ColorGroupDraftBlock[]>( (): ColorGroupDraftBlock[] => {
		const map: Map<string, ColorGroupDraftBlock> = new Map();
		for ( const v of draftVariants ) {
			let group: ColorGroupDraftBlock | undefined = map.get( v.colorId );
			if ( !group ) {
				group = {
					colorId     : v.colorId,
					colorName   : v.colorName,
					colorFamily : v.colorFamily,
					colorHex    : v.colorHex,
					variants    : [],
					totalStock  : 0,
				};
				map.set( v.colorId, group );
			}
			group.variants.push( v );
			group.totalStock += Number( v.stock ) || 0;
		}
		return Array.from( map.values() ).map( ( g: ColorGroupDraftBlock ): ColorGroupDraftBlock => ({
			...g,
			variants : [ ...g.variants ].sort( ( a, b ): number => a.sortOrder - b.sortOrder ),
		}) );
	});

	const liveColorGroups = $derived.by<ColorGroupLiveBlock[]>( (): ColorGroupLiveBlock[] => {
		const map: Map<string, ColorGroupLiveBlock> = new Map();
		for ( const v of liveVariants ) {
			const cId: string = v.color?.id || v.color?.name || 'unico';
			let group: ColorGroupLiveBlock | undefined = map.get( cId );
			if ( !group ) {
				group = {
					colorId     : cId,
					colorName   : v.color?.name || 'Único',
					colorFamily : v.color?.colorFamily || 'BLACK',
					colorHex    : v.color?.hex || '#71717A',
					variants    : [],
					totalStock  : 0,
				};
				map.set( cId, group );
			}
			group.variants.push( v );
			group.totalStock += Number( v.stock ) || 0;
		}
		return Array.from( map.values() ).map( ( g: ColorGroupLiveBlock ): ColorGroupLiveBlock => ({
			...g,
			variants : [ ...g.variants ].sort( ( a, b ): number => ( a.size?.sortOrder ?? 0 ) - ( b.size?.sortOrder ?? 0 ) ),
		}) );
	});

	const updateDraftField = ( localId: string, patch: Partial<DraftVariantItem> ): void => {
		onUpdateDraftVariants(
			draftVariants.map( ( v: DraftVariantItem ): DraftVariantItem =>
				v.localId === localId ? { ...v, ...patch } : v
			)
		);
	};

	const removeDraftVariant = ( localId: string ): void => {
		onUpdateDraftVariants(
			draftVariants.filter( ( v: DraftVariantItem ): boolean => v.localId !== localId )
		);
	};

	const toggleDraftVariantImage = ( localId: string, tempId: string ): void => {
		const target: DraftVariantItem | undefined = draftVariants.find( ( v: DraftVariantItem ): boolean => v.localId === localId );
		if ( !target ) return;

		const exists: boolean = target.images.some( ( img: DraftVariantImageLink ): boolean => img.tempId === tempId );
		let nextImages: DraftVariantImageLink[];

		if ( exists ) {
			nextImages = target.images
				.filter( ( img: DraftVariantImageLink ): boolean => img.tempId !== tempId )
				.map( ( img: DraftVariantImageLink, idx: number ): DraftVariantImageLink => ({
					...img,
					position : idx,
				}) );
			if ( nextImages.length > 0 && !nextImages.some( ( i: DraftVariantImageLink ): boolean => i.isPrimary ) ) {
				nextImages[ 0 ] = { ...nextImages[ 0 ], isPrimary: true };
			}
		} else {
			nextImages = [
				...target.images,
				{
					tempId,
					position  : target.images.length,
					isPrimary : target.images.length === 0,
				},
			];
		}

		updateDraftField( localId, { images: nextImages });
	};

	const setDraftVariantPrimary = ( localId: string, tempId: string ): void => {
		const target: DraftVariantItem | undefined = draftVariants.find( ( v: DraftVariantItem ): boolean => v.localId === localId );
		if ( !target ) return;

		const nextImages: DraftVariantImageLink[] = target.images.map( ( img: DraftVariantImageLink ): DraftVariantImageLink => ({
			...img,
			isPrimary : img.tempId === tempId,
		}) );
		updateDraftField( localId, { images: nextImages });
	};

	const moveDraftVariantImage = ( localId: string, tempId: string, direction: -1 | 1 ): void => {
		const target: DraftVariantItem | undefined = draftVariants.find( ( v: DraftVariantItem ): boolean => v.localId === localId );
		if ( !target ) return;

		const sorted: DraftVariantImageLink[] = [ ...target.images ].sort( ( a, b ): number => a.position - b.position );
		const idx: number       = sorted.findIndex( ( i: DraftVariantImageLink ): boolean => i.tempId === tempId );
		const targetIdx: number = idx + direction;

		if ( idx < 0 || targetIdx < 0 || targetIdx >= sorted.length ) return;

		const swapped: DraftVariantImageLink = sorted[ idx ];
		sorted[ idx ]       = sorted[ targetIdx ];
		sorted[ targetIdx ] = swapped;

		const normalized: DraftVariantImageLink[] = sorted.map( ( img: DraftVariantImageLink, pos: number ): DraftVariantImageLink => ({
			...img,
			position : pos,
		}) );

		updateDraftField( localId, { images: normalized });
	};

	const openColorBatchPhotoAssigner = ( colorKey: string ): void => {
		if ( activeColorPhotoGroupKey === colorKey ) {
			activeColorPhotoGroupKey = null;
			return;
		}
		activeColorPhotoGroupKey = colorKey;
		batchColorPhotoIds       = [];
		batchColorPrimaryPhotoId = null;
	};

	const toggleBatchColorPhoto = ( key: string ): void => {
		if ( batchColorPhotoIds.includes( key ) ) {
			batchColorPhotoIds = batchColorPhotoIds.filter( ( id: string ): boolean => id !== key );
			if ( batchColorPrimaryPhotoId === key ) {
				batchColorPrimaryPhotoId = batchColorPhotoIds[ 0 ] ?? null;
			}
		} else {
			batchColorPhotoIds = [ ...batchColorPhotoIds, key ];
			if ( !batchColorPrimaryPhotoId ) {
				batchColorPrimaryPhotoId = key;
			}
		}
	};

	const applyBatchPhotosToDraftColor = ( colorId: string ): void => {
		if ( batchColorPhotoIds.length === 0 ) {
			toast.error( 'Selecciona al menos una fotografía del pool.' );
			return;
		}

		const primaryKey: string = batchColorPrimaryPhotoId && batchColorPhotoIds.includes( batchColorPrimaryPhotoId )
			? batchColorPrimaryPhotoId
			: batchColorPhotoIds[ 0 ];

		const next: DraftVariantItem[] = draftVariants.map( ( v: DraftVariantItem ): DraftVariantItem => {
			if ( v.colorId !== colorId ) return v;

			return {
				...v,
				images : batchColorPhotoIds.map( ( tempId: string, idx: number ): DraftVariantImageLink => ({
					tempId,
					position  : idx,
					isPrimary : tempId === primaryKey,
				}) ),
			};
		});

		onUpdateDraftVariants( next );
		activeColorPhotoGroupKey = null;
		toast.success( 'Fotografías aplicadas a todas las tallas del color' );
	};

	const applyBatchPhotosToLiveColor = async ( variantIds: string[] ): Promise<void> => {
		if ( batchColorPhotoIds.length === 0 ) {
			toast.error( 'Selecciona al menos una fotografía del pool.' );
			return;
		}

		await onApplyImagesToColor( variantIds, batchColorPhotoIds, batchColorPrimaryPhotoId );
		activeColorPhotoGroupKey = null;
	};

	const handleSaveLiveVariant = async ( variant: ProductVariantWithImages ): Promise<void> => {
		const buf: LiveVariantEditBuffer | undefined = editBuffers[ variant.id ];
		if ( !buf ) return;

		await onUpdateLiveVariant( variant.id, {
			sku           : buf.sku.trim(),
			stock         : Math.max( 0, Number( buf.stock ) || 0 ),
			price         : buf.price.trim().length > 0 ? Number( buf.price ) : null,
			discountPrice : buf.discountPrice.trim().length > 0 ? Number( buf.discountPrice ) : null,
		});
	};

	const isLiveVariantDirty = ( variant: ProductVariantWithImages ): boolean => {
		const buf: LiveVariantEditBuffer | undefined = editBuffers[ variant.id ];
		if ( !buf ) return false;

		const currentPrice: string = variant.price !== null && variant.price !== undefined ? String( variant.price ) : '';
		const currentDisc: string  = variant.discountPrice !== null && variant.discountPrice !== undefined ? String( variant.discountPrice ) : '';

		return (
			buf.sku.trim() !== variant.sku
			|| Number( buf.stock ) !== variant.stock
			|| buf.price.trim() !== currentPrice
			|| buf.discountPrice.trim() !== currentDisc
		);
	};

	const handleMoveLiveVariantImage = async (
		variant   : ProductVariantWithImages,
		image     : VariantImageResponse,
		direction : -1 | 1
	): Promise<void> => {
		const sorted: VariantImageResponse[] = [ ...( variant.images || [] ) ].sort( ( a, b ): number => a.position - b.position );
		const idx: number       = sorted.findIndex( ( item: VariantImageResponse ): boolean => item.id === image.id );
		const targetIdx: number = idx + direction;

		if ( idx < 0 || targetIdx < 0 || targetIdx >= sorted.length ) return;

		const swapped: VariantImageResponse = sorted[ targetIdx ];
		await onUpdateLiveVariantImg( variant.id, image.id, { position: swapped.position } );
		await onUpdateLiveVariantImg( variant.id, swapped.id, { position: image.position } );
	};
</script>

<div class="space-y-8">
	<!-- Asistente Rápido para Agregar Variantes -->
	<div class="p-5 sm:p-6 rounded-3xl bg-subtle border border-border space-y-6">
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
			<div class="space-y-1">
				<h2 class="font-display font-bold sm:text-lg text-gold-500 flex items-center gap-2">
					<Sparkles class="w-4 h-4 text-rose-500" />
					<span>Generador Rápido de Variantes</span>
				</h2>
				<p class="text-xs text-secondary">
					Selecciona un color oficial y las tallas permitidas para { subcategoryName || 'la subcategoría elegida' } y genera combinaciones con sus fotos del pool.
				</p>
			</div>
		</div>

		<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
			<!-- Columna Izquierda: Color BD + Tallas de Subcategoría + Stock/Precio -->
			<div class="lg:col-span-7 space-y-5">
				<!-- 1. Selección / creación / edición de Color -->
				<div class="space-y-3">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span class="text-xs font-bold text-gold-500 uppercase tracking-wider flex items-center gap-1.5">
							<Palette class="w-3.5 h-3.5 text-rose-500" />
							<span>1. Color Oficial del Catálogo</span>
						</span>

						<div class="flex items-center gap-2">
							{#if ( selectedGenColor )}
								<button
									type="button"
									onclick={ () => handleOpenEditColor( selectedGenColor ) }
									class="inline-flex items-center gap-1 text-[11px] font-semibold text-secondary hover:text-gold-500 cursor-pointer"
								>
									<Edit2 class="w-3 h-3" />
									<span>Editar Color</span>
								</button>
							{/if}

							<button
								type="button"
								onclick={ () => handleOpenNewColor() }
								class="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
							>
								<Plus class="w-3.5 h-3.5" />
								<span>Nuevo Color</span>
							</button>
						</div>
					</div>

					<!-- Paso A: Todas las 16 Familias de Color (badges circulares con tooltip) -->
					<div class="flex flex-wrap items-center gap-2">
						{#each colorFamilyGroups as famGroup ( famGroup.family )}
							{@const isFamActive = activeColorFamilyGroup?.family === famGroup.family}
							{@const isEmptyFam = famGroup.colors.length === 0}
							{@const isLightFam = famGroup.family === 'WHITE' || famGroup.family === 'SILVER' || famGroup.family === 'BEIGE' || famGroup.family === 'TRANSPARENT' || famGroup.family === 'YELLOW'}
							<Tooltip text="{ famGroup.label } ({ famGroup.colors.length })">
								{#snippet children()}
									<button
										type="button"
										onclick={ () => selectGeneratorFamily( famGroup.family ) }
										aria-label="{ famGroup.label } ({ famGroup.colors.length })"
										class="w-7 h-7 rounded-full border transition-all cursor-pointer flex items-center justify-center { isFamActive ? 'ring-2 ring-rose-500 ring-offset-2 ring-offset-subtle border-white scale-110' : ( isEmptyFam ? 'border-dashed border-border opacity-55 hover:opacity-100 hover:scale-105' : ( famGroup.family === 'TRANSPARENT' ? 'border-dashed border-secondary/70 hover:scale-105' : 'border-border hover:scale-105' ) ) }"
										style={ famGroup.family === 'MULTICOLOR'
											? 'background: conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #ec4899, #ef4444);'
											: `background-color: ${ famGroup.sampleHex };` }
									>
										{#if ( isFamActive )}
											<Check class="w-3.5 h-3.5 { isLightFam ? 'text-black' : 'text-white' }" />
										{/if}
									</button>
								{/snippet}
							</Tooltip>
						{/each}
					</div>

					<!-- Paso B: Colores específicos dentro de la Familia seleccionada -->
					{#if ( activeColorFamilyGroup )}
						<div class="p-3 rounded-2xl bg-elevated/50 border border-border/80 space-y-2">
							<div class="flex items-center justify-between text-[11px]">
								<span class="text-secondary font-medium">
									Tonos en <strong class="text-gold-500">{ activeColorFamilyGroup.label }</strong>:
								</span>
								{#if ( selectedGenColor )}
									<span class="font-mono text-[10px] text-muted-text">
										{ selectedGenColor.name } · { selectedGenColor.hex }
									</span>
								{/if}
							</div>

							{#if ( colorsInSelectedFamily.length > 0 )}
								<div class="flex flex-wrap items-center gap-1.5">
									{#each colorsInSelectedFamily as colorOpt ( colorOpt.id )}
										{@const isSelected = genColorId === colorOpt.id}
										<Tooltip text="{ colorOpt.name } ({ colorOpt.hex })">
											{#snippet children()}
												<button
													type="button"
													onclick={ () => selectGeneratorColor( colorOpt ) }
													class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer { isSelected ? 'bg-rose-500/15 border-rose-500 text-primary font-semibold ring-1 ring-rose-500/30' : 'bg-subtle border-border text-secondary hover:border-rose-400 hover:text-primary' }"
												>
													<span
														class="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0 flex items-center justify-center"
														style="background-color: { colorOpt.hex };"
													>
														{#if ( isSelected )}
															<Check class="w-2.5 h-2.5 { colorOpt.hex.toUpperCase() === '#FAFAFA' || colorOpt.hex.toUpperCase() === '#FFFFFF' || colorOpt.hex.toUpperCase() === '#F5F5F5' ? 'text-black' : 'text-white' }" />
														{/if}
													</span>
													<span>{ colorOpt.name }</span>
												</button>
											{/snippet}
										</Tooltip>
									{/each}
								</div>
							{:else}
								<div class="flex flex-wrap items-center justify-between gap-2 py-1 text-xs text-secondary">
									<span>Sin colores registrados en { activeColorFamilyGroup.label }.</span>
									<Button
										type="button"
										variant="secondary"
										size="sm"
										onclick={ () => handleOpenNewColor( activeColorFamilyGroup.family ) }
										class="gap-1.5 shrink-0"
									>
										<Plus class="w-3.5 h-3.5 text-rose-500" />
										<span>Crear en { activeColorFamilyGroup.label }</span>
									</Button>
								</div>
							{/if}
						</div>
					{/if}

					<!-- Paso C: Buscador global por nombre, familia o hex -->
					{#if ( availableColors.length > 0 )}
						<Combobox
							id="gen-color-select"
							value={ genColorId }
							items={ colorComboboxOptions }
							placeholder="Buscar color por nombre, familia o hex..."
							emptyMessage="No se encontraron colores"
							onchange={ ( val: string ): void => {
								const picked: ColorItem | undefined = availableColors.find( ( c: ColorItem ): boolean => c.id === val );
								if ( picked ) selectGeneratorColor( picked );
							} }
						/>
					{/if}
				</div>

				<!-- 2. Tallas permitidas por la Subcategoría -->
				<div class="space-y-2.5">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span class="text-xs font-bold text-gold-500 uppercase tracking-wider flex items-center gap-1.5">
							<Ruler class="w-3.5 h-3.5 text-rose-500" />
							<span>2. Tallas Permitidas ({ genSelectedSizeIds.length } selec.)</span>
						</span>

						<div class="flex items-center gap-3">
							{#if ( sortedAllowedSizes.length > 0 )}
								<button
									type="button"
									onclick={ toggleAllAllowedSizes }
									class="text-[11px] font-semibold text-secondary hover:text-primary cursor-pointer"
								>
									{ genSelectedSizeIds.length === sortedAllowedSizes.length ? 'Desmarcar todas' : 'Seleccionar todas' }
								</button>
							{/if}

							<button
								type="button"
								onclick={ handleOpenNewSize }
								class="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
							>
								<Plus class="w-3.5 h-3.5" />
								<span>Nueva Talla</span>
							</button>
						</div>
					</div>

					{#if ( !subcategoryId )}
						<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 flex items-center gap-2">
							<Info class="w-4 h-4 shrink-0" />
							<span>Selecciona primero una <strong>Subcategoría</strong> en la Sección 1 para cargar sus tallas habilitadas.</span>
						</div>
					{:else if ( sortedAllowedSizes.length === 0 )}
						<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 flex items-center justify-between gap-3">
							<span>
								{ hasSubcategorySizes
									? 'Las tallas asignadas a esta subcategoría están inactivas o no se encontraron.'
									: 'Esta subcategoría no tiene tallas vinculadas y aún no existen tallas "Único" o "Estándar" activas.' }
							</span>
							<Button type="button" variant="secondary" size="sm" onclick={ handleOpenNewSize } class="shrink-0 gap-1">
								<Plus class="w-3.5 h-3.5" />
								<span>Crear Talla</span>
							</Button>
						</div>
					{:else}
						{#if ( !hasSubcategorySizes )}
							<p class="text-[11px] text-amber-500 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-1.5">
								Sin tallas asignadas a <strong>{ subcategoryName }</strong>: el backend solo permite <strong>Único</strong> / <strong>Estándar</strong>.
							</p>
						{/if}

						<div class="flex flex-wrap gap-2">
							{#each sortedAllowedSizes as sizeObj ( sizeObj.id )}
								{@const active = genSelectedSizeIds.includes( sizeObj.id )}
								<div class="glow-interactive inline-flex items-center rounded-xl border overflow-hidden { active ? 'glow-pill-active text-white' : 'glow-pill-soft-hover bg-elevated text-secondary border-border' }">
									<span aria-hidden="true" class="glow-shimmer"></span>
									<button
										type="button"
										onclick={ () => toggleGeneratorSize( sizeObj.id ) }
										class="relative z-10 px-3.5 py-1.5 text-xs font-semibold cursor-pointer { active ? 'text-white' : 'text-secondary hover:text-primary' }"
									>
										{ sizeObj.name }
									</button>
									<Tooltip text="Editar talla { sizeObj.name }">
										{#snippet children()}
											<button
												type="button"
												onclick={ () => handleOpenEditSize( sizeObj ) }
												class="relative z-10 px-1.5 py-1.5 border-l transition-colors cursor-pointer { active ? 'border-white/25 text-white/85 hover:text-white' : 'border-border text-muted-text hover:text-gold-500' }"
												aria-label="Editar talla { sizeObj.name }"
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

				<!-- Stock y Precio Opcional -->
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
					<InputNumber
						id="gen-stock"
						label="Stock por Talla *"
						min={ 0 }
						step={ 1 }
						bind:value={ genStock }
					/>

					<InputNumber
						id="gen-price"
						label="Precio Propio (opc.)"
						min={ 0 }
						step={ 1000 }
						bind:value={ genPrice }
						placeholder="Hereda del producto"
					/>

					<InputNumber
						id="gen-discount"
						label="Oferta Propia (opc.)"
						min={ 0 }
						step={ 1000 }
						bind:value={ genDiscountPrice }
						placeholder="Sin override"
					/>
				</div>
			</div>

			<!-- Columna Derecha: Asignación de Fotos del Pool al Color -->
			<div class="lg:col-span-5 flex flex-col justify-between p-4 rounded-2xl bg-elevated/60 border border-border space-y-4">
				<div class="space-y-2.5">
					<div class="flex items-center justify-between gap-2">
						<span class="text-xs font-bold text-gold-500 uppercase tracking-wider">
							3. Fotos para este Color (Opcional)
						</span>
						<span class="text-[11px] text-secondary">
							{ genSelectedPhotoIds.length } selec.
						</span>
					</div>

					{#if ( poolPhotos.length === 0 )}
						<div class="p-6 rounded-2xl bg-subtle border border-border text-center text-xs text-secondary">
							Sube fotografías en la sección <span class="font-bold text-gold-500">Pool de Imágenes</span> para asignarlas directamente aquí.
						</div>
					{:else}
						<div class="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
							{#each poolPhotos as photo ( photo.key )}
								{@const isChosen  = genSelectedPhotoIds.includes( photo.key )}
								{@const isPrimary = genPrimaryPhotoId === photo.key}

								<div class="relative aspect-3/4 rounded-xl overflow-hidden border-2 transition-all { isChosen ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-border opacity-75 hover:opacity-100' }">
									<button
										type="button"
										onclick={ () => toggleGenPhoto( photo.key ) }
										class="w-full h-full cursor-pointer block"
										aria-label="Seleccionar foto para variante"
									>
										<img
											src={ photo.url }
											alt={ photo.altText }
											class="w-full h-full object-cover"
										/>
									</button>

									{#if ( isChosen )}
										<button
											type="button"
											onclick={ () => { genPrimaryPhotoId = photo.key; } }
											class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center transition-colors cursor-pointer { isPrimary ? 'bg-gold-500 text-black shadow-md' : 'bg-black/70 text-white hover:text-gold-400' }"
											aria-label="Marcar como imagen principal"
										>
											<Star class="w-3.5 h-3.5 { isPrimary ? 'fill-current' : '' }" />
										</button>

										<span class="absolute bottom-1.5 left-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow">
											{ genSelectedPhotoIds.indexOf( photo.key ) + 1 }
										</span>
									{/if}
								</div>
							{/each}
						</div>
						<p class="text-[11px] text-muted-text">
							Haz clic en la foto para incluirla; toca la estrella para marcar la <span class="font-bold text-gold-500">Principal</span>.
						</p>
					{/if}
				</div>

				<Button
					type="button"
					variant="primary"
					size="md"
					disabled={ isMutatingVariant || !subcategoryId || !selectedGenColor || genSelectedSizeIds.length === 0 }
					onclick={ handleGenerateVariants }
					class="w-full gap-2 shadow-lg shadow-rose-500/20"
				>
					{#if ( isMutatingVariant )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Creando variantes...</span>
					{:else}
						<Plus class="w-4 h-4" />
						<span>Agregar { genSelectedSizeIds.length } Variante(s) de { selectedGenColor?.name || 'Color' }</span>
					{/if}
				</Button>
			</div>
		</div>
	</div>

	<!-- LISTADO DE VARIANTES AGRUPADAS POR COLOR -->
	<div class="space-y-4">
		<div class="flex items-center justify-between">
			<h3 class="font-display font-bold sm:text-lg text-gold-500 flex items-center gap-2">
				<Layers class="w-4 h-4 text-rose-500" />
				<span>
					Variantes Registradas ({ isEditMode ? liveVariants.length : draftVariants.length })
				</span>
			</h3>
		</div>

		{#if ( ( !isEditMode && draftColorGroups.length === 0 ) || ( isEditMode && liveColorGroups.length === 0 ) )}
			<div class="p-10 rounded-3xl bg-subtle border border-border text-center space-y-2">
				<p class="text-sm font-bold text-gold-500">Sin variantes configuradas todavía</p>
				<p class="text-xs text-secondary">
					Utiliza el generador superior para crear combinaciones de color, talla, stock e imágenes en un clic.
				</p>
			</div>
		{:else if ( !isEditMode )}
			<!-- MODO CREACIÓN: Bloques Draft -->
			<div class="space-y-4">
				{#each draftColorGroups as group ( group.colorId )}
					<div class="rounded-3xl bg-subtle border border-border overflow-hidden">
						<div class="p-4 bg-elevated/60 border-b border-border flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-3">
								<span
									class="w-6 h-6 rounded-full border border-white/20 shadow-sm shrink-0"
									style="background-color: { group.colorHex };"
								></span>
								<div>
									<span class="font-bold text-sm text-gold-500">{ group.colorName }</span>
									<span class="text-xs text-secondary ml-2">
										({ group.variants.length } tallas · Stock total: <strong class="text-primary">{ group.totalStock }</strong>)
									</span>
								</div>
							</div>

							<Button
								type="button"
								variant="secondary"
								size="sm"
								onclick={ () => openColorBatchPhotoAssigner( group.colorId ) }
								class="gap-1.5"
							>
								<ImagePlus class="w-3.5 h-3.5 text-rose-500" />
								<span>Asignar fotos a todo el color</span>
							</Button>
						</div>

						{#if ( activeColorPhotoGroupKey === group.colorId )}
							<div class="p-4 bg-rose-500/5 border-b border-rose-500/20 space-y-3">
								<div class="flex items-center justify-between">
									<span class="text-xs font-bold text-gold-500">
										Selecciona fotos del pool para aplicar a todas las tallas de { group.colorName }
									</span>
									<button
										type="button"
										onclick={ () => { activeColorPhotoGroupKey = null; } }
										class="p-1 text-secondary hover:text-primary cursor-pointer"
										aria-label="Cerrar selector"
									>
										<X class="w-4 h-4" />
									</button>
								</div>

								{#if ( poolPhotos.length === 0 )}
									<p class="text-xs text-secondary">No hay fotos en el pool aún.</p>
								{:else}
									<div class="flex flex-wrap gap-2.5">
										{#each poolPhotos as photo ( photo.key )}
											{@const chosen = batchColorPhotoIds.includes( photo.key )}
											{@const isPrim = batchColorPrimaryPhotoId === photo.key}
											<div class="relative w-16 h-20 rounded-xl overflow-hidden border-2 { chosen ? 'border-rose-500' : 'border-border opacity-70' }">
												<button
													type="button"
													onclick={ () => toggleBatchColorPhoto( photo.key ) }
													class="w-full h-full cursor-pointer block"
												>
													<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
												</button>
												{#if ( chosen )}
													<button
														type="button"
														onclick={ () => { batchColorPrimaryPhotoId = photo.key; } }
														class="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center cursor-pointer { isPrim ? 'bg-gold-500 text-black' : 'bg-black/70 text-white' }"
													>
														<Star class="w-3 h-3 { isPrim ? 'fill-current' : '' }" />
													</button>
												{/if}
											</div>
										{/each}
									</div>
									<div class="flex justify-end">
										<Button
											type="button"
											variant="primary"
											size="sm"
											onclick={ () => applyBatchPhotosToDraftColor( group.colorId ) }
										>
											Aplicar a las { group.variants.length } tallas
										</Button>
									</div>
								{/if}
							</div>
						{/if}

						<div class="divide-y divide-border">
							{#each group.variants as variant ( variant.localId )}
								{@const sortedLinks = [ ...variant.images ].sort( ( a, b ): number => a.position - b.position )}
								<div class="p-4 space-y-3">
									<div class="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
										<div class="col-span-1 sm:col-span-2">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Talla</span>
											<div class="px-3 py-2 rounded-xl bg-elevated border border-border text-xs font-bold text-gold-500 text-center">
												{ variant.sizeName }
											</div>
										</div>

										<div class="col-span-1 sm:col-span-3">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">SKU</span>
											<input
												type="text"
												value={ variant.sku }
												oninput={ ( e: Event ) => updateDraftField( variant.localId, { sku: ( e.target as HTMLInputElement ).value } ) }
												class="glow-field w-full px-3 py-2 rounded-xl bg-elevated border border-border text-xs font-mono text-primary"
											/>
										</div>

										<div class="col-span-1 sm:col-span-2">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Stock</span>
											<InputNumber
												size="sm"
												min={ 0 }
												step={ 1 }
												value={ variant.stock }
												onValueChange={ ( nextVal: string ) => updateDraftField( variant.localId, { stock: Math.max( 0, Number( nextVal ) || 0 ) } ) }
											/>
										</div>

										<div class="col-span-1 sm:col-span-2">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Precio (opc.)</span>
											<InputNumber
												size="sm"
												min={ 0 }
												step={ 1000 }
												value={ variant.price ?? '' }
												placeholder="Base"
												onValueChange={ ( nextVal: string ) => {
													const val: string = nextVal.trim();
													updateDraftField( variant.localId, { price: val ? Number( val ) : null } );
												} }
											/>
										</div>

										<div class="col-span-1 sm:col-span-2">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Oferta (opc.)</span>
											<InputNumber
												size="sm"
												min={ 0 }
												step={ 1000 }
												value={ variant.discountPrice ?? '' }
												placeholder="Base"
												onValueChange={ ( nextVal: string ) => {
													const val: string = nextVal.trim();
													updateDraftField( variant.localId, { discountPrice: val ? Number( val ) : null } );
												} }
											/>
										</div>

										<div class="col-span-1 flex justify-end">
											<Tooltip text="Eliminar variante">
												{#snippet children()}
													<button
														type="button"
														onclick={ () => removeDraftVariant( variant.localId ) }
														class="w-9 h-9 rounded-xl bg-elevated border border-border hover:border-rose-500/40 hover:bg-rose-500/10 text-secondary hover:text-rose-500 flex items-center justify-center transition-colors cursor-pointer"
														aria-label="Eliminar variante"
													>
														<Trash2 class="w-4 h-4" />
													</button>
												{/snippet}
											</Tooltip>
										</div>
									</div>

									<div class="flex flex-wrap items-center gap-2 pt-1">
										<span class="text-[11px] font-semibold text-secondary mr-1">
											Fotos ({ sortedLinks.length }):
										</span>

										{#each sortedLinks as link, idx ( link.tempId )}
											{@const photoObj = poolPhotos.find( ( p: SelectablePoolPhoto ): boolean => p.key === link.tempId )}
											{#if ( photoObj )}
												<div class="relative w-14 h-18 rounded-xl overflow-hidden border { link.isPrimary ? 'border-gold-500 ring-1 ring-gold-500/40' : 'border-border' } group">
													<img src={ photoObj.url } alt={ photoObj.altText } class="w-full h-full object-cover" />
													<div class="absolute inset-x-0 bottom-0 bg-black/75 flex items-center justify-between px-1 py-0.5">
														<button
															type="button"
															disabled={ idx === 0 }
															onclick={ () => moveDraftVariantImage( variant.localId, link.tempId, -1 ) }
															class="text-white/80 hover:text-white disabled:opacity-30 cursor-pointer"
														>
															<ChevronLeft class="w-3 h-3" />
														</button>
														<button
															type="button"
															onclick={ () => setDraftVariantPrimary( variant.localId, link.tempId ) }
															class="{ link.isPrimary ? 'text-gold-400' : 'text-white/70 hover:text-gold-400' } cursor-pointer"
														>
															<Star class="w-3 h-3 { link.isPrimary ? 'fill-current' : '' }" />
														</button>
														<button
															type="button"
															disabled={ idx === sortedLinks.length - 1 }
															onclick={ () => moveDraftVariantImage( variant.localId, link.tempId, 1 ) }
															class="text-white/80 hover:text-white disabled:opacity-30 cursor-pointer"
														>
															<ChevronRight class="w-3 h-3" />
														</button>
													</div>
													<button
														type="button"
														onclick={ () => toggleDraftVariantImage( variant.localId, link.tempId ) }
														class="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
													>
														<X class="w-2.5 h-2.5" />
													</button>
												</div>
											{/if}
										{/each}

										<button
											type="button"
											onclick={ () => { activeVariantPhotoPickerId = activeVariantPhotoPickerId === variant.localId ? null : variant.localId; } }
											class="h-18 px-3 rounded-xl border border-dashed border-border hover:border-rose-500/50 hover:bg-rose-500/5 text-secondary hover:text-rose-500 text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
										>
											<ImagePlus class="w-3.5 h-3.5" />
											<span>Pool</span>
										</button>
									</div>

									{#if ( activeVariantPhotoPickerId === variant.localId )}
										<div class="p-3 rounded-2xl bg-elevated/80 border border-border space-y-2">
											<div class="flex items-center justify-between">
												<span class="text-[11px] font-bold text-gold-500">
													Vincular / desvincular fotos para { group.colorName } ({ variant.sizeName })
												</span>
												<button
													type="button"
													onclick={ () => { activeVariantPhotoPickerId = null; } }
													class="text-secondary hover:text-primary cursor-pointer"
												>
													<X class="w-3.5 h-3.5" />
												</button>
											</div>
											{#if ( poolPhotos.length === 0 )}
												<p class="text-xs text-secondary">No hay fotos en el pool aún.</p>
											{:else}
												<div class="flex flex-wrap gap-2">
													{#each poolPhotos as photo ( photo.key )}
														{@const isLinked = variant.images.some( ( img: DraftVariantImageLink ): boolean => img.tempId === photo.key )}
														<button
															type="button"
															onclick={ () => toggleDraftVariantImage( variant.localId, photo.key ) }
															class="relative w-14 h-18 rounded-xl overflow-hidden border-2 cursor-pointer transition-all { isLinked ? 'border-rose-500' : 'border-border opacity-60 hover:opacity-100' }"
														>
															<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
															{#if ( isLinked )}
																<span class="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center">
																	<Check class="w-2.5 h-2.5" />
																</span>
															{/if}
														</button>
													{/each}
												</div>
											{/if}
										</div>
									{/if}
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		{:else}
			<!-- MODO EDICIÓN: Variantes en Vivo -->
			<div class="space-y-4">
				{#each liveColorGroups as group ( group.colorId )}
					{@const groupVariantIds = group.variants.map( ( v: ProductVariantWithImages ): string => v.id )}
					<div class="rounded-3xl bg-subtle border border-border overflow-hidden">
						<div class="p-4 bg-elevated/60 border-b border-border flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-3">
								<span
									class="w-6 h-6 rounded-full border border-white/20 shadow-sm shrink-0"
									style="background-color: { group.colorHex };"
								></span>
								<div>
									<span class="font-bold text-sm text-gold-500">{ group.colorName }</span>
									<span class="text-xs text-secondary ml-2">
										({ group.variants.length } tallas · Stock total: <strong class="text-primary">{ group.totalStock }</strong>)
									</span>
								</div>
							</div>

							<Button
								type="button"
								variant="secondary"
								size="sm"
								onclick={ () => openColorBatchPhotoAssigner( group.colorId ) }
								class="gap-1.5"
							>
								<ImagePlus class="w-3.5 h-3.5 text-rose-500" />
								<span>Asignar fotos a todo el color</span>
							</Button>
						</div>

						{#if ( activeColorPhotoGroupKey === group.colorId )}
							<div class="p-4 bg-rose-500/5 border-b border-rose-500/20 space-y-3">
								<div class="flex items-center justify-between">
									<span class="text-xs font-bold text-gold-500">
										Selecciona fotos del pool para asociar a todas las tallas de { group.colorName }
									</span>
									<button
										type="button"
										onclick={ () => { activeColorPhotoGroupKey = null; } }
										class="p-1 text-secondary hover:text-primary cursor-pointer"
									>
										<X class="w-4 h-4" />
									</button>
								</div>

								{#if ( poolPhotos.length === 0 )}
									<p class="text-xs text-secondary">No hay fotos en el pool aún.</p>
								{:else}
									<div class="flex flex-wrap gap-2.5">
										{#each poolPhotos as photo ( photo.key )}
											{@const chosen = batchColorPhotoIds.includes( photo.key )}
											{@const isPrim = batchColorPrimaryPhotoId === photo.key}
											<div class="relative w-16 h-20 rounded-xl overflow-hidden border-2 { chosen ? 'border-rose-500' : 'border-border opacity-70' }">
												<button
													type="button"
													onclick={ () => toggleBatchColorPhoto( photo.key ) }
													class="w-full h-full cursor-pointer block"
												>
													<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
												</button>
												{#if ( chosen )}
													<button
														type="button"
														onclick={ () => { batchColorPrimaryPhotoId = photo.key; } }
														class="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center cursor-pointer { isPrim ? 'bg-gold-500 text-black' : 'bg-black/70 text-white' }"
													>
														<Star class="w-3 h-3 { isPrim ? 'fill-current' : '' }" />
													</button>
												{/if}
											</div>
										{/each}
									</div>
									<div class="flex justify-end">
										<Button
											type="button"
											variant="primary"
											size="sm"
											disabled={ isMutatingVariant }
											onclick={ () => applyBatchPhotosToLiveColor( groupVariantIds ) }
										>
											Aplicar a las { group.variants.length } tallas
										</Button>
									</div>
								{/if}
							</div>
						{/if}

						<div class="divide-y divide-border">
							{#each group.variants as variant ( variant.id )}
								{@const buf          = editBuffers[ variant.id ]}
								{@const isSavingThis = savingVariantId === variant.id}
								{@const isDirty      = isLiveVariantDirty( variant )}
								{@const sortedImages = [ ...( variant.images || [] ) ].sort( ( a, b ): number => a.position - b.position )}

								<div class="p-4 space-y-3">
									{#if ( buf )}
										<div class="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
											<div class="col-span-1 sm:col-span-2">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Talla</span>
												<div class="px-3 py-2 rounded-xl bg-elevated border border-border text-xs font-bold text-gold-500 text-center">
													{ variant.size?.name || 'Único' }
												</div>
											</div>

											<div class="col-span-1 sm:col-span-3">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">SKU</span>
												<input
													type="text"
													bind:value={ buf.sku }
													class="glow-field w-full px-3 py-2 rounded-xl bg-elevated border border-border text-xs font-mono text-primary"
												/>
											</div>

											<div class="col-span-1 sm:col-span-2">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Stock</span>
												<InputNumber
													size="sm"
													min={ 0 }
													step={ 1 }
													bind:value={ buf.stock }
												/>
											</div>

											<div class="col-span-1 sm:col-span-2">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Precio (opc.)</span>
												<InputNumber
													size="sm"
													min={ 0 }
													step={ 1000 }
													bind:value={ buf.price }
													placeholder="Base"
												/>
											</div>

											<div class="col-span-1 sm:col-span-2">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Oferta (opc.)</span>
												<InputNumber
													size="sm"
													min={ 0 }
													step={ 1000 }
													bind:value={ buf.discountPrice }
													placeholder="Base"
												/>
											</div>

											<div class="col-span-1 flex items-center justify-end gap-1.5">
												<Tooltip text={ isDirty ? 'Guardar cambios de variante' : 'Sin cambios' }>
													{#snippet children()}
														<button
															type="button"
															disabled={ !isDirty || isSavingThis }
															onclick={ () => handleSaveLiveVariant( variant ) }
															class="glow-interactive w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed { isDirty ? 'glow-pill-active text-white' : 'bg-elevated text-secondary border-border' }"
															aria-label="Guardar variante"
														>
															{#if ( isSavingThis )}
																<Loader2 class="w-4 h-4 animate-spin" />
															{:else}
																<Save class="w-4 h-4" />
															{/if}
														</button>
													{/snippet}
												</Tooltip>

												<Tooltip text="Eliminar variante">
													{#snippet children()}
														<button
															type="button"
															disabled={ isSavingThis }
															onclick={ () => onDeleteLiveVariant( variant.id ) }
															class="w-9 h-9 rounded-xl bg-elevated border border-border hover:border-rose-500/40 hover:bg-rose-500/10 text-secondary hover:text-rose-500 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
															aria-label="Eliminar variante"
														>
															<Trash2 class="w-4 h-4" />
														</button>
													{/snippet}
												</Tooltip>
											</div>
										</div>
									{/if}

									<div class="flex flex-wrap items-center gap-2 pt-1">
										<span class="text-[11px] font-semibold text-secondary mr-1">
											Fotos ({ sortedImages.length }):
										</span>

										{#each sortedImages as img, idx ( img.id )}
											<div class="relative w-14 h-18 rounded-xl overflow-hidden border { img.isPrimary ? 'border-gold-500 ring-1 ring-gold-500/40' : 'border-border' } group">
												<img
													src={ resolveProductImageUrl( img.url, productSlug ) }
													alt={ img.altText || group.colorName }
													class="w-full h-full object-cover"
												/>
												<div class="absolute inset-x-0 bottom-0 bg-black/75 flex items-center justify-between px-1 py-0.5">
													<button
														type="button"
														disabled={ idx === 0 }
														onclick={ () => handleMoveLiveVariantImage( variant, img, -1 ) }
														class="text-white/80 hover:text-white disabled:opacity-30 cursor-pointer"
													>
														<ChevronLeft class="w-3 h-3" />
													</button>
													<button
														type="button"
														onclick={ () => onUpdateLiveVariantImg( variant.id, img.id, { isPrimary: true } ) }
														class="{ img.isPrimary ? 'text-gold-400' : 'text-white/70 hover:text-gold-400' } cursor-pointer"
													>
														<Star class="w-3 h-3 { img.isPrimary ? 'fill-current' : '' }" />
													</button>
													<button
														type="button"
														disabled={ idx === sortedImages.length - 1 }
														onclick={ () => handleMoveLiveVariantImage( variant, img, 1 ) }
														class="text-white/80 hover:text-white disabled:opacity-30 cursor-pointer"
													>
														<ChevronRight class="w-3 h-3" />
													</button>
												</div>
												<button
													type="button"
													onclick={ () => onUnlinkLiveVariantImg( variant.id, img.id ) }
													class="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
												>
													<X class="w-2.5 h-2.5" />
												</button>
											</div>
										{/each}

										<button
											type="button"
											onclick={ () => { activeVariantPhotoPickerId = activeVariantPhotoPickerId === variant.id ? null : variant.id; } }
											class="h-18 px-3 rounded-xl border border-dashed border-border hover:border-rose-500/50 hover:bg-rose-500/5 text-secondary hover:text-rose-500 text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
										>
											<ImagePlus class="w-3.5 h-3.5" />
											<span>Pool</span>
										</button>
									</div>

									{#if ( activeVariantPhotoPickerId === variant.id )}
										<div class="p-3 rounded-2xl bg-elevated/80 border border-border space-y-2">
											<div class="flex items-center justify-between">
												<span class="text-[11px] font-bold text-gold-500">
													Fotos del pool para { group.colorName } ({ variant.size?.name || 'Único' })
												</span>
												<button
													type="button"
													onclick={ () => { activeVariantPhotoPickerId = null; } }
													class="text-secondary hover:text-primary cursor-pointer"
												>
													<X class="w-3.5 h-3.5" />
												</button>
											</div>

											{#if ( poolPhotos.length === 0 )}
												<p class="text-xs text-secondary">No hay fotos en el pool. Sube fotos primero en la sección superior Pool de Imágenes.</p>
											{:else}
												<div class="flex flex-wrap gap-2">
													{#each poolPhotos as photo ( photo.key )}
														{@const isLinked = sortedImages.some( ( img: VariantImageResponse ): boolean => img.id === photo.key )}
														<button
															type="button"
															onclick={ () => isLinked ? onUnlinkLiveVariantImg( variant.id, photo.key ) : onLinkLiveVariantImg( variant.id, photo.key, sortedImages.length === 0, sortedImages.length ) }
															class="relative w-14 h-18 rounded-xl overflow-hidden border-2 cursor-pointer transition-all { isLinked ? 'border-rose-500' : 'border-border opacity-60 hover:opacity-100' }"
														>
															<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
															{#if ( isLinked )}
																<span class="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center">
																	<Check class="w-2.5 h-2.5" />
																</span>
															{/if}
														</button>
													{/each}
												</div>
											{/if}
										</div>
									{/if}
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>

<!-- Modales Reutilizables de Color y Talla -->
<ColorDialog
	open={ isColorModalOpen }
	color={ editingColorObj }
	defaultColorFamily={ defaultNewColorFamily }
	isPending={ isSavingColor }
	onSubmit={ handleSubmitColorModal }
	onClose={ () => { isColorModalOpen = false; editingColorObj = null; } }
/>

<SizeDialog
	open={ isSizeModalOpen }
	size={ editingSizeObj }
	isPending={ isSavingSize }
	onSubmit={ handleSubmitSizeModal }
	onClose={ () => { isSizeModalOpen = false; editingSizeObj = null; } }
/>
