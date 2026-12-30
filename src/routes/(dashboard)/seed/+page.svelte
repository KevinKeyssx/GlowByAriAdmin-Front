<script lang="ts">
    import { goto }     from '$app/navigation';
    import { onMount }  from 'svelte';

    import {
		Database,
		DatabaseZap,
		Trash2,
		RotateCcw,
		Zap,
		CheckCircle2,
		Clock,
		Package,
		Tag,
		FolderTree,
		Sliders,
	}                           from '@lucide/svelte';
	import { useQueryClient }   from '@tanstack/svelte-query';
	import toast                from 'svelte-5-french-toast';

	import {
        populateSeed,
		clearSeed,
		resetSeed,
	}                           from '$lib/services/seed.service';
    import { clientEnv }        from '$lib/config/client-env';
	import type { SeedResult }  from '$lib/types/seed';
	import SeedActionCard       from '$lib/components/seed/SeedActionCard.svelte';
	import ConfirmSeedDialog    from '$lib/components/seed/ConfirmSeedDialog.svelte';


    const queryClient = useQueryClient();


    onMount( async (): Promise<void> => {
		if ( !clientEnv.IS_DEV ) {
			await goto( '/dashboard' );
			toast.error( 'La sección de Seed Data solo está disponible en entorno de desarrollo.' );
		}
	});

	let isPending       = $state<boolean>( false );
	let activeAction    = $state<'populate' | 'clear' | 'reset' | null>( null );
	let confirmAction   = $state<'clear' | 'reset' | null>( null );
	let lastResult      = $state<SeedResult | null>( null );


    const invalidateAllCaches = async (): Promise<void> => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: [ 'products' ] }),
			queryClient.invalidateQueries({ queryKey: [ 'categories' ] }),
			queryClient.invalidateQueries({ queryKey: [ 'subcategories' ] }),
			queryClient.invalidateQueries({ queryKey: [ 'brands' ] }),
			queryClient.invalidateQueries({ queryKey: [ 'attributes' ] }),
		]);
	};


    const handleExecutePopulate = async (): Promise<void> => {
		isPending       = true;
		activeAction    = 'populate';

        try {
			const res: SeedResult = await populateSeed();

            lastResult = res;

            toast.success( res.message || 'Datos de prueba insertados con éxito' );

            await invalidateAllCaches();
		} catch ( error: unknown ) {
			const msg: string = error instanceof Error ? error.message : 'Error al poblar la base de datos';

            toast.error( msg );
		} finally {
			isPending       = false;
			activeAction    = null;
		}
	};


    const handleExecuteClear = async (): Promise<void> => {
		isPending       = true;
		activeAction    = 'clear';
		try {
			const res: SeedResult = await clearSeed();

            lastResult = res;

            toast.success( res.message || 'Base de datos vaciada con éxito' );

            await invalidateAllCaches();

            confirmAction = null;
		} catch ( error: unknown ) {
			const msg: string = error instanceof Error ? error.message : 'Error al vaciar la base de datos';

            toast.error( msg );
		} finally {
			isPending       = false;
			activeAction    = null;
		}
	};


    const handleExecuteReset = async (): Promise<void> => {
		isPending       = true;
		activeAction    = 'reset';

        try {
			const res: SeedResult = await resetSeed();

            lastResult = res;

            toast.success( res.message || 'Base de datos restablecida y repoblada con éxito' );

            await invalidateAllCaches();

            confirmAction = null;
		} catch ( error: unknown ) {
			const msg: string = error instanceof Error ? error.message : 'Error al restablecer la base de datos';

            toast.error( msg );
		} finally {
			isPending       = false;
			activeAction    = null;
		}
	};


    const handleConfirmModal = async (): Promise<void> => {
		if ( confirmAction === 'clear' ) {
			await handleExecuteClear();
		} else if ( confirmAction === 'reset' ) {
			await handleExecuteReset();
		}
	};
</script>

<svelte:head>
	<title>Seed Data (Dev Only) | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-8 max-w-5xl mx-auto">
	<!-- Page Header -->
	<div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-border/60">
		<div class="space-y-1">
			<div class="inline-flex items-center gap-2 text-rose-500 font-semibold text-xs tracking-wider uppercase">
				<Database class="w-4 h-4" />
				<span>Herramientas de Base de Datos</span>
			</div>

			<h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500">
				Seed Data
			</h1>

            <p class="text-xs sm:text-sm text-secondary">
				Puebla, restablece o limpia datos iniciales de prueba para verificar el comportamiento de los catálogos.
			</p>
		</div>

		<div>
			<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
				<Zap class="w-3.5 h-3.5" />

                <span>Modo Desarrollo Activo</span>
			</span>
		</div>
	</div>

	<!-- 3 Action Cards Grid -->
	<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
		<!-- Action 1: Populate (Crear data) -->
		<SeedActionCard
			title="Poblar Catálogo"
			description="Inserta las marcas, categorías, subcategorías, atributos, prendas, variantes e imágenes iniciales de prueba."
			badgeText="Crear Data"
			badgeVariant="success"
			buttonText="Poblar Catálogo"
			buttonClass="!bg-none bg-linear-to-r from-emerald-600 via-emerald-500 to-teal-500 border-emerald-300/40 text-white shadow-[0_6px_18px_-2px_rgba(16,185,129,0.4)]"
			icon={ DatabaseZap }
			isPending={ isPending && activeAction === 'populate' }
			onAction={ handleExecutePopulate }
		/>

		<!-- Action 2: Clear (Eliminar data) -->
		<SeedActionCard
			title="Limpiar Catálogo"
			description="Elimina permanentemente todos los datos de prueba de prendas, variantes, taxonomía y marcas de catálogo."
			badgeText="Eliminar Data"
			badgeVariant="danger"
			buttonText="Limpiar Base de Datos"
			buttonClass="!bg-none glow-gold-pill-active text-white"
			icon={ Trash2 }
			isPending={ isPending && activeAction === 'clear' }
			onAction={ () => ( confirmAction = 'clear' ) }
		/>

		<!-- Action 3: Reset (Ambos a la vez: Clear + Populate) -->
		<SeedActionCard
			title="Restablecer (Reset)"
			description="Ejecuta un vaciado total de la base de datos e inmediatamente repuebla todos los datos frescos de una sola vez."
			badgeText="Ambos a la vez"
			badgeVariant="rose"
			buttonText="Restablecer y Repoblar"
			buttonClass=""
			icon={ RotateCcw }
			isPending={ isPending && activeAction === 'reset' }
			onAction={ () => ( confirmAction = 'reset' ) }
		/>
	</div>

	<!-- Execution Results Panel -->
	{#if ( lastResult )}
		<div class="glow-surface-panel p-6 bg-subtle border rounded-3xl space-y-4 animate-fade-in">
			<div class="flex items-center justify-between pb-3 border-b border-border/60">
				<div class="flex items-center gap-2">
					<CheckCircle2 class="w-5 h-5 text-emerald-500" />
					<h3 class="font-bold text-sm text-gold-500">Resultado de la Última Operación</h3>
				</div>

				<div class="flex items-center gap-1.5 text-xs text-muted-text">
					<Clock class="w-3.5 h-3.5" />
					<span>{ new Date( lastResult.timestamp ).toLocaleTimeString( 'es-CL' ) }</span>
				</div>
			</div>

			<p class="text-xs font-medium text-secondary">
				{ lastResult.message }
			</p>

			{#if ( lastResult.details )}
				<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
					<div class="p-3 bg-elevated rounded-2xl border border-border flex items-center gap-3">
						<Tag class="w-4 h-4 text-rose-500 shrink-0" />
						<div>
							<span class="block text-xs font-bold text-gold-500">{ lastResult.details.brands ?? 0 }</span>
							<span class="block text-[10px] text-secondary">Marcas</span>
						</div>
					</div>

					<div class="p-3 bg-elevated rounded-2xl border border-border flex items-center gap-3">
						<FolderTree class="w-4 h-4 text-rose-500 shrink-0" />
						<div>
							<span class="block text-xs font-bold text-gold-500">{ ( lastResult.details.categories ?? 0 ) + ( lastResult.details.subcategories ?? 0 ) }</span>
							<span class="block text-[10px] text-secondary">Categorías</span>
						</div>
					</div>

					<div class="p-3 bg-elevated rounded-2xl border border-border flex items-center gap-3">
						<Package class="w-4 h-4 text-rose-500 shrink-0" />
						<div>
							<span class="block text-xs font-bold text-gold-500">{ lastResult.details.products ?? 0 }</span>
							<span class="block text-[10px] text-secondary">Prendas</span>
						</div>
					</div>

					<div class="p-3 bg-elevated rounded-2xl border border-border flex items-center gap-3">
						<Sliders class="w-4 h-4 text-rose-500 shrink-0" />
						<div>
							<span class="block text-xs font-bold text-gold-500">{ lastResult.details.variants ?? 0 }</span>
							<span class="block text-[10px] text-secondary">Variantes</span>
						</div>
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

<!-- Confirmation Modal for Destructive Seed Actions -->
<ConfirmSeedDialog
	open={ confirmAction !== null }
	action={ confirmAction }
	{ isPending }
	onConfirm={ handleConfirmModal }
	onClose={ () => ( confirmAction = null ) }
/>
