<script lang="ts">
	import { Tag, Package } from '@lucide/svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';
	import type { AttributeOption } from '$lib/types/attribute';

	interface Props {
		option   : AttributeOption;
		onEdit   : ( option: AttributeOption ) => void;
		onDelete : ( option: AttributeOption ) => void;
	}

	let {
		option,
		onEdit,
		onDelete,
	}: Props = $props();

	const totalProducts = $derived<number>( option._count?.productAttributes || 0 );
	const isDeleteDisabled = $derived<boolean>( totalProducts > 0 );
</script>

<div class="glow-card group flex flex-col justify-between p-5 bg-subtle border border-border rounded-3xl shadow-sm space-y-4">
	<!-- Top info -->
	<div class="relative z-10 space-y-3">
		<div class="flex items-center justify-between gap-2">
			<Badge variant={ option.isActive ? 'success' : 'neutral' } size="sm">
				{ option.isActive ? 'Activa' : 'Inactiva' }
			</Badge>

			<Badge variant="rose" size="sm" class="gap-1 bg-black/40 backdrop-blur-md">
				<Package class="w-3 h-3" />
				<span>{ totalProducts } prendas</span>
			</Badge>
		</div>

		<div class="space-y-1">
			<div class="flex items-center gap-2">
				<span class="glow-icon-box glow-icon-box-inactive w-7 h-7 rounded-xl bg-rose-500/10 border border-rose-400/20 text-rose-500 flex items-center justify-center shrink-0">
					<Tag class="w-3.5 h-3.5" />
				</span>
				<h3 class="font-display font-bold text-base text-gold-500 group-hover:text-rose-500 transition-colors truncate">
					{ option.displayValue }
				</h3>
			</div>
			<p class="text-xs text-secondary font-mono">
				filtro: { option.filterSlug }
			</p>
		</div>

		{#if ( option.definition )}
			<div class="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
				<span class="text-secondary font-medium">Atributo Padre:</span>
				<span class="px-2.5 py-0.5 rounded-full bg-elevated border border-border text-primary font-semibold">
					{ option.definition.name }
				</span>
			</div>
		{/if}
	</div>

	<!-- Bottom actions -->
	<div class="flex items-center justify-end gap-2 pt-3 border-t border-border">
		<ActionButton
			onEdit={ () => onEdit( option ) }
			onDelete={ () => onDelete( option ) }
			isDeleteDisabled={ isDeleteDisabled }
			deleteDisabledReason={ isDeleteDisabled ? `Asignada a ${ totalProducts } prenda(s)` : undefined }
			editTooltip="Editar opción"
			deleteTooltip="Eliminar opción"
		/>
	</div>
</div>
