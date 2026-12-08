<script lang="ts">
	import {
		X,
		Loader2,
		Box,
		Sparkles,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';
	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import type {
		BrandWithCounts,
		CreateBrandDto,
		UpdateBrandDto,
	} from '$lib/types/brand';

	interface Props {
		open      : boolean;
		brand     : BrandWithCounts | null;
		isPending : boolean;
		onSubmit  : ( dto: CreateBrandDto | UpdateBrandDto ) => Promise<void>;
		onClose   : () => void;
	}

	let {
		open,
		brand,
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();

	let name = $state<string>( '' );
	let slug = $state<string>( '' );
	let description = $state<string>( '' );
	let isActive = $state<boolean>( true );

	$effect( () => {
		if ( open ) {
			if ( brand ) {
				name = brand.name;
				slug = brand.slug;
				description = brand.description || '';
				isActive = brand.isActive;
			} else {
				name = '';
				slug = '';
				description = '';
				isActive = true;
			}
		}
	});

	const generateSlug = ( value: string ): string => {
		return value
			.toLowerCase()
			.trim()
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.replace( /[^a-z0-9\s-]/g, '' )
			.replace( /[\s_-]+/g, '-' )
			.replace( /^-+|-+$/g, '' );
	};

	const handleNameInput = ( e: Event ): void => {
		const target = e.target as HTMLInputElement;
		name = target.value;
		if ( !brand ) {
			slug = generateSlug( name );
		}
	};

	const handleRegenerateSlug = (): void => {
		if ( !name.trim() ) {
			toast.error( 'Ingresa un nombre primero para generar el slug' );
			return;
		}
		slug = generateSlug( name );
	};

	const handleFormSubmit = async ( e: SubmitEvent ): Promise<void> => {
		e.preventDefault();

		if ( !name.trim() ) {
			toast.error( 'El nombre de la marca es requerido' );
			return;
		}

		if ( !slug.trim() ) {
			slug = generateSlug( name );
		}

		try {
			await onSubmit({
				name        : name.trim(),
				slug        : slug.trim(),
				description : description.trim() || undefined,
				isActive,
			});
			onClose();
		} catch {
			// Manejado por toast de mutación padre
		}
	};
</script>

{#if ( open )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-lg bg-elevated border rounded-3xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shadow-inner">
						<Box class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ brand ? 'Editar Marca' : 'Nueva Marca' }
						</h3>
						<p class="text-xs text-secondary">
							{ brand ? 'Actualiza los datos del fabricante' : 'Registra un fabricante o diseñador de modas' }
						</p>
					</div>
				</div>

				<button
					type="button"
					onclick={ onClose }
					class="p-2 text-secondary hover:text-primary rounded-xl hover:bg-subtle transition-colors focus:outline-none cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Form -->
			<form onsubmit={ handleFormSubmit } class="space-y-5">
				<!-- Brand Name -->
				<div class="space-y-2">
					<label for="brand-name" class="block text-xs font-semibold text-primary uppercase tracking-wider">
						Nombre de la Marca <span class="text-rose-500">*</span>
					</label>
					<Input
						id="brand-name"
						type="text"
						placeholder="Ej. Zara, Gucci, Nike..."
						value={ name }
						oninput={ handleNameInput }
						required
					/>
				</div>

				<!-- Slug Field with Generator button -->
				<div class="space-y-2">
					<div class="flex items-center justify-between">
						<label for="brand-slug" class="block text-xs font-semibold text-primary uppercase tracking-wider">
							Slug URL <span class="text-rose-500">*</span>
						</label>
						<button
							type="button"
							onclick={ handleRegenerateSlug }
							class="flex items-center gap-1 text-[11px] text-rose-500 hover:text-rose-400 font-medium transition-colors cursor-pointer"
						>
							<Sparkles class="w-3 h-3" />
							<span>Autogenerar</span>
						</button>
					</div>
					<div class="relative">
						<span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-text select-none">
							/
						</span>
						<input
							id="brand-slug"
							type="text"
							bind:value={ slug }
							placeholder="ej-zara"
							required
							class="w-full pl-7 pr-3 py-2.5 text-xs font-mono rounded-2xl bg-subtle border border-border text-primary focus:outline-none focus:border-rose-500 transition-colors"
						/>
					</div>
				</div>

				<!-- Description Field -->
				<div class="space-y-2">
					<label for="brand-description" class="block text-xs font-semibold text-primary uppercase tracking-wider">
						Descripción (Opcional)
					</label>
					<textarea
						id="brand-description"
						bind:value={ description }
						rows={ 3 }
						placeholder="Detalles sobre el estilo, origen o enfoque de diseño de esta marca..."
						class="w-full p-3 text-xs rounded-2xl bg-subtle border border-border text-primary placeholder:text-muted-text focus:outline-none focus:border-rose-500 transition-colors resize-none"
					></textarea>
				</div>

				<!-- Active Toggle Switch -->
				<div class="pt-2 border-t border-border">
					<Switch
						bind:checked={ isActive }
						label="Marca Activa (Visible en catálogo y filtros)"
					/>
				</div>

				<!-- Actions Footer -->
				<div class="pt-4 border-t border-border flex items-center justify-end gap-3">
					<Button
						type="button"
						variant="ghost"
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
						class="gap-2 shadow-lg shadow-rose-500/20 glow-rose"
					>
						{#if ( isPending )}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>Guardando...</span>
						{:else}
							<span>{ brand ? 'Guardar Cambios' : 'Crear Marca' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}
