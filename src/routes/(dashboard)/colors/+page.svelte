<script lang="ts">
	import {
		Palette,
		Plus,
		Download,
		CircleAlert,
	} from '@lucide/svelte';
	import {
		createQuery,
		createMutation,
		useQueryClient,
	} from '@tanstack/svelte-query';
	import toast from 'svelte-5-french-toast';

	import {
		getColors,
		createColor,
		updateColor,
		deleteColor,
		downloadColorsExportServer,
	} from '$lib/services/color.service';
	import type {
		ColorItem,
		ColorFilterState,
		CreateColorDto,
		UpdateColorDto,
	} from '$lib/types/color';
	import Button from '$lib/components/ui/Button.svelte';
	import Skeleton from '$lib/components/ui/Skeleton.svelte';
	import ExportDialog from '$lib/components/ui/ExportDialog.svelte';
	import ColorFilters from '$lib/components/colors/ColorFilters.svelte';
	import ColorCardAdmin from '$lib/components/colors/ColorCardAdmin.svelte';
	import ColorDialog from '$lib/components/colors/ColorDialog.svelte';
	import DeleteColorDialog from '$lib/components/colors/DeleteColorDialog.svelte';

	const queryClient = useQueryClient();

	let filters = $state<ColorFilterState>({
		query       : '',
		status      : 'ALL',
		colorFamily : 'ALL',
		sort        : 'nombre-asc',
	});

	let isColorDialogOpen  = $state<boolean>( false );
	let selectedColor      = $state<ColorItem | null>( null );
	let isDeleteDialogOpen = $state<boolean>( false );
	let colorToDelete      = $state<ColorItem | null>( null );
	let isExportDialogOpen = $state<boolean>( false );

	const colorsQuery = createQuery( () => ({
		queryKey : [ 'colors', filters.query, filters.status, filters.colorFamily ],
		queryFn  : async (): Promise<ColorItem[]> => {
			return await getColors({
				query       : filters.query || undefined,
				status      : filters.status,
				colorFamily : filters.colorFamily,
			});
		},
	}) );

	const sortedColors = $derived.by<ColorItem[]>( (): ColorItem[] => {
		const raw: ColorItem[] = [ ...( colorsQuery.data ?? [] ) ];

		switch ( filters.sort ) {
			case 'nombre-desc':
				return raw.sort( ( a, b ): number => b.name.localeCompare( a.name, 'es' ) );
			case 'variantes-desc':
				return raw.sort( ( a, b ): number => ( b._count?.variants ?? 0 ) - ( a._count?.variants ?? 0 ) );
			case 'nombre-asc':
			default:
				return raw.sort( ( a, b ): number => a.name.localeCompare( b.name, 'es' ) );
		}
	});

	const createColorMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateColorDto ): Promise<ColorItem> => await createColor( dto ),
		onSuccess  : async ( created: ColorItem ): Promise<void> => {
			toast.success( `Color "${ created.name }" creado exitosamente` );
			await queryClient.invalidateQueries({ queryKey: [ 'colors' ] });
			isColorDialogOpen = false;
			selectedColor     = null;
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'Error al crear el color' );
		},
	}) );

	const updateColorMutation = createMutation( () => ({
		mutationFn : async ({ id, dto }: { id: string; dto: UpdateColorDto }): Promise<ColorItem> => {
			return await updateColor( id, dto );
		},
		onSuccess : async ( updated: ColorItem ): Promise<void> => {
			toast.success( `Color "${ updated.name }" actualizado` );
			await queryClient.invalidateQueries({ queryKey: [ 'colors' ] });
			isColorDialogOpen = false;
			selectedColor     = null;
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'Error al actualizar el color' );
		},
	}) );

	const deleteColorMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteColor( id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Color eliminado correctamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'colors' ] });
			isDeleteDialogOpen = false;
			colorToDelete      = null;
		},
		onError : ( err: unknown ): void => {
			toast.error( err instanceof Error ? err.message : 'Error al eliminar el color' );
		},
	}) );

	const handleOpenCreate = (): void => {
		selectedColor     = null;
		isColorDialogOpen = true;
	};

	const handleOpenEdit = ( color: ColorItem ): void => {
		selectedColor     = color;
		isColorDialogOpen = true;
	};

	const handleOpenDelete = ( color: ColorItem ): void => {
		colorToDelete      = color;
		isDeleteDialogOpen = true;
	};

	const handleDialogSubmit = async ( dto: CreateColorDto | UpdateColorDto ): Promise<void> => {
		if ( selectedColor ) {
			await updateColorMutation.mutateAsync({
				id  : selectedColor.id,
				dto : dto as UpdateColorDto,
			});
		} else {
			await createColorMutation.mutateAsync( dto as CreateColorDto );
		}
	};

	const handleFilterChange = ( updated: Partial<ColorFilterState> ): void => {
		filters = {
			...filters,
			...updated,
		};
	};

	const handleResetFilters = (): void => {
		filters = {
			query       : '',
			status      : 'ALL',
			colorFamily : 'ALL',
			sort        : 'nombre-asc',
		};
	};
</script>

<svelte:head>
	<title>Colores | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
		<div class="space-y-1">
			<div class="inline-flex items-center gap-2 text-rose-500 font-semibold text-xs tracking-wider uppercase">
				<Palette class="w-4 h-4" />
				<span>Estructura Taxonómica</span>
			</div>
			<h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500">
				Catálogo de Colores
			</h1>
			<p class="text-xs sm:text-sm text-secondary">
				Administra la paleta oficial de colores, familias cromáticas y tonos hex para las variantes de productos.
			</p>
		</div>

		<div class="flex items-center gap-3">
			<Button
				variant="secondary"
				size="md"
				onclick={ () => ( isExportDialogOpen = true ) }
				class="gap-2 border-border hover:border-rose-500/50"
			>
				<Download class="w-4 h-4 text-rose-500" />
				<span>Exportar</span>
			</Button>

			<Button
				variant="primary"
				size="md"
				onclick={ handleOpenCreate }
				class="gap-2 shadow-lg shadow-rose-500/20 glow-rose"
			>
				<Plus class="w-4 h-4" />
				<span>Nuevo Color</span>
			</Button>
		</div>
	</div>

	<!-- Filters -->
	<ColorFilters
		{ filters }
		totalCount={ sortedColors.length }
		onchange={ handleFilterChange }
		onreset={ handleResetFilters }
	/>

	<!-- Grid -->
	{#if ( colorsQuery.isLoading )}
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
			{#each [ 1, 2, 3, 4, 5, 6, 7, 8 ] as _ ( _ )}
				<div class="p-5 rounded-3xl bg-subtle border border-border space-y-4">
					<div class="flex items-center gap-3">
						<Skeleton class="w-10 h-10" rounded="2xl" />
						<div class="space-y-2 flex-1">
							<Skeleton class="w-2/3 h-4" rounded="md" />
							<Skeleton class="w-1/3 h-3" rounded="md" />
						</div>
					</div>
					<Skeleton class="w-full h-8" rounded="xl" />
				</div>
			{/each}
		</div>
	{:else if ( colorsQuery.isError )}
		<div class="p-12 rounded-3xl bg-subtle border border-rose-500/20 text-center space-y-4">
			<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
				<CircleAlert class="w-6 h-6" />
			</div>
			<div class="space-y-1">
				<h3 class="font-bold text-gold-500">No se pudieron cargar los colores</h3>
				<p class="text-xs text-secondary max-w-sm mx-auto">
					{ colorsQuery.error instanceof Error ? colorsQuery.error.message : 'Error inesperado al conectar con el servidor.' }
				</p>
			</div>
			<Button variant="outline" size="sm" onclick={ () => colorsQuery.refetch() }>
				Reintentar
			</Button>
		</div>
	{:else if ( sortedColors.length === 0 )}
		<div class="p-16 rounded-3xl bg-subtle border border-border text-center space-y-4">
			<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
				<Palette class="w-8 h-8 opacity-80" />
			</div>
			<div class="space-y-1.5 max-w-sm mx-auto">
				<h3 class="font-bold text-gold-500">No hay colores registrados con estos filtros</h3>
				<p class="text-xs text-secondary leading-relaxed">
					Prueba limpiando los filtros o registra un nuevo color en el catálogo.
				</p>
			</div>
			<Button variant="primary" size="sm" onclick={ handleOpenCreate } class="gap-2">
				<Plus class="w-4 h-4" />
				<span>Crear Primer Color</span>
			</Button>
		</div>
	{:else}
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
			{#each sortedColors as color ( color.id )}
				<ColorCardAdmin
					{ color }
					onEdit={ handleOpenEdit }
					onDelete={ handleOpenDelete }
				/>
			{/each}
		</div>
	{/if}
</div>

<ColorDialog
	open={ isColorDialogOpen }
	color={ selectedColor }
	isPending={ createColorMutation.isPending || updateColorMutation.isPending }
	onSubmit={ handleDialogSubmit }
	onClose={ () => { isColorDialogOpen = false; selectedColor = null; } }
/>

<DeleteColorDialog
	open={ isDeleteDialogOpen }
	color={ colorToDelete }
	isPending={ deleteColorMutation.isPending }
	onConfirm={ async ( id: string ) => { await deleteColorMutation.mutateAsync( id ); } }
	onClose={ () => { isDeleteDialogOpen = false; colorToDelete = null; } }
/>

<ExportDialog
	open={ isExportDialogOpen }
	title="Exportar Catálogo de Colores"
	description="Descarga el listado de colores con sus familias y códigos hexadecimales."
	totalCurrent={ sortedColors.length }
	onclose={ () => ( isExportDialogOpen = false ) }
	onExportServer={ async ( format ) => {
		await downloadColorsExportServer( format, {
			query       : filters.query || undefined,
			status      : filters.status !== 'ALL' ? filters.status : undefined,
			colorFamily : filters.colorFamily !== 'ALL' ? filters.colorFamily : undefined,
		});
	} }
/>
