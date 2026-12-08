<script lang="ts">
	export type StatusFilterValue = 'ALL' | 'ACTIVE' | 'INACTIVE';

	export interface StatusFilterOption {
		value : StatusFilterValue;
		label : string;
	}

	interface Props {
		value?   : StatusFilterValue;
		label?   : string;
		options? : StatusFilterOption[];
		onchange : ( value: StatusFilterValue ) => void;
	}

	let {
		value = 'ALL',
		label = 'Estado',
		options = [
			{ value: 'ALL', label: 'Todos' },
			{ value: 'ACTIVE', label: 'Activos' },
			{ value: 'INACTIVE', label: 'Inactivos' },
		],
		onchange,
	}: Props = $props();

	const handleStatusChange = ( nextStatus: StatusFilterValue ): void => {
		onchange( nextStatus );
	};
</script>

<div class="space-y-2">
	{#if ( label )}
		<span class="text-xs font-semibold text-secondary uppercase tracking-wider block">
			{ label }
		</span>
	{/if}
	<div class="grid grid-cols-3 gap-1.5 bg-elevated p-1.5 rounded-2xl border border-border">
		{#each options as opt ( opt.value )}
			{@const isActive = value === opt.value}
			<button
				type="button"
				onclick={ () => handleStatusChange( opt.value ) }
				class="glow-interactive group inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs rounded-xl cursor-pointer whitespace-nowrap select-none border { isActive ? 'glow-pill-active text-white font-bold' : 'glow-pill-soft-hover border-transparent text-secondary hover:text-primary font-medium' }"
			>
				<span
					aria-hidden="true"
					class="glow-shimmer"
				></span>
				<span class="relative z-10">{ opt.label }</span>
				{#if ( isActive )}
					<span
						aria-hidden="true"
						class="glow-dot-active relative z-10 w-1.5 h-1.5 rounded-full bg-amber-200 shrink-0"
					></span>
				{/if}
			</button>
		{/each}
	</div>
</div>
