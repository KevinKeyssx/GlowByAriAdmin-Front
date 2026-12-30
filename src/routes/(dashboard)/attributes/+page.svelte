<script lang="ts">
	import {
		SlidersVertical,
		Tag,
		Plus,
		CircleAlert,
	}               from '@lucide/svelte';
	import {
        createQuery,
        createMutation,
        useQueryClient
    }               from '@tanstack/svelte-query';
	import toast    from 'svelte-5-french-toast';

	import {
		getAttributeDefinitions,
		createAttributeDefinition,
		updateAttributeDefinition,
		deleteAttributeDefinition,
		exportAttributeDefinitions,
		getAttributeOptions,
		createAttributeOption,
		updateAttributeOption,
		deleteAttributeOption,
		exportAttributeOptions,
	}                                   from '$lib/services/attribute.service';
	import type {
		AttributeDefinition,
		AttributeOption,
		FilterAttributeDefinitionsParams,
		FilterAttributeOptionsParams,
		CreateAttributeDefinitionPayload,
		UpdateAttributeDefinitionPayload,
		CreateAttributeOptionPayload,
		UpdateAttributeOptionPayload,
	}                                       from '$lib/types/attribute';
    import Tabs, { type TabItem }           from '$lib/components/ui/Tabs.svelte';
    import Button                           from '$lib/components/ui/Button.svelte';
	import Skeleton                         from '$lib/components/ui/Skeleton.svelte';
	import ExportActions                    from '$lib/components/ui/ExportActions.svelte';
	import { authStore }                    from '$lib/stores/auth.svelte';
	import AttributeFilters                 from '$lib/components/attributes/AttributeFilters.svelte';
	import AttributeOptionFilters           from '$lib/components/attributes/AttributeOptionFilters.svelte';
	import AttributeDefinitionCardAdmin     from '$lib/components/attributes/AttributeDefinitionCardAdmin.svelte';
	import AttributeOptionCardAdmin         from '$lib/components/attributes/AttributeOptionCardAdmin.svelte';
	import AttributeDefinitionDialog        from '$lib/components/attributes/AttributeDefinitionDialog.svelte';
	import AttributeOptionDialog            from '$lib/components/attributes/AttributeOptionDialog.svelte';
	import DeleteAttributeDefinitionDialog  from '$lib/components/attributes/DeleteAttributeDefinitionDialog.svelte';
	import DeleteAttributeOptionDialog      from '$lib/components/attributes/DeleteAttributeOptionDialog.svelte';


    type ActiveTab = 'definitions' | 'options';


    let activeTab = $state<ActiveTab>( 'definitions' );

	// Filter states
	let definitionFilters = $state<FilterAttributeDefinitionsParams>({
		query        : '',
		status       : 'ALL',
		isFilterable : 'ALL',
		sort         : 'nombre-asc',
	});


    let optionFilters = $state<FilterAttributeOptionsParams>({
		query       : '',
		attributeId : undefined,
		status      : 'ALL',
		sort        : 'nombre-asc',
	});

	// Dialog states: Definitions
	let isDefinitionDialogOpen          = $state<boolean>( false );
	let selectedDefinition              = $state<AttributeDefinition | null>( null );
	let isDeleteDefinitionDialogOpen    = $state<boolean>( false );
	let definitionToDelete              = $state<AttributeDefinition | null>( null );

	// Dialog states: Options
	let isOptionDialogOpen          = $state<boolean>( false );
	let selectedOption              = $state<AttributeOption | null>( null );
	let fixedAttributeIdForOption   = $state<string | null>( null );
	let isDeleteOptionDialogOpen    = $state<boolean>( false );
	let optionToDelete              = $state<AttributeOption | null>( null );


    const queryClient = useQueryClient();

	// TanStack Queries
	const definitionsQuery = createQuery( () => ({
		queryKey : [
			'attribute-definitions',
			{
				query        : definitionFilters.query,
				status       : definitionFilters.status,
				isFilterable : definitionFilters.isFilterable,
				sort         : definitionFilters.sort,
			},
		],
		queryFn : async (): Promise<AttributeDefinition[]> => {
			return await getAttributeDefinitions({
				query        : definitionFilters.query || undefined,
				status       : definitionFilters.status,
				isFilterable : definitionFilters.isFilterable,
				sort         : definitionFilters.sort,
			});
		},
	}));


    const optionsQuery = createQuery( () => ({
		queryKey : [
			'attribute-options',
			{
				query       : optionFilters.query,
				attributeId : optionFilters.attributeId,
				status      : optionFilters.status,
				sort        : optionFilters.sort,
			},
		],
		queryFn : async (): Promise<AttributeOption[]> => {
			return await getAttributeOptions({
				query       : optionFilters.query || undefined,
				attributeId : optionFilters.attributeId,
				status      : optionFilters.status,
				sort        : optionFilters.sort,
			});
		},
	}));

	// Mutations: Definition
	const createDefinitionMutation = createMutation( () => ({
		mutationFn : async ( payload: CreateAttributeDefinitionPayload ): Promise<AttributeDefinition> => {
			return await createAttributeDefinition( payload );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Atributo creado exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'attribute-options' ] }),
			]);

            isDefinitionDialogOpen  = false;
			selectedDefinition      = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al crear atributo';
			toast.error( msg );
		},
	}));


    const updateDefinitionMutation = createMutation( () => ({
		mutationFn : async ( payload: { id: string; dto: UpdateAttributeDefinitionPayload } ): Promise<AttributeDefinition> => {
			return await updateAttributeDefinition( payload.id, payload.dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Atributo actualizado exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'attribute-options' ] }),
			]);

            isDefinitionDialogOpen  = false;
			selectedDefinition      = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al actualizar atributo';
			toast.error( msg );
		},
	}));


    const deleteDefinitionMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteAttributeDefinition( id, authStore.user?.id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Atributo eliminado exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'attribute-options' ] }),
			]);

            isDeleteDefinitionDialogOpen    = false;
			definitionToDelete              = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al eliminar atributo';
			toast.error( msg );
		},
	}));

	// Mutations: Option
	const createOptionMutation = createMutation( () => ({
		mutationFn : async ( payload: CreateAttributeOptionPayload ): Promise<AttributeOption> => {
			return await createAttributeOption( payload );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Opción creada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'attribute-options' ] }),
			]);

            isOptionDialogOpen          = false;
			selectedOption              = null;
			fixedAttributeIdForOption   = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al crear opción';
			toast.error( msg );
		},
	}));


    const updateOptionMutation = createMutation( () => ({
		mutationFn : async ( payload: { id: string; dto: UpdateAttributeOptionPayload } ): Promise<AttributeOption> => {
			return await updateAttributeOption( payload.id, payload.dto );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Opción actualizada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'attribute-options' ] }),
			]);

            isOptionDialogOpen          = false;
			selectedOption              = null;
			fixedAttributeIdForOption   = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al actualizar opción';
			toast.error( msg );
		},
	}));


    const deleteOptionMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteAttributeOption( id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Opción eliminada exitosamente' );

            await Promise.all([
				queryClient.invalidateQueries({ queryKey: [ 'attribute-definitions' ] }),
				queryClient.invalidateQueries({ queryKey: [ 'attribute-options' ] }),
			]);

            isDeleteOptionDialogOpen    = false;
			optionToDelete              = null;
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al eliminar opción';
			toast.error( msg );
		},
	}));

	// Handlers: Definition
	const handleOpenCreateDefinition = (): void => {
		selectedDefinition      = null;
		isDefinitionDialogOpen  = true;
	};


    const handleOpenEditDefinition = ( def: AttributeDefinition ): void => {
		selectedDefinition      = def;
		isDefinitionDialogOpen  = true;
	};


    const handleOpenDeleteDefinition = ( def: AttributeDefinition ): void => {
		definitionToDelete              = def;
		isDeleteDefinitionDialogOpen    = true;
	};


    const handleDefinitionDialogSubmit = async (
		payload: CreateAttributeDefinitionPayload | UpdateAttributeDefinitionPayload
	): Promise<void> => {
		if ( selectedDefinition ) {
			await updateDefinitionMutation.mutateAsync({
				id  : selectedDefinition.id,
				dto : payload as UpdateAttributeDefinitionPayload,
			});
		} else {
			await createDefinitionMutation.mutateAsync( payload as CreateAttributeDefinitionPayload );
		}
	};

	// Handlers: Option
	const handleOpenCreateOption = ( attrId?: string ): void => {
		selectedOption              = null;
		fixedAttributeIdForOption   = attrId ?? null;
		isOptionDialogOpen          = true;
	};


    const handleOpenEditOption = ( opt: AttributeOption ): void => {
		selectedOption              = opt;
		fixedAttributeIdForOption   = opt.attributeId;
		isOptionDialogOpen          = true;
	};


    const handleOpenDeleteOption = ( opt: AttributeOption ): void => {
		optionToDelete              = opt;
		isDeleteOptionDialogOpen    = true;
	};


    const handleOptionDialogSubmit = async (
		payload: CreateAttributeOptionPayload | UpdateAttributeOptionPayload
	): Promise<void> => {
		if ( selectedOption ) {
			await updateOptionMutation.mutateAsync({
				id  : selectedOption.id,
				dto : payload as UpdateAttributeOptionPayload,
			});
		} else {
			await createOptionMutation.mutateAsync( payload as CreateAttributeOptionPayload );
		}
	};

	// Handlers: Export
	const handleExportDefinitionsServer = async ( format: 'excel' | 'pdf' ): Promise<void> => {
		const blob: Blob = await exportAttributeDefinitions( format, {
			query        : definitionFilters.query,
			status       : definitionFilters.status,
			isFilterable : definitionFilters.isFilterable,
		});

        const url   : string            = window.URL.createObjectURL( blob );
		const a     : HTMLAnchorElement = document.createElement( 'a' );

        a.href      = url;
		a.download  = `atributos-${ Date.now() }.${ format === 'pdf' ? 'pdf' : 'xlsx' }`;

        document.body.appendChild( a );

        a.click();
		a.remove();

        window.URL.revokeObjectURL( url );
	};


    const handleExportOptionsServer = async ( format: 'excel' | 'pdf' ): Promise<void> => {
		const blob: Blob = await exportAttributeOptions( format, {
			query       : optionFilters.query,
			attributeId : optionFilters.attributeId,
			status      : optionFilters.status,
		});

        const url   : string            = window.URL.createObjectURL( blob );
		const a     : HTMLAnchorElement = document.createElement( 'a' );

        a.href      = url;
		a.download  = `opciones-atributos-${ Date.now() }.${ format === 'pdf' ? 'pdf' : 'xlsx' }`;

        document.body.appendChild( a );

        a.click();
		a.remove();

        window.URL.revokeObjectURL( url );
	};

	// Data lists
	const rawDefinitions    = $derived<AttributeDefinition[]>( definitionsQuery.data ?? [] );
	const rawOptions        = $derived<AttributeOption[]>( optionsQuery.data ?? [] );

	const tabItems = $derived<TabItem[]>([
		{
			id    : 'definitions',
			label : 'Atributos',
			count : rawDefinitions.length,
			icon  : SlidersVertical,
		},
		{
			id    : 'options',
			label : 'Todas las Opciones',
			count : rawOptions.length,
			icon  : Tag,
		},
	]);
</script>

<svelte:head>
	<title>Atributos de Producto | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8">
	<!-- Page Header -->
	<div class="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-2">
		<div class="space-y-1">
			<div class="inline-flex items-center gap-2 text-rose-500 font-semibold text-xs tracking-wider uppercase">
				<SlidersVertical class="w-4 h-4" />
				<span>Estructura Taxonómica</span>
			</div>

            <h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500">
				Atributos de Producto
			</h1>

            <p class="text-xs sm:text-sm text-secondary">
				Define especificaciones técnicas como materiales, estilos y tipos de corte.
			</p>
		</div>

		<!-- Action Buttons -->
		<div class="flex items-center gap-3">
			{#if ( activeTab === 'definitions' )}
				<ExportActions
					title           = "Exportar Atributos"
					description     = "Descarga el catálogo completo de definiciones de atributos."
					totalCurrent    = { rawDefinitions.length }
					onExportServer  = { handleExportDefinitionsServer }
				/>

				<Button
					variant = "primary"
					size    = "md"
					onclick = { handleOpenCreateDefinition }
					class   = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
				>
					<Plus class="w-4 h-4" />

                    <span>Nuevo Atributo</span>
				</Button>
			{:else}
				<ExportActions
					title           = "Exportar Opciones de Atributos"
					description     = "Descarga el catálogo completo de opciones y valores de atributos."
					totalCurrent    = { rawOptions.length }
					onExportServer  = { handleExportOptionsServer }
				/>

				<Button
					variant = "primary"
					size    = "md"
					onclick = { () => handleOpenCreateOption() }
					class   = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
				>
					<Plus class="w-4 h-4" />

                    <span>Nueva Opción</span>
				</Button>
			{/if}
		</div>
	</div>

	<!-- Floating Tabs Bar (Componente Reutilizable) -->
	<Tabs
		tabs={ tabItems }
		bind:activeTab={ activeTab }
	/>

	<!-- Main Content (Horizontal Filters + 4-Col Grid) -->
	<div class="space-y-6">
		<!-- Horizontal Filters Bar -->
		{#if ( activeTab === 'definitions' )}
			<AttributeFilters
				filters     = { definitionFilters }
				totalCount  = { rawDefinitions.length }
				onchange    = { ( updated ) => { definitionFilters = { ...definitionFilters, ...updated };}}
				onreset     = { () => {
					definitionFilters = {
						query        : '',
						status       : 'ALL',
						isFilterable : 'ALL',
						sort         : 'nombre-asc',
					};
				}}
			/>
		{:else}
			<AttributeOptionFilters
				filters     = { optionFilters }
				definitions = { rawDefinitions }
				totalCount  = { rawOptions.length }
				onchange    = { ( updated ) => { optionFilters = { ...optionFilters, ...updated }}}
				onreset={ () => {
					optionFilters = {
						query       : '',
						attributeId : undefined,
						status      : 'ALL',
						sort        : 'nombre-asc',
					};
				}}
			/>
		{/if}

		<!-- Cards Grid -->
		<div class="w-full">
			{#if ( activeTab === 'definitions' )}
				<!-- TAB 1: DEFINITIONS -->
				{#if ( definitionsQuery.isLoading )}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each [ 1, 2, 3, 4, 5, 6, 7, 8 ] as item ( item )}
							<div class="p-6 rounded-3xl bg-subtle border border-border space-y-4">

                                <Skeleton class="h-6 w-3/4 rounded-xl" />

                                <Skeleton class="h-4 w-1/2 rounded-lg" />

                                <div class="flex gap-2 pt-4 border-t border-border">
									<Skeleton class="h-6 w-16 rounded-full" />

                                    <Skeleton class="h-6 w-20 rounded-full" />
								</div>
							</div>
						{/each}
					</div>
				{:else if ( definitionsQuery.isError )}
					<div class="p-8 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-center space-y-3">

                        <CircleAlert class="w-8 h-8 text-rose-500 mx-auto" />

                        <p class="text-sm font-semibold text-rose-400">
							{ definitionsQuery.error instanceof Error ? definitionsQuery.error.message : 'Error al cargar atributos' }
						</p>

                        <Button
							variant = "secondary"
							size    = "sm"
							onclick = { () => definitionsQuery.refetch() }
						>
							Reintentar
						</Button>
					</div>
				{:else if ( rawDefinitions.length === 0 )}
					<div class="p-12 rounded-3xl bg-subtle border border-border text-center space-y-4">
						<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<SlidersVertical class="w-8 h-8 opacity-80" />
						</div>

                        <div class="space-y-1 max-w-sm mx-auto">
							<h3 class="font-bold text-gold-500">No se encontraron atributos</h3>

                            <p class="text-xs text-secondary leading-relaxed">
								No hay registros que coincidan con los filtros aplicados o aún no has creado atributos.
							</p>
						</div>

                        <Button
							variant = "primary"
							size    = "md"
							onclick = { handleOpenCreateDefinition }
							class   = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
						>
							<Plus class="w-4 h-4" />
							<span>Crear Primer Atributo</span>
						</Button>
					</div>
				{:else}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each rawDefinitions as attribute ( attribute.id )}
							<AttributeDefinitionCardAdmin
								{ attribute }
								userRole        = { authStore.user?.role }
								onEdit          = { handleOpenEditDefinition }
								onDelete        = { handleOpenDeleteDefinition }
								onAddOption     = { ( def ) => handleOpenCreateOption( def.id ) }
								onEditOption    = { handleOpenEditOption }
								onDeleteOption  = { handleOpenDeleteOption }
							/>
						{/each}
					</div>
				{/if}
			{:else}
				<!-- TAB 2: OPTIONS -->
				{#if ( optionsQuery.isLoading )}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each [ 1, 2, 3, 4, 5, 6, 7, 8 ] as item ( item )}
							<div class="p-6 rounded-3xl bg-subtle border border-border space-y-4">
								<Skeleton class="h-5 w-2/3 rounded-xl" />

                                <Skeleton class="h-4 w-1/3 rounded-lg" />

                                <Skeleton class="h-8 w-full rounded-2xl pt-2" />
							</div>
						{/each}
					</div>
				{:else if ( optionsQuery.isError )}
					<div class="p-8 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-center space-y-3">
						<CircleAlert class="w-8 h-8 text-rose-500 mx-auto" />

                        <p class="text-sm font-semibold text-rose-400">
							{ optionsQuery.error instanceof Error ? optionsQuery.error.message : 'Error al cargar opciones de atributos' }
						</p>

                        <Button
							variant = "secondary"
							size    = "sm"
							onclick = { () => optionsQuery.refetch() }
						>
							Reintentar
						</Button>
					</div>
				{:else if ( rawOptions.length === 0 )}
					<div class="p-12 rounded-3xl bg-subtle border border-border text-center space-y-4">
						<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
							<Tag class="w-8 h-8 opacity-80" />
						</div>

                        <div class="space-y-1 max-w-sm mx-auto">
							<h3 class="font-bold text-gold-500">No se encontraron opciones</h3>

                            <p class="text-xs text-secondary leading-relaxed">
								No hay valores registrados que coincidan con los filtros aplicados.
							</p>
						</div>

                        <Button
							variant = "primary"
							size    = "md"
							onclick = { () => handleOpenCreateOption() }
							class   = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
						>
							<Plus class="w-4 h-4" />
							<span>Crear Primera Opción</span>
						</Button>
					</div>
				{:else}
					<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{#each rawOptions as option ( option.id )}
							<AttributeOptionCardAdmin
								{ option }
								onEdit      = { handleOpenEditOption }
								onDelete    = { handleOpenDeleteOption }
							/>
						{/each}
					</div>
				{/if}
			{/if}
		</div>
	</div>
</div>

<!-- Diálogos de Gestión -->
<AttributeDefinitionDialog
	open        = { isDefinitionDialogOpen }
	definition  = { selectedDefinition }
	isPending   = { createDefinitionMutation.isPending || updateDefinitionMutation.isPending }
	onSubmit    = { handleDefinitionDialogSubmit }
	onClose     = { () => {
		isDefinitionDialogOpen  = false;
		selectedDefinition      = null;
	} }
/>

<AttributeOptionDialog
	open                = { isOptionDialogOpen }
	option              = { selectedOption }
	definitions         = { rawDefinitions }
	fixedAttributeId    = { fixedAttributeIdForOption }
	isPending           = { createOptionMutation.isPending || updateOptionMutation.isPending }
	onSubmit            = { handleOptionDialogSubmit }
	onClose             = { () => {
		isOptionDialogOpen          = false;
		selectedOption              = null;
		fixedAttributeIdForOption   = null;
	}}
/>

<DeleteAttributeDefinitionDialog
	open        = { isDeleteDefinitionDialogOpen }
	attribute   = { definitionToDelete }
	userRole    = { authStore.user?.role }
	isPending   = { deleteDefinitionMutation.isPending }
	onConfirm   = { async ( id ) => { await deleteDefinitionMutation.mutateAsync( id )}}
	onClose     = { () => {
		isDeleteDefinitionDialogOpen    = false;
		definitionToDelete              = null;
	}}
/>

<DeleteAttributeOptionDialog
	open        = { isDeleteOptionDialogOpen }
	option      = { optionToDelete }
	isPending   = { deleteOptionMutation.isPending }
	onConfirm   = { async ( id ) => { await deleteOptionMutation.mutateAsync( id )}}
	onClose     = { () => {
		isDeleteOptionDialogOpen    = false;
		optionToDelete              = null;
	}}
/>
