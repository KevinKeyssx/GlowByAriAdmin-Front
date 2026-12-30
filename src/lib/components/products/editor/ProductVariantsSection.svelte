<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		Plus,
		Trash2,
		Star,
		ImagePlus,
		Camera,
		RotateCcw,
		ChevronLeft,
		ChevronRight,
		GripVertical,
		Layers,
		Sparkles,
		Check,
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
	import Accordion from '$lib/components/ui/Accordion.svelte';
	import AccordionItem from '$lib/components/ui/AccordionItem.svelte';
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
		onApplyImagesToColor   : ( variantIds: string[], imageIds: string[], primaryImageId: string | null, silent?: boolean ) => Promise<void>;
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

	interface VariantPhotoDragState {
		mode       : 'draft-color' | 'live-color' | 'draft-variant' | 'live-variant';
		targetKey  : string;
		variantKey : string;
		imageKey   : string;
		fromIdx    : number;
		overIdx    : number;
		pointerId  : number;
		startX     : number;
		startY     : number;
		currentX   : number;
		currentY   : number;
		offsetX    : number;
		offsetY    : number;
		cardWidth  : number;
		cardHeight : number;
		previewUrl : string;
		previewAlt : string;
		hasMoved   : boolean;
	}

	interface StartPhotoDragOptions {
		mode       : 'draft-color' | 'live-color' | 'draft-variant' | 'live-variant';
		targetKey  : string;
		variantKey : string;
		imageKey   : string;
		idx        : number;
		previewUrl : string;
		previewAlt : string;
		fromHandle : boolean;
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

	// Buffers de edición inline por variante en modo edición
	let editBuffers = $state<Record<string, LiveVariantEditBuffer>>( {} );

	// Estado de drag & drop por pointer events para fotos de variante
	let photoDrag = $state<VariantPhotoDragState | null>( null );

	// Estado de acordeón por grupo de color (solo uno abierto a la vez, inicia con el primero)
	let openColorGroupId   = $state<string>( '' );
	let hasInitColorGroups = $state<boolean>( false );

	// Estado de galería compartida por color y personalización opcional por talla
	let activeColorPoolPickerId      = $state<string | null>( null );
	let expandedCustomPhotoVariantId = $state<string | null>( null );
	let manuallyCustomizedVariantIds = $state<Record<string, boolean>>( {} );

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
			openColorGroupId = selectedGenColor.id;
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
			openColorGroupId = selectedGenColor.id;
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

	const reorderDraftVariantImage = ( localId: string, fromIdx: number, toIdx: number ): void => {
		const target: DraftVariantItem | undefined = draftVariants.find( ( v: DraftVariantItem ): boolean => v.localId === localId );
		if ( !target ) return;

		const sorted: DraftVariantImageLink[] = [ ...target.images ].sort( ( a, b ): number => a.position - b.position );

		if (
			fromIdx < 0
			|| toIdx < 0
			|| fromIdx >= sorted.length
			|| toIdx >= sorted.length
			|| fromIdx === toIdx
		) {
			return;
		}

		const [ moved ] = sorted.splice( fromIdx, 1 );
		sorted.splice( toIdx, 0, moved );

		const movedToOrFromFirst: boolean = fromIdx === 0 || toIdx === 0;

		const normalized: DraftVariantImageLink[] = sorted.map( ( img: DraftVariantImageLink, pos: number ): DraftVariantImageLink => ({
			...img,
			position  : pos,
			isPrimary : movedToOrFromFirst ? pos === 0 : img.isPrimary,
		}) );

		updateDraftField( localId, { images: normalized });
	};

	const moveDraftVariantImage = ( localId: string, tempId: string, direction: -1 | 1 ): void => {
		const target: DraftVariantItem | undefined = draftVariants.find( ( v: DraftVariantItem ): boolean => v.localId === localId );
		if ( !target ) return;

		const sorted: DraftVariantImageLink[] = [ ...target.images ].sort( ( a, b ): number => a.position - b.position );
		const idx: number       = sorted.findIndex( ( i: DraftVariantImageLink ): boolean => i.tempId === tempId );
		const targetIdx: number = idx + direction;

		if ( idx < 0 || targetIdx < 0 || targetIdx >= sorted.length ) return;

		reorderDraftVariantImage( localId, idx, targetIdx );
	};

	const cleanupPhotoDrag = (): void => {
		window.removeEventListener( 'pointermove', handlePhotoDragMove );
		window.removeEventListener( 'pointerup', handlePhotoDragEnd );
		window.removeEventListener( 'pointercancel', handlePhotoDragCancel );
		photoDrag = null;
	};

	const getDraftGallerySignature = ( images: DraftVariantImageLink[] ): string => {
		return [ ...images ]
			.sort( ( a, b ): number => a.position - b.position )
			.map( ( img: DraftVariantImageLink ): string => `${ img.tempId }:${ img.isPrimary ? '1' : '0' }` )
			.join( '|' );
	};

	const getLiveGallerySignature = ( images: VariantImageResponse[] ): string => {
		return [ ...images ]
			.sort( ( a, b ): number => a.position - b.position )
			.map( ( img: VariantImageResponse ): string => `${ img.id }:${ img.isPrimary ? '1' : '0' }` )
			.join( '|' );
	};

	const getDraftColorSharedGallery = ( group: ColorGroupDraftBlock ): DraftVariantImageLink[] => {
		const reference: DraftVariantItem = group.variants.find(
			( v: DraftVariantItem ): boolean => !manuallyCustomizedVariantIds[ v.localId ]
		) ?? group.variants[ 0 ];
		if ( !reference ) return [];
		return [ ...reference.images ].sort( ( a, b ): number => a.position - b.position );
	};

	const getLiveColorSharedGallery = ( group: ColorGroupLiveBlock ): VariantImageResponse[] => {
		const reference: ProductVariantWithImages = group.variants.find(
			( v: ProductVariantWithImages ): boolean => !manuallyCustomizedVariantIds[ v.id ]
		) ?? group.variants[ 0 ];
		if ( !reference ) return [];
		return [ ...( reference.images || [] ) ].sort( ( a, b ): number => a.position - b.position );
	};

	const isDraftVariantCustomized = (
		sharedGallery : DraftVariantImageLink[],
		variant       : DraftVariantItem,
	): boolean => {
		if ( manuallyCustomizedVariantIds[ variant.localId ] ) return true;
		return getDraftGallerySignature( variant.images ) !== getDraftGallerySignature( sharedGallery );
	};

	const isLiveVariantCustomized = (
		sharedGallery : VariantImageResponse[],
		variant       : ProductVariantWithImages,
	): boolean => {
		if ( manuallyCustomizedVariantIds[ variant.id ] ) return true;
		return getLiveGallerySignature( variant.images || [] ) !== getLiveGallerySignature( sharedGallery );
	};

	const markVariantCustomized = ( variantId: string ): void => {
		if ( !manuallyCustomizedVariantIds[ variantId ] ) {
			manuallyCustomizedVariantIds = { ...manuallyCustomizedVariantIds, [ variantId ] : true };
		}
	};

	const unmarkVariantCustomized = ( variantId: string ): void => {
		if ( manuallyCustomizedVariantIds[ variantId ] ) {
			const next: Record<string, boolean> = { ...manuallyCustomizedVariantIds };
			delete next[ variantId ];
			manuallyCustomizedVariantIds = next;
		}
	};

	const applyGalleryToDraftColorShared = ( group: ColorGroupDraftBlock, nextImages: DraftVariantImageLink[] ): void => {
		const sharedGallery: DraftVariantImageLink[] = getDraftColorSharedGallery( group );
		const nonCustomIds: string[] = group.variants
			.filter( ( v: DraftVariantItem ): boolean => !isDraftVariantCustomized( sharedGallery, v ) )
			.map( ( v: DraftVariantItem ): string => v.localId );
		const targetIds: Set<string> = new Set(
			nonCustomIds.length > 0 ? nonCustomIds : group.variants.map( ( v: DraftVariantItem ): string => v.localId )
		);

		const normalized: DraftVariantImageLink[] = nextImages.map( ( img: DraftVariantImageLink, pos: number ): DraftVariantImageLink => ({
			...img,
			position : pos,
		}) );

		if ( normalized.length > 0 && !normalized.some( ( img: DraftVariantImageLink ): boolean => img.isPrimary ) ) {
			normalized[ 0 ] = { ...normalized[ 0 ], isPrimary : true };
		}

		const next: DraftVariantItem[] = draftVariants.map( ( v: DraftVariantItem ): DraftVariantItem => {
			if ( !targetIds.has( v.localId ) ) return v;
			return {
				...v,
				images : normalized.map( ( img: DraftVariantImageLink ): DraftVariantImageLink => ({ ...img }) ),
			};
		});
		onUpdateDraftVariants( next );
	};

	const toggleDraftColorImage = ( group: ColorGroupDraftBlock, tempId: string ): void => {
		const current: DraftVariantImageLink[] = getDraftColorSharedGallery( group );
		const exists: boolean = current.some( ( img: DraftVariantImageLink ): boolean => img.tempId === tempId );
		const nextImages: DraftVariantImageLink[] = exists
			? current.filter( ( img: DraftVariantImageLink ): boolean => img.tempId !== tempId )
			: [ ...current, { tempId, position : current.length, isPrimary : current.length === 0 } ];
		applyGalleryToDraftColorShared( group, nextImages );
	};

	const setDraftColorPrimary = ( group: ColorGroupDraftBlock, tempId: string ): void => {
		const current: DraftVariantImageLink[] = getDraftColorSharedGallery( group );
		const nextImages: DraftVariantImageLink[] = current.map( ( img: DraftVariantImageLink ): DraftVariantImageLink => ({
			...img,
			isPrimary : img.tempId === tempId,
		}) );
		applyGalleryToDraftColorShared( group, nextImages );
	};

	const reorderDraftColorImage = ( group: ColorGroupDraftBlock, fromIdx: number, toIdx: number ): void => {
		const sorted: DraftVariantImageLink[] = [ ...getDraftColorSharedGallery( group ) ];
		if (
			fromIdx < 0
			|| toIdx < 0
			|| fromIdx >= sorted.length
			|| toIdx >= sorted.length
			|| fromIdx === toIdx
		) {
			return;
		}
		const [ moved ] = sorted.splice( fromIdx, 1 );
		sorted.splice( toIdx, 0, moved );
		const movedToOrFromFirst: boolean = fromIdx === 0 || toIdx === 0;
		const normalized: DraftVariantImageLink[] = sorted.map( ( img: DraftVariantImageLink, pos: number ): DraftVariantImageLink => ({
			...img,
			position  : pos,
			isPrimary : movedToOrFromFirst ? pos === 0 : img.isPrimary,
		}) );
		applyGalleryToDraftColorShared( group, normalized );
	};

	const moveDraftColorImage = ( group: ColorGroupDraftBlock, tempId: string, direction: -1 | 1 ): void => {
		const sorted: DraftVariantImageLink[] = getDraftColorSharedGallery( group );
		const idx: number       = sorted.findIndex( ( img: DraftVariantImageLink ): boolean => img.tempId === tempId );
		const targetIdx: number = idx + direction;
		if ( idx < 0 || targetIdx < 0 || targetIdx >= sorted.length ) return;
		reorderDraftColorImage( group, idx, targetIdx );
	};

	const restoreDraftVariantToColor = ( group: ColorGroupDraftBlock, localId: string ): void => {
		unmarkVariantCustomized( localId );
		const shared: DraftVariantImageLink[] = getDraftColorSharedGallery( group );
		updateDraftField( localId, {
			images : shared.map( ( img: DraftVariantImageLink ): DraftVariantImageLink => ({ ...img }) ),
		});
		if ( expandedCustomPhotoVariantId === localId ) {
			expandedCustomPhotoVariantId = null;
		}
		toast.success( 'Fotos restauradas desde el color' );
	};

	const applyGalleryToLiveColorShared = async (
		group     : ColorGroupLiveBlock,
		imageIds  : string[],
		primaryId : string | null
	): Promise<void> => {
		const sharedGallery: VariantImageResponse[] = getLiveColorSharedGallery( group );
		const nonCustomIds: string[] = group.variants
			.filter( ( v: ProductVariantWithImages ): boolean => !isLiveVariantCustomized( sharedGallery, v ) )
			.map( ( v: ProductVariantWithImages ): string => v.id );
		const targetVariantIds: string[] = nonCustomIds.length > 0
			? nonCustomIds
			: group.variants.map( ( v: ProductVariantWithImages ): string => v.id );
		await onApplyImagesToColor( targetVariantIds, imageIds, primaryId, true );
	};

	const toggleLiveColorImage = async ( group: ColorGroupLiveBlock, imageId: string ): Promise<void> => {
		const current: VariantImageResponse[] = getLiveColorSharedGallery( group );
		const exists: boolean = current.some( ( img: VariantImageResponse ): boolean => img.id === imageId );
		const nextList: VariantImageResponse[] = exists
			? current.filter( ( img: VariantImageResponse ): boolean => img.id !== imageId )
			: [ ...current ];
		const nextIds: string[] = exists
			? nextList.map( ( img: VariantImageResponse ): string => img.id )
			: [ ...current.map( ( img: VariantImageResponse ): string => img.id ), imageId ];
		const existingPrimary: string | undefined = nextList.find( ( img: VariantImageResponse ): boolean => img.isPrimary )?.id;
		const nextPrimary: string | null = nextIds.length === 0 ? null : ( existingPrimary ?? nextIds[ 0 ] );
		await applyGalleryToLiveColorShared( group, nextIds, nextPrimary );
	};

	const setLiveColorPrimary = async ( group: ColorGroupLiveBlock, imageId: string ): Promise<void> => {
		const current: VariantImageResponse[] = getLiveColorSharedGallery( group );
		const nextIds: string[] = current.map( ( img: VariantImageResponse ): string => img.id );
		await applyGalleryToLiveColorShared( group, nextIds, imageId );
	};

	const reorderLiveColorImage = async ( group: ColorGroupLiveBlock, fromIdx: number, toIdx: number ): Promise<void> => {
		const sorted: VariantImageResponse[] = [ ...getLiveColorSharedGallery( group ) ];
		if (
			fromIdx < 0
			|| toIdx < 0
			|| fromIdx >= sorted.length
			|| toIdx >= sorted.length
			|| fromIdx === toIdx
		) {
			return;
		}
		const [ moved ] = sorted.splice( fromIdx, 1 );
		sorted.splice( toIdx, 0, moved );
		const movedToOrFromFirst: boolean = fromIdx === 0 || toIdx === 0;
		const nextIds: string[] = sorted.map( ( img: VariantImageResponse ): string => img.id );
		const existingPrimary: string | undefined = sorted.find( ( img: VariantImageResponse ): boolean => img.isPrimary )?.id;
		const nextPrimary: string | null = movedToOrFromFirst
			? ( nextIds[ 0 ] ?? null )
			: ( existingPrimary ?? nextIds[ 0 ] ?? null );
		await applyGalleryToLiveColorShared( group, nextIds, nextPrimary );
	};

	const moveLiveColorImage = async ( group: ColorGroupLiveBlock, imageId: string, direction: -1 | 1 ): Promise<void> => {
		const sorted: VariantImageResponse[] = getLiveColorSharedGallery( group );
		const idx: number       = sorted.findIndex( ( img: VariantImageResponse ): boolean => img.id === imageId );
		const targetIdx: number = idx + direction;
		if ( idx < 0 || targetIdx < 0 || targetIdx >= sorted.length ) return;
		await reorderLiveColorImage( group, idx, targetIdx );
	};

	const restoreLiveVariantToColor = async ( group: ColorGroupLiveBlock, variantId: string ): Promise<void> => {
		unmarkVariantCustomized( variantId );
		const shared: VariantImageResponse[] = getLiveColorSharedGallery( group );
		const imageIds: string[]  = shared.map( ( img: VariantImageResponse ): string => img.id );
		const primaryId: string | null = shared.find( ( img: VariantImageResponse ): boolean => img.isPrimary )?.id ?? imageIds[ 0 ] ?? null;
		await onApplyImagesToColor( [ variantId ], imageIds, primaryId, true );
		if ( expandedCustomPhotoVariantId === variantId ) {
			expandedCustomPhotoVariantId = null;
		}
		toast.success( 'Fotos restauradas desde el color' );
	};

	const handlePhotoDragMove = ( e: PointerEvent ): void => {
		if ( !photoDrag || e.pointerId !== photoDrag.pointerId ) return;

		const dist: number = Math.hypot( e.clientX - photoDrag.startX, e.clientY - photoDrag.startY );
		if ( !photoDrag.hasMoved && dist >= 4 ) {
			photoDrag.hasMoved = true;
		}

		if ( photoDrag.hasMoved ) {
			e.preventDefault();
		}

		photoDrag.currentX = e.clientX;
		photoDrag.currentY = e.clientY;

		const allCards: NodeListOf<HTMLElement> = document.querySelectorAll<HTMLElement>( '[data-photo-drag-variant]' );
		const siblingCards: HTMLElement[] = Array.from( allCards ).filter(
			( el: HTMLElement ): boolean => el.getAttribute( 'data-photo-drag-variant' ) === photoDrag?.targetKey
		);

		let matchedIdx: number | null = null;
		for ( const el of siblingCards ) {
			const rect: DOMRect = el.getBoundingClientRect();
			if (
				e.clientX >= rect.left
				&& e.clientX <= rect.right
				&& e.clientY >= rect.top
				&& e.clientY <= rect.bottom
			) {
				matchedIdx = Number( el.getAttribute( 'data-photo-drag-index' ) );
				break;
			}
		}

		if ( matchedIdx !== null && !Number.isNaN( matchedIdx ) ) {
			photoDrag.overIdx = matchedIdx;
			return;
		}

		let closestIdx: number | null = null;
		let closestDist: number       = Infinity;

		for ( const el of siblingCards ) {
			const rect: DOMRect = el.getBoundingClientRect();
			const cx: number    = rect.left + rect.width / 2;
			const cy: number    = rect.top + rect.height / 2;
			const d: number     = Math.hypot( e.clientX - cx, e.clientY - cy );

			if ( d < closestDist ) {
				closestDist = d;
				closestIdx  = Number( el.getAttribute( 'data-photo-drag-index' ) );
			}
		}

		if ( closestIdx !== null && !Number.isNaN( closestIdx ) && closestDist < 160 ) {
			photoDrag.overIdx = closestIdx;
		}
	};

	const handlePhotoDragEnd = ( e: PointerEvent ): void => {
		if ( !photoDrag || e.pointerId !== photoDrag.pointerId ) return;

		const current: VariantPhotoDragState = { ...photoDrag };
		cleanupPhotoDrag();

		if ( current.hasMoved && current.fromIdx !== current.overIdx ) {
			if ( current.mode === 'draft-color' ) {
				const group: ColorGroupDraftBlock | undefined = draftColorGroups.find(
					( g: ColorGroupDraftBlock ): boolean => g.colorId === current.variantKey
				);
				if ( group ) {
					reorderDraftColorImage( group, current.fromIdx, current.overIdx );
				}
			} else if ( current.mode === 'live-color' ) {
				const group: ColorGroupLiveBlock | undefined = liveColorGroups.find(
					( g: ColorGroupLiveBlock ): boolean => g.colorId === current.variantKey
				);
				if ( group ) {
					void reorderLiveColorImage( group, current.fromIdx, current.overIdx );
				}
			} else if ( current.mode === 'draft-variant' ) {
				markVariantCustomized( current.variantKey );
				reorderDraftVariantImage( current.variantKey, current.fromIdx, current.overIdx );
			} else {
				markVariantCustomized( current.variantKey );
				void onUpdateLiveVariantImg( current.variantKey, current.imageKey, { position : current.overIdx } );
			}
		}
	};

	const handlePhotoDragCancel = ( e: PointerEvent ): void => {
		if ( !photoDrag || e.pointerId !== photoDrag.pointerId ) return;
		cleanupPhotoDrag();
	};

	const startPhotoDrag = ( e: PointerEvent, options: StartPhotoDragOptions ): void => {
		if ( e.pointerType === 'mouse' && e.button !== 0 ) return;
		if ( !options.fromHandle && e.pointerType !== 'mouse' ) return;
		if ( !options.fromHandle && ( e.target as HTMLElement | null )?.closest( 'button' ) ) return;

		const cardEl: HTMLElement | null = ( e.currentTarget as HTMLElement ).closest<HTMLElement>( '[data-photo-drag-variant]' );
		if ( !cardEl ) return;

		e.preventDefault();

		const rect: DOMRect = cardEl.getBoundingClientRect();

		photoDrag = {
			mode       : options.mode,
			targetKey  : options.targetKey,
			variantKey : options.variantKey,
			imageKey   : options.imageKey,
			fromIdx    : options.idx,
			overIdx    : options.idx,
			pointerId  : e.pointerId,
			startX     : e.clientX,
			startY     : e.clientY,
			currentX   : e.clientX,
			currentY   : e.clientY,
			offsetX    : e.clientX - rect.left,
			offsetY    : e.clientY - rect.top,
			cardWidth  : rect.width,
			cardHeight : rect.height,
			previewUrl : options.previewUrl,
			previewAlt : options.previewAlt,
			hasMoved   : false,
		};

		window.addEventListener( 'pointermove', handlePhotoDragMove, { passive: false } );
		window.addEventListener( 'pointerup', handlePhotoDragEnd );
		window.addEventListener( 'pointercancel', handlePhotoDragCancel );
	};

	onDestroy( (): void => {
		cleanupPhotoDrag();
	} );

	$effect( () => {
		const groups = isEditMode ? liveColorGroups : draftColorGroups;
		if ( groups.length === 0 ) {
			openColorGroupId   = '';
			hasInitColorGroups = false;
			return;
		}

		if ( !hasInitColorGroups ) {
			openColorGroupId   = groups[ 0 ].colorId;
			hasInitColorGroups = true;
			return;
		}

		if ( openColorGroupId && !groups.some( ( g ): boolean => g.colorId === openColorGroupId ) ) {
			openColorGroupId = groups[ 0 ].colorId;
		}
	});

	const handleMoveLiveVariantImage = async (
		variant   : ProductVariantWithImages,
		image     : VariantImageResponse,
		direction : -1 | 1
	): Promise<void> => {
		const sorted: VariantImageResponse[] = [ ...( variant.images || [] ) ].sort( ( a, b ): number => a.position - b.position );
		const idx: number       = sorted.findIndex( ( item: VariantImageResponse ): boolean => item.id === image.id );
		const targetIdx: number = idx + direction;

		if ( idx < 0 || targetIdx < 0 || targetIdx >= sorted.length ) return;

		await onUpdateLiveVariantImg( variant.id, image.id, { position : targetIdx } );
	};
</script>

<div class="space-y-8">
	<!-- Asistente Rápido para Agregar Variantes -->
	<div class="p-5 sm:p-6 rounded-3xl bg-linear-to-b from-rose-500/[0.04] via-subtle to-subtle border border-rose-400/30 shadow-[0_10px_28px_-14px_rgba(236,72,153,0.16)] space-y-6">
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-rose-400/20 pb-4">
			<div class="space-y-1">
				<h2 class="font-bold sm:text-lg text-gold-500 flex items-center gap-2">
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
						placeholder="Precio base"
					/>

					<InputNumber
						id="gen-discount"
						label="Oferta Propia (opc.)"
						min={ 0 }
						step={ 1000 }
						bind:value={ genDiscountPrice }
						placeholder="Sin oferta"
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
			<h3 class="font-bold sm:text-lg text-gold-500 flex items-center gap-2">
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
			<Accordion type="single" bind:value={ openColorGroupId }>
				{#each draftColorGroups as group ( group.colorId )}
					{@const sharedGallery = getDraftColorSharedGallery( group )}
					{@const colorDragKey = `draft-color:${ group.colorId }`}
					<AccordionItem value={ group.colorId }>
						{#snippet trigger()}
							<div class="flex items-center gap-3 flex-wrap">
								<span
									class="w-7 h-7 rounded-full ring-2 ring-white/80 dark:ring-white/20 shadow-md shrink-0"
									style="background-color: { group.colorHex };"
								></span>
								<div class="flex flex-wrap items-center gap-2">
									<span class="font-bold text-sm text-gold-500">{ group.colorName }</span>
									<span class="px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-400/30 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
										{ group.variants.length } tallas
									</span>
									<span class="px-2.5 py-0.5 rounded-full bg-gold-500/12 border border-gold-500/35 text-[11px] font-semibold text-gold-600 dark:text-gold-400">
										Stock: { group.totalStock }
									</span>
									<span class="px-2.5 py-0.5 rounded-full bg-elevated border border-border text-[11px] font-medium text-secondary">
										{ sharedGallery.length } { sharedGallery.length === 1 ? 'foto' : 'fotos' }
									</span>
								</div>
							</div>
						{/snippet}

						<!-- Galería compartida del color -->
						<div class="p-4 border-b border-rose-400/20 bg-linear-to-br from-rose-500/[0.04] via-subtle/70 to-gold-500/[0.04] space-y-3">
							<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
								<span class="text-xs font-semibold text-gold-600 dark:text-gold-400">
									Galería del color { group.colorName } ({ sharedGallery.length })
								</span>
								<span class="text-[11px] font-normal text-secondary/80">
									Se aplica a todas las tallas · Arrastra desde ⋮⋮ para ordenar (la #1 será principal)
								</span>
							</div>

							<div class="flex flex-wrap items-stretch gap-3">
								{#each sharedGallery as link, idx ( link.tempId )}
									{@const photoObj = poolPhotos.find( ( p: SelectablePoolPhoto ): boolean => p.key === link.tempId )}
									{#if ( photoObj )}
										{@const isDraggingThis = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === colorDragKey && photoDrag.imageKey === link.tempId )}
										{@const isDropTarget = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === colorDragKey && photoDrag.overIdx === idx && photoDrag.fromIdx !== idx )}
										<div
											data-photo-drag-variant={ colorDragKey }
											data-photo-drag-index={ idx }
											class="w-28 sm:w-32 rounded-2xl overflow-hidden border bg-elevated flex flex-col transition-all { isDraggingThis ? 'opacity-35 scale-95 border-dashed border-rose-500/70' : isDropTarget ? 'border-rose-500 ring-2 ring-rose-500 scale-[1.03]' : link.isPrimary ? 'border-gold-500 ring-2 ring-gold-500/35' : 'border-border' }"
										>
											<div
												role="presentation"
												onpointerdown={ ( e: PointerEvent ) => startPhotoDrag( e, {
													mode       : 'draft-color',
													targetKey  : colorDragKey,
													variantKey : group.colorId,
													imageKey   : link.tempId,
													idx,
													previewUrl : photoObj.url,
													previewAlt : photoObj.altText,
													fromHandle : false,
												}) }
												class="relative w-full aspect-3/4 overflow-hidden bg-subtle select-none sm:cursor-grab sm:active:cursor-grabbing"
											>
												<img src={ photoObj.url } alt={ photoObj.altText } class="w-full h-full object-cover" draggable="false" />
												<button
													type="button"
													onpointerdown={ ( e: PointerEvent ) => {
														e.stopPropagation();
														startPhotoDrag( e, {
															mode       : 'draft-color',
															targetKey  : colorDragKey,
															variantKey : group.colorId,
															imageKey   : link.tempId,
															idx,
															previewUrl : photoObj.url,
															previewAlt : photoObj.altText,
															fromHandle : true,
														});
													} }
													class="absolute top-1.5 left-1.5 px-2 py-1 min-h-7 rounded-full bg-black/80 hover:bg-rose-500/90 text-white text-[10px] font-bold inline-flex items-center gap-1 touch-none select-none cursor-grab active:cursor-grabbing transition-colors"
													aria-label="Arrastrar para reordenar"
												>
													<GripVertical class="w-3.5 h-3.5" />
													<span>#{ idx + 1 }</span>
												</button>
												<button
													type="button"
													onclick={ () => toggleDraftColorImage( group, link.tempId ) }
													class="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/80 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
													aria-label="Quitar foto del color"
												>
													<X class="w-3.5 h-3.5" />
												</button>
												{#if ( link.isPrimary )}
													<span class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-gold-500 text-black text-[10px] font-bold">
														Principal
													</span>
												{/if}
											</div>
											<div class="grid grid-cols-3 divide-x divide-border border-t border-border bg-subtle">
												<button
													type="button"
													disabled={ idx === 0 }
													onclick={ () => moveDraftColorImage( group, link.tempId, -1 ) }
													class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
													aria-label="Mover a la izquierda"
												>
													<ChevronLeft class="w-4 h-4" />
												</button>
												<button
													type="button"
													onclick={ () => setDraftColorPrimary( group, link.tempId ) }
													class="h-9 flex items-center justify-center transition-colors cursor-pointer { link.isPrimary ? 'bg-gold-500/15 text-gold-500' : 'text-secondary hover:text-gold-500 hover:bg-elevated' }"
													aria-label="Marcar como principal"
												>
													<Star class="w-4 h-4 { link.isPrimary ? 'fill-current' : '' }" />
												</button>
												<button
													type="button"
													disabled={ idx === sharedGallery.length - 1 }
													onclick={ () => moveDraftColorImage( group, link.tempId, 1 ) }
													class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
													aria-label="Mover a la derecha"
												>
													<ChevronRight class="w-4 h-4" />
												</button>
											</div>
										</div>
									{/if}
								{/each}

								<button
									type="button"
									onclick={ () => { activeColorPoolPickerId = activeColorPoolPickerId === group.colorId ? null : group.colorId; } }
									class="w-28 sm:w-32 min-h-40 rounded-2xl border-2 border-dashed border-rose-400/45 bg-rose-500/[0.04] hover:border-gold-500 hover:bg-gold-500/10 text-rose-500 dark:text-rose-400 hover:text-gold-600 dark:hover:text-gold-400 text-xs font-semibold flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
								>
									<ImagePlus class="w-5 h-5" />
									<span>Pool</span>
								</button>
							</div>

							{#if ( activeColorPoolPickerId === group.colorId )}
								<div class="p-3 rounded-2xl bg-elevated/80 border border-border space-y-2">
									<div class="flex items-center justify-between">
										<span class="text-[11px] font-bold text-gold-500">
											Vincular / desvincular fotos para todo el color { group.colorName }
										</span>
										<button
											type="button"
											onclick={ () => { activeColorPoolPickerId = null; } }
											class="text-secondary hover:text-primary cursor-pointer"
											aria-label="Cerrar selector"
										>
											<X class="w-3.5 h-3.5" />
										</button>
									</div>
									{#if ( poolPhotos.length === 0 )}
										<p class="text-xs text-secondary">No hay fotos en el pool aún.</p>
									{:else}
										<div class="flex flex-wrap gap-2.5">
											{#each poolPhotos as photo ( photo.key )}
												{@const isLinked = sharedGallery.some( ( img: DraftVariantImageLink ): boolean => img.tempId === photo.key )}
												<button
													type="button"
													onclick={ () => toggleDraftColorImage( group, photo.key ) }
													class="relative w-20 h-24 rounded-2xl overflow-hidden border-2 cursor-pointer transition-all { isLinked ? 'border-rose-500' : 'border-border opacity-60 hover:opacity-100' }"
												>
													<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
													{#if ( isLinked )}
														<span class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
															<Check class="w-3 h-3" />
														</span>
													{/if}
												</button>
											{/each}
										</div>
									{/if}
								</div>
							{/if}
						</div>

						<!-- Filas compactas de tallas -->
						<div class="p-3 sm:p-4 space-y-2.5 bg-subtle/60">
							{#each group.variants as variant ( variant.localId )}
								{@const sortedLinks = [ ...variant.images ].sort( ( a, b ): number => a.position - b.position )}
								{@const isCustom = isDraftVariantCustomized( sharedGallery, variant )}
								{@const isCustomExpanded = expandedCustomPhotoVariantId === variant.localId}
								{@const varDragKey = `draft-var:${ variant.localId }`}
								<div class="px-3 py-2.5 rounded-2xl bg-base dark:bg-elevated/45 border border-rose-400/25 hover:border-gold-500/55 transition-all shadow-[0_4px_16px_-6px_rgba(236,72,153,0.12)] hover:shadow-[0_8px_24px_-6px_rgba(212,175,55,0.22)] space-y-2.5">
									<div class="flex flex-wrap lg:flex-nowrap items-end gap-2.5">
										<div class="shrink-0 flex flex-col items-start gap-1">
											<span class="text-[10px] font-semibold text-secondary uppercase leading-none">Talla</span>
											<span class="inline-flex items-center justify-center min-w-12 h-9 px-3 rounded-full bg-linear-to-r from-gold-500/18 to-rose-500/12 border border-gold-500/50 text-xs font-bold text-gold-700 dark:text-gold-300 shadow-xs">
												{ variant.sizeName }
											</span>
										</div>

										<div class="flex-1 min-w-44">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">SKU</span>
											<input
												type="text"
												value={ variant.sku }
												oninput={ ( e: Event ) => updateDraftField( variant.localId, { sku: ( e.target as HTMLInputElement ).value } ) }
												class="glow-field w-full h-9 px-3 rounded-xl border text-xs font-mono text-primary"
											/>
										</div>

										<div class="w-28 sm:w-30 shrink-0">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Stock</span>
											<InputNumber
												size="sm"
												min={ 0 }
												step={ 1 }
												value={ variant.stock }
												onValueChange={ ( nextVal: string ) => updateDraftField( variant.localId, { stock: Math.max( 0, Number( nextVal ) || 0 ) } ) }
											/>
										</div>

										<div class="w-34 sm:w-36 shrink-0">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Precio (opc.)</span>
											<InputNumber
												size="sm"
												min={ 0 }
												step={ 1000 }
												value={ variant.price ?? '' }
												placeholder="Precio base"
												onValueChange={ ( nextVal: string ) => {
													const val: string = nextVal.trim();
													updateDraftField( variant.localId, { price: val ? Number( val ) : null } );
												} }
											/>
										</div>

										<div class="w-34 sm:w-36 shrink-0">
											<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Oferta (opc.)</span>
											<InputNumber
												size="sm"
												min={ 0 }
												step={ 1000 }
												value={ variant.discountPrice ?? '' }
												placeholder="Sin oferta"
												onValueChange={ ( nextVal: string ) => {
													const val: string = nextVal.trim();
													updateDraftField( variant.localId, { discountPrice: val ? Number( val ) : null } );
												} }
											/>
										</div>

										<div class="shrink-0 flex items-center gap-1.5 ml-auto">
											<Tooltip text={ isCustom ? 'Editar fotos propias' : 'Personalizar fotos' }>
												{#snippet children()}
													<button
														type="button"
														onclick={ () => {
															expandedCustomPhotoVariantId = isCustomExpanded ? null : variant.localId;
														} }
														class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer { isCustom || isCustomExpanded ? 'bg-rose-500/15 border-rose-400/60 text-rose-500 dark:text-rose-300' : 'bg-elevated border-border text-secondary hover:text-gold-500 hover:border-gold-500/50' }"
														aria-label="Personalizar fotos"
													>
														<Camera class="w-4 h-4" />
													</button>
												{/snippet}
											</Tooltip>

											<Tooltip text="Eliminar variante">
												{#snippet children()}
													<button
														type="button"
														onclick={ () => removeDraftVariant( variant.localId ) }
														class="glow-interactive glow-danger-icon group w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-50"
														aria-label="Eliminar variante"
													>
														<span aria-hidden="true" class="glow-shimmer"></span>
														<span class="glow-icon-box relative z-10 inline-flex items-center justify-center">
															<Trash2 class="w-4 h-4" />
														</span>
													</button>
												{/snippet}
											</Tooltip>
										</div>
									</div>

									{#if ( isCustom && !isCustomExpanded )}
										<div class="flex flex-wrap items-center gap-2 pt-0.5">
											<span class="px-2 py-0.5 rounded-full bg-rose-500/12 border border-rose-400/40 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
												Fotos propias ({ sortedLinks.length })
											</span>
											<button
												type="button"
												onclick={ () => restoreDraftVariantToColor( group, variant.localId ) }
												class="inline-flex items-center gap-1 text-[11px] font-medium text-secondary hover:text-gold-500 cursor-pointer"
											>
												<RotateCcw class="w-3 h-3" />
												<span>Restaurar del color</span>
											</button>
										</div>
									{/if}

									{#if ( isCustomExpanded )}
										<div class="p-3.5 rounded-2xl bg-linear-to-br from-rose-500/[0.05] via-subtle/70 to-gold-500/[0.04] border border-rose-400/25 space-y-2.5">
											<div class="flex flex-wrap items-center justify-between gap-2">
												<span class="text-xs font-semibold text-rose-600 dark:text-rose-300">
													Fotos personalizadas para { group.colorName } ({ variant.sizeName })
												</span>
												{#if ( isCustom )}
													<button
														type="button"
														onclick={ () => restoreDraftVariantToColor( group, variant.localId ) }
														class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-elevated border border-border hover:border-gold-500/50 text-[11px] font-semibold text-secondary hover:text-gold-500 transition-colors cursor-pointer"
													>
														<RotateCcw class="w-3 h-3" />
														<span>Restaurar fotos del color</span>
													</button>
												{/if}
											</div>

											<div class="flex flex-wrap items-stretch gap-3">
												{#each sortedLinks as link, idx ( link.tempId )}
													{@const photoObj = poolPhotos.find( ( p: SelectablePoolPhoto ): boolean => p.key === link.tempId )}
													{#if ( photoObj )}
														{@const isDraggingThis = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === varDragKey && photoDrag.imageKey === link.tempId )}
														{@const isDropTarget = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === varDragKey && photoDrag.overIdx === idx && photoDrag.fromIdx !== idx )}
														<div
															data-photo-drag-variant={ varDragKey }
															data-photo-drag-index={ idx }
															class="w-28 sm:w-32 rounded-2xl overflow-hidden border bg-elevated flex flex-col transition-all { isDraggingThis ? 'opacity-35 scale-95 border-dashed border-rose-500/70' : isDropTarget ? 'border-rose-500 ring-2 ring-rose-500 scale-[1.03]' : link.isPrimary ? 'border-gold-500 ring-2 ring-gold-500/35' : 'border-border' }"
														>
															<div
																role="presentation"
																onpointerdown={ ( e: PointerEvent ) => startPhotoDrag( e, {
																	mode       : 'draft-variant',
																	targetKey  : varDragKey,
																	variantKey : variant.localId,
																	imageKey   : link.tempId,
																	idx,
																	previewUrl : photoObj.url,
																	previewAlt : photoObj.altText,
																	fromHandle : false,
																}) }
																class="relative w-full aspect-3/4 overflow-hidden bg-subtle select-none sm:cursor-grab sm:active:cursor-grabbing"
															>
																<img src={ photoObj.url } alt={ photoObj.altText } class="w-full h-full object-cover" draggable="false" />
																<button
																	type="button"
																	onpointerdown={ ( e: PointerEvent ) => {
																		e.stopPropagation();
																		startPhotoDrag( e, {
																			mode       : 'draft-variant',
																			targetKey  : varDragKey,
																			variantKey : variant.localId,
																			imageKey   : link.tempId,
																			idx,
																			previewUrl : photoObj.url,
																			previewAlt : photoObj.altText,
																			fromHandle : true,
																		});
																	} }
																	class="absolute top-1.5 left-1.5 px-2 py-1 min-h-7 rounded-full bg-black/80 hover:bg-rose-500/90 text-white text-[10px] font-bold inline-flex items-center gap-1 touch-none select-none cursor-grab active:cursor-grabbing transition-colors"
																	aria-label="Arrastrar para reordenar"
																>
																	<GripVertical class="w-3.5 h-3.5" />
																	<span>#{ idx + 1 }</span>
																</button>
																<button
																	type="button"
																	onclick={ () => {
																		markVariantCustomized( variant.localId );
																		toggleDraftVariantImage( variant.localId, link.tempId );
																	} }
																	class="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/80 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
																	aria-label="Quitar foto"
																>
																	<X class="w-3.5 h-3.5" />
																</button>
																{#if ( link.isPrimary )}
																	<span class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-gold-500 text-black text-[10px] font-bold">
																		Principal
																	</span>
																{/if}
															</div>
															<div class="grid grid-cols-3 divide-x divide-border border-t border-border bg-subtle">
																<button
																	type="button"
																	disabled={ idx === 0 }
																	onclick={ () => {
																		markVariantCustomized( variant.localId );
																		moveDraftVariantImage( variant.localId, link.tempId, -1 );
																	} }
																	class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
																	aria-label="Mover a la izquierda"
																>
																	<ChevronLeft class="w-4 h-4" />
																</button>
																<button
																	type="button"
																	onclick={ () => {
																		markVariantCustomized( variant.localId );
																		setDraftVariantPrimary( variant.localId, link.tempId );
																	} }
																	class="h-9 flex items-center justify-center transition-colors cursor-pointer { link.isPrimary ? 'bg-gold-500/15 text-gold-500' : 'text-secondary hover:text-gold-500 hover:bg-elevated' }"
																	aria-label="Marcar como principal"
																>
																	<Star class="w-4 h-4 { link.isPrimary ? 'fill-current' : '' }" />
																</button>
																<button
																	type="button"
																	disabled={ idx === sortedLinks.length - 1 }
																	onclick={ () => {
																		markVariantCustomized( variant.localId );
																		moveDraftVariantImage( variant.localId, link.tempId, 1 );
																	} }
																	class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
																	aria-label="Mover a la derecha"
																>
																	<ChevronRight class="w-4 h-4" />
																</button>
															</div>
														</div>
													{/if}
												{/each}

												<button
													type="button"
													onclick={ () => { activeVariantPhotoPickerId = activeVariantPhotoPickerId === variant.localId ? null : variant.localId; } }
													class="w-28 sm:w-32 min-h-40 rounded-2xl border-2 border-dashed border-rose-400/45 bg-rose-500/[0.04] hover:border-gold-500 hover:bg-gold-500/10 text-rose-500 dark:text-rose-400 hover:text-gold-600 dark:hover:text-gold-400 text-xs font-semibold flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
												>
													<ImagePlus class="w-5 h-5" />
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
														<div class="flex flex-wrap gap-2.5">
															{#each poolPhotos as photo ( photo.key )}
																{@const isLinked = variant.images.some( ( img: DraftVariantImageLink ): boolean => img.tempId === photo.key )}
																<button
																	type="button"
																	onclick={ () => {
																		markVariantCustomized( variant.localId );
																		toggleDraftVariantImage( variant.localId, photo.key );
																	} }
																	class="relative w-20 h-24 rounded-2xl overflow-hidden border-2 cursor-pointer transition-all { isLinked ? 'border-rose-500' : 'border-border opacity-60 hover:opacity-100' }"
																>
																	<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
																	{#if ( isLinked )}
																		<span class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
																			<Check class="w-3 h-3" />
																		</span>
																	{/if}
																</button>
															{/each}
														</div>
													{/if}
												</div>
											{/if}
										</div>
									{/if}
								</div>
							{/each}
						</div>
					</AccordionItem>
				{/each}
			</Accordion>
		{:else}
			<!-- MODO EDICIÓN: Variantes en Vivo -->
			<Accordion type="single" bind:value={ openColorGroupId }>
				{#each liveColorGroups as group ( group.colorId )}
					{@const sharedGallery = getLiveColorSharedGallery( group )}
					{@const colorDragKey = `live-color:${ group.colorId }`}
					<AccordionItem value={ group.colorId }>
						{#snippet trigger()}
							<div class="flex items-center gap-3 flex-wrap">
								<span
									class="w-7 h-7 rounded-full ring-2 ring-white/80 dark:ring-white/20 shadow-md shrink-0"
									style="background-color: { group.colorHex };"
								></span>
								<div class="flex flex-wrap items-center gap-2">
									<span class="font-bold text-sm text-gold-500">{ group.colorName }</span>
									<span class="px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-400/30 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
										{ group.variants.length } tallas
									</span>
									<span class="px-2.5 py-0.5 rounded-full bg-gold-500/12 border border-gold-500/35 text-[11px] font-semibold text-gold-600 dark:text-gold-400">
										Stock: { group.totalStock }
									</span>
									<span class="px-2.5 py-0.5 rounded-full bg-elevated border border-border text-[11px] font-medium text-secondary">
										{ sharedGallery.length } { sharedGallery.length === 1 ? 'foto' : 'fotos' }
									</span>
								</div>
							</div>
						{/snippet}

						<!-- Galería compartida del color -->
						<div class="p-4 border-b border-rose-400/20 bg-linear-to-br from-rose-500/[0.04] via-subtle/70 to-gold-500/[0.04] space-y-3">
							<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
								<span class="text-xs font-semibold text-gold-600 dark:text-gold-400">
									Galería del color { group.colorName } ({ sharedGallery.length })
								</span>
								<span class="text-[11px] font-normal text-secondary/80">
									Se aplica a todas las tallas · Arrastra desde ⋮⋮ para ordenar (la #1 será principal)
								</span>
							</div>

							<div class="flex flex-wrap items-stretch gap-3">
								{#each sharedGallery as img, idx ( img.id )}
									{@const resolvedUrl = resolveProductImageUrl( img.url, productSlug )}
									{@const resolvedAlt = img.altText || group.colorName}
									{@const isDraggingThis = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === colorDragKey && photoDrag.imageKey === img.id )}
									{@const isDropTarget = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === colorDragKey && photoDrag.overIdx === idx && photoDrag.fromIdx !== idx )}
									<div
										data-photo-drag-variant={ colorDragKey }
										data-photo-drag-index={ idx }
										class="w-28 sm:w-32 rounded-2xl overflow-hidden border bg-elevated flex flex-col transition-all { isDraggingThis ? 'opacity-35 scale-95 border-dashed border-rose-500/70' : isDropTarget ? 'border-rose-500 ring-2 ring-rose-500 scale-[1.03]' : img.isPrimary ? 'border-gold-500 ring-2 ring-gold-500/35' : 'border-border' }"
									>
										<div
											role="presentation"
											onpointerdown={ ( e: PointerEvent ) => startPhotoDrag( e, {
												mode       : 'live-color',
												targetKey  : colorDragKey,
												variantKey : group.colorId,
												imageKey   : img.id,
												idx,
												previewUrl : resolvedUrl,
												previewAlt : resolvedAlt,
												fromHandle : false,
											}) }
											class="relative w-full aspect-3/4 overflow-hidden bg-subtle select-none sm:cursor-grab sm:active:cursor-grabbing"
										>
											<img
												src={ resolvedUrl }
												alt={ resolvedAlt }
												class="w-full h-full object-cover"
												draggable="false"
											/>
											<button
												type="button"
												onpointerdown={ ( e: PointerEvent ) => {
													e.stopPropagation();
													startPhotoDrag( e, {
														mode       : 'live-color',
														targetKey  : colorDragKey,
														variantKey : group.colorId,
														imageKey   : img.id,
														idx,
														previewUrl : resolvedUrl,
														previewAlt : resolvedAlt,
														fromHandle : true,
													});
												} }
												class="absolute top-1.5 left-1.5 px-2 py-1 min-h-7 rounded-full bg-black/80 hover:bg-rose-500/90 text-white text-[10px] font-bold inline-flex items-center gap-1 touch-none select-none cursor-grab active:cursor-grabbing transition-colors"
												aria-label="Arrastrar para reordenar"
											>
												<GripVertical class="w-3.5 h-3.5" />
												<span>#{ idx + 1 }</span>
											</button>
											<button
												type="button"
												onclick={ () => toggleLiveColorImage( group, img.id ) }
												class="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/80 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
												aria-label="Quitar foto del color"
											>
												<X class="w-3.5 h-3.5" />
											</button>
											{#if ( img.isPrimary )}
												<span class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-gold-500 text-black text-[10px] font-bold">
													Principal
												</span>
											{/if}
										</div>
										<div class="grid grid-cols-3 divide-x divide-border border-t border-border bg-subtle">
											<button
												type="button"
												disabled={ idx === 0 }
												onclick={ () => moveLiveColorImage( group, img.id, -1 ) }
												class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
												aria-label="Mover a la izquierda"
											>
												<ChevronLeft class="w-4 h-4" />
											</button>
											<button
												type="button"
												onclick={ () => setLiveColorPrimary( group, img.id ) }
												class="h-9 flex items-center justify-center transition-colors cursor-pointer { img.isPrimary ? 'bg-gold-500/15 text-gold-500' : 'text-secondary hover:text-gold-500 hover:bg-elevated' }"
												aria-label="Marcar como principal"
											>
												<Star class="w-4 h-4 { img.isPrimary ? 'fill-current' : '' }" />
											</button>
											<button
												type="button"
												disabled={ idx === sharedGallery.length - 1 }
												onclick={ () => moveLiveColorImage( group, img.id, 1 ) }
												class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
												aria-label="Mover a la derecha"
											>
												<ChevronRight class="w-4 h-4" />
											</button>
										</div>
									</div>
								{/each}

								<button
									type="button"
									onclick={ () => { activeColorPoolPickerId = activeColorPoolPickerId === group.colorId ? null : group.colorId; } }
									class="w-28 sm:w-32 min-h-40 rounded-2xl border-2 border-dashed border-rose-400/45 bg-rose-500/[0.04] hover:border-gold-500 hover:bg-gold-500/10 text-rose-500 dark:text-rose-400 hover:text-gold-600 dark:hover:text-gold-400 text-xs font-semibold flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
								>
									<ImagePlus class="w-5 h-5" />
									<span>Pool</span>
								</button>
							</div>

							{#if ( activeColorPoolPickerId === group.colorId )}
								<div class="p-3 rounded-2xl bg-elevated/80 border border-border space-y-2">
									<div class="flex items-center justify-between">
										<span class="text-[11px] font-bold text-gold-500">
											Fotos del pool para todo el color { group.colorName }
										</span>
										<button
											type="button"
											onclick={ () => { activeColorPoolPickerId = null; } }
											class="text-secondary hover:text-primary cursor-pointer"
											aria-label="Cerrar selector"
										>
											<X class="w-3.5 h-3.5" />
										</button>
									</div>

									{#if ( poolPhotos.length === 0 )}
										<p class="text-xs text-secondary">No hay fotos en el pool. Sube fotos primero en la sección superior Pool de Imágenes.</p>
									{:else}
										<div class="flex flex-wrap gap-2.5">
											{#each poolPhotos as photo ( photo.key )}
												{@const isLinked = sharedGallery.some( ( img: VariantImageResponse ): boolean => img.id === photo.key )}
												<button
													type="button"
													onclick={ () => toggleLiveColorImage( group, photo.key ) }
													class="relative w-20 h-24 rounded-2xl overflow-hidden border-2 cursor-pointer transition-all { isLinked ? 'border-rose-500' : 'border-border opacity-60 hover:opacity-100' }"
												>
													<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
													{#if ( isLinked )}
														<span class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
															<Check class="w-3 h-3" />
														</span>
													{/if}
												</button>
											{/each}
										</div>
									{/if}
								</div>
							{/if}
						</div>

						<!-- Filas compactas de tallas -->
						<div class="p-3 sm:p-4 space-y-2.5 bg-subtle/60">
							{#each group.variants as variant ( variant.id )}
								{@const buf          = editBuffers[ variant.id ]}
								{@const isSavingThis = savingVariantId === variant.id}
								{@const sortedImages = [ ...( variant.images || [] ) ].sort( ( a, b ): number => a.position - b.position )}
								{@const isCustom = isLiveVariantCustomized( sharedGallery, variant )}
								{@const isCustomExpanded = expandedCustomPhotoVariantId === variant.id}
								{@const varDragKey = `live-var:${ variant.id }`}

								<div class="px-3 py-2.5 rounded-2xl bg-base dark:bg-elevated/45 border border-rose-400/25 hover:border-gold-500/55 transition-all shadow-[0_4px_16px_-6px_rgba(236,72,153,0.12)] hover:shadow-[0_8px_24px_-6px_rgba(212,175,55,0.22)] space-y-2.5">
									{#if ( buf )}
										<div class="flex flex-wrap lg:flex-nowrap items-end gap-2.5">
											<div class="shrink-0 flex flex-col items-start gap-1">
												<span class="text-[10px] font-semibold text-secondary uppercase leading-none">Talla</span>
												<span class="inline-flex items-center justify-center min-w-12 h-9 px-3 rounded-full bg-linear-to-r from-gold-500/18 to-rose-500/12 border border-gold-500/50 text-xs font-bold text-gold-700 dark:text-gold-300 shadow-xs">
													{ variant.size?.name || 'Único' }
												</span>
											</div>

											<div class="flex-1 min-w-44">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">SKU</span>
												<input
													type="text"
													bind:value={ buf.sku }
													oninput={ ( e: Event ) => onUpdateLiveVariant( variant.id, { sku : ( e.target as HTMLInputElement ).value } ) }
													class="glow-field w-full h-9 px-3 rounded-xl border text-xs font-mono text-primary"
												/>
											</div>

											<div class="w-28 sm:w-30 shrink-0">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Stock</span>
												<InputNumber
													size="sm"
													min={ 0 }
													step={ 1 }
													bind:value={ buf.stock }
													onValueChange={ ( nextVal: string ) => onUpdateLiveVariant( variant.id, { stock : Math.max( 0, Number( nextVal ) || 0 ) } ) }
												/>
											</div>

											<div class="w-34 sm:w-36 shrink-0">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Precio (opc.)</span>
												<InputNumber
													size="sm"
													min={ 0 }
													step={ 1000 }
													bind:value={ buf.price }
													onValueChange={ ( nextVal: string ) => onUpdateLiveVariant( variant.id, { price : nextVal.trim().length > 0 ? Number( nextVal ) : null } ) }
													placeholder="Precio base"
												/>
											</div>

											<div class="w-34 sm:w-36 shrink-0">
												<span class="text-[10px] font-semibold text-secondary uppercase block mb-1">Oferta (opc.)</span>
												<InputNumber
													size="sm"
													min={ 0 }
													step={ 1000 }
													bind:value={ buf.discountPrice }
													onValueChange={ ( nextVal: string ) => onUpdateLiveVariant( variant.id, { discountPrice : nextVal.trim().length > 0 ? Number( nextVal ) : null } ) }
													placeholder="Sin oferta"
												/>
											</div>

											<div class="shrink-0 flex items-center gap-1.5 ml-auto">
												<Tooltip text={ isCustom ? 'Editar fotos propias' : 'Personalizar fotos' }>
													{#snippet children()}
														<button
															type="button"
															onclick={ () => {
																expandedCustomPhotoVariantId = isCustomExpanded ? null : variant.id;
															} }
															class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer { isCustom || isCustomExpanded ? 'bg-rose-500/15 border-rose-400/60 text-rose-500 dark:text-rose-300' : 'bg-elevated border-border text-secondary hover:text-gold-500 hover:border-gold-500/50' }"
															aria-label="Personalizar fotos"
														>
															<Camera class="w-4 h-4" />
														</button>
													{/snippet}
												</Tooltip>

												<Tooltip text="Eliminar variante">
													{#snippet children()}
														<button
															type="button"
															disabled={ isSavingThis }
															onclick={ () => onDeleteLiveVariant( variant.id ) }
															class="glow-interactive glow-danger-icon group w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-50"
															aria-label="Eliminar variante"
														>
															<span aria-hidden="true" class="glow-shimmer"></span>
															<span class="glow-icon-box relative z-10 inline-flex items-center justify-center">
																<Trash2 class="w-4 h-4" />
															</span>
														</button>
													{/snippet}
												</Tooltip>
											</div>
										</div>
									{/if}

									{#if ( isCustom && !isCustomExpanded )}
										<div class="flex flex-wrap items-center gap-2 pt-0.5">
											<span class="px-2 py-0.5 rounded-full bg-rose-500/12 border border-rose-400/40 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
												Fotos propias ({ sortedImages.length })
											</span>
											<button
												type="button"
												onclick={ () => restoreLiveVariantToColor( group, variant.id ) }
												class="inline-flex items-center gap-1 text-[11px] font-medium text-secondary hover:text-gold-500 cursor-pointer"
											>
												<RotateCcw class="w-3 h-3" />
												<span>Restaurar del color</span>
											</button>
										</div>
									{/if}

									{#if ( isCustomExpanded )}
										<div class="p-3.5 rounded-2xl bg-linear-to-br from-rose-500/[0.05] via-subtle/70 to-gold-500/[0.04] border border-rose-400/25 space-y-2.5">
											<div class="flex flex-wrap items-center justify-between gap-2">
												<span class="text-xs font-semibold text-rose-600 dark:text-rose-300">
													Fotos personalizadas para { group.colorName } ({ variant.size?.name || 'Único' })
												</span>
												{#if ( isCustom )}
													<button
														type="button"
														onclick={ () => restoreLiveVariantToColor( group, variant.id ) }
														class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-elevated border border-border hover:border-gold-500/50 text-[11px] font-semibold text-secondary hover:text-gold-500 transition-colors cursor-pointer"
													>
														<RotateCcw class="w-3 h-3" />
														<span>Restaurar fotos del color</span>
													</button>
												{/if}
											</div>

											<div class="flex flex-wrap items-stretch gap-3">
												{#each sortedImages as img, idx ( img.id )}
													{@const resolvedUrl = resolveProductImageUrl( img.url, productSlug )}
													{@const resolvedAlt = img.altText || group.colorName}
													{@const isDraggingThis = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === varDragKey && photoDrag.imageKey === img.id )}
													{@const isDropTarget = Boolean( photoDrag?.hasMoved && photoDrag.targetKey === varDragKey && photoDrag.overIdx === idx && photoDrag.fromIdx !== idx )}
													<div
														data-photo-drag-variant={ varDragKey }
														data-photo-drag-index={ idx }
														class="w-28 sm:w-32 rounded-2xl overflow-hidden border bg-elevated flex flex-col transition-all { isDraggingThis ? 'opacity-35 scale-95 border-dashed border-rose-500/70' : isDropTarget ? 'border-rose-500 ring-2 ring-rose-500 scale-[1.03]' : img.isPrimary ? 'border-gold-500 ring-2 ring-gold-500/35' : 'border-border' }"
													>
														<div
															role="presentation"
															onpointerdown={ ( e: PointerEvent ) => startPhotoDrag( e, {
																mode       : 'live-variant',
																targetKey  : varDragKey,
																variantKey : variant.id,
																imageKey   : img.id,
																idx,
																previewUrl : resolvedUrl,
																previewAlt : resolvedAlt,
																fromHandle : false,
															}) }
															class="relative w-full aspect-3/4 overflow-hidden bg-subtle select-none sm:cursor-grab sm:active:cursor-grabbing"
														>
															<img
																src={ resolvedUrl }
																alt={ resolvedAlt }
																class="w-full h-full object-cover"
																draggable="false"
															/>
															<button
																type="button"
																onpointerdown={ ( e: PointerEvent ) => {
																	e.stopPropagation();
																	startPhotoDrag( e, {
																		mode       : 'live-variant',
																		targetKey  : varDragKey,
																		variantKey : variant.id,
																		imageKey   : img.id,
																		idx,
																		previewUrl : resolvedUrl,
																		previewAlt : resolvedAlt,
																		fromHandle : true,
																	});
																} }
																class="absolute top-1.5 left-1.5 px-2 py-1 min-h-7 rounded-full bg-black/80 hover:bg-rose-500/90 text-white text-[10px] font-bold inline-flex items-center gap-1 touch-none select-none cursor-grab active:cursor-grabbing transition-colors"
																aria-label="Arrastrar para reordenar"
															>
																<GripVertical class="w-3.5 h-3.5" />
																<span>#{ idx + 1 }</span>
															</button>
															<button
																type="button"
																onclick={ () => {
																	markVariantCustomized( variant.id );
																	void onUnlinkLiveVariantImg( variant.id, img.id );
																} }
																class="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/80 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
																aria-label="Quitar foto"
															>
																<X class="w-3.5 h-3.5" />
															</button>
															{#if ( img.isPrimary )}
																<span class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-gold-500 text-black text-[10px] font-bold">
																	Principal
																</span>
															{/if}
														</div>
														<div class="grid grid-cols-3 divide-x divide-border border-t border-border bg-subtle">
															<button
																type="button"
																disabled={ idx === 0 }
																onclick={ () => {
																	markVariantCustomized( variant.id );
																	void handleMoveLiveVariantImage( variant, img, -1 );
																} }
																class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
																aria-label="Mover a la izquierda"
															>
																<ChevronLeft class="w-4 h-4" />
															</button>
															<button
																type="button"
																onclick={ () => {
																	markVariantCustomized( variant.id );
																	void onUpdateLiveVariantImg( variant.id, img.id, { isPrimary: true } );
																} }
																class="h-9 flex items-center justify-center transition-colors cursor-pointer { img.isPrimary ? 'bg-gold-500/15 text-gold-500' : 'text-secondary hover:text-gold-500 hover:bg-elevated' }"
																aria-label="Marcar como principal"
															>
																<Star class="w-4 h-4 { img.isPrimary ? 'fill-current' : '' }" />
															</button>
															<button
																type="button"
																disabled={ idx === sortedImages.length - 1 }
																onclick={ () => {
																	markVariantCustomized( variant.id );
																	void handleMoveLiveVariantImage( variant, img, 1 );
																} }
																class="h-9 flex items-center justify-center text-secondary hover:text-primary hover:bg-elevated disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
																aria-label="Mover a la derecha"
															>
																<ChevronRight class="w-4 h-4" />
															</button>
														</div>
													</div>
												{/each}

												<button
													type="button"
													onclick={ () => { activeVariantPhotoPickerId = activeVariantPhotoPickerId === variant.id ? null : variant.id; } }
													class="w-28 sm:w-32 min-h-40 rounded-2xl border-2 border-dashed border-rose-400/45 bg-rose-500/[0.04] hover:border-gold-500 hover:bg-gold-500/10 text-rose-500 dark:text-rose-400 hover:text-gold-600 dark:hover:text-gold-400 text-xs font-semibold flex flex-col items-center justify-center gap-2 transition-all cursor-pointer"
												>
													<ImagePlus class="w-5 h-5" />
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
														<div class="flex flex-wrap gap-2.5">
															{#each poolPhotos as photo ( photo.key )}
																{@const isLinked = sortedImages.some( ( img: VariantImageResponse ): boolean => img.id === photo.key )}
																<button
																	type="button"
																	onclick={ () => {
																		markVariantCustomized( variant.id );
																		if ( isLinked ) {
																			void onUnlinkLiveVariantImg( variant.id, photo.key );
																		} else {
																			void onLinkLiveVariantImg( variant.id, photo.key, sortedImages.length === 0, sortedImages.length );
																		}
																	} }
																	class="relative w-20 h-24 rounded-2xl overflow-hidden border-2 cursor-pointer transition-all { isLinked ? 'border-rose-500' : 'border-border opacity-60 hover:opacity-100' }"
																>
																	<img src={ photo.url } alt={ photo.altText } class="w-full h-full object-cover" />
																	{#if ( isLinked )}
																		<span class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
																			<Check class="w-3 h-3" />
																		</span>
																	{/if}
																</button>
															{/each}
														</div>
													{/if}
												</div>
											{/if}
										</div>
									{/if}
								</div>
							{/each}
						</div>
					</AccordionItem>
				{/each}
			</Accordion>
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

{#if ( photoDrag && photoDrag.hasMoved )}
	<div
		class="fixed pointer-events-none z-50 rounded-2xl overflow-hidden border-2 border-rose-500 shadow-2xl ring-4 ring-rose-500/20 bg-elevated opacity-95 rotate-2 scale-105"
		style="left: { photoDrag.currentX - photoDrag.offsetX }px; top: { photoDrag.currentY - photoDrag.offsetY }px; width: { photoDrag.cardWidth }px; height: { photoDrag.cardHeight }px;"
	>
		<div class="relative w-full h-full">
			<img src={ photoDrag.previewUrl } alt={ photoDrag.previewAlt } class="w-full h-full object-cover" draggable="false" />
			<span class="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-xs font-bold shadow">
				#{ photoDrag.overIdx + 1 }
			</span>
		</div>
	</div>
{/if}
