<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		SlidersHorizontal,
		RotateCcw,
		Tag,
		Sparkles,
		DollarSign,
		Check,
		Palette,
		Sliders,
		ChevronDown,
	} from '@lucide/svelte';
	import { createQuery } from '@tanstack/svelte-query';
	import { getCategories } from '$lib/services/category.service';
	import { getBrands } from '$lib/services/brand.service';
	import { getAttributeDefinitions } from '$lib/services/attribute.service';
	import type { Category } from '$lib/types/category';
	import type { Brand } from '$lib/types/brand';
	import type { AttributeDefinition, AttributeOption } from '$lib/types/attribute';
	import { COLOR_FAMILY_OPTIONS, type ColorFamily } from '$lib/types/color';
	import type { Gender } from '$lib/types/product';
	import type { ProductFilterState } from '$lib/types/filters';
	import Badge from '$lib/components/ui/Badge.svelte';
	import InputNumber from '$lib/components/ui/InputNumber.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';
	import Select, { type SelectOption } from '$lib/components/ui/Select.svelte';
	import StatusFilter, { type StatusFilterValue } from '$lib/components/ui/StatusFilter.svelte';
	import SortFilter from '$lib/components/ui/SortFilter.svelte';

	interface Props {
		filters  : ProductFilterState;
		onchange : ( updated: Partial<ProductFilterState> ) => void;
		onreset  : () => void;
	}

	let {
		filters,
		onchange,
		onreset,
	}: Props = $props();

	const categoriesQuery = createQuery( () => ({
		queryKey : [ 'categories' ],
		queryFn  : async (): Promise<Category[]> => {
			return await getCategories();
		},
	}) );

	const brandsQuery = createQuery( () => ({
		queryKey : [ 'brands' ],
		queryFn  : async (): Promise<Brand[]> => {
			return await getBrands();
		},
	}) );

	const attributesQuery = createQuery( () => ({
		queryKey : [ 'attribute-definitions', 'ACTIVE' ],
		queryFn  : async (): Promise<AttributeDefinition[]> => {
			return await getAttributeDefinitions({ status: 'ACTIVE' });
		},
	}) );

	const categoriesList        = $derived<Category[]>( categoriesQuery.data ?? [] );
	const brandsList            = $derived<Brand[]>( brandsQuery.data ?? [] );
	const attributeDefinitions  = $derived<AttributeDefinition[]>(
		( attributesQuery.data ?? [] ).filter( ( def: AttributeDefinition ): boolean =>
			( def.options || [] ).some( ( opt: AttributeOption ): boolean => opt.isActive )
		)
	);

	const selectedCategoryObj = $derived<Category | undefined>(
		categoriesList.find( ( c: Category ): boolean => c.slug === filters.categorySlug )
	);

	const subcategoriesList = $derived(
		selectedCategoryObj?.subcategories ?? []
	);

	const categorySelectOptions = $derived.by<SelectOption[]>( (): SelectOption[] => {
		return [
			{ value: '', label: 'Todas las categorías' },
			...categoriesList.map( ( cat: Category ): SelectOption => ({
				value : cat.slug,
				label : cat.name,
			})),
		];
	});

	const subcategorySelectOptions = $derived.by<SelectOption[]>( (): SelectOption[] => {
		return [
			{ value: '', label: 'Todas las subcategorías' },
			...subcategoriesList.map( ( sub ): SelectOption => ({
				value : sub.slug,
				label : sub.name,
			})),
		];
	});

	const sortOptions: SelectOption[] = [
		{ value: 'recientes', label: 'Más recientes' },
		{ value: 'precio-asc', label: 'Menor precio' },
		{ value: 'precio-desc', label: 'Mayor precio' },
		{ value: 'nombre-asc', label: 'Nombre (A - Z)' },
		{ value: 'nombre-desc', label: 'Nombre (Z - A)' },
	];

	const activeAttributesCount = $derived<number>(
		Object.values( filters.attributes ).reduce( ( acc: number, vals: string[] ): number => acc + vals.length, 0 )
	);

	const activeCount = $derived.by<number>( (): number => {
		let count: number = 0;
		if ( filters.status !== 'ALL' ) count++;
		if ( filters.genders.length > 0 ) count += filters.genders.length;
		if ( filters.categorySlug ) count++;
		if ( filters.subcategorySlug ) count++;
		if ( filters.brandSlugs.length > 0 ) count += filters.brandSlugs.length;
		if ( filters.colorFamilies.length > 0 ) count += filters.colorFamilies.length;
		count += activeAttributesCount;
		if ( filters.priceMin !== undefined && filters.priceMin !== null ) count++;
		if ( filters.priceMax !== undefined && filters.priceMax !== null ) count++;
		if ( filters.onlyOnSale ) count++;
		if ( filters.onlyInStock ) count++;
		if ( filters.sort && filters.sort !== 'recientes' ) count++;
		return count;
	});

	const handleStatusChange = ( nextStatus: StatusFilterValue ): void => {
		onchange({ status: nextStatus, page: 1 });
	};

	const handleGenderToggle = ( g: Gender ): void => {
		const current: Gender[] = filters.genders;
		const next: Gender[] = current.includes( g )
			? current.filter( ( item: Gender ): boolean => item !== g )
			: [ ...current, g ];
		onchange({ genders: next, page: 1 });
	};

	const handleBrandToggle = ( slug: string ): void => {
		const current: string[] = filters.brandSlugs;
		const next: string[] = current.includes( slug )
			? current.filter( ( item: string ): boolean => item !== slug )
			: [ ...current, slug ];
		onchange({ brandSlugs: next, page: 1 });
	};

	const handleColorFamilyToggle = ( family: ColorFamily ): void => {
		const current: ColorFamily[] = filters.colorFamilies;
		const next: ColorFamily[] = current.includes( family )
			? current.filter( ( item: ColorFamily ): boolean => item !== family )
			: [ ...current, family ];
		onchange({ colorFamilies: next, page: 1 });
	};

	let openAttrSections = $state<Record<string, boolean>>( {} );

	const isAttrSectionOpen = ( defSlug: string ): boolean => {
		return openAttrSections[ defSlug ] ?? false;
	};

	const toggleAttrSection = ( defSlug: string ): void => {
		openAttrSections = {
			...openAttrSections,
			[ defSlug ] : !isAttrSectionOpen( defSlug ),
		};
	};

	const handleAttributeToggle = ( defSlug: string, optionSlug: string ): void => {
		const nextAttributes: Record<string, string[]> = { ...filters.attributes };
		const currentVals: string[] = nextAttributes[ defSlug ] ?? [];
		const nextVals: string[]    = currentVals.includes( optionSlug )
			? currentVals.filter( ( item: string ): boolean => item !== optionSlug )
			: [ ...currentVals, optionSlug ];

		if ( nextVals.length === 0 ) {
			delete nextAttributes[ defSlug ];
		} else {
			nextAttributes[ defSlug ] = nextVals;
		}

		onchange({ attributes: nextAttributes, page: 1 });
	};

	const handleCategoryChange = ( slug: string ): void => {
		onchange({
			categorySlug    : slug || undefined,
			subcategorySlug : undefined,
			page            : 1,
		});
	};

	const handleSubcategoryChange = ( slug: string ): void => {
		onchange({
			subcategorySlug : slug || undefined,
			page            : 1,
		});
	};

	const handleSortChange = ( nextSort: string ): void => {
		onchange({ sort: nextSort, page: 1 });
	};

	let minPriceInput     = $state<string>( '' );
	let maxPriceInput     = $state<string>( '' );
	let priceDebounceTimer: ReturnType<typeof setTimeout> | undefined;

	$effect( () => {
		minPriceInput = filters.priceMin !== undefined && filters.priceMin !== null ? String( filters.priceMin ) : '';
		maxPriceInput = filters.priceMax !== undefined && filters.priceMax !== null ? String( filters.priceMax ) : '';
	});

	onDestroy( (): void => {
		clearTimeout( priceDebounceTimer );
	});

	const applyPriceFilter = (): void => {
		clearTimeout( priceDebounceTimer );
		const minParsed: number = Number( minPriceInput );
		const maxParsed: number = Number( maxPriceInput );
		const minVal: number | undefined = minPriceInput.trim() !== '' && !Number.isNaN( minParsed ) ? minParsed : undefined;
		const maxVal: number | undefined = maxPriceInput.trim() !== '' && !Number.isNaN( maxParsed ) ? maxParsed : undefined;

		if ( minVal === filters.priceMin && maxVal === filters.priceMax ) {
			return;
		}

		onchange({
			priceMin : minVal,
			priceMax : maxVal,
			page     : 1,
		});
	};

	const schedulePriceFilterApply = (): void => {
		clearTimeout( priceDebounceTimer );
		priceDebounceTimer = setTimeout( (): void => {
			applyPriceFilter();
		}, 350 );
	};
</script>

<aside class="glow-surface-panel w-full bg-subtle border rounded-3xl p-5 space-y-6 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto custom-scrollbar">
	<!-- Header -->
	<div class="flex items-center justify-between pb-4 border-b border-border">
		<div class="flex items-center gap-2">
			<SlidersHorizontal class="w-4 h-4 text-rose-500" />
			<h2 class="font-bold text-sm text-gold-500">Filtros</h2>
			{#if ( activeCount > 0 )}
				<Badge variant="rose" size="sm">
					{ activeCount }
				</Badge>
			{/if}
		</div>

		{#if ( activeCount > 0 )}
			<button
				type="button"
				onclick={ onreset }
				class="inline-flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 font-semibold transition-colors cursor-pointer"
			>
				<RotateCcw class="w-3 h-3" />
				<span>Limpiar</span>
			</button>
		{/if}
	</div>

	<!-- 1. Estado de Prenda (Todos / Activos / Inactivos) -->
	<StatusFilter
		value={ filters.status }
		onchange={ handleStatusChange }
	/>

	<!-- 2. Ordenamiento -->
	<SortFilter
		value={ filters.sort }
		options={ sortOptions }
		onchange={ handleSortChange }
	/>

	<!-- 3. Género -->
	<div class="space-y-2">
		<span class="text-xs font-semibold text-secondary uppercase tracking-wider block">
			Género
		</span>
		<div class="flex flex-wrap gap-2">
			{#each [ 'HOMBRE', 'MUJER', 'UNISEX' ] as g ( g )}
				{@const isSelected = filters.genders.includes( g as Gender )}
				<button
					type="button"
					onclick={ () => handleGenderToggle( g as Gender ) }
					class="px-3 py-1.5 rounded-2xl text-xs font-medium border transition-all cursor-pointer { isSelected ? 'bg-rose-500/10 border-rose-500 text-rose-500' : 'bg-elevated border-border text-secondary hover:border-border-hover' }"
				>
					{ g }
				</button>
			{/each}
		</div>
	</div>

	<!-- 4. Categoría y Subcategoría -->
	<div class="space-y-3">
		<Select
			label="Categoría"
			value={ filters.categorySlug ?? '' }
			items={ categorySelectOptions }
			placeholder="Todas las categorías"
			onchange={ handleCategoryChange }
		/>

		{#if ( subcategoriesList.length > 0 )}
			<Select
				label="Subcategoría"
				value={ filters.subcategorySlug ?? '' }
				items={ subcategorySelectOptions }
				placeholder="Todas las subcategorías"
				onchange={ handleSubcategoryChange }
			/>
		{/if}
	</div>

	<!-- 5. Marcas -->
	<div class="space-y-2">
		<div class="flex items-center gap-1.5 text-xs font-semibold text-secondary uppercase tracking-wider">
			<Tag class="w-3.5 h-3.5" />
			<span>Marcas</span>
		</div>

		<div class="max-h-36 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
			{#if ( brandsQuery.isLoading )}
				<p class="text-xs text-secondary italic">Cargando marcas...</p>
			{:else if ( brandsList.length === 0 )}
				<p class="text-xs text-secondary italic">Sin marcas disponibles</p>
			{:else}
				{#each brandsList as brand ( brand.id )}
					{@const isSelected = filters.brandSlugs.includes( brand.slug )}
					<button
						type="button"
						onclick={ () => handleBrandToggle( brand.slug ) }
						class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-left transition-colors cursor-pointer { isSelected ? 'bg-rose-500/10 text-rose-500 font-semibold' : 'text-secondary hover:bg-elevated hover:text-primary' }"
					>
						<span class="truncate">{ brand.name }</span>
						{#if ( isSelected )}
							<Check class="w-3.5 h-3.5 shrink-0" />
						{/if}
					</button>
				{/each}
			{/if}
		</div>
	</div>

	<!-- 6. Familia de Color -->
	<div class="space-y-2.5">
		<div class="flex items-center justify-between text-xs font-semibold text-secondary uppercase tracking-wider">
			<div class="flex items-center gap-1.5">
				<Palette class="w-3.5 h-3.5" />
				<span>Familia de Color</span>
			</div>
			{#if ( filters.colorFamilies.length > 0 )}
				<span class="text-[11px] font-bold text-rose-500">
					{ filters.colorFamilies.length }
				</span>
			{/if}
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#each COLOR_FAMILY_OPTIONS as famOpt ( famOpt.value )}
				{@const isSelected = filters.colorFamilies.includes( famOpt.value )}
				{@const isLightFam = famOpt.value === 'WHITE' || famOpt.value === 'SILVER' || famOpt.value === 'BEIGE' || famOpt.value === 'TRANSPARENT' || famOpt.value === 'YELLOW'}
				<Tooltip text={ famOpt.label }>
					{#snippet children()}
						<button
							type="button"
							onclick={ () => handleColorFamilyToggle( famOpt.value ) }
							aria-label="Color { famOpt.label }"
							class="w-6 h-6 rounded-full border transition-all cursor-pointer flex items-center justify-center { isSelected ? 'ring-2 ring-rose-500 ring-offset-2 ring-offset-subtle border-white scale-110' : ( famOpt.value === 'TRANSPARENT' ? 'border-dashed border-secondary/70 hover:scale-105' : 'border-border hover:scale-105' ) }"
							style={ famOpt.value === 'MULTICOLOR'
								? 'background: conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #ec4899, #ef4444);'
								: `background-color: ${ famOpt.sampleHex };` }
						>
							{#if ( isSelected )}
								<Check class="w-3 h-3 { isLightFam ? 'text-black' : 'text-white' }" />
							{/if}
						</button>
					{/snippet}
				</Tooltip>
			{/each}
		</div>
	</div>

	<!-- 7. Especificaciones / Atributos -->
	{#if ( attributesQuery.isLoading || attributeDefinitions.length > 0 )}
		<div class="space-y-2.5">
			<div class="flex items-center justify-between text-xs font-semibold text-secondary uppercase tracking-wider">
				<div class="flex items-center gap-1.5">
					<Sliders class="w-3.5 h-3.5" />
					<span>Especificaciones</span>
				</div>
				{#if ( activeAttributesCount > 0 )}
					<span class="text-[11px] font-bold text-rose-500">
						{ activeAttributesCount }
					</span>
				{/if}
			</div>

			{#if ( attributesQuery.isLoading )}
				<p class="text-xs text-secondary italic">Cargando especificaciones...</p>
			{:else}
				<div class="space-y-2">
					{#each attributeDefinitions as def ( def.id )}
						{@const activeOpts    = ( def.options || [] ).filter( ( o: AttributeOption ): boolean => o.isActive )}
						{@const selectedSlugs = filters.attributes[ def.slug ] ?? []}
						{@const isOpen        = isAttrSectionOpen( def.slug )}
						<div class="rounded-2xl bg-elevated/60 border border-border overflow-hidden">
							<button
								type="button"
								onclick={ () => toggleAttrSection( def.slug ) }
								class="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-primary hover:bg-elevated transition-colors cursor-pointer"
							>
								<span class="truncate">{ def.name }</span>
								<div class="flex items-center gap-1.5 shrink-0">
									{#if ( selectedSlugs.length > 0 )}
										<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500">
											{ selectedSlugs.length }
										</span>
									{/if}
									<ChevronDown class="w-3.5 h-3.5 text-secondary transition-transform duration-200 { isOpen ? 'rotate-180' : '' }" />
								</div>
							</button>

							{#if ( isOpen )}
								<div class="px-3 pb-3 pt-1 flex flex-wrap gap-1.5 border-t border-border/50">
									{#each activeOpts as opt ( opt.id )}
										{@const isChosen = selectedSlugs.includes( opt.filterSlug )}
										<button
											type="button"
											onclick={ () => handleAttributeToggle( def.slug, opt.filterSlug ) }
											class="glow-interactive inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-medium border cursor-pointer { isChosen ? 'glow-pill-active text-white' : 'glow-pill-soft-hover bg-subtle text-secondary border-border hover:text-primary' }"
										>
											<span aria-hidden="true" class="glow-shimmer"></span>
											{#if ( isChosen )}
												<Check class="relative z-10 w-2.5 h-2.5" />
											{/if}
											<span class="relative z-10">{ opt.displayValue }</span>
										</button>
									{/each}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}

	<!-- 8. Rango de Precio -->
	<div class="space-y-2">
		<div class="flex items-center gap-1.5 text-xs font-semibold text-secondary uppercase tracking-wider">
			<DollarSign class="w-3.5 h-3.5" />
			<span>Rango de Precio ($)</span>
		</div>

		<div class="grid grid-cols-2 gap-2">
			<InputNumber
				id="filter-price-min"
				size="sm"
				min={ 0 }
				step={ 1000 }
				placeholder="Mín"
				bind:value={ minPriceInput }
				onValueChange={ schedulePriceFilterApply }
				onblur={ applyPriceFilter }
				onkeydown={ ( e: KeyboardEvent ): void => { if ( e.key === 'Enter' ) applyPriceFilter(); } }
			/>
			<InputNumber
				id="filter-price-max"
				size="sm"
				min={ 0 }
				step={ 1000 }
				placeholder="Máx"
				bind:value={ maxPriceInput }
				onValueChange={ schedulePriceFilterApply }
				onblur={ applyPriceFilter }
				onkeydown={ ( e: KeyboardEvent ): void => { if ( e.key === 'Enter' ) applyPriceFilter(); } }
			/>
		</div>
	</div>

	<!-- 9. Opciones Rápidas (Ofertas / Stock) -->
	<div class="space-y-3 pt-3 border-t border-border">
		<div class="flex items-center justify-between gap-3">
			<div class="flex items-center gap-1.5 text-xs font-medium text-primary">
				<Sparkles class="w-3.5 h-3.5 text-rose-500 shrink-0" />
				<span>Solo prendas en oferta</span>
			</div>
			<Switch
				checked={ filters.onlyOnSale }
				onchange={ ( next: boolean ): void => onchange({ onlyOnSale: next, page: 1 }) }
			/>
		</div>

		<div class="flex items-center justify-between gap-3">
			<span class="text-xs font-medium text-primary">
				Solo con stock disponible
			</span>
			<Switch
				checked={ filters.onlyInStock }
				onchange={ ( next: boolean ): void => onchange({ onlyInStock: next, page: 1 }) }
			/>
		</div>
	</div>
</aside>
