<script lang="ts">
	import { Combobox } from 'bits-ui';
	import { ChevronDown, Check, Search } from '@lucide/svelte';
	import type { Component } from 'svelte';

	export interface ComboboxOption {
		value     : string;
		label     : string;
		disabled? : boolean;
		icon?     : Component;
	}

	interface Props {
		value?        : string;
		items         : ComboboxOption[];
		placeholder?  : string;
		emptyMessage? : string;
		label?        : string;
		labelClass?   : string;
		disabled?     : boolean;
		class?        : string;
		inputClass?   : string;
		contentClass? : string;
		id?           : string;
		name?         : string;
		onchange?     : ( value: string ) => void;
	}

	let {
		value        = $bindable( '' ),
		items        = [],
		placeholder  = 'Buscar o seleccionar...',
		emptyMessage = 'No se encontraron resultados',
		label,
		labelClass   = '',
		disabled     = false,
		class        : className = '',
		inputClass   = '',
		contentClass = '',
		id,
		name,
		onchange,
	}: Props = $props();

	let open        = $state<boolean>( false );
	let searchValue = $state<string>( '' );
	let inputText   = $state<string>( '' );

	const selectedOption = $derived.by<ComboboxOption | undefined>( (): ComboboxOption | undefined => {
		return items.find( ( i: ComboboxOption ): boolean => i.value === value );
	});

	$effect( () => {
		const nextLabel: string = selectedOption?.label ?? '';
		if ( !open ) {
			inputText   = nextLabel;
			searchValue = '';
		}
	});

	const filteredItems = $derived.by<ComboboxOption[]>( (): ComboboxOption[] => {
		const q: string = searchValue.trim().toLowerCase();
		if ( !q ) {
			return items;
		}
		return items.filter( ( item: ComboboxOption ): boolean =>
			item.label.toLowerCase().includes( q )
		);
	});

	const handleValueChange = ( nextValue: string ): void => {
		value = nextValue;
		const matched: ComboboxOption | undefined = items.find(
			( i: ComboboxOption ): boolean => i.value === nextValue
		);
		inputText   = matched?.label ?? '';
		searchValue = '';
		open        = false;
		onchange?.( nextValue );
	};

	const handleOpenChange = ( nextOpen: boolean ): void => {
		open = nextOpen;
		if ( !nextOpen ) {
			inputText   = selectedOption?.label ?? '';
			searchValue = '';
		}
	};

	const handleInput = ( e: Event & { currentTarget: EventTarget & HTMLInputElement } ): void => {
		const val: string = e.currentTarget.value;
		inputText   = val;
		searchValue = val;
		if ( !open && !disabled ) {
			open = true;
		}
	};

	const handleInputFocus = ( e: FocusEvent & { currentTarget: EventTarget & HTMLInputElement } ): void => {
		if ( disabled ) {
			return;
		}
		e.currentTarget.select();
		if ( !open ) {
			open = true;
		}
	};

	const handleInputClick = ( e: MouseEvent & { currentTarget: EventTarget & HTMLInputElement } ): void => {
		if ( disabled ) {
			return;
		}
		if ( !open ) {
			open = true;
			e.currentTarget.select();
		}
	};
</script>

<div class="w-full flex flex-col gap-1.5 { className }">
	{#if ( label )}
		<label
			for={ id }
			class="block text-xs font-semibold text-secondary leading-4 { labelClass }"
		>
			{ label }
		</label>
	{/if}

	<Combobox.Root
		type="single"
		value={ value }
		inputValue={ inputText }
		bind:open={ open }
		onValueChange={ handleValueChange }
		onOpenChange={ handleOpenChange }
		disabled={ disabled }
		name={ name }
		items={ items }
		allowDeselect={ false }
	>
		<div class="relative flex items-center w-full">
			<Search class="w-3.5 h-3.5 text-muted-text absolute left-3.5 pointer-events-none shrink-0" />

			<Combobox.Input
				{ id }
				{ placeholder }
				{ disabled }
				oninput={ handleInput }
				onfocus={ handleInputFocus }
				onclick={ handleInputClick }
				class="glow-field w-full h-10.5 pl-9.5 pr-10 py-2.5 text-sm leading-5 rounded-2xl bg-elevated border border-border text-primary placeholder:text-muted-text disabled:opacity-50 disabled:cursor-not-allowed { inputClass }"
			/>

			<Combobox.Trigger
				{ disabled }
				class="group absolute right-0 top-0 bottom-0 px-3.5 flex items-center justify-center text-secondary hover:text-rose-500 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
				aria-label="Abrir opciones"
			>
				<ChevronDown class="w-4 h-4 transition-transform duration-200 { open ? 'rotate-180 text-rose-500' : '' }" />
			</Combobox.Trigger>
		</div>

		<Combobox.Portal>
			<Combobox.Content
				class="glow-surface-panel z-50 w-(--bits-combobox-anchor-width) min-w-40 max-h-64 overflow-hidden bg-elevated/95 backdrop-blur-md border rounded-2xl p-1 animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 { contentClass }"
				sideOffset={ 6 }
			>
				<Combobox.Viewport class="p-1 max-h-60 overflow-y-auto space-y-0.5">
					{#if ( filteredItems.length === 0 )}
						<div class="px-3 py-4 text-center text-xs text-muted-text">
							{ emptyMessage }
						</div>
					{:else}
						{#each filteredItems as item ( item.value )}
							<Combobox.Item
								value={ item.value }
								label={ item.label }
								disabled={ item.disabled }
								class="glow-interactive relative flex items-center justify-between w-full px-3 py-2 text-xs font-medium rounded-xl border border-transparent text-primary cursor-pointer select-none outline-none hover:bg-rose-500/12 hover:text-rose-500 data-highlighted:bg-rose-500/12 data-highlighted:text-rose-500 data-selected:bg-linear-to-r data-selected:from-rose-500/18 data-selected:to-gold-500/12 data-selected:border-rose-400/30 data-selected:text-rose-500 dark:data-selected:text-rose-400 data-selected:font-semibold data-disabled:opacity-40 data-disabled:pointer-events-none"
							>
								{#snippet children({ selected })}
									<div class="flex items-center gap-2 truncate">
										{#if ( item.icon )}
											{@const ItemIcon = item.icon}
											<ItemIcon class="w-3.5 h-3.5 text-rose-500 shrink-0" />
										{/if}
										<span class="truncate">{ item.label }</span>
									</div>
									{#if ( selected )}
										<Check class="w-3.5 h-3.5 text-rose-500 drop-shadow-[0_0_6px_rgba(244,114,182,0.65)] shrink-0 ml-2" />
									{/if}
								{/snippet}
							</Combobox.Item>
						{/each}
					{/if}
				</Combobox.Viewport>
			</Combobox.Content>
		</Combobox.Portal>
	</Combobox.Root>
</div>
