<script lang="ts">
	import {
		X,
		Loader2,
		Ruler,
		Check,
		Plus,
	} from '@lucide/svelte';
	import { createQuery, createMutation, useQueryClient } from '@tanstack/svelte-query';
	import toast from 'svelte-5-french-toast';

	import Button from '$lib/components/ui/Button.svelte';
	import SizeDialog from '$lib/components/sizes/SizeDialog.svelte';
	import { getSizes, createSize, type CreateSizeDto, type UpdateSizeDto } from '$lib/services/size.service';
	import type { SizeItem } from '$lib/types/size';
	import type { SubcategoryWithRelations } from '$lib/types/category';

	interface Props {
		open        : boolean;
		subcategory : SubcategoryWithRelations | null;
		isPending   : boolean;
		onSubmit    : ( subcategoryId: string, sizeIds: string[] ) => Promise<void>;
		onClose     : () => void;
	}

	let {
		open,
		subcategory,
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

	let selectedSizeIds  = $state<string[]>( [] );
	let isCreateSizeOpen = $state<boolean>( false );

	$effect( () => {
		if ( open && subcategory ) {
			selectedSizeIds = ( subcategory.sizes || [] ).map( ( rel ): string => rel.size.id );
		}
	});

	const availableSizes = $derived<SizeItem[]>(
		[ ...( sizesQuery.data ?? [] ) ].sort( ( a, b ): number => a.sortOrder - b.sortOrder )
	);

	const createSizeMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateSizeDto ): Promise<SizeItem> => await createSize( dto ),
		onSuccess  : async ( created: SizeItem ): Promise<void> => {
			toast.success( `Talla "${ created.name }" creada` );
			await queryClient.invalidateQueries({ queryKey: [ 'sizes' ] });
			if ( !selectedSizeIds.includes( created.id ) ) {
				selectedSizeIds = [ ...selectedSizeIds, created.id ];
			}
			isCreateSizeOpen = false;
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'Error al crear talla' );
		},
	}) );

	const toggleSize = ( sizeId: string ): void => {
		if ( selectedSizeIds.includes( sizeId ) ) {
			selectedSizeIds = selectedSizeIds.filter( ( id: string ): boolean => id !== sizeId );
		} else {
			selectedSizeIds = [ ...selectedSizeIds, sizeId ];
		}
	};

	const handleSave = async (): Promise<void> => {
		if ( !subcategory ) return;
		await onSubmit( subcategory.id, selectedSizeIds );
	};
</script>

{#if ( open && subcategory )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-lg bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-2.5">
					<div class="w-9 h-9 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
						<Ruler class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							Tallas de { subcategory.name }
						</h3>
						<p class="text-xs text-secondary">
							Asigna las tallas permitidas para esta subcategoría (vacío = Único / Estándar)
						</p>
					</div>
				</div>

				<button
					type="button"
					disabled={ isPending }
					onclick={ onClose }
					class="p-2 rounded-2xl bg-subtle text-secondary hover:text-primary transition-colors cursor-pointer"
					aria-label="Cerrar modal"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="space-y-4">
				<div class="flex items-center justify-between">
					<span class="text-xs font-semibold text-secondary">
						Seleccionadas: <strong class="text-gold-500">{ selectedSizeIds.length }</strong>
					</span>
					<button
						type="button"
						onclick={ () => ( isCreateSizeOpen = true ) }
						class="inline-flex items-center gap-1 text-xs font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
					>
						<Plus class="w-3.5 h-3.5" />
						<span>Nueva Talla</span>
					</button>
				</div>

				{#if ( sizesQuery.isLoading )}
					<p class="text-xs text-secondary py-6 text-center">Cargando tallas disponibles...</p>
				{:else if ( availableSizes.length === 0 )}
					<p class="text-xs text-secondary py-6 text-center">
						No hay tallas activas creadas todavía. Usa "Nueva Talla" para registrarlas.
					</p>
				{:else}
					<div class="flex flex-wrap gap-2 max-h-64 overflow-y-auto p-1">
						{#each availableSizes as sizeItem ( sizeItem.id )}
							{@const isSelected = selectedSizeIds.includes( sizeItem.id )}
							<button
								type="button"
								onclick={ () => toggleSize( sizeItem.id ) }
								class="glow-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold border cursor-pointer { isSelected ? 'glow-pill-active text-white' : 'glow-pill-soft-hover bg-subtle text-secondary border-border hover:text-primary' }"
							>
								<span aria-hidden="true" class="glow-shimmer"></span>
								{#if ( isSelected )}
									<Check class="relative z-10 w-3.5 h-3.5" />
								{/if}
								<span class="relative z-10">{ sizeItem.name }</span>
							</button>
						{/each}
					</div>
				{/if}

				{#if ( selectedSizeIds.length === 0 )}
					<p class="text-[11px] text-amber-500 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3">
						Al guardar sin tallas asignadas, los productos de esta subcategoría solo podrán usar tallas llamadas <strong>Único</strong> o <strong>Estándar</strong>.
					</p>
				{/if}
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
					type="button"
					variant="primary"
					size="md"
					disabled={ isPending }
					onclick={ handleSave }
					class="gap-2 shadow-md shadow-rose-500/20"
				>
					{#if ( isPending )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Guardando...</span>
					{:else}
						<span>Guardar Tallas</span>
					{/if}
				</Button>
			</div>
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
