<script lang="ts">
	import type { Component } from 'svelte';
	import { Sparkles } from '@lucide/svelte';

	export interface TabItem {
		id     : string;
		label  : string;
		count? : number;
		icon?  : Component<{ class? : string }>;
	}

	interface Props {
		tabs      : TabItem[];
		activeTab : string;
		onchange? : ( id: string ) => void;
	}

	let {
		tabs,
		activeTab = $bindable(),
		onchange,
	}: Props = $props();

	const handleSelect = ( id: string ): void => {
		activeTab = id;
		if ( onchange ) {
			onchange( id );
		}
	};
</script>

<div class="flex items-center justify-between border-b border-border pb-4">
	<div class="bg-subtle p-1.5 rounded-full border border-border inline-flex items-center gap-1.5 shadow-inner">
		{#each tabs as tab ( tab.id )}
			{@const isActive = activeTab === tab.id}
			{@const IconComponent = tab.icon}
			<button
				type="button"
				onclick={ () => handleSelect( tab.id ) }
				class="glow-interactive group inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs cursor-pointer select-none border { isActive ? 'glow-pill-active text-white font-bold' : 'glow-pill-soft-hover border-transparent text-secondary hover:text-primary font-semibold' }"
			>
				<span
					aria-hidden="true"
					class="glow-shimmer"
				></span>

				{#if ( IconComponent )}
					<span
						class="glow-icon-box relative z-10 w-6 h-6 rounded-xl flex items-center justify-center shrink-0 { isActive ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-elevated/90 dark:bg-white/5 border border-border/80 dark:border-white/10 text-secondary group-hover:text-rose-500 dark:group-hover:text-rose-400' }"
					>
						<IconComponent class="w-3.5 h-3.5" />
					</span>
				{/if}

				<span class="relative z-10">{ tab.label }</span>

				{#if ( tab.count !== undefined )}
					<span
						class="relative z-10 px-2 py-0.5 rounded-full text-[10px] font-semibold { isActive ? 'bg-white/20 border border-amber-200/40 text-white' : 'bg-elevated border border-border/70 text-secondary' }"
					>
						{ tab.count }
					</span>
				{/if}

				{#if ( isActive )}
					<span
						aria-hidden="true"
						class="glow-sparkle relative z-10 inline-flex items-center justify-center text-amber-200"
					>
						<Sparkles class="w-3 h-3" />
					</span>
				{:else}
					<span
						aria-hidden="true"
						class="glow-dot-hover relative z-10 w-1.5 h-1.5 rounded-full bg-rose-400/80 shrink-0"
					></span>
				{/if}
			</button>
		{/each}
	</div>
</div>
