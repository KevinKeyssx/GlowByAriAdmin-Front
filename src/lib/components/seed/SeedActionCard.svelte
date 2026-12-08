<script lang="ts">
	import type { Component } from 'svelte';
	import { Loader2 } from '@lucide/svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';

	interface Props {
		title        : string;
		description  : string;
		badgeText    : string;
		badgeVariant : 'rose' | 'gold' | 'outline' | 'neutral' | 'success' | 'danger';
		buttonText   : string;
		buttonClass? : string;
		icon         : Component<{ class?: string }>;
		isPending    : boolean;
		onAction     : () => void;
	}

	let {
		title,
		description,
		badgeText,
		badgeVariant,
		buttonText,
		buttonClass = '',
		icon: IconComponent,
		isPending,
		onAction,
	}: Props = $props();
</script>

<div class="glow-card flex flex-col justify-between p-6 bg-subtle border border-border rounded-3xl shadow-sm space-y-6 group">
	<!-- Top Area -->
	<div class="relative z-10 space-y-4">
		<div class="flex items-center justify-between">
			<div class="glow-icon-box glow-icon-box-inactive w-12 h-12 rounded-2xl bg-elevated border border-border flex items-center justify-center">
				<IconComponent class="w-6 h-6" />
			</div>

			<Badge variant={ badgeVariant } size="sm">
				{ badgeText }
			</Badge>
		</div>

		<div class="space-y-1.5">
			<h3 class="font-display font-bold text-lg text-gold-500 group-hover:text-rose-500 transition-colors">
				{ title }
			</h3>
			<p class="text-xs text-secondary leading-relaxed">
				{ description }
			</p>
		</div>
	</div>

	<!-- Action Button -->
	<div class="relative z-10 pt-4 border-t border-border/60">
		<Button
			variant="primary"
			size="md"
			onclick={ onAction }
			disabled={ isPending }
			class="w-full gap-2 { buttonClass }"
		>
			{#if ( isPending )}
				<Loader2 class="w-4 h-4 animate-spin" />
				<span>Ejecutando...</span>
			{:else}
				<span>{ buttonText }</span>
			{/if}
		</Button>
	</div>
</div>
