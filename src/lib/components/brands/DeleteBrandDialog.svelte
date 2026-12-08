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
	import type { BrandWithCounts } from '$lib/types/brand';

	interface Props {
		open      : boolean;
		brand     : BrandWithCounts | null;
		isPending : boolean;
		onConfirm : ( id: string ) => Promise<void>;
		onClose   : () => void;
	}

	let {
		open,
		brand,
		isPending,
		onConfirm,
		onClose,
	}: Props = $props();

	const totalProducts = $derived<number>( brand?._count?.products ?? 0 );
	const hasProducts = $derived<boolean>( totalProducts > 0 );
</script>

{#if ( open && brand )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl { hasProducts ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500' } flex items-center justify-center">
						{#if ( hasProducts )}
							<ShieldAlert class="w-5 h-5" />
						{:else}
							<AlertTriangle class="w-5 h-5" />
						{/if}
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ hasProducts ? 'Acción Bloqueada' : 'Eliminar Marca' }
						</h3>
						<p class="text-xs text-secondary">
							{ hasProducts ? 'Contiene prendas asociadas' : 'Confirmación requerida' }
						</p>
					</div>
				</div>

				<button
					type="button"
					onclick={ onClose }
					class="p-2 text-secondary hover:text-primary rounded-xl hover:bg-subtle transition-colors focus:outline-none"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Body Content -->
			<div class="space-y-4">
				<div class="p-4 rounded-2xl bg-subtle border border-border space-y-2">
					<div class="flex items-center justify-between">
						<span class="font-bold text-sm text-gold-500">{ brand.name }</span>
						<Badge variant="rose" size="sm" class="gap-1">
							<Package class="w-3 h-3" />
							<span>{ totalProducts } { totalProducts === 1 ? 'prenda' : 'prendas' }</span>
						</Badge>
					</div>
					<div class="text-xs text-secondary font-mono">
						/{ brand.slug }
					</div>
				</div>

				{#if ( hasProducts )}
					<!-- Safe Deletion Blocking Alert (Option A) -->
					<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 space-y-2">
						<div class="flex items-center gap-2 font-semibold text-xs">
							<ShieldAlert class="w-4 h-4 shrink-0" />
							<span>Protección de Integridad del Catálogo [FG-BRD-004]</span>
						</div>
						<p class="text-xs leading-relaxed text-secondary">
							No es posible eliminar esta marca porque actualmente tiene <strong class="text-gold-500">{ totalProducts } prenda(s)</strong> vinculada(s).
							Para preservar la consistencia de los datos, reasigna estas prendas a otra marca antes de eliminarla.
						</p>
					</div>
				{:else}
					<p class="text-xs text-secondary leading-relaxed">
						¿Estás seguro de que deseas eliminar permanentemente la marca <strong class="text-gold-500">{ brand.name }</strong>?
						Esta acción no se puede deshacer.
					</p>
				{/if}
			</div>

			<!-- Actions -->
			<div class="pt-4 border-t border-border flex items-center justify-end gap-3">
				{#if ( hasProducts )}
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={ onClose }
					>
						Entendido
					</Button>
				{:else}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onclick={ onClose }
						disabled={ isPending }
					>
						Cancelar
					</Button>

					<Button
						type="button"
						variant="primary"
						size="sm"
						onclick={ () => onConfirm( brand.id ) }
						disabled={ isPending }
						class="bg-rose-600 hover:bg-rose-700 text-white gap-2"
					>
						{#if ( isPending )}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>Eliminando...</span>
						{:else}
							<span>Sí, Eliminar</span>
						{/if}
					</Button>
				{/if}
			</div>
		</div>
	</div>
{/if}
