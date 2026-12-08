<script lang="ts">
	import {
		X,
		Loader2,
		Boxes,
		Plus,
		Trash2,
		Sparkles,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';
	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import type {
		CategoryWithCounts,
		CreateCategoryDto,
		UpdateCategoryDto,
	} from '$lib/types/category';

	interface Props {
		open      : boolean;
		category  : CategoryWithCounts | null;
		isPending : boolean;
		onSubmit  : ( dto: CreateCategoryDto | UpdateCategoryDto, pendingSubcategories?: string[] ) => Promise<void>;
		onClose   : () => void;
	}

	let {
		open,
		category,
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();

	let name = $state<string>( '' );
	let slug = $state<string>( '' );
	let isActive = $state<boolean>( true );

	// New subcategories added in the form
	let newSubcategoryInput = $state<string>( '' );
	let pendingSubcategories = $state<string[]>( [] );

	$effect( () => {
		if ( open ) {
			if ( category ) {
				name = category.name;
				slug = category.slug;
				isActive = category.isActive;
				pendingSubcategories = [];
			} else {
				name = '';
				slug = '';
				isActive = true;
				pendingSubcategories = [];
			}
			newSubcategoryInput = '';
		}
	});

	const generateSlug = ( value: string ): string => {
		return value
			.toLowerCase()
			.trim()
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-+|-+$/g, '' );
	};

	const handleNameInput = ( e: Event ): void => {
		const target = e.target as HTMLInputElement;
		name = target.value;
		if ( !category ) {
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

	const handleAddSubcategory = (): void => {
		const trimmed: string = newSubcategoryInput.trim();
		if ( !trimmed ) return;

		// Check duplicate
		if ( pendingSubcategories.includes( trimmed ) ) {
			toast.error( 'Esta subcategoría ya está en la lista pendiente' );
			return;
		}

		if ( category?.subcategories.some( ( s ): boolean => s.name.toLowerCase() === trimmed.toLowerCase() ) ) {
			toast.error( 'Esta subcategoría ya existe en la categoría' );
			return;
		}

		pendingSubcategories = [ ...pendingSubcategories, trimmed ];
		newSubcategoryInput = '';
	};

	const handleRemovePendingSubcategory = ( subName: string ): void => {
		pendingSubcategories = pendingSubcategories.filter( ( item: string ): boolean => item !== subName );
	};

	const handleSubmit = async ( e: Event ): Promise<void> => {
		e.preventDefault();

		if ( !name.trim() ) {
			toast.error( 'El nombre de la categoría es obligatorio' );
			return;
		}

		if ( !slug.trim() ) {
			toast.error( 'El slug de la categoría es obligatorio' );
			return;
		}

		const dto: CreateCategoryDto | UpdateCategoryDto = {
			name     : name.trim(),
			slug     : slug.trim(),
			isActive,
		};

		await onSubmit( dto, pendingSubcategories );
	};
</script>

{#if ( open )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-lg bg-elevated border rounded-3xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shadow-inner">
						<Boxes class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ category ? 'Editar Categoría' : 'Nueva Categoría' }
						</h3>
						<p class="text-xs text-secondary">
							{ category ? 'Modifica los datos de la categoría' : 'Crea una nueva categoría para organizar productos' }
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
			<form onsubmit={ handleSubmit } class="space-y-5">
				<!-- Nombre -->
				<div class="space-y-1.5">
					<label for="cat-name-input" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
						Nombre de Categoría <span class="text-rose-500">*</span>
					</label>
					<Input
						id="cat-name-input"
						value={ name }
						oninput={ handleNameInput }
						placeholder="Ej. Vestidos, Chaquetas, Calzado"
						required
					/>
				</div>

				<!-- Slug -->
				<div class="space-y-1.5">
					<div class="flex items-center justify-between">
						<label for="cat-slug-input" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
							Slug Identificador <span class="text-rose-500">*</span>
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
					<Input
						id="cat-slug-input"
						bind:value={ slug }
						placeholder="ej-vestidos-moda"
						required
					/>
				</div>

				<!-- Switch Activa -->
				<div class="pt-2 border-t border-border">
					<Switch
						bind:checked={ isActive }
						label="Categoría Activa (Visible en catálogo y filtros)"
					/>
				</div>

				<!-- Subcategorías Integradas -->
				<div class="space-y-3 pt-4 border-t border-border">
					<div class="flex items-center justify-between">
						<div>
							<span class="text-xs font-semibold text-secondary uppercase tracking-wider block">
								Subcategorías
							</span>
							<p class="text-[11px] text-muted-text">
								Añade subcategorías directamente a esta categoría
							</p>
						</div>
					</div>

					<!-- Existing Subcategories from category -->
					{#if ( category && category.subcategories && category.subcategories.length > 0 )}
						<div class="space-y-1.5">
							<span class="text-[11px] font-semibold text-muted-text uppercase tracking-wider block">
								Existentes ({ category.subcategories.length })
							</span>
							<div class="flex flex-wrap gap-2">
								{#each category.subcategories as sub ( sub.id )}
									<Badge variant="outline" size="sm" class="gap-1.5 bg-subtle">
										<span>{ sub.name }</span>
										{#if ( sub._count?.products !== undefined && sub._count.products > 0 )}
											<span class="text-[10px] text-muted-text font-mono">({ sub._count.products })</span>
										{/if}
									</Badge>
								{/each}
							</div>
						</div>
					{/if}

					<!-- Pending Subcategories to Add -->
					{#if ( pendingSubcategories.length > 0 )}
						<div class="space-y-1.5">
							<span class="text-[11px] font-semibold text-rose-500 uppercase tracking-wider block">
								Por Crear ({ pendingSubcategories.length })
							</span>
							<div class="flex flex-wrap gap-2">
								{#each pendingSubcategories as subName ( subName )}
									<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-medium">
										<span>{ subName }</span>
										<button
											type="button"
											onclick={ () => handleRemovePendingSubcategory( subName ) }
											class="text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
										>
											<Trash2 class="w-3 h-3" />
										</button>
									</div>
								{/each}
							</div>
						</div>
					{/if}

					<!-- Add Subcategory Input -->
					<div class="flex gap-2">
						<Input
							placeholder="Nombre de la nueva subcategoría..."
							bind:value={ newSubcategoryInput }
							onkeydown={ ( e: KeyboardEvent ) => {
								if ( e.key === 'Enter' ) {
									e.preventDefault();
									handleAddSubcategory();
								}
							} }
						/>
						<Button
							type="button"
							variant="secondary"
							size="md"
							onclick={ handleAddSubcategory }
							class="shrink-0 gap-1.5"
						>
							<Plus class="w-4 h-4" />
							<span>Añadir</span>
						</Button>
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
							<span>{ category ? 'Guardar Cambios' : 'Crear Categoría' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}
