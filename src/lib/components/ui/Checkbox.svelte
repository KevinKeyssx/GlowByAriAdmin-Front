<script lang="ts">
	import { Check } from '@lucide/svelte';

	interface Props {
		checked?  : boolean;
		disabled? : boolean;
		label?    : string;
		count?    : number;
		onchange? : ( checked: boolean ) => void;
		class?    : string;
	}

	let {
		checked   = $bindable( false ),
		disabled  = false,
		label,
		count,
		onchange,
		class     : className = '',
	}: Props = $props();

	const toggle = (): void => {
		if ( disabled ) return;
		checked = !checked;
		onchange?.( checked );
	};
</script>

<label class="inline-flex items-center gap-2.5 cursor-pointer select-none group { disabled ? 'opacity-50 cursor-not-allowed' : '' } { className }">
	<button
		type="button"
		role="checkbox"
		aria-checked={ checked }
		{ disabled }
		onclick={ toggle }
		class="glow-interactive w-5 h-5 rounded-lg border flex items-center justify-center { checked ? 'glow-pill-active text-white' : 'bg-subtle border-border group-hover:border-rose-400/60 group-hover:shadow-[0_0_10px_rgba(244,114,182,0.2)]' }"
	>
		{#if ( checked )}
			<Check class="w-3.5 h-3.5 stroke-3 drop-shadow-[0_1px_3px_rgba(0,0,0,0.25)]" />
		{/if}
	</button>

	{#if ( label )}
		<span class="text-sm text-secondary group-hover:text-primary transition-colors flex items-center gap-1.5">
			{ label }
			{#if ( count !== undefined )}
				<span class="text-xs text-muted-text">({ count })</span>
			{/if}
		</span>
	{/if}
</label>
