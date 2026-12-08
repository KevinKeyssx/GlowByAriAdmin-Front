<script lang="ts">
	import {
		X,
		Loader2,
		Tag,
		Ruler,
		Check,
		Plus,
	} from '@lucide/svelte';
	import { createQuery, createMutation, useQueryClient } from '@tanstack/svelte-query';
	import toast from 'svelte-5-french-toast';
	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import InputNumber from '$lib/components/ui/InputNumber.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import Combobox, { type ComboboxOption } from '$lib/components/ui/Combobox.svelte';
	import SizeDialog from '$lib/components/sizes/SizeDialog.svelte';
	import { getSizes, createSize, type CreateSizeDto, type UpdateSizeDto } from '$lib/services/size.service';
	import type { SizeItem } from '$lib/types/size';
	import type {
		SubcategoryWithRelations,
		CreateSubcategoryDto,
		UpdateSubcategoryDto,
		Category,
	} from '$lib/types/category';

	interface Props {
		open            : boolean;
		subcategory     : SubcategoryWithRelations | null;
		categories      : Category[];
		fixedCategoryId : string | null;
		isPending       : boolean;
		onSubmit        : ( dto: CreateSubcategoryDto | UpdateSubcategoryDto ) => Promise<void>;
		onClose         : () => void;
	}

	let {
		open,
		subcategory,
		categories,
		fixedCategoryId,
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();

	const queryClient = useQueryClient();

	const sizesQuery = createQuery( () => ({
		queryKey : [ 'sizes', 'ACTIVE' ],
		enabled  : open,
		queryFn  : async (): Promise<SizeItem[]> => await getSizes({ status: 'ACTIVE' }),
	}) );

	let categoryId       = $state<string>( '' );
	let name             = $state<string>( '' );
	let slug             = $state<string>( '' );
	let sortOrder        = $state<string>( '' );
	let sizeIds          = $state<string[]>( [] );
	let isActive         = $state<boolean>( true );
	let isCreateSizeOpen = $state<boolean>( false );

	const availableSizes = $derived<SizeItem[]>(
		[ ...( sizesQuery.data ?? [] ) ].sort( ( a, b ): number => a.sortOrder - b.sortOrder )
	);

	const categoryComboboxOptions = $derived.by<ComboboxOption[]>( (): ComboboxOption[] => {
		return categories.map( ( cat: Category ): ComboboxOption => ({
			value : cat.id,
			label : cat.name,
		}));
	});

	const createSizeMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateSizeDto ): Promise<SizeItem> => await createSize( dto ),
		onSuccess  : async ( created: SizeItem ): Promise<void> => {
			toast.success( `Talla "${ created.name }" creada` );
			await queryClient.invalidateQueries({ queryKey: [ 'sizes' ] });
			if ( !sizeIds.includes( created.id ) ) {
				sizeIds = [ ...sizeIds, created.id ];
			}
			isCreateSizeOpen = false;
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'Error al crear talla' );
		},
	}) );

	$effect( () => {
		if ( open ) {
			if ( subcategory ) {
				categoryId = subcategory.categoryId;
				name       = subcategory.name;
				slug       = subcategory.slug;
				sortOrder  = subcategory.sortOrder !== null && subcategory.sortOrder !== undefined ? String( subcategory.sortOrder ) : '';
				sizeIds    = ( subcategory.sizes || [] ).map( ( rel ): string => rel.size.id );
				isActive   = subcategory.isActive;
			} else {
				categoryId = fixedCategoryId ?? ( categories.length > 0 ? categories[ 0 ].id : '' );
				name       = '';
				slug       = '';
				sortOrder  = '';
				sizeIds    = [];
				isActive   = true;
			}
		}
	});

	const toggleSizeId = ( id: string ): void => {
		if ( sizeIds.includes( id ) ) {
			sizeIds = sizeIds.filter( ( item: string ): boolean => item !== id );
		} else {
			sizeIds = [ ...sizeIds, id ];
		}
	};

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
		if ( !subcategory ) {
			slug = generateSlug( name );
		}
	};

	const handleSubmit = async ( e: Event ): Promise<void> => {
		e.preventDefault();

		if ( !categoryId ) {
			toast.error( 'Debes seleccionar una categoría padre' );
			return;
		}

		if ( !name.trim() ) {
			toast.error( 'El nombre de la subcategoría es obligatorio' );
			return;
		}

		if ( !slug.trim() ) {
			toast.error( 'El slug de la subcategoría es obligatorio' );
			return;
		}

		const parsedSortOrder: number | null = sortOrder.trim().length > 0
			? Math.max( 0, Math.round( Number( sortOrder ) || 0 ) )
			: null;

		const dto: CreateSubcategoryDto | UpdateSubcategoryDto = {
			categoryId,
			name      : name.trim(),
			slug      : slug.trim(),
			sortOrder : parsedSortOrder,
			sizeIds,
			isActive,
		};

		await onSubmit( dto );
	};
</script>

{#if ( open )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
						<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-2.5">
					<div class="w-9 h-9 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
						<Tag class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ subcategory ? 'Editar Subcategoría' : 'Nueva Subcategoría' }
						</h3>
						<p class="text-xs text-secondary">
							{ subcategory ? 'Actualiza los datos de la subcategoría' : 'Registra una nueva subcategoría' }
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
			<form onsubmit={ handleSubmit } class="space-y-4">
				<!-- Categoría Padre -->
				<Combobox
					id="subcat-parent-select"
					label="Categoría Padre *"
					value={ categoryId }
					items={ categoryComboboxOptions }
					placeholder="Buscar o seleccionar categoría..."
					emptyMessage="No se encontraron categorías"
					contentClass="z-[60]"
					disabled={ fixedCategoryId !== null }
					onchange={ ( val: string ): void => { if ( val ) categoryId = val; } }
				/>

				<!-- Nombre -->
				<div class="space-y-1.5">
					<label for="subcat-name-input" class="text-xs font-semibold text-secondary uppercase tracking-wider block">
						Nombre de Subcategoría <span class="text-rose-500">*</span>
					</label>
					<Input
						id="subcat-name-input"
						value={ name }
						oninput={ handleNameInput }
						placeholder="Ej. Vestidos de Noche, Botines, Accesorios"
						required
					/>
				</div>

				<!-- Slug -->
				<div class="space-y-1.5">
					<label for="subcat-slug-input" class="text-xs font-semibold text-secondary block">
						Slug Identificador *
					</label>
					<Input
						id="subcat-slug-input"
						bind:value={ slug }
						placeholder="ej-vestidos-noche"
						required
					/>
				</div>

				<!-- Orden Destacado (opcional) -->
				<div class="space-y-1.5">
					<div class="flex items-center justify-between">
						<label for="subcat-order-input" class="text-xs font-semibold text-secondary block">
							Orden en Portada / Destacados (sortOrder opc.)
						</label>
						{#if ( sortOrder.trim().length > 0 )}
							<button
								type="button"
								onclick={ () => { sortOrder = ''; } }
								class="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
							>
								Quitar orden (null)
							</button>
						{/if}
					</div>
					<InputNumber
						id="subcat-order-input"
						min={ 0 }
						step={ 1 }
						bind:value={ sortOrder }
						placeholder="Vacío = no destacada"
					/>
				</div>

				<!-- Tallas permitidas -->
				<div class="p-3.5 rounded-2xl bg-subtle border border-border space-y-2.5">
					<div class="flex items-center justify-between">
						<span class="text-xs font-bold text-gold-500 flex items-center gap-1.5">
							<Ruler class="w-3.5 h-3.5 text-rose-500" />
							<span>Tallas Permitidas ({ sizeIds.length })</span>
						</span>
						<button
							type="button"
							onclick={ () => ( isCreateSizeOpen = true ) }
							class="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
						>
							<Plus class="w-3.5 h-3.5" />
							<span>Nueva Talla</span>
						</button>
					</div>

					{#if ( availableSizes.length === 0 )}
						<p class="text-[11px] text-muted-text">Sin tallas activas disponibles.</p>
					{:else}
						<div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
							{#each availableSizes as sizeItem ( sizeItem.id )}
								{@const isChosen = sizeIds.includes( sizeItem.id )}
								<button
									type="button"
									onclick={ () => toggleSizeId( sizeItem.id ) }
									class="glow-interactive inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold border cursor-pointer { isChosen ? 'glow-pill-active text-white' : 'glow-pill-soft-hover bg-elevated text-secondary border-border hover:text-primary' }"
								>
									<span aria-hidden="true" class="glow-shimmer"></span>
									{#if ( isChosen )}
										<Check class="relative z-10 w-3 h-3" />
									{/if}
									<span class="relative z-10">{ sizeItem.name }</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>

				<!-- Switch Activa -->
				<div class="pt-2">
					<Switch
						bind:checked={ isActive }
						label="Subcategoría Activa"
					/>
				</div>

				<!-- Actions -->
				<div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
					<Button
						type="button"
						variant="ghost"
						size="md"
						onclick={ onClose }
						disabled={ isPending }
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
							<span>{ subcategory ? 'Actualizar' : 'Crear Subcategoría' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}

<SizeDialog
	open={ isCreateSizeOpen }
	size={ null }
	isPending={ createSizeMutation.isPending }
	onSubmit={ async ( dto: CreateSizeDto | UpdateSizeDto ) => { await createSizeMutation.mutateAsync( dto as CreateSizeDto ); } }
	onClose={ () => ( isCreateSizeOpen = false ) }
/>
