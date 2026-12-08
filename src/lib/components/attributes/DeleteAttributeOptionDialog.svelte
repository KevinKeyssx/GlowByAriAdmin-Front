<script lang="ts">
	import {
		AlertTriangle,
		X,
		Loader2,
		ShieldAlert,
		Package,
	} from '@lucide/svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import type { AttributeOption } from '$lib/types/attribute';

	interface Props {
		open      : boolean;
		option    : AttributeOption | null;
		isPending : boolean;
		onConfirm : ( id: string ) => Promise<void>;
		onClose   : () => void;
	}

	let {
		open,
		option,
		isPending,
		onConfirm,
		onClose,
	}: Props = $props();

	const totalProducts = $derived<number>( option?._count?.productAttributes || 0 );
	const hasProducts = $derived<boolean>( totalProducts > 0 );
</script>

{#if ( open && option )}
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
							{ hasProducts ? 'Eliminación Bloqueada' : 'Eliminar Opción' }
						</h3>
						<p class="text-xs text-secondary">
							{ hasProducts ? 'Asignada a prendas del catálogo' : 'Confirmación requerida' }
						</p>
					</div>
				</div>

				<button
					type="button"
					onclick={ onClose }
					class="p-2 rounded-2xl bg-subtle text-secondary hover:text-primary transition-colors cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Body -->
			{#if ( hasProducts )}
				<div class="space-y-4">
					<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
						<div class="flex items-center gap-2 text-amber-500 font-semibold text-xs uppercase tracking-wider">
							<Package class="w-4 h-4" />
							<span>{ totalProducts } prendas vinculadas</span>
						</div>
						<p class="text-xs text-secondary leading-relaxed">
							No se puede eliminar la opción <span class="font-bold text-gold-500">"{ option.displayValue }"</span> porque está asociada a prendas en el catálogo. Ningún usuario puede eliminar una opción en uso.
						</p>
					</div>

					<p class="text-xs text-muted-text leading-relaxed">
						Para eliminar esta opción, primero debes desvincularla de las prendas o variantes de producto que la utilizan.
					</p>
				</div>
			{:else}
				<div class="space-y-3">
					<p class="text-xs sm:text-sm text-secondary leading-relaxed">
						¿Estás seguro de que deseas eliminar permanentemente la opción <span class="font-bold text-gold-500">"{ option.displayValue }"</span>?
					</p>

					{#if ( option.definition )}
						<div class="p-3 rounded-2xl bg-subtle border border-border text-xs text-secondary">
							Atributo padre: <span class="font-bold text-gold-500">{ option.definition.name }</span>
						</div>
					{/if}

					<p class="text-[11px] text-muted-text">
						Esta acción es irreversible y no se podrá deshacer.
					</p>
				</div>
			{/if}

			<!-- Footer Actions -->
			<div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
				<Button
					type="button"
					variant="ghost"
					size="md"
					disabled={ isPending }
					onclick={ onClose }
				>
					{ hasProducts ? 'Entendido' : 'Cancelar' }
				</Button>

				{#if ( !hasProducts )}
					<Button
						type="button"
						variant="danger"
						size="md"
						disabled={ isPending }
						onclick={ () => onConfirm( option.id ) }
						class="gap-2 shadow-lg shadow-rose-500/20 glow-rose"
					>
						{#if ( isPending )}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>Eliminando...</span>
						{:else}
							<span>Confirmar Eliminación</span>
						{/if}
					</Button>
				{/if}
			</div>
		</div>
	</div>
{/if}
