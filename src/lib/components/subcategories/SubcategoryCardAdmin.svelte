<script lang="ts">
	import {
		BoxesLinked,
		Boxes,
		Package,
		Ruler,
		Star,
	} from '@lucide/svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';
	import type { SubcategoryWithRelations } from '$lib/types/category';

	interface Props {
		subcategory    : SubcategoryWithRelations;
		onEdit         : ( subcategory: SubcategoryWithRelations ) => void;
		onDelete       : ( subcategory: SubcategoryWithRelations ) => void;
		onManageSizes? : ( subcategory: SubcategoryWithRelations ) => void;
	}

	let {
		subcategory,
		onEdit,
		onDelete,
		onManageSizes,
	}: Props = $props();

	const totalProducts = $derived<number>( subcategory._count?.products || 0 );
	const assignedSizes = $derived(
		[ ...( subcategory.sizes ?? [] ) ].sort( ( a, b ): number => a.size.sortOrder - b.size.sortOrder )
	);
</script>

<div class="glow-card group flex flex-col justify-between bg-subtle border border-border rounded-3xl p-5 shadow-sm space-y-4">
	<!-- Top: Icon & Category Badges -->
	<div class="relative z-10 space-y-3">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2 min-w-0">
				<div class="glow-icon-box glow-icon-box-inactive w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-400/20 text-rose-500 flex items-center justify-center shrink-0">
					<BoxesLinked class="w-4 h-4" />
				</div>
				{#if ( subcategory.category )}
					<Badge variant="outline" size="sm" class="gap-1 bg-elevated">
						<Boxes class="w-3 h-3 text-secondary" />
						<span class="truncate max-w-[130px]">{ subcategory.category.name }</span>
					</Badge>
				{/if}
			</div>

			<div class="flex items-center gap-1.5 shrink-0">
				{#if ( subcategory.sortOrder !== null && subcategory.sortOrder !== undefined )}
					<Badge variant="gold" size="sm" class="gap-1">
						<Star class="w-3 h-3 fill-current" />
						<span>#{ subcategory.sortOrder }</span>
					</Badge>
				{/if}
				<Badge variant={ subcategory.isActive ? 'success' : 'neutral' } size="sm">
					{ subcategory.isActive ? 'Activa' : 'Inactiva' }
				</Badge>
			</div>
		</div>

		<!-- Title & Slug -->
		<div class="space-y-0.5">
			<h4 class="font-display font-bold text-base text-gold-500 group-hover:text-rose-500 transition-colors truncate">
				{ subcategory.name }
			</h4>
			<p class="text-xs text-muted-text font-mono truncate">
				/{ subcategory.slug }
			</p>
		</div>

		<!-- Assigned Sizes Preview -->
		<div class="space-y-1.5 pt-1">
			<span class="text-[11px] font-semibold text-secondary flex items-center gap-1">
				<Ruler class="w-3 h-3 text-rose-500" />
				<span>Tallas ({ assignedSizes.length })</span>
			</span>
			{#if ( assignedSizes.length === 0 )}
				<span class="inline-block text-[10px] px-2 py-0.5 rounded-full bg-elevated border border-border text-muted-text">
					Único / Estándar
				</span>
			{:else}
				<div class="flex flex-wrap gap-1">
					{#each assignedSizes.slice( 0, 6 ) as rel ( rel.size.id )}
						<span class="px-2 py-0.5 rounded-lg bg-elevated border border-border text-[10px] font-semibold text-primary">
							{ rel.size.name }
						</span>
					{/each}
					{#if ( assignedSizes.length > 6 )}
						<span class="px-2 py-0.5 rounded-lg bg-elevated text-[10px] text-secondary">
							+{ assignedSizes.length - 6 }
						</span>
					{/if}
				</div>
			{/if}
		</div>
	</div>

	<!-- Stats & Actions -->
	<div class="space-y-3 pt-3 border-t border-border">
		<div class="flex items-center gap-1.5 text-xs text-secondary">
			<Package class="w-3.5 h-3.5 text-rose-500" />
			<span>
				<strong class="text-gold-500 font-bold">{ totalProducts }</strong> prenda(s) asignada(s)
			</span>
		</div>

		<div class="flex items-center justify-between gap-2 pt-2 border-t border-border">
			{#if ( onManageSizes )}
				<Tooltip text="Gestionar tallas permitidas">
					{#snippet children()}
						<button
							type="button"
							onclick={ () => onManageSizes( subcategory ) }
							class="glow-interactive glow-pill-soft-hover inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-elevated text-xs font-semibold text-secondary hover:text-rose-500 border border-border cursor-pointer"
						>
							<span aria-hidden="true" class="glow-shimmer"></span>
							<Ruler class="relative z-10 w-3.5 h-3.5" />
							<span class="relative z-10">Tallas</span>
						</button>
					{/snippet}
				</Tooltip>
			{:else}
				<span></span>
			{/if}

			<ActionButton
				onEdit={ () => onEdit( subcategory ) }
				onDelete={ () => onDelete( subcategory ) }
				isDeleteDisabled={ totalProducts > 0 }
				deleteDisabledReason={ totalProducts > 0 ? `Asignada a ${ totalProducts } prenda(s)` : undefined }
				editTooltip="Editar subcategoría"
				deleteTooltip="Eliminar subcategoría"
			/>
		</div>
	</div>
</div>
