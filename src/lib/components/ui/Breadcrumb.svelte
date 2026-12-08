<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';
	import type { BreadcrumbItem } from '$lib/config/navigation';

	interface Props {
		items      : BreadcrumbItem[];
		ariaLabel? : string;
		class?     : string;
	}

	let {
		items,
		ariaLabel = 'Ruta de navegación',
		class     : className = '',
	}: Props = $props();
</script>

<nav aria-label={ ariaLabel } class="flex items-center gap-1 sm:gap-1.5 flex-wrap { className }">
	{#each items as item, index ( `${ item.label }-${ index }` )}
		{@const isLast = index === items.length - 1}
		{@const IconComponent = item.icon}

		{#if ( index > 0 )}
			<ChevronRight
				aria-hidden="true"
				class="w-3.5 h-3.5 text-rose-400/70 shrink-0"
			/>
		{/if}

		<Tooltip text={ item.label } side="bottom">
			{#if ( !isLast && item.href )}
				<a
					href={ item.href }
					aria-label={ item.label }
					class="glow-interactive glow-pill-soft-hover group inline-flex items-center gap-2 p-1 md:px-2.5 md:py-1 rounded-2xl md:rounded-full text-xs font-semibold text-gold-600 dark:text-gold-500 hover:text-rose-500 dark:hover:text-rose-400 border border-transparent select-none"
				>
					<span
						aria-hidden="true"
						class="glow-shimmer"
					></span>

					{#if ( IconComponent )}
						<span class="glow-icon-box glow-icon-box-inactive relative z-10 w-7 h-7 rounded-xl bg-elevated/90 dark:bg-white/5 border border-border/80 dark:border-white/10 text-secondary group-hover:text-rose-500 dark:group-hover:text-rose-400 flex items-center justify-center shrink-0">
							<IconComponent class="w-4 h-4" />
						</span>
					{/if}

					<span class="relative z-10 truncate max-w-36 { IconComponent ? 'hidden md:inline' : 'inline px-1.5' }">
						{ item.label }
					</span>
				</a>
			{:else}
				<span
					aria-current={ isLast ? 'page' : undefined }
					aria-label={ item.label }
					class="inline-flex items-center gap-2 p-1 md:px-3 md:py-1 rounded-2xl md:rounded-full text-xs font-bold bg-linear-to-r from-rose-500/15 via-rose-400/15 to-gold-500/15 border border-gold-400/45 shadow-[0_0_14px_rgba(244,114,182,0.18)] select-none"
				>
					{#if ( IconComponent )}
						<span class="w-7 h-7 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0">
							<IconComponent class="w-4 h-4" />
						</span>
					{/if}

					<span class="truncate max-w-44 text-gold-600 dark:text-gold-400 glow-gold-text { IconComponent ? 'hidden md:inline' : 'inline px-1.5' }">
						{ item.label }
					</span>
				</span>
			{/if}
		</Tooltip>
	{/each}
</nav>
