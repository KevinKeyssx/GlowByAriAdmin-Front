<script lang="ts">
	import { Select } from 'bits-ui';
	import { ChevronDown, Check } from '@lucide/svelte';
	import type { Component } from 'svelte';

	export interface SelectOption {
		value     : string;
		label     : string;
		disabled? : boolean;
		icon?     : Component;
	}

	interface Props {
		value?        : string;
		items         : SelectOption[];
		placeholder?  : string;
		label?        : string;
		labelClass?   : string;
		disabled?     : boolean;
		class?        : string;
		triggerClass? : string;
		contentClass? : string;
		id?           : string;
		name?         : string;
		onchange?     : ( value: string ) => void;
	}

	let {
		value        = $bindable( '' ),
		items        = [],
		placeholder  = 'Seleccionar...',
		label,
		labelClass   = '',
		disabled     = false,
		class        : className = '',
		triggerClass = '',
		contentClass = '',
		id,
		name,
		onchange,
	}: Props = $props();

	const selectedOption = $derived.by<SelectOption | undefined>( (): SelectOption | undefined => {
		return items.find( ( i: SelectOption ): boolean => i.value === value );
	});

	const handleValueChange = ( nextValue: string ): void => {
		value = nextValue;
		if ( onchange ) {
			onchange( nextValue );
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

	<Select.Root
		type="single"
		value={ value }
		onValueChange={ handleValueChange }
		disabled={ disabled }
		name={ name }
		items={ items }
		allowDeselect={ false }
	>
		<Select.Trigger
			id={ id }
			class="glow-field group flex items-center justify-between w-full h-10.5 px-4 py-2.5 text-sm leading-5 rounded-2xl bg-elevated border border-border text-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed { triggerClass }"
		>
			<div class="flex items-center gap-2 truncate">
				{#if ( selectedOption?.icon )}
					{@const Icon = selectedOption.icon}
					<Icon class="w-3.5 h-3.5 text-rose-500 shrink-0" />
				{/if}
				<Select.Value class="truncate text-sm leading-5 font-normal">
					{#snippet children()}
						<span class={ selectedOption ? 'text-primary' : 'text-muted-text' }>
							{ selectedOption?.label ?? placeholder }
						</span>
					{/snippet}
				</Select.Value>
			</div>
			<ChevronDown class="w-4 h-4 text-secondary transition-transform duration-200 group-data-[state=open]:rotate-180 group-data-[state=open]:text-rose-500 shrink-0 ml-2" />
		</Select.Trigger>

		<Select.Portal>
			<Select.Content
				class="glow-surface-panel z-50 w-(--bits-select-anchor-width) min-w-35 max-h-60 overflow-hidden bg-elevated/95 backdrop-blur-md border rounded-2xl p-1 animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 { contentClass }"
				sideOffset={ 6 }
			>
				<Select.Viewport class="p-1 max-h-56 overflow-y-auto space-y-0.5">
					{#each items as item ( item.value )}
						<Select.Item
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
						</Select.Item>
					{/each}
				</Select.Viewport>
			</Select.Content>
		</Select.Portal>
	</Select.Root>
</div>
