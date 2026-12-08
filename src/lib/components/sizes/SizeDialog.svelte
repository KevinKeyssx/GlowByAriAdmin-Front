<script lang="ts">
	import {
		X,
		Loader2,
		Ruler,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';

	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import InputNumber from '$lib/components/ui/InputNumber.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import type {
		SizeItem,
		CreateSizeDto,
		UpdateSizeDto,
	} from '$lib/types/size';

	interface Props {
		open      : boolean;
		size      : SizeItem | null;
		isPending : boolean;
		onSubmit  : ( dto: CreateSizeDto | UpdateSizeDto ) => Promise<void>;
		onClose   : () => void;
	}

	let {
		open,
		size,
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();

	let name      = $state<string>( '' );
	let sortOrder = $state<number>( 10 );
	let isActive  = $state<boolean>( true );

	$effect( () => {
		if ( open ) {
			if ( size ) {
				name      = size.name;
				sortOrder = size.sortOrder;
				isActive  = size.isActive;
			} else {
				name      = '';
				sortOrder = 10;
				isActive  = true;
			}
		}
	});

	const handleSubmit = async ( e: SubmitEvent ): Promise<void> => {
		e.preventDefault();

		const cleanName: string = name.trim();
		if ( !cleanName ) {
			toast.error( 'El nombre de la talla es obligatorio' );
			return;
		}

		const safeOrder: number = Math.max( 0, Math.round( Number( sortOrder ) || 0 ) );

		await onSubmit({
			name      : cleanName,
			sortOrder : safeOrder,
			isActive,
		});
	};
</script>

{#if ( open )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-2.5">
					<div class="w-9 h-9 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
						<Ruler class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ size ? 'Editar Talla' : 'Nueva Talla' }
						</h3>
						<p class="text-xs text-secondary">
							{ size ? 'Actualiza el nombre, orden o disponibilidad de la talla' : 'Registra una talla global vinculable a subcategorías' }
						</p>
					</div>
				</div>

				<button
					type="button"
					disabled={ isPending }
					onclick={ onClose }
					class="p-2 rounded-2xl bg-subtle text-secondary hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
					aria-label="Cerrar modal"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<form onsubmit={ handleSubmit } class="space-y-4">
				<Input
					id="size-name-input"
					type="text"
					label="Nombre de la Talla *"
					placeholder="Ej: XS, M, XL, 38, Único, Estándar"
					bind:value={ name }
					required
				/>

				<InputNumber
					id="size-order-input"
					label="Orden de Visualización (sortOrder) *"
					min={ 0 }
					step={ 5 }
					bind:value={ sortOrder }
				/>

				<div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-subtle border border-border">
					<div class="space-y-0.5">
						<span class="text-xs font-bold text-gold-500 block">Talla Activa</span>
						<span class="text-[11px] text-secondary">Disponible para asignar a subcategorías y variantes</span>
					</div>
					<Switch bind:checked={ isActive } />
				</div>

				<div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
					<Button
						type="button"
						variant="secondary"
						size="md"
						disabled={ isPending }
						onclick={ onClose }
					>
						Cancelar
					</Button>

					<Button
						type="submit"
						variant="primary"
						size="md"
						disabled={ isPending }
						class="gap-2 shadow-md shadow-rose-500/20"
					>
						{#if ( isPending )}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>Guardando...</span>
						{:else}
							<span>{ size ? 'Guardar Cambios' : 'Crear Talla' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}
