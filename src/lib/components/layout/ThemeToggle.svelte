<script lang="ts">
	import { Sun, Moon } from '@lucide/svelte';
	import { themeStore } from '$lib/stores/theme.svelte';

	interface Props {
		class? : string;
	}

	let {
		class : className = '',
	}: Props = $props();
</script>

<button
	type="button"
	onclick={ () => themeStore.toggle() }
	aria-label="Cambiar tema de color"
	class="glow-interactive glow-pill-soft-hover group relative w-9 h-9 rounded-2xl bg-subtle border border-border flex items-center justify-center text-secondary hover:text-rose-500 cursor-pointer { className }"
>
	<span
		aria-hidden="true"
		class="glow-shimmer"
	></span>
	<span class="glow-icon-box relative z-10 inline-flex items-center justify-center">
		{#if ( themeStore.isDark )}
			<Sun class="w-4 h-4 text-gold-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.7)]" />
		{:else}
			<Moon class="w-4 h-4 text-rose-500 drop-shadow-[0_0_6px_rgba(236,72,153,0.5)]" />
		{/if}
	</span>
</button>
