<script lang="ts">
	import { Tooltip } from 'bits-ui';
	import type { Snippet } from 'svelte';

	interface Props {
		text          : string;
		children      : Snippet;
		side?         : 'top' | 'right' | 'bottom' | 'left';
		align?        : 'start' | 'center' | 'end';
		delayDuration?: number;
		disabled?     : boolean;
		class?        : string;
		contentClass? : string;
	}

	let {
		text,
		children,
		side                = 'top',
		align               = 'center',
		delayDuration       = 200,
		disabled            = false,
		class: className    = '',
		contentClass        = '',
	}: Props = $props();
</script>

<Tooltip.Provider>
	<Tooltip.Root {delayDuration} {disabled}>
		<Tooltip.Trigger>
			{#snippet child({ props }: { props: Record<string, unknown> })}
				<div {...props} class="inline-flex { className }">
					{@render children()}
				</div>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Content
				{side}
				{align}
				sideOffset={ 6 }
				class="glow-surface-panel z-50 px-2.5 py-1 text-xs font-medium text-primary bg-elevated/95 backdrop-blur-md border rounded-xl animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 pointer-events-none { contentClass }"
			>
				<Tooltip.Arrow class="border-t border-l border-rose-400/30 bg-elevated" />
				<span>{ text }</span>
			</Tooltip.Content>
		</Tooltip.Portal>
	</Tooltip.Root>
</Tooltip.Provider>
