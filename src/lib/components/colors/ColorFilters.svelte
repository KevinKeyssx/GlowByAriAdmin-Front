<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		Search,
		RotateCcw,
		SlidersHorizontal,
	} from '@lucide/svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import Select, { type SelectOption } from '$lib/components/ui/Select.svelte';
	import Combobox, { type ComboboxOption } from '$lib/components/ui/Combobox.svelte';
	import StatusFilter, { type StatusFilterValue } from '$lib/components/ui/StatusFilter.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';
	import {
		COLOR_FAMILY_OPTIONS,
		type ColorFamily,
		type ColorFilterState,
	} from '$lib/types/color';

	interface Props {
		filters     : ColorFilterState;
		totalCount? : number;
		onchange    : ( updated: Partial<ColorFilterState> ) => void;
		onreset     : () => void;
	}

	let {
		filters,
		totalCount,
		onchange,
		onreset,
	}: Props = $props();

	const familyOptions: ComboboxOption[] = [
		{ value: 'ALL', label: 'Todas las familias' },
		...COLOR_FAMILY_OPTIONS.map( ( f ): ComboboxOption => ({
			value : f.value,
			label : f.label,
		}) ),
	];

	const sortOptions: SelectOption[] = [
		{ value: 'nombre-asc',     label: 'Nombre (A - Z)' },
		{ value: 'nombre-desc',    label: 'Nombre (Z - A)' },
		{ value: 'variantes-desc', label: 'Mayor uso en variantes' },
	];

	const activeCount = $derived.by<number>( (): number => {
		let count: number = 0;
		if ( filters.query && filters.query.trim().length > 0 ) count++;
		if ( filters.status !== 'ALL' ) count++;
		if ( filters.colorFamily !== 'ALL' ) count++;
		if ( filters.sort && filters.sort !== 'nombre-asc' ) count++;
		return count;
	});

	let searchValue   = $state<string>( '' );
	let searchTimeout : ReturnType<typeof setTimeout> | undefined;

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

	const handleStatusChange = ( nextStatus: StatusFilterValue ): void => {
		onchange({ status: nextStatus });
	};

	const handleFamilyChange = ( nextFamily: string ): void => {
		onchange({ colorFamily: ( nextFamily || 'ALL' ) as ColorFamily | 'ALL' });
	};

	const handleSortChange = ( nextSort: string ): void => {
		onchange({ sort: nextSort as ColorFilterState['sort'] });
	};
</script>

{#snippet searchIcon()}
	<Search class="w-4 h-4 text-muted-text" />
{/snippet}

<div class="glow-surface-panel bg-subtle border rounded-3xl p-4 sm:p-5 space-y-4">
	<div class="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-4">
		<div class="flex-1 min-w-55 xl:max-w-md">
			<Input
				type="text"
				placeholder="Buscar color por nombre o código hex..."
				value={ searchValue }
				oninput={ handleSearchInput }
				icon={ searchIcon }
			/>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<div>
				<StatusFilter
					label=""
					value={ filters.status }
					onchange={ handleStatusChange }
				/>
			</div>

			<div class="min-w-47.5">
				<Combobox
					items={ familyOptions }
					value={ filters.colorFamily }
					placeholder="Familia de color..."
					onchange={ handleFamilyChange }
				/>
			</div>

			<div class="min-w-47.5">
				<Select
					items={ sortOptions }
					value={ filters.sort }
					placeholder="Ordenar por..."
					onchange={ handleSortChange }
				/>
			</div>

			{#if ( activeCount > 0 )}
				<Tooltip text="Restablecer filtros">
					{#snippet children()}
						<button
							type="button"
							onclick={ onreset }
							class="flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 font-semibold transition-all cursor-pointer"
						>
							<RotateCcw class="w-3.5 h-3.5" />
							<span>Limpiar</span>
						</button>
					{/snippet}
				</Tooltip>
			{/if}
		</div>
	</div>

	{#if ( totalCount !== undefined || activeCount > 0 )}
		<div class="flex items-center justify-between pt-3 border-t border-border/60 text-xs text-secondary">
			<div>
				{#if ( totalCount !== undefined )}
					<span>Mostrando <strong class="text-gold-500 font-bold">{ totalCount }</strong> { totalCount === 1 ? 'color' : 'colores' }</span>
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
