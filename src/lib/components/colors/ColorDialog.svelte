<script lang="ts">
	import {
		X,
		Loader2,
		Palette,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';

	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import Combobox, { type ComboboxOption } from '$lib/components/ui/Combobox.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import {
		COLOR_FAMILY_OPTIONS,
		type ColorItem,
		type ColorFamily,
		type CreateColorDto,
		type UpdateColorDto,
	} from '$lib/types/color';

	interface Props {
		open                : boolean;
		color               : ColorItem | null;
		defaultColorFamily? : ColorFamily;
		isPending           : boolean;
		onSubmit            : ( dto: CreateColorDto | UpdateColorDto ) => Promise<void>;
		onClose             : () => void;
	}

	let {
		open,
		color,
		defaultColorFamily = 'BLACK',
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();

	const HEX_REGEX: RegExp = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

	let name        = $state<string>( '' );
	let colorFamily = $state<ColorFamily>( 'BLACK' );
	let hex         = $state<string>( '#18181B' );
	let isActive    = $state<boolean>( true );

	const familyOptions: ComboboxOption[] = COLOR_FAMILY_OPTIONS.map(
		( item ): ComboboxOption => ({
			value : item.value,
			label : `${ item.label } (${ item.value })`,
		})
	);

	$effect( () => {
		if ( open ) {
			if ( color ) {
				name        = color.name;
				colorFamily = color.colorFamily;
				hex         = color.hex;
				isActive    = color.isActive;
			} else {
				const preset = COLOR_FAMILY_OPTIONS.find( ( f ): boolean => f.value === defaultColorFamily );
				name         = '';
				colorFamily  = defaultColorFamily;
				hex          = preset?.sampleHex ?? '#18181B';
				isActive     = true;
			}
		}
	});

	const handleFamilyChange = ( nextFamily: string ): void => {
		if ( !nextFamily ) {
			return;
		}
		colorFamily = nextFamily as ColorFamily;
		if ( !color ) {
			const preset = COLOR_FAMILY_OPTIONS.find( ( f ): boolean => f.value === nextFamily );
			if ( preset ) {
				hex = preset.sampleHex;
			}
		}
	};

	const handleSubmit = async ( e: SubmitEvent ): Promise<void> => {
		e.preventDefault();

		const cleanName: string = name.trim();
		const cleanHex: string  = hex.trim().toUpperCase();

		if ( !cleanName ) {
			toast.error( 'El nombre del color es obligatorio' );
			return;
		}

		if ( !HEX_REGEX.test( cleanHex ) ) {
			toast.error( 'El código hex debe tener formato válido (#RGB o #RRGGBB)' );
			return;
		}

		await onSubmit({
			name        : cleanName,
			colorFamily,
			hex         : cleanHex,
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
						<Palette class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ color ? 'Editar Color' : 'Nuevo Color' }
						</h3>
						<p class="text-xs text-secondary">
							{ color ? 'Actualiza el nombre, familia o tono hex del color' : 'Registra un color para usar en variantes de prendas' }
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
					id="color-name-input"
					type="text"
					label="Nombre del Color *"
					placeholder="Ej: Negro Carbón, Rosado Pastel, Azul Marino"
					bind:value={ name }
					required
				/>

				<Combobox
					id="color-family-select"
					label="Familia de Color *"
					value={ colorFamily }
					items={ familyOptions }
					placeholder="Buscar o seleccionar familia..."
					emptyMessage="No se encontraron familias"
					onchange={ handleFamilyChange }
				/>

				<div class="w-full flex flex-col gap-1.5">
					<label for="color-hex-input" class="block text-xs font-semibold text-secondary leading-4">
						Tono Hexadecimal *
					</label>
					<div class="flex items-center gap-3">
						<input
							type="color"
							value={ HEX_REGEX.test( hex ) ? hex : '#000000' }
							oninput={ ( e: Event ) => { hex = ( e.target as HTMLInputElement ).value.toUpperCase(); } }
							class="w-11 h-10.5 rounded-2xl bg-subtle border border-border cursor-pointer p-1 shrink-0"
							aria-label="Selector visual de color"
						/>
						<div class="flex-1">
							<Input
								id="color-hex-input"
								type="text"
								placeholder="#18181B"
								bind:value={ hex }
								class="font-mono uppercase"
								required
							/>
						</div>
					</div>
				</div>

				<div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-subtle border border-border">
					<div class="space-y-0.5">
						<span class="text-xs font-bold text-gold-500 block">Color Activo</span>
						<span class="text-[11px] text-secondary">Disponible para asignar a variantes de productos</span>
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
							<span>{ color ? 'Guardar Cambios' : 'Crear Color' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}
