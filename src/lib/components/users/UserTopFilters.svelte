<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		Search,
		RotateCcw,
		SlidersHorizontal,
	} from '@lucide/svelte';

	import Select, {
        type SelectOption
    }                               from '$lib/components/ui/Select.svelte';
    import type { UserFilterState } from '$lib/types/user';
	import Input                    from '$lib/components/ui/Input.svelte';
	import Tooltip                  from '$lib/components/ui/Tooltip.svelte';


    interface Props {
		filters    : UserFilterState;
		totalCount : number;
		onchange   : ( updated: Partial<UserFilterState> ) => void;
		onreset    : () => void;
	}


    let {
		filters,
		totalCount,
		onchange,
		onreset,
	}: Props = $props();


    const roleOptions: SelectOption[] = [
		{ value: 'ALL', label: 'Todos los Roles' },
		{ value: 'SUPER_ADMIN', label: '👑 Super Admin' },
		{ value: 'ADMIN', label: '🛡️ Administrador' },
		{ value: 'CUSTOMER', label: '👤 Cliente' },
	];


    const statusOptions: SelectOption[] = [
		{ value: 'ALL', label: 'Todos los Estados' },
		{ value: 'ACTIVE', label: 'Activos' },
		{ value: 'INACTIVE', label: 'Inactivos' },
	];


    const sortOptions: SelectOption[] = [
		{ value: 'recientes', label: 'Más recientes' },
		{ value: 'nombre-asc', label: 'Nombre (A - Z)' },
		{ value: 'nombre-desc', label: 'Nombre (Z - A)' },
	];


    const activeCount = $derived.by<number>( (): number => {
		let count: number = 0;

        if ( filters.query.trim().length > 0 ) count++;

        if ( filters.status !== 'ALL' ) count++;

        if ( filters.role !== 'ALL' ) count++;

        if ( filters.sort !== 'recientes' ) count++;

        return count;
	});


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


    const handleRoleChange = ( val: string ): void => {
		onchange({ role: val as UserFilterState['role'] });
	};


    const handleStatusChange = ( val: string ): void => {
		onchange({ status: val as UserFilterState['status'] });
	};


    const handleSortChange = ( val: string ): void => {
		onchange({ sort: val as UserFilterState['sort'] });
	};
</script>

{#snippet searchIcon()}
	<Search class="w-4 h-4 text-muted-text" />
{/snippet}

<div class="glow-surface-panel bg-subtle border rounded-3xl p-4 sm:p-5 space-y-4">
	<!-- Top horizontal filter bar -->
	<div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
		<!-- Search Field (Expanded) -->
		<div class="flex-1 min-w-60 max-w-lg">
			<Input
				type        = "text"
				placeholder = "Buscar usuario por nombre o correo..."
				value       = { searchValue }
				oninput     = { handleSearchInput }
				icon        = { searchIcon }
				class       = "text-xs"
			/>
		</div>

		<!-- Dropdown Filters Group -->
		<div class="flex flex-wrap items-center gap-3">
			<!-- Role Selector -->
			<div class="min-w-37.5">
				<Select
					items       = { roleOptions }
					value       = { filters.role }
					placeholder = "Todos los Roles"
					onchange    = { handleRoleChange }
				/>
			</div>

			<!-- Status Selector -->
			<div class="min-w-35">
				<Select
					items       = { statusOptions }
					value       = { filters.status }
					placeholder = "Todos los Estados"
					onchange    = { handleStatusChange }
				/>
			</div>

			<!-- Sort Selector -->
			<div class="min-w-37.5">
				<Select
					items       = { sortOptions }
					value       = { filters.sort }
					placeholder = "Ordenar por..."
					onchange    = { handleSortChange }
				/>
			</div>

			<!-- Reset button if filters applied -->
			{#if ( activeCount > 0 )}
				<Tooltip text="Restablecer filtros">
					<button
						type    = "button"
						onclick = { onreset }
						class   = "flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 font-medium transition-all cursor-pointer"
					>
						<RotateCcw class="w-3.5 h-3.5" />
						<span>Limpiar</span>
					</button>
				</Tooltip>
			{/if}
		</div>
	</div>

	<!-- Results Counter & Status Summary -->
	<div class="flex items-center justify-between pt-3 border-t border-border/60 text-xs text-secondary">
		<div class="flex items-center gap-2">
			<span>Mostrando <strong class="text-gold-500 font-bold">{ totalCount }</strong> { totalCount === 1 ? 'usuario registrado' : 'usuarios registrados' }</span>
		</div>

		{#if ( activeCount > 0 )}
			<div class="flex items-center gap-1.5 text-[11px] text-muted-text">
				<SlidersHorizontal class="w-3 h-3 text-rose-500" />

                <span>{ activeCount } { activeCount === 1 ? 'filtro activo' : 'filtros activos' }</span>
			</div>
		{/if}
	</div>
</div>
