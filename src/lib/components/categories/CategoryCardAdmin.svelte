<script lang="ts">
	import {
		Boxes,
		BoxesLinked,
		Plus,
		Package,
	} from '@lucide/svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';
	import type { CategoryWithCounts, Subcategory } from '$lib/types/category';

	interface Props {
		category            : CategoryWithCounts;
		onEdit              : ( category: CategoryWithCounts ) => void;
		onDelete            : ( category: CategoryWithCounts ) => void;
		onAddSubcategory    : ( category: CategoryWithCounts ) => void;
		onEditSubcategory   : ( subcategory: Subcategory ) => void;
		onDeleteSubcategory : ( subcategory: Subcategory ) => void;
	}

	let {
		category,
		onEdit,
		onDelete,
		onAddSubcategory,
		onEditSubcategory,
		onDeleteSubcategory,
	}: Props = $props();

	const totalProducts = $derived<number>(
		( category.subcategories || [] ).reduce(
			( sum: number, s ): number => sum + ( s._count?.products || 0 ),
			0
		)
	);
</script>

<div class="glow-card flex flex-col bg-subtle border border-border rounded-3xl shadow-sm group">
	<!-- Card Header with Boxes Icon -->
	<div class="relative z-10 p-5 pb-4 bg-elevated/40 border-b border-border space-y-3">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-3">
				<div class="glow-icon-box glow-icon-box-inactive w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shadow-inner">
					<Boxes class="w-5 h-5" />
				</div>
				<div>
					<h3 class="font-display font-bold text-base text-gold-500 truncate max-w-[170px] group-hover:text-rose-500 transition-colors">
						{ category.name }
					</h3>
					<span class="text-xs font-mono text-secondary">
						/{ category.slug }
					</span>
				</div>
			</div>

			<Badge variant={ category.isActive ? 'success' : 'neutral' } size="sm">
				{ category.isActive ? 'Activa' : 'Inactiva' }
			</Badge>
		</div>

		<div class="flex items-center justify-between gap-2 pt-1">
			<span class="text-xs text-secondary">
				{ category.subcategories?.length || 0 } subcategorías
			</span>

			<Badge variant="rose" size="sm" class="gap-1 bg-black/40 backdrop-blur-md">
				<Package class="w-3 h-3" />
				<span>{ totalProducts } prendas</span>
			</Badge>
		</div>
	</div>

	<!-- Content Area: Subcategories Section -->
	<div class="p-5 flex-1 flex flex-col justify-between space-y-4">
		<div class="space-y-2.5">
			<div class="flex items-center justify-between">
				<span class="text-xs font-semibold text-secondary uppercase tracking-wider">
					Subcategorías ({ category.subcategories?.length || 0 })
				</span>

				<button
					type="button"
					onclick={ () => onAddSubcategory( category ) }
					class="inline-flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 font-semibold transition-colors cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>Añadir</span>
				</button>
			</div>

			{#if ( ( category.subcategories || [] ).length === 0 )}
				<p class="text-xs text-muted-text italic py-2">
					Sin subcategorías registradas
				</p>
			{:else}
				<div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
					{#each category.subcategories as sub ( sub.id )}
						<div class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-elevated border border-border text-xs text-primary group/chip hover:border-rose-400/50 transition-colors">
							<BoxesLinked class="w-3 h-3 text-rose-500 shrink-0" />
							<span class="truncate max-w-[110px] font-medium">{ sub.name }</span>
							{#if ( sub._count?.products !== undefined && sub._count.products > 0 )}
								<span class="text-[10px] text-muted-text font-mono">({ sub._count.products })</span>
							{/if}

							<div class="inline-flex items-center gap-0.5 pl-1 border-l border-border">
								<ActionButton
									size="xs"
									variant="inline"
									onEdit={ () => onEditSubcategory( sub ) }
									onDelete={ () => onDeleteSubcategory( sub ) }
									isDeleteDisabled={ ( sub._count?.products || 0 ) > 0 }
									deleteDisabledReason={ ( sub._count?.products || 0 ) > 0 ? `Asignada a ${ sub._count?.products } prenda(s)` : undefined }
									editTooltip="Editar subcategoría"
									deleteTooltip="Eliminar subcategoría"
								/>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Card Actions -->
		<div class="flex items-center justify-end gap-2 pt-3 border-t border-border">
			<ActionButton
				onEdit={ () => onEdit( category ) }
				onDelete={ () => onDelete( category ) }
				isDeleteDisabled={ totalProducts > 0 }
				deleteDisabledReason={ totalProducts > 0 ? `Tiene ${ totalProducts } prenda(s) asociada(s)` : undefined }
				editTooltip="Editar categoría"
				deleteTooltip="Eliminar categoría"
			/>
		</div>
	</div>
</div>
