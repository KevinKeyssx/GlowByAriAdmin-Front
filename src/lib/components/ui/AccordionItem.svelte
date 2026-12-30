<script lang="ts">
	import { Accordion } from 'bits-ui';
	import { slide } from 'svelte/transition';
	import { ChevronDown } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		value         : string;
		disabled?     : boolean;
		headerLevel?  : 1 | 2 | 3 | 4 | 5 | 6;
		class?        : string;
		headerClass?  : string;
		triggerClass? : string;
		contentClass? : string;
		trigger       : Snippet;
		actions?      : Snippet;
		children      : Snippet;
	}

	let {
		value,
		disabled     = false,
		headerLevel  = 3,
		class        : className = '',
		headerClass  = '',
		triggerClass = '',
		contentClass = '',
		trigger,
		actions,
		children,
	}: Props = $props();
</script>

<Accordion.Item
	{ value }
	{ disabled }
	class="rounded-3xl bg-subtle border border-rose-400/30 hover:border-gold-500/45 data-[state=open]:border-gold-500/50 shadow-[0_10px_30px_-14px_rgba(236,72,153,0.16)] transition-colors overflow-hidden { className }"
>
	<div class="bg-linear-to-r from-rose-500/10 via-elevated/80 to-gold-500/10 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 { headerClass }">
		<Accordion.Header level={ headerLevel } class="flex-1 min-w-0">
			<Accordion.Trigger
				class="group w-full flex items-center gap-3 text-left cursor-pointer select-none focus:outline-none { triggerClass }"
			>
				<span
					class="w-8 h-8 rounded-xl bg-rose-500/15 dark:bg-rose-400/20 border border-rose-500/45 dark:border-rose-300/60 group-hover:border-gold-500 dark:group-hover:border-gold-300 group-hover:bg-gold-500/20 dark:group-hover:bg-gold-400/25 group-data-[state=open]:bg-gold-500/20 dark:group-data-[state=open]:bg-gold-400/25 group-data-[state=open]:border-gold-500 dark:group-data-[state=open]:border-gold-300 flex items-center justify-center text-rose-600 dark:text-rose-200 group-hover:text-gold-700 dark:group-hover:text-gold-200 group-data-[state=open]:text-gold-700 dark:group-data-[state=open]:text-gold-200 shrink-0 transition-all shadow-xs"
				>
					<ChevronDown class="w-4 h-4 transition-transform duration-200 group-data-[state=open]:rotate-180" strokeWidth={ 2.5 } />
				</span>
				<div class="flex-1 min-w-0">
					{@render trigger()}
				</div>
			</Accordion.Trigger>
		</Accordion.Header>

		{#if ( actions )}
			<div class="shrink-0">
				{@render actions()}
			</div>
		{/if}
	</div>

	<Accordion.Content forceMount>
		{#snippet child({ props, open })}
			{#if ( open )}
				<div
					{ ...props }
					transition:slide={{ duration : 220 }}
					class="border-t border-rose-400/20 { contentClass }"
				>
					{@render children()}
				</div>
			{/if}
		{/snippet}
	</Accordion.Content>
</Accordion.Item>
