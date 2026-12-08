<script lang="ts">
	import {
		AlertTriangle,
		X,
		Loader2,
		Trash2,
		RotateCcw,
	} from '@lucide/svelte';
	import Button from '$lib/components/ui/Button.svelte';

	interface Props {
		open      : boolean;
		action    : 'clear' | 'reset' | null;
		isPending : boolean;
		onConfirm : () => Promise<void>;
		onClose   : () => void;
	}

	let {
		open,
		action,
		isPending,
		onConfirm,
		onClose,
	}: Props = $props();

	const isReset = $derived<boolean>( action === 'reset' );
</script>

{#if ( open && action )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
						{#if ( isReset )}
							<RotateCcw class="w-5 h-5" />
						{:else}
							<Trash2 class="w-5 h-5" />
						{/if}
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ isReset ? 'Confirmar Restablecimiento' : 'Confirmar Limpieza Total' }
						</h3>
						<p class="text-xs text-secondary">
							Acción destructiva de datos de prueba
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

			<!-- Warning Body -->
			<div class="space-y-4">
				<div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 space-y-2">
					<div class="flex items-center gap-2 font-semibold text-xs">
						<AlertTriangle class="w-4 h-4 shrink-0" />
						<span>Advertencia de Eliminación de Datos</span>
					</div>
					<p class="text-xs leading-relaxed text-secondary">
						{#if ( isReset )}
							Esta operación <strong>vaciará todas las tablas</strong> del catálogo (prendas, variantes, marcas, categorías) e insertará un lote completamente nuevo de datos iniciales.
						{:else}
							Esta operación <strong>eliminará permanentemente todos los datos</strong> del catálogo y de la taxonomía. La base de datos quedará completamente vacía.
						{/if}
					</p>
				</div>

				<p class="text-xs text-secondary leading-relaxed">
					¿Estás seguro de que deseas proceder con la operación <strong>{ isReset ? 'Reset (Limpiar y Repoblar)' : 'Clear (Limpieza Total)' }</strong>?
				</p>
			</div>

			<!-- Actions -->
			<div class="pt-4 border-t border-border flex items-center justify-end gap-3">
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
					onclick={ onConfirm }
					disabled={ isPending }
					class="bg-rose-600 hover:bg-rose-700 text-white gap-2"
				>
					{#if ( isPending )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Procesando...</span>
					{:else}
						<span>{ isReset ? 'Sí, Restablecer Todo' : 'Sí, Limpiar Base de Datos' }</span>
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}
