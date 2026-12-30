<script lang="ts">
	import {
		Sparkles,
		Package,
		AlertTriangle,
		ImageOff,
	} from '@lucide/svelte';

	import {
        getVariantPrimaryImage,
		getProductCoverImage,
		groupVariantsByColor,
		countVariantsWithoutImages,
		type ColorGroupWithImages,
		type ResolvedProductImage,
	}                   from '$lib/utils/product-images';
	import type {
        ProductWithRelations,
        ProductVariantWithImages
    }                   from '$lib/types/product';
    import ActionButton from '$lib/components/ui/ActionButton.svelte';
    import Tooltip      from '$lib/components/ui/Tooltip.svelte';


    interface Props {
		product   : ProductWithRelations;
		onEdit?   : ( p: ProductWithRelations ) => void;
		onDelete? : ( p: ProductWithRelations ) => void;
		class?    : string;
	}


    interface DragScrollAction {
		destroy : () => void;
	}


    let {
		product,
		onEdit,
		onDelete,
		class : className = '',
	}: Props = $props();


    const colorGroups = $derived<ColorGroupWithImages[]>(
		groupVariantsByColor( product )
	);


    let activeColorId = $state<string | null>( null );
	let selectedSize  = $state<string | null>( null );


    $effect( () => {
		const groups: ColorGroupWithImages[] = colorGroups;

        if ( groups.length === 0 ) {
			activeColorId = null;
			return;
		}

        if ( !activeColorId || !groups.some( ( g: ColorGroupWithImages ): boolean => g.colorId === activeColorId ) ) {
			activeColorId = groups[ 0 ].colorId;
		}
	});


    const activeColorGroup = $derived<ColorGroupWithImages | undefined>(
		colorGroups.find( ( g: ColorGroupWithImages ): boolean => g.colorId === activeColorId ) ?? colorGroups[ 0 ]
	);


    const activeVariants = $derived<ProductVariantWithImages[]>(
		activeColorGroup
			? activeColorGroup.variants
			: ( product.variants || [] )
	);


    const activeColorName = $derived<string>(
		activeColorGroup?.colorName ?? 'Único'
	);


    const hasSelectedSize = $derived<boolean>(
		activeVariants.some( ( v: ProductVariantWithImages ): boolean => v.size?.name === selectedSize )
	);


    const resolvedVariant = $derived<ProductVariantWithImages | null>(
		hasSelectedSize
			? ( activeVariants.find( ( v: ProductVariantWithImages ): boolean => v.size?.name === selectedSize ) ?? null )
			: ( activeVariants.find( ( v: ProductVariantWithImages ): boolean => v.stock > 0 ) ?? activeVariants[ 0 ] ?? null )
	);


    const resolvedSize = $derived<string | null>(
		resolvedVariant?.size?.name ?? null
	);


    const selectSize = ( size: string ): void => {
		selectedSize = size;
	};


    const selectColor = ( colorId: string ): void => {
		activeColorId = colorId;
	};

	// Imagen reactiva: prioridad a la variante seleccionada, si no a la del grupo de color, y si no hay color activo fallback global
	const displayedImage = $derived.by<ResolvedProductImage | null>( (): ResolvedProductImage | null => {
		if ( resolvedVariant ) {
			const variantImg: ResolvedProductImage | null = getVariantPrimaryImage(
				resolvedVariant,
				`${ product.name } - ${ activeColorName }`,
				product.slug
			);
			if ( variantImg ) return variantImg;
		}

		if ( activeColorGroup ) {
			return activeColorGroup.primaryImage;
		}

		return getProductCoverImage( product );
	});

	// Precios reactivos (considera override de precio de variante o base de producto)
	const effectiveBasePrice = $derived<number>(
		resolvedVariant?.price !== null && resolvedVariant?.price !== undefined
			? resolvedVariant.price
			: product.basePrice
	);


    const effectiveDiscountPrice = $derived<number | null>(
		resolvedVariant?.discountPrice !== null && resolvedVariant?.discountPrice !== undefined
			? resolvedVariant.discountPrice
			: ( resolvedVariant?.price !== null && resolvedVariant?.price !== undefined ? null : product.discountPrice )
	);


    const hasDiscount: boolean = $derived(
		Boolean( effectiveDiscountPrice !== null && effectiveDiscountPrice < effectiveBasePrice )
	);


    const discountPercent: number = $derived(
		hasDiscount && effectiveDiscountPrice !== null
			? Math.round( ( ( effectiveBasePrice - effectiveDiscountPrice ) / effectiveBasePrice ) * 100 )
			: 0
	);


    const formatPrice = ( amount: number | null | undefined ): string => {
		if ( amount === null || amount === undefined ) return '$0';

        return new Intl.NumberFormat( 'es-CL', {
			style                 : 'currency',
			currency              : 'CLP',
			maximumFractionDigits : 0,
		}).format( amount );
	};

	// Stock dinámico por variante/color y total del producto
	const totalProductStock: number = $derived(
		( product.variants || [] ).reduce(
			( acc: number, v: ProductVariantWithImages ): number => acc + ( Number( v.stock ) || 0 ),
			0
		)
	);


    const colorStock: number = $derived(
		activeColorGroup ? activeColorGroup.totalStock : totalProductStock
	);


    const displayedStock: number = $derived(
		resolvedVariant ? ( Number( resolvedVariant.stock ) || 0 ) : colorStock
	);


    const variantsWithoutImageCount: number = $derived(
		countVariantsWithoutImages( product.variants )
	);

	// Drag-to-scroll action for size chips (portado de FashonGlow-Front)
	const dragScroll = ( node: HTMLElement ): DragScrollAction => {
		let isDown          : boolean = false;
		let startX          : number = 0;
		let startScrollLeft : number = 0;
		let hasDragged      : boolean = false;
		let dragTimer       : ReturnType<typeof setTimeout> | null = null;

        const DRAG_THRESHOLD: number = 8;

		const onMouseDown = ( e: MouseEvent ): void => {
			if ( e.button !== 0 ) {
				return;
			}

			isDown          = true;
			hasDragged      = false;
			startX          = e.clientX;
			startScrollLeft = node.scrollLeft;

			window.addEventListener( 'mousemove', onMouseMove );
			window.addEventListener( 'mouseup', onMouseUp );
		};

		const onMouseMove = ( e: MouseEvent ): void => {
			if ( !isDown ) {
				return;
			}

			const dx: number = e.clientX - startX;

			if ( !hasDragged && Math.abs( dx ) > DRAG_THRESHOLD ) {
				hasDragged = true;

				node.classList.add( 'cursor-grabbing' );
				node.classList.remove( 'cursor-grab' );
			}

			if ( hasDragged ) {
				node.scrollLeft = startScrollLeft - dx;
			}
		};

		const onMouseUp = (): void => {
			window.removeEventListener( 'mousemove', onMouseMove );
			window.removeEventListener( 'mouseup', onMouseUp );

			if ( !isDown ) {
				return;
			}

			isDown = false;

			node.classList.remove( 'cursor-grabbing' );
			node.classList.add( 'cursor-grab' );

			if ( hasDragged ) {
				if ( dragTimer ) {
					clearTimeout( dragTimer );
				}

				dragTimer = setTimeout( (): void => {
					hasDragged = false;
				}, 80 );
			}
		};

		const onWheel = ( e: WheelEvent ): void => {
			if ( e.deltaY !== 0 ) {
				e.preventDefault();

				node.scrollLeft += e.deltaY;
			}
		};

		const onCaptureClick = ( e: MouseEvent ): void => {
			if ( hasDragged ) {
				e.preventDefault();
				e.stopPropagation();
				e.stopImmediatePropagation();

				hasDragged = false;
			}
		};

		const onDragStart = ( e: DragEvent ): void => {
			e.preventDefault();
		};

		node.addEventListener( 'mousedown', onMouseDown );
		node.addEventListener( 'wheel', onWheel, ({ passive: false }) );
		node.addEventListener( 'click', onCaptureClick, true );
		node.addEventListener( 'dragstart', onDragStart );

		return {
			destroy : (): void => {
				if ( dragTimer ) {
					clearTimeout( dragTimer );
				}
				node.removeEventListener( 'mousedown', onMouseDown );
				window.removeEventListener( 'mousemove', onMouseMove );
				window.removeEventListener( 'mouseup', onMouseUp );
				node.removeEventListener( 'wheel', onWheel );
				node.removeEventListener( 'click', onCaptureClick, true );
				node.removeEventListener( 'dragstart', onDragStart );
			},
		};
	};
</script>

<article
	class="glow-card group flex flex-col bg-subtle border border-border/80 rounded-3xl { className }"
>
	<!-- Card Image Section -->
	<div class="relative aspect-3/4 w-full overflow-hidden bg-elevated block">
		{#if ( displayedImage )}
			<img
				src     = { displayedImage.url }
				alt     = { displayedImage.altText }
				loading = "lazy"
				class   = "w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
			/>
		{:else}
			<div class="w-full h-full flex flex-col items-center justify-center text-muted-text text-xs gap-2 px-4 text-center">
				{#if ( activeColorGroup && !activeColorGroup.hasImage )}
					<ImageOff class="w-8 h-8 text-amber-500/80" />

                    <span class="font-medium text-amber-500/90">
						Sin foto para color { activeColorName }
					</span>
				{:else}
					<Package class="w-8 h-8 opacity-40" />

                    <span>Sin imagen</span>
				{/if}
			</div>
		{/if}

		<!-- Floating Badges Top Left -->
		<div class="absolute top-3 left-3 flex flex-col items-start gap-1.5 z-10">
			<!-- Stock Badge reactivo por variante/color -->
			<Tooltip text={ resolvedVariant ? `Talla ${ resolvedSize } (${ activeColorName }): ${ displayedStock } u. | Color: ${ colorStock } u. | Total: ${ totalProductStock } u.` : `Stock total: ${ totalProductStock } u.` }>
				{#if ( displayedStock > 0 )}
					<span class="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full bg-black/80 text-emerald-400 border border-emerald-500/40 shadow-md backdrop-blur-md">
						<span>{ displayedStock } en stock</span>

                        {#if ( resolvedSize )}
							<span class="text-white/70 font-mono">· { resolvedSize }</span>
						{/if}
					</span>
				{:else}
					<span class="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-full bg-black/85 text-rose-400 border border-rose-500/40 shadow-md backdrop-blur-md">
						<span>Agotado</span>

                        {#if ( resolvedSize )}
							<span class="text-white/70 font-mono">· { resolvedSize }</span>
						{/if}
					</span>
				{/if}
			</Tooltip>

			{#if ( hasDiscount )}
				<span
					class="px-2.5 py-1 text-[11px] font-bold tracking-tight rounded-full bg-gold-500 text-white shadow-md shadow-gold-500/30 glow-gold pointer-events-none"
				>
					-{ discountPercent }% OFF
				</span>
			{/if}

			{#if ( product.isFeatured )}
				<span
					class="glow-pill-active px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border text-white flex items-center gap-1 pointer-events-none"
				>
					<span class="glow-sparkle inline-flex items-center justify-center text-amber-200">
						<Sparkles class="w-2.5 h-2.5" />
					</span>
					Glow
				</span>
			{/if}

			{#if ( !product.isActive )}
				<span
					class="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-black/75 text-white/85 border border-white/10 backdrop-blur-sm pointer-events-none"
				>
					Inactivo
				</span>
			{/if}

			{#if ( variantsWithoutImageCount > 0 )}
				<Tooltip text="{ variantsWithoutImageCount } { variantsWithoutImageCount === 1 ? 'variante sin foto asignada' : 'variantes sin foto asignada' }">
					<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/95 text-black shadow-md backdrop-blur-sm cursor-default">
						<AlertTriangle class="w-3 h-3 shrink-0" />
						<span>{ variantsWithoutImageCount } sin foto</span>
					</span>
				</Tooltip>
			{/if}
		</div>

		<!-- Top Right Admin Actions: Edit & Delete -->
		{#if ( onEdit || onDelete )}
			<ActionButton
				variant         = "overlay"
				class           = "absolute top-3 right-3 z-10"
				onEdit          = { onEdit ? () => onEdit( product ) : undefined }
				onDelete        = { onDelete ? () => onDelete( product ) : undefined }
				editTooltip     = "Editar Producto"
				deleteTooltip   = "Eliminar Producto"
			/>
		{/if}

		<!-- Size chips overlay on bottom hover (como FashonGlow-Front) -->
		{#if ( activeVariants.length > 0 )}
			<div
				use:dragScroll
				class="absolute bottom-2 inset-x-1 z-10 overflow-x-auto no-scrollbar sm:opacity-0 sm:translate-y-2 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 transition-all duration-300 flex cursor-grab select-none py-2"
				style="scrollbar-width: none !important; scrollbar-color: transparent transparent !important; -ms-overflow-style: none !important;"
			>
				<div
					class="flex items-center gap-2 px-3 { activeVariants.length > 5 ? 'justify-start' : 'justify-center' } min-w-full w-max"
				>
					{#each activeVariants as v ( v.id )}
						{@const vSizeName = v.size?.name || 'Único'}
						{@const vColorName = v.color?.name || activeColorName}
						<Tooltip text={ v.stock > 0 ? `${ vSizeName } (${ vColorName }) - ${ v.stock } disponibles` : `${ vSizeName } (${ vColorName }) - Agotada` }>
							<button
								type="button"
								onclick={ () => selectSize( vSizeName ) }
								class="w-7 h-7 min-w-7 rounded-full flex items-center justify-center text-[10px] font-bold font-mono shrink-0 select-none shadow-md backdrop-blur-sm transition-all duration-200 cursor-pointer { v.stock > 0 ? ( resolvedSize === vSizeName ? 'glow-pill-active text-white ring-2 ring-amber-200/80 scale-110' : 'bg-black/85 text-white hover:scale-110 hover:bg-black hover:border hover:border-rose-400/50' ) : ( resolvedSize === vSizeName ? 'bg-black/75 text-rose-400 ring-2 ring-rose-500/80 line-through scale-105' : 'bg-black/45 text-white/40 line-through hover:bg-black/60' ) }"
							>
								{ vSizeName }
							</button>
						</Tooltip>
					{/each}
				</div>
			</div>
		{/if}
	</div>

	<!-- Card Body -->
	<div class="p-5 flex flex-col flex-1 justify-between gap-3">
		<div class="flex flex-col gap-1.5">
			<div class="flex items-center justify-between text-xs text-muted-text">
				<span class="font-semibold uppercase tracking-wider text-[10px] text-rose-500 truncate max-w-[50%]">
					{ product.brand?.name ?? 'Sin Marca' }
				</span>

                <span class="text-[11px] capitalize truncate max-w-[50%]">
					{ product.subcategory?.name ?? product.category?.name ?? 'Catálogo' }
				</span>
			</div>

			<Tooltip text={ product.name }>
				<h3 class="font-bold text-sm text-gold-500 group-hover:text-rose-500 transition-colors line-clamp-1">
					{ product.name }
				</h3>
			</Tooltip>
		</div>

		<!-- Color Swatches & Price Footer -->
		<div class="flex items-center justify-between pt-2 border-t border-border/50 gap-2">
			<!-- Color circles -->
			<div
				class="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-2.5 px-2.5 -my-1.5 -mx-1.5"
				style="scrollbar-width: none !important; scrollbar-color: transparent transparent !important; -ms-overflow-style: none !important;"
			>
				{#if ( colorGroups.length > 0 )}
					{#each colorGroups as group ( group.colorId )}
						{@const isSelected = activeColorId === group.colorId}
						<Tooltip text={ group.hasImage ? `${ group.colorName } (${ group.totalStock } u.)` : `${ group.colorName } (${ group.totalStock } u. · Sin foto)` }>
							<button
								type="button"
								onclick={ () => selectColor( group.colorId ) }
								onmouseenter={ () => selectColor( group.colorId ) }
								aria-label={ group.colorName }
								class="w-4 h-4 rounded-full border shrink-0 transition-all duration-200 cursor-pointer { isSelected ? 'ring-2 ring-rose-400 ring-offset-2 ring-offset-subtle scale-110 shadow-[0_0_10px_rgba(244,114,182,0.55)]' : ( group.hasImage ? 'border-border/80 hover:scale-110' : 'border-dashed border-amber-400 opacity-85 hover:scale-110' ) }"
								style="background-color: { group.colorHex };"
							></button>
						</Tooltip>
					{/each}
				{:else}
					<span class="text-[11px] text-muted-text italic">Estándar</span>
				{/if}
			</div>

			<!-- Price -->
			<div class="flex items-baseline gap-1.5 text-right shrink-0">
				{#if ( hasDiscount && effectiveDiscountPrice !== null )}
					<span class="text-xs text-muted-text line-through">
						{ formatPrice( effectiveBasePrice ) }
					</span>

                    <span class="text-sm font-bold font-mono text-rose-500">
						{ formatPrice( effectiveDiscountPrice ) }
					</span>
				{:else}
					<span class="text-sm font-bold font-mono text-gold-500">
						{ formatPrice( effectiveBasePrice ) }
					</span>
				{/if}
			</div>
		</div>
	</div>
</article>
