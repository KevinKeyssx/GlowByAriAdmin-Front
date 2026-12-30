<script lang="ts">
	import { page } from '$app/state';

    import { Menu, ShieldCheck, Sparkles } from '@lucide/svelte';

	import {
        buildBreadcrumbsFromPath,
		type BreadcrumbItem,
	}                   from '$lib/config/navigation';
    import ThemeToggle  from './ThemeToggle.svelte';
    import Breadcrumb   from '$lib/components/ui/Breadcrumb.svelte';


    interface Props {
		breadcrumbItems? : BreadcrumbItem[];
		onMenuClick?     : () => void;
		isMenuOpen?      : boolean;
		class?           : string;
	}


    let {
		breadcrumbItems,
		onMenuClick,
		isMenuOpen = false,
		class      : className = '',
	}: Props = $props();


    const resolvedBreadcrumbs = $derived<BreadcrumbItem[]>(
		breadcrumbItems ?? buildBreadcrumbsFromPath( page.url.pathname )
	);
</script>

<header
	class="min-h-16 py-2.5 px-4 sm:px-6 bg-base/80 backdrop-blur-md border-b border-border flex items-center justify-between gap-3 sm:gap-4 sticky top-0 z-20 { className }"
>
	<!-- Left: Menu Button (< lg) + Breadcrumb -->
	<div class="min-w-0 flex-1 flex items-center gap-2.5 sm:gap-3">
		{#if ( onMenuClick )}
			<button
				type="button"
				onclick={ onMenuClick }
				aria-label="Abrir menú de navegación"
				aria-expanded={ isMenuOpen }
				class="lg:hidden glow-interactive glow-pill-soft-hover group relative w-9 h-9 rounded-2xl bg-subtle border border-border flex items-center justify-center text-gold-600 dark:text-gold-500 hover:text-rose-500 dark:hover:text-rose-400 shrink-0 cursor-pointer"
			>
				<span
					aria-hidden="true"
					class="glow-shimmer"
				></span>
				<span class="glow-icon-box relative z-10 inline-flex items-center justify-center">
					<Menu class="w-4 h-4" />
				</span>
			</button>
		{/if}

		<div class="min-w-0 flex-1">
			<Breadcrumb items={ resolvedBreadcrumbs } />
		</div>
	</div>

	<!-- Right: Role badge + Theme toggle -->
	<div class="flex items-center gap-3 shrink-0">
		<div class="glow-interactive group relative inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-linear-to-r from-rose-500/15 via-rose-400/15 to-gold-500/15 text-rose-500 dark:text-rose-400 border border-gold-400/40 shadow-[0_0_16px_rgba(244,114,182,0.18)] select-none">
			<span
				aria-hidden="true"
				class="glow-shimmer"
			></span>
			<ShieldCheck class="relative z-10 w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
			<span class="relative z-10 hidden sm:inline">Admin Autorizado</span>
			<span
				aria-hidden="true"
				class="glow-sparkle relative z-10 inline-flex items-center justify-center text-gold-500 dark:text-amber-200"
			>
				<Sparkles class="w-3 h-3" />
			</span>
		</div>

		<ThemeToggle />
	</div>
</header>
