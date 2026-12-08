<script lang="ts">
	import {
		AlertTriangle,
		X,
		Loader2,
		ShieldAlert,
		Package,
	} from '@lucide/svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import { COLOR_FAMILY_LABELS, type ColorItem } from '$lib/types/color';

	interface Props {
		open      : boolean;
		color     : ColorItem | null;
		isPending : boolean;
		onConfirm : ( id: string ) => Promise<void>;
		onClose   : () => void;
	}

	let {
		open,
		color,
		isPending,
		onConfirm,
		onClose,
	}: Props = $props();

	const totalVariants = $derived<number>( color?._count?.variants ?? 0 );
	const hasVariants   = $derived<boolean>( totalVariants > 0 );
</script>

{#if ( open && color )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl { hasVariants ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500' } flex items-center justify-center">
						{#if ( hasVariants )}
							<ShieldAlert class="w-5 h-5" />
						{:else}
							<AlertTriangle class="w-5 h-5" />
						{/if}
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ hasVariants ? 'Acción Bloqueada' : 'Eliminar Color' }
						</h3>
						<p class="text-xs text-secondary">
							{ hasVariants ? 'Tiene variantes vinculadas' : 'Confirmación requerida' }
						</p>
					</div>
				</div>

				<button
					type="button"
					disabled={ isPending }
					onclick={ onClose }
					class="p-2 text-secondary hover:text-primary rounded-xl hover:bg-subtle transition-colors cursor-pointer"
					aria-label="Cerrar modal"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="space-y-4">
				<div class="p-4 rounded-2xl bg-subtle border border-border flex items-center justify-between gap-3">
					<div class="flex items-center gap-3 min-w-0">
						<span
							class="w-8 h-8 rounded-xl border border-white/20 shrink-0"
							style="background-color: { color.hex };"
						></span>
						<div class="min-w-0">
							<span class="font-bold text-sm text-gold-500 block truncate">{ color.name }</span>
							<span class="text-xs text-secondary font-mono">
								{ color.hex } · { COLOR_FAMILY_LABELS[ color.colorFamily ] || color.colorFamily }
							</span>
						</div>
					</div>

					<Badge variant="rose" size="sm" class="gap-1 shrink-0">
						<Package class="w-3 h-3" />
						<span>{ totalVariants } var.</span>
					</Badge>
				</div>

				{#if ( hasVariants )}
					<p class="text-xs text-amber-500 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 leading-relaxed">
						Este color está asociado a <strong>{ totalVariants }</strong> variante(s). Desvincula o cambia el color en esas variantes antes de eliminarlo.
					</p>
				{:else}
					<p class="text-xs text-secondary leading-relaxed">
						¿Estás seguro de eliminar permanentemente el color <strong class="text-primary">{ color.name }</strong>? Esta acción no se puede deshacer.
					</p>
				{/if}
			</div>

			<div class="flex items-center justify-end gap-3 pt-2 border-t border-border">
				<Button
					type="button"
					variant="secondary"
					size="md"
					disabled={ isPending }
					onclick={ onClose }
				>
					{ hasVariants ? 'Entendido' : 'Cancelar' }
				</Button>

				{#if ( !hasVariants )}
					<Button
						type="button"
						variant="danger"
						size="md"
						disabled={ isPending }
						onclick={ async () => { if ( color ) await onConfirm( color.id ); } }
						class="gap-2"
					>
						{#if ( isPending )}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>Eliminando...</span>
						{:else}
							<span>Eliminar Color</span>
						{/if}
					</Button>
				{/if}
			</div>
		</div>
	</div>
{/if}
