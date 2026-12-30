<script lang="ts">
	import type { Component } from 'svelte';
	import { Package } from '@lucide/svelte';

	import Badge from '$lib/components/ui/Badge.svelte';

	type BadgeVariant = 'rose' | 'gold' | 'outline' | 'neutral' | 'success' | 'danger';
	type BadgeSize    = 'sm' | 'md';

	interface Props {
		count     : number;
		singular  : string;
		plural?   : string;
		variant?  : BadgeVariant;
		size?     : BadgeSize;
		glow?     : boolean;
		icon?     : Component<{ class?: string }>;
		class?    : string;
	}

	let {
		count,
		singular,
		plural,
		variant   = 'rose',
		size      = 'sm',
		glow      = false,
		icon      : Icon = Package,
		class     : className = '',
	}: Props = $props();

	const variantSurfaceStyles: Record<BadgeVariant, string> = {
		rose    : 'bg-rose-50/90 text-rose-600 dark:bg-black/40 dark:text-rose-400',
		gold    : 'bg-amber-50/90 text-gold-700 dark:bg-black/40 dark:text-gold-400',
		outline : 'bg-subtle/90 dark:bg-black/40',
		neutral : 'bg-elevated/90 dark:bg-black/40',
		success : 'bg-emerald-50/90 text-emerald-700 dark:bg-black/40 dark:text-emerald-400',
		danger  : 'bg-rose-50/90 text-rose-700 dark:bg-black/40 dark:text-rose-400',
	};

	const resolvedPlural = $derived<string>( plural ?? `${ singular }s` );
	const label          = $derived<string>( count === 1 ? singular : resolvedPlural );
</script>

<Badge
	{ variant }
	{ size }
	{ glow }
	class="gap-1 backdrop-blur-md { variantSurfaceStyles[ variant ] } { className }"
>
	<Icon class="w-3 h-3 shrink-0" />
	<span>{ count } { label }</span>
</Badge>
