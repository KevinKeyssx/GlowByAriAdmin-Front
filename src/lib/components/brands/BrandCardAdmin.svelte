<script lang="ts">
	import {
		Box,
		Package,
		Calendar,
	} from '@lucide/svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';
	import type { BrandWithCounts } from '$lib/types/brand';

	interface Props {
		brand    : BrandWithCounts;
		onEdit   : ( brand: BrandWithCounts ) => void;
		onDelete : ( brand: BrandWithCounts ) => void;
	}

	let {
		brand,
		onEdit,
		onDelete,
	}: Props = $props();

	const totalProducts = $derived<number>( brand._count?.products ?? 0 );
</script>

<div class="glow-card flex flex-col bg-subtle border border-border rounded-3xl shadow-sm group">
	<!-- Card Header with Box Icon -->
	<div class="relative z-10 p-5 pb-4 bg-elevated/40 border-b border-border space-y-3">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-3">
				<div class="glow-icon-box glow-icon-box-inactive w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shadow-inner">
					<Box class="w-5 h-5" />
				</div>
				<div>
					<h3 class="font-display font-bold text-base text-gold-500 truncate max-w-[170px] group-hover:text-rose-500 transition-colors">
						{ brand.name }
					</h3>
					<span class="text-xs font-mono text-secondary">
						/{ brand.slug }
					</span>
				</div>
			</div>

			<Badge variant={ brand.isActive ? 'success' : 'neutral' } size="sm">
				{ brand.isActive ? 'Activa' : 'Inactiva' }
			</Badge>
		</div>

		<div class="flex items-center justify-between gap-2 pt-1">
			<div class="flex items-center gap-1.5 text-[11px] text-muted-text">
				<Calendar class="w-3.5 h-3.5" />
				<span>{ new Date( brand.createdAt ).toLocaleDateString( 'es-CL' ) }</span>
			</div>

			<Badge variant="rose" size="sm" class="gap-1 bg-black/40 backdrop-blur-md">
				<Package class="w-3 h-3" />
				<span>{ totalProducts } { totalProducts === 1 ? 'prenda' : 'prendas' }</span>
			</Badge>
		</div>
	</div>

	<!-- Content Body -->
	<div class="p-5 flex-1 flex flex-col justify-between space-y-4">
		<p class="text-xs text-secondary line-clamp-3 leading-relaxed min-h-[2.5rem]">
			{ brand.description || 'Sin descripción detallada para este fabricante.' }
		</p>

		<!-- Actions -->
		<div class="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
			<ActionButton
				onEdit={ () => onEdit( brand ) }
				onDelete={ () => onDelete( brand ) }
				editTooltip="Editar marca"
				deleteTooltip="Eliminar marca"
			/>
		</div>
	</div>
</div>
