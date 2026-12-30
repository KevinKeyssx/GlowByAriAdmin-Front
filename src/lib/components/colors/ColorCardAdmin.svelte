<script lang="ts">
	import { Calendar } from '@lucide/svelte';
	import Badge        from '$lib/components/ui/Badge.svelte';
	import CountBadge   from '$lib/components/ui/CountBadge.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';
	import { COLOR_FAMILY_LABELS, type ColorItem } from '$lib/types/color';

	interface Props {
		color    : ColorItem;
		onEdit   : ( color: ColorItem ) => void;
		onDelete : ( color: ColorItem ) => void;
	}

	let {
		color,
		onEdit,
		onDelete,
	}: Props = $props();

	const totalVariants = $derived<number>( color._count?.variants ?? 0 );
	const familyLabel   = $derived<string>( COLOR_FAMILY_LABELS[ color.colorFamily ] || color.colorFamily );
</script>

<div class="glow-card flex flex-col bg-subtle border border-border rounded-3xl shadow-sm group">
	<!-- Card Header -->
	<div class="relative z-10 p-5 pb-4 bg-elevated/40 border-b border-border space-y-3">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-3 min-w-0">
				<span
					class="glow-icon-box w-10 h-10 rounded-2xl border border-white/25 shadow-inner shrink-0"
					style="background-color: { color.hex };"
				></span>

				<div class="min-w-0">
					<h3 class="font-bold text-gold-500 truncate group-hover:text-rose-500 transition-colors">
						{ color.name }
					</h3>
					<span class="text-xs font-mono text-secondary uppercase">
						{ color.hex }
					</span>
				</div>
			</div>

			<Badge variant={ color.isActive ? 'success' : 'neutral' } size="sm">
				{ color.isActive ? 'Activo' : 'Inactivo' }
			</Badge>
		</div>

		<div class="flex items-center justify-between gap-2 pt-1">
			<Badge variant="outline" size="sm" class="bg-subtle">
				{ familyLabel }
			</Badge>

			<CountBadge
				count={ totalVariants }
				singular="variante"
				plural="variantes"
			/>
		</div>
	</div>

	<!-- Footer -->
	<div class="p-4 flex items-center justify-between gap-2">
		<div class="flex items-center gap-1.5 text-[11px] text-muted-text">
			<Calendar class="w-3.5 h-3.5" />
			<span>{ new Date( color.createdAt ).toLocaleDateString( 'es-CL' ) }</span>
		</div>

		<ActionButton
			onEdit={ () => onEdit( color ) }
			onDelete={ () => onDelete( color ) }
			isDeleteDisabled={ totalVariants > 0 }
			deleteDisabledReason={ totalVariants > 0 ? `Usado en ${ totalVariants } variante(s)` : undefined }
			editTooltip="Editar color"
			deleteTooltip="Eliminar color"
		/>
	</div>
</div>
