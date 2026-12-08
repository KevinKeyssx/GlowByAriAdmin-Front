<script lang="ts">
	import {
		Ruler,
		Package,
		ArrowUpDown,
	} from '@lucide/svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';
	import type { SizeItem } from '$lib/types/size';

	interface Props {
		size     : SizeItem;
		onEdit   : ( size: SizeItem ) => void;
		onDelete : ( size: SizeItem ) => void;
	}

	let {
		size,
		onEdit,
		onDelete,
	}: Props = $props();

	const totalVariants = $derived<number>( size._count?.variants ?? 0 );
	const subcategories = $derived( size.subcategories ?? [] );
</script>

<div class="glow-card flex flex-col justify-between bg-subtle border border-border rounded-3xl p-5 shadow-sm space-y-4 group">
	<div class="relative z-10 space-y-3">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2.5 min-w-0">
				<div class="glow-icon-box glow-icon-box-inactive w-9 h-9 rounded-2xl bg-rose-500/10 border border-rose-400/20 text-rose-500 flex items-center justify-center shrink-0">
					<Ruler class="w-4 h-4" />
				</div>
				<div class="min-w-0">
					<h4 class="font-display font-bold text-base text-gold-500 group-hover:text-rose-500 transition-colors truncate">
						{ size.name }
					</h4>
					<span class="inline-flex items-center gap-1 text-[11px] font-mono text-secondary">
						<ArrowUpDown class="w-3 h-3 text-rose-500" />
						Orden: { size.sortOrder }
					</span>
				</div>
			</div>

			<Badge variant={ size.isActive ? 'success' : 'neutral' } size="sm">
				{ size.isActive ? 'Activa' : 'Inactiva' }
			</Badge>
		</div>

		<!-- Subcategorías vinculadas -->
		<div class="space-y-1.5">
			<span class="text-[11px] font-semibold text-secondary block">
				Subcategorías vinculadas ({ subcategories.length })
			</span>
			{#if ( subcategories.length === 0 )}
				<p class="text-[11px] text-muted-text italic">
					Sin subcategorías asignadas todavía
				</p>
			{:else}
				<div class="flex flex-wrap gap-1.5">
					{#each subcategories.slice( 0, 5 ) as sub ( sub.id )}
						<Badge variant="outline" size="sm" class="bg-elevated text-[10px]">
							{ sub.name }
						</Badge>
					{/each}
					{#if ( subcategories.length > 5 )}
						<Badge variant="neutral" size="sm" class="text-[10px]">
							+{ subcategories.length - 5 }
						</Badge>
					{/if}
				</div>
			{/if}
		</div>
	</div>

	<div class="space-y-3 pt-3 border-t border-border">
		<div class="flex items-center justify-between text-xs text-secondary">
			<div class="flex items-center gap-1.5">
				<Package class="w-3.5 h-3.5 text-rose-500" />
				<span>
					<strong class="text-gold-500 font-bold">{ totalVariants }</strong> variante(s)
				</span>
			</div>

			<ActionButton
				onEdit={ () => onEdit( size ) }
				onDelete={ () => onDelete( size ) }
				isDeleteDisabled={ totalVariants > 0 }
				deleteDisabledReason={ totalVariants > 0 ? `Usada en ${ totalVariants } variante(s)` : undefined }
				editTooltip="Editar talla"
				deleteTooltip="Eliminar talla"
			/>
		</div>
	</div>
</div>
