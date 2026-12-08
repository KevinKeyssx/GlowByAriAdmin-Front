<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLSpanElement> {
		variant?  : 'rose' | 'gold' | 'outline' | 'neutral' | 'success' | 'danger';
		size?     : 'sm' | 'md';
		glow?     : boolean;
		children? : Snippet;
	}

	let {
		variant   = 'rose',
		size      = 'sm',
		glow      = false,
		class     : className = '',
		children,
		...rest
	}: Props = $props();

	const sizeStyles: Record<'sm' | 'md', string> = {
		sm : 'px-2.5 py-0.5 text-xs',
		md : 'px-3 py-1 text-xs font-semibold',
	};

	const variantStyles: Record<'rose' | 'gold' | 'outline' | 'neutral' | 'success' | 'danger', string> = {
		rose    : 'bg-linear-to-r from-rose-500/15 to-pink-400/15 text-rose-500 dark:text-rose-400 border border-rose-400/35 shadow-[0_0_12px_rgba(244,114,182,0.16)]',
		gold    : 'bg-linear-to-r from-gold-500/15 to-amber-400/15 text-gold-600 dark:text-gold-400 border border-gold-400/40 shadow-[0_0_12px_rgba(212,175,55,0.16)]',
		outline : 'border border-border/90 text-secondary bg-subtle/50',
		neutral : 'bg-elevated/90 text-secondary border border-border/80',
		success : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/35 shadow-[0_0_10px_rgba(16,185,129,0.14)]',
		danger  : 'bg-rose-600/15 text-rose-600 dark:text-rose-400 border border-rose-600/35 shadow-[0_0_10px_rgba(225,29,72,0.14)]',
	};
</script>

<span
	class="inline-flex items-center justify-center font-medium rounded-full select-none transition-all duration-200 { sizeStyles[ size ] } { variantStyles[ variant ] } { glow && variant === 'rose' ? 'glow-rose' : '' } { glow && variant === 'gold' ? 'glow-gold' : '' } { className }"
	{ ...rest }
>
	{#if ( children )}
		{@render children()}
	{/if}
</span>
