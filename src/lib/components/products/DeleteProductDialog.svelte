<script lang="ts">
	import { AlertTriangle, Loader2, X, Package } from '@lucide/svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import { getProductCoverImage, type ResolvedProductImage } from '$lib/utils/product-images';
	import type { ProductWithRelations } from '$lib/types/product';

	interface Props {
		open      : boolean;
		product   : ProductWithRelations | null;
		isPending : boolean;
		onConfirm : ( id: string ) => void;
		onClose   : () => void;
	}

	let {
		open,
		product,
		isPending,
		onConfirm,
		onClose,
	}: Props = $props();

	const coverImage = $derived<ResolvedProductImage | null>(
		product ? getProductCoverImage( product ) : null
	);

	const handleKeyDown = ( e: KeyboardEvent ): void => {
		if ( e.key === 'Escape' && !isPending ) {
			onClose();
		}
	};
</script>

<svelte:window onkeydown={ handleKeyDown } />

{#if ( open && product )}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
		role="dialog"
		aria-modal="true"
	>
		<!-- Backdrop click -->
		<button
			type="button"
			class="absolute inset-0 cursor-default"
			onclick={ isPending ? undefined : onClose }
			aria-label="Cerrar modal"
		></button>

		<!-- Modal Container -->
		<div
			class="glow-surface-panel relative w-full max-w-md p-6 sm:p-8 rounded-3xl bg-subtle border space-y-6 z-10"
		>
			<!-- Close Button -->
			<button
				type="button"
				disabled={ isPending }
				onclick={ onClose }
				class="absolute top-5 right-5 p-2 rounded-full text-secondary hover:text-primary hover:bg-elevated transition-colors cursor-pointer disabled:opacity-50"
				aria-label="Cerrar"
			>
				<X class="w-4 h-4" />
			</button>

			<!-- Header Icon -->
			<div class="flex items-center gap-4">
				<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
					<AlertTriangle class="w-6 h-6" />
				</div>
				<div class="space-y-0.5 min-w-0">
					<h3 class="font-display font-bold text-lg text-gold-500">
						Eliminar Producto
					</h3>
					<p class="text-xs text-secondary truncate">
						Esta acción no se puede deshacer.
					</p>
				</div>
			</div>

			<!-- Product Details Preview -->
			<div class="p-3.5 rounded-2xl bg-elevated/60 border border-border flex items-center gap-3">
				{#if ( coverImage )}
					<img
						src={ coverImage.url }
						alt={ coverImage.altText }
						class="w-12 h-16 rounded-xl object-cover shrink-0 border border-border"
					/>
				{:else}
					<div class="w-12 h-16 rounded-xl bg-subtle border border-border flex items-center justify-center shrink-0 text-muted-text">
						<Package class="w-5 h-5 opacity-50" />
					</div>
				{/if}
				<div class="min-w-0 flex-1 space-y-1">
					<span class="font-bold text-xs text-gold-500 block truncate">
						{ product.name }
					</span>
					<span class="text-[11px] text-muted-text block truncate font-mono">
						/{ product.slug }
					</span>
				</div>
			</div>

			<p class="text-xs text-secondary leading-relaxed">
				¿Confirmas que deseas retirar este producto del catálogo? Las imágenes y variantes asociadas serán eliminadas.
			</p>

			<!-- Action Buttons -->
			<div class="flex items-center justify-end gap-3 pt-2">
				<Button
					type="button"
					variant="secondary"
					size="sm"
					disabled={ isPending }
					onclick={ onClose }
				>
					Cancelar
				</Button>

				<Button
					type="button"
					variant="danger"
					size="sm"
					disabled={ isPending }
					onclick={ () => onConfirm( product.id ) }
					class="gap-2"
				>
					{#if ( isPending )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Eliminando...</span>
					{:else}
						<span>Eliminar definitivamente</span>
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}
