<script lang="ts">
	import {
		X,
		Loader,
		SlidersVertical,
		Sparkles,
		Funnel,
		CircleCheck,
	}               from '@lucide/svelte';
	import toast    from 'svelte-5-french-toast';

	import type {
        AttributeDefinition,
		CreateAttributeDefinitionPayload,
		UpdateAttributeDefinitionPayload,
	}               from '$lib/types/attribute';
    import Button   from '$lib/components/ui/Button.svelte';
    import Input    from '$lib/components/ui/Input.svelte';
    import Switch   from '$lib/components/ui/Switch.svelte';


    interface Props {
		open        : boolean;
		definition  : AttributeDefinition | null;
		isPending   : boolean;
		onSubmit    : ( dto: CreateAttributeDefinitionPayload | UpdateAttributeDefinitionPayload ) => Promise<void>;
		onClose     : () => void;
	}


    let {
		open,
		definition,
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();


    let name            = $state<string>( '' );
	let slug            = $state<string>( '' );
	let isFilterable    = $state<boolean>( true );
	let isActive        = $state<boolean>( true );


    $effect( () => {
		if ( open ) {
            name            = definition?.name          ?? '';
			slug            = definition?.slug          ?? '';
			isFilterable    = definition?.isFilterable  ?? true;
			isActive        = definition?.isActive      ?? true;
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

        if ( !definition ) {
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
			toast.error( 'El nombre del atributo es requerido' );
			return;
		}

		if ( !slug.trim() ) {
			slug = generateSlug( name );
		}

		if ( definition ) {
			const updatePayload: UpdateAttributeDefinitionPayload = {
				name         : name.trim(),
				slug         : slug.trim().toLowerCase(),
				isFilterable,
				isActive,
			};

            await onSubmit( updatePayload );
		} else {
			const createPayload: CreateAttributeDefinitionPayload = {
				name         : name.trim(),
				slug         : slug.trim().toLowerCase(),
				isFilterable,
				isActive,
			};

            await onSubmit( createPayload );
		}
	};
</script>

{#if ( open )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-lg bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shadow-inner">
						<SlidersVertical class="w-5 h-5" />
					</div>

                    <div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ definition ? 'Editar Atributo' : 'Nuevo Atributo' }
						</h3>

                        <p class="text-xs text-secondary">
							{ definition ? 'Modifica las propiedades de este atributo taxonómico.' : 'Registra un nuevo tipo de atributo para las prendas.' }
						</p>
					</div>
				</div>

				<button
					type    = "button"
					onclick = { onClose }
					class   = "p-2 rounded-2xl bg-subtle text-secondary hover:text-primary transition-colors cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Form -->
			<form onsubmit={ handleFormSubmit } class="space-y-5">
				<!-- Nombre -->
				<div class="space-y-1.5">
					<label for="attr-name" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
						Nombre del Atributo <span class="text-rose-500">*</span>
					</label>

                    <Input
						id          = "attr-name"
						placeholder = "Ej: Material, Calce / Fit, Temporada..."
						value       = { name }
						oninput     = { handleNameInput }
						required
					/>
				</div>

				<!-- Slug -->
				<div class="space-y-1.5">
					<div class="flex items-center justify-between">
						<label for="attr-slug" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
							Slug Identificador <span class="text-rose-500">*</span>
						</label>

                        <button
							type    = "button"
							onclick = { handleRegenerateSlug }
							class   = "text-[11px] text-rose-500 hover:text-rose-400 font-semibold inline-flex items-center gap-1 cursor-pointer"
						>
							<Sparkles class="w-3 h-3" />

                            <span>Auto-generar</span>
						</button>
					</div>

                    <Input
						id          = "attr-slug"
						placeholder = "ej: material, fit, temporada"
						bind:value  = { slug }
						required
					/>
				</div>

				<!-- Opciones booleanas con Switch -->
				<div class="pt-2 border-t border-border space-y-4">
					<div class="flex items-center justify-between p-3 rounded-2xl bg-subtle border border-border">
						<div class="space-y-0.5">
							<span class="text-xs font-semibold text-primary block items-center gap-1.5">
								<Funnel class="w-3.5 h-3.5 text-rose-500" />
								<span>Filtrable en catálogo</span>
							</span>

                            <p class="text-[11px] text-secondary">
								Permite a los clientes filtrar prendas por este atributo en la tienda.
							</p>
						</div>

                        <Switch bind:checked={ isFilterable } />
					</div>

					<div class="flex items-center justify-between p-3 rounded-2xl bg-subtle border border-border">
						<div class="space-y-0.5">
							<span class="text-xs font-semibold text-primary block items-center gap-1.5">
								<CircleCheck class="w-3.5 h-3.5 text-rose-500" />

                                <span>Estado Activo</span>
							</span>

                            <p class="text-[11px] text-secondary">
								Habilita el uso de este atributo en productos y opciones.
							</p>
						</div>

                        <Switch bind:checked={ isActive } />
					</div>
				</div>

				<!-- Footer Actions -->
				<div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
					<Button
						type        = "button"
						variant     = "ghost"
						size        = "md"
						disabled    = { isPending }
						onclick     = { onClose }
					>
						Cancelar
					</Button>

					<Button
						type        = "submit"
						variant     = "primary"
						size        = "md"
						disabled    = { isPending }
						class       = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
					>
						{#if ( isPending )}
							<Loader class="w-4 h-4 animate-spin" />
							<span>Guardando...</span>
						{:else}
							<span>{ definition ? 'Guardar Cambios' : 'Crear Atributo' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}
