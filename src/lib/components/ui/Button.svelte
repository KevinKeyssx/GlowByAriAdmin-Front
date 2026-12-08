<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		variant?  : 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold' | 'danger';
		size?     : 'sm' | 'md' | 'lg';
		children? : Snippet;
	}

	let {
		variant   = 'primary',
		size      = 'md',
		class     : className = '',
		children,
		...rest
	}: Props = $props();

	const baseStyles = 'glow-interactive group inline-flex items-center justify-center font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none rounded-full border';

	const sizeStyles: Record<'sm' | 'md' | 'lg', string> = {
		sm : 'px-3.5 py-1.5 text-xs gap-1.5',
		md : 'px-5 py-2.5 text-sm gap-2',
		lg : 'px-7 py-3.5 text-base gap-2.5',
	};

	const variantStyles: Record<'primary' | 'secondary' | 'outline' | 'ghost' | 'gold' | 'danger', string> = {
		primary   : 'glow-pill-active text-white hover:brightness-105',
		secondary : 'glow-pill-soft-hover bg-subtle text-primary border-border',
		outline   : 'glow-pill-soft-hover border-2 border-rose-400/70 text-rose-500 dark:text-rose-400',
		ghost     : 'glow-pill-soft-hover border-transparent text-secondary hover:text-primary',
		gold      : 'glow-gold-pill-active text-white hover:brightness-105',
		danger    : 'bg-linear-to-r from-rose-600 via-red-500 to-rose-500 border-rose-300/40 text-white shadow-[0_6px_18px_-2px_rgba(225,29,72,0.42)] hover:shadow-[0_8px_24px_-2px_rgba(225,29,72,0.55)]',
	};
</script>

<button
	class="{ baseStyles } { sizeStyles[ size ] } { variantStyles[ variant ] } { className }"
	{ ...rest }
>
	<span
		aria-hidden="true"
		class="glow-shimmer"
	></span>

	{#if ( children )}
		<span class="relative z-10 inline-flex items-center justify-center gap-[inherit]">
			{@render children()}
		</span>
	{/if}
</button>
