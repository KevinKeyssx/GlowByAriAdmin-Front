<script lang="ts">
	interface Props {
		checked?  : boolean;
		disabled? : boolean;
		label?    : string;
		onchange? : ( checked: boolean ) => void;
		class?    : string;
	}

	let {
		checked   = $bindable( false ),
		disabled  = false,
		label,
		onchange,
		class     : className = '',
	}: Props = $props();

	const toggle = (): void => {
		if ( disabled ) return;
		checked = !checked;
		onchange?.( checked );
	};
</script>

<label class="inline-flex items-center gap-3 cursor-pointer select-none { disabled ? 'opacity-50 cursor-not-allowed' : '' } { className }">
	<button
		type="button"
		role="switch"
		aria-label={ label ?? 'Interruptor' }
		aria-checked={ checked }
		{ disabled }
		onclick={ toggle }
		class="glow-interactive relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-rose-400/50 focus:ring-offset-1 { checked ? 'glow-pill-active' : 'bg-elevated border-border hover:border-rose-400/40' }"
	>
		<span
			class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] { checked ? 'translate-x-5' : 'translate-x-0' }"
		></span>
	</button>

	{#if ( label )}
		<span class="text-sm font-medium text-secondary">
			{ label }
		</span>
	{/if}
</label>
