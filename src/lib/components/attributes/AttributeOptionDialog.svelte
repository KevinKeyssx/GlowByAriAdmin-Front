<script lang="ts">
	import {
		X,
		Loader2,
		Tag,
		Sparkles,
		CheckCircle2,
		Sliders,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';
	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import Select, { type SelectOption } from '$lib/components/ui/Select.svelte';
	import type {
		AttributeDefinition,
		AttributeOption,
		CreateAttributeOptionPayload,
		UpdateAttributeOptionPayload,
	} from '$lib/types/attribute';

	interface Props {
		open             : boolean;
		option           : AttributeOption | null;
		definitions      : AttributeDefinition[];
		fixedAttributeId : string | null;
		isPending        : boolean;
		onSubmit         : ( dto: CreateAttributeOptionPayload | UpdateAttributeOptionPayload ) => Promise<void>;
		onClose          : () => void;
	}

	let {
		open,
		option,
		definitions,
		fixedAttributeId,
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();

	let attributeId = $state<string>( '' );
	let displayValue = $state<string>( '' );
	let filterSlug = $state<string>( '' );
	let isActive = $state<boolean>( true );

	$effect( () => {
		if ( open ) {
			if ( option ) {
				attributeId = option.attributeId;
				displayValue = option.displayValue;
				filterSlug = option.filterSlug;
				isActive = option.isActive;
			} else {
				attributeId = fixedAttributeId || ( definitions.length > 0 ? definitions[ 0 ].id : '' );
				displayValue = '';
				filterSlug = '';
				isActive = true;
			}
		}
	});

	const selectOptions = $derived<SelectOption[]>(
		definitions.map( ( def ): SelectOption => ({
			value : def.id,
			label : def.name,
		}) )
	);

	const generateFilterSlug = ( value: string ): string => {
		return value
			.toLowerCase()
			.trim()
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.replace( /[^a-z0-9\s-]/g, '' )
			.replace( /[\s_-]+/g, '-' )
			.replace( /^-+|-+$/g, '' );
	};

	const handleValueInput = ( e: Event ): void => {
		const target = e.target as HTMLInputElement;
		displayValue = target.value;
		if ( !option ) {
			filterSlug = generateFilterSlug( displayValue );
		}
	};

	const handleRegenerateSlug = (): void => {
		if ( !displayValue.trim() ) {
			toast.error( 'Ingresa un valor visible primero para generar el slug de filtro' );
			return;
		}
		filterSlug = generateFilterSlug( displayValue );
	};

	const handleFormSubmit = async ( e: SubmitEvent ): Promise<void> => {
		e.preventDefault();

		if ( !attributeId ) {
			toast.error( 'Debes seleccionar un atributo padre' );
			return;
		}

		if ( !displayValue.trim() ) {
			toast.error( 'El valor visible de la opción es requerido' );
			return;
		}

		if ( !filterSlug.trim() ) {
			filterSlug = generateFilterSlug( displayValue );
		}

		if ( option ) {
			const updatePayload: UpdateAttributeOptionPayload = {
				attributeId,
				displayValue : displayValue.trim(),
				filterSlug   : filterSlug.trim().toLowerCase(),
				isActive,
			};
			await onSubmit( updatePayload );
		} else {
			const createPayload: CreateAttributeOptionPayload = {
				attributeId,
				displayValue : displayValue.trim(),
				filterSlug   : filterSlug.trim().toLowerCase(),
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
						<Tag class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ option ? 'Editar Opción' : 'Nueva Opción de Atributo' }
						</h3>
						<p class="text-xs text-secondary">
							{ option ? 'Actualiza los valores de esta opción taxonómica.' : 'Agrega un nuevo valor posible a un atributo.' }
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

			<!-- Form -->
			<form onsubmit={ handleFormSubmit } class="space-y-5">
				<!-- Atributo Padre (Select Bits UI) -->
				<div class="space-y-1.5">
					<label for="attr-parent" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
						Atributo Padre <span class="text-rose-500">*</span>
					</label>
					<Select
						bind:value={ attributeId }
						items={ selectOptions }
						placeholder="Seleccionar atributo padre"
						disabled={ fixedAttributeId !== null }
					/>
				</div>

				<!-- Valor Mostrado -->
				<div class="space-y-1.5">
					<label for="opt-value" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
						Valor Mostrado <span class="text-rose-500">*</span>
					</label>
					<Input
						id="opt-value"
						placeholder="Ej: 100% Algodón, Oversize, Primavera/Verano..."
						value={ displayValue }
						oninput={ handleValueInput }
						required
					/>
				</div>

				<!-- Slug de Filtro -->
				<div class="space-y-1.5">
					<div class="flex items-center justify-between">
						<label for="opt-slug" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
							Slug de Filtro <span class="text-rose-500">*</span>
						</label>
						<button
							type="button"
							onclick={ handleRegenerateSlug }
							class="text-[11px] text-rose-500 hover:text-rose-400 font-semibold inline-flex items-center gap-1 cursor-pointer"
						>
							<Sparkles class="w-3 h-3" />
							<span>Auto-generar</span>
						</button>
					</div>
					<Input
						id="opt-slug"
						placeholder="ej: algodon, oversize, primavera-verano"
						bind:value={ filterSlug }
						required
					/>
				</div>

				<!-- Switch Estado Activo -->
				<div class="pt-2 border-t border-border">
					<div class="flex items-center justify-between p-3 rounded-2xl bg-subtle border border-border">
						<div class="space-y-0.5">
							<span class="text-xs font-semibold text-primary block flex items-center gap-1.5">
								<CheckCircle2 class="w-3.5 h-3.5 text-rose-500" />
								<span>Estado Activo</span>
							</span>
							<p class="text-[11px] text-secondary">
								Habilita la opción para asociarla a prendas o variantes.
							</p>
						</div>
						<Switch bind:checked={ isActive } />
					</div>
				</div>

				<!-- Footer Actions -->
				<div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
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
							<span>{ option ? 'Guardar Cambios' : 'Crear Opción' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}
