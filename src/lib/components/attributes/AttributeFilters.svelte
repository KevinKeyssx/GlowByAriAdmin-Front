<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		SlidersHorizontal,
		RotateCcw,
		Search,
	} from '@lucide/svelte';
	import type { FilterAttributeDefinitionsParams } from '$lib/types/attribute';
	import Input from '$lib/components/ui/Input.svelte';
	import Select, { type SelectOption } from '$lib/components/ui/Select.svelte';
	import StatusFilter, { type StatusFilterValue } from '$lib/components/ui/StatusFilter.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';

	interface Props {
		filters     : FilterAttributeDefinitionsParams;
		totalCount? : number;
		onchange    : ( updated: Partial<FilterAttributeDefinitionsParams> ) => void;
		onreset     : () => void;
	}

	let {
		filters,
		totalCount,
		onchange,
		onreset,
	}: Props = $props();

	const filterableOptions: SelectOption[] = [
		{ value: 'ALL', label: 'Todos los atributos' },
		{ value: 'TRUE', label: 'Solo filtrables' },
		{ value: 'FALSE', label: 'No filtrables' },
	];

	const sortOptions: SelectOption[] = [
		{ value: 'nombre-asc', label: 'Nombre (A - Z)' },
		{ value: 'nombre-desc', label: 'Nombre (Z - A)' },
		{ value: 'recientes', label: 'Más recientes' },
		{ value: 'opciones-desc', label: 'Más opciones' },
	];

	const activeCount = $derived.by<number>( (): number => {
		let count: number = 0;
		if ( filters.query && filters.query.trim().length > 0 ) count++;
		if ( filters.status && filters.status !== 'ALL' ) count++;
		if ( filters.isFilterable && filters.isFilterable !== 'ALL' ) count++;
		if ( filters.sort && filters.sort !== 'nombre-asc' ) count++;
		return count;
	});

	const handleStatusChange = ( nextStatus: StatusFilterValue ): void => {
		onchange({ status: nextStatus });
	};

	const handleFilterableChange = ( val: string ): void => {
		onchange({ isFilterable: ( val as 'ALL' | 'TRUE' | 'FALSE' ) || 'ALL' });
	};

	const handleSortChange = ( nextSort: string ): void => {
		onchange({ sort: nextSort });
	};

	let searchValue = $state<string>( '' );
	let searchTimeout: ReturnType<typeof setTimeout> | undefined;

	onDestroy( (): void => {
		clearTimeout( searchTimeout );
	});

	$effect( () => {
		searchValue = filters.query ?? '';
	});

	const handleSearchInput = ( e: Event ): void => {
		const target = e.target as HTMLInputElement;
		searchValue = target.value;
		clearTimeout( searchTimeout );
		searchTimeout = setTimeout( (): void => {
			onchange({ query: searchValue });
		}, 300 );
	};
</script>

{#snippet searchIcon()}
	<Search class="w-4 h-4 text-muted-text" />
{/snippet}

<div class="glow-surface-panel bg-subtle border rounded-3xl p-4 sm:p-5 space-y-4">
	<!-- Top horizontal filter bar -->
	<div class="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
		<!-- Search Field -->
		<div class="flex-1 min-w-55 xl:max-w-md">
			<Input
				id="search-attr"
				placeholder="Buscar por nombre, slug u opción..."
				value={ searchValue }
				oninput={ handleSearchInput }
				icon={ searchIcon }
				class="text-xs"
			/>
		</div>

		<!-- Horizontal Filters Group -->
		<div class="flex flex-wrap items-center gap-3">
			<!-- Status Segmented Control -->
			<div>
				<StatusFilter
					label=""
					value={ filters.status || 'ALL' }
					onchange={ handleStatusChange }
				/>
			</div>

			<!-- Filterable Selector -->
			<div class="min-w-45">
				<Select
					value={ filters.isFilterable || 'ALL' }
					items={ filterableOptions }
					placeholder="Filtrabilidad..."
					onchange={ handleFilterableChange }
				/>
			</div>

			<!-- Sort Selector -->
			<div class="min-w-42.5">
				<Select
					value={ filters.sort || 'nombre-asc' }
					items={ sortOptions }
					placeholder="Ordenar por..."
					onchange={ handleSortChange }
				/>
			</div>

			<!-- Reset button -->
			{#if ( activeCount > 0 )}
				<Tooltip text="Restablecer filtros">
					<button
						type="button"
						onclick={ onreset }
						class="flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 font-semibold transition-all cursor-pointer"
					>
						<RotateCcw class="w-3.5 h-3.5" />
						<span>Limpiar</span>
					</button>
				</Tooltip>
			{/if}
		</div>
	</div>

	<!-- Footer Summary -->
	{#if ( totalCount !== undefined || activeCount > 0 )}
		<div class="flex items-center justify-between pt-3 border-t border-border/60 text-xs text-secondary">
			<div>
				{#if ( totalCount !== undefined )}
					<span>Mostrando <strong class="text-gold-500 font-bold">{ totalCount }</strong> { totalCount === 1 ? 'atributo' : 'atributos' }</span>
				{/if}
			</div>

			{#if ( activeCount > 0 )}
				<div class="flex items-center gap-1.5 text-[11px] text-muted-text">
					<SlidersHorizontal class="w-3 h-3 text-rose-500" />
					<span><strong class="text-gold-500 font-bold">{ activeCount }</strong> { activeCount === 1 ? 'filtro activo' : 'filtros activos' }</span>
				</div>
			{/if}
		</div>
	{/if}
</div>
