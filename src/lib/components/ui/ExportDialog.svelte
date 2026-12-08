<script lang="ts">
	import {
		X,
		FileSpreadsheet,
		FileText,
		Download,
		Loader2,
		Monitor,
		Server,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';
	import Button from '$lib/components/ui/Button.svelte';

	interface Props {
		open            : boolean;
		title?          : string;
		description?    : string;
		totalCurrent    : number;
		onclose         : () => void;
		onExportClient? : ( format: 'excel' | 'pdf' ) => Promise<void> | void;
		onExportServer  : ( format: 'excel' | 'pdf' ) => Promise<void> | void;
	}

	let {
		open,
		title = 'Exportar Reporte',
		description = 'Elige el formato y el origen de los datos a exportar.',
		totalCurrent,
		onclose,
		onExportClient,
		onExportServer,
	}: Props = $props();

	type ExportFormat = 'excel' | 'pdf';
	type ExportScope = 'client' | 'server';

	let selectedFormat = $state<ExportFormat>( 'excel' );
	let selectedScope = $state<ExportScope>( 'server' );
	let isExporting = $state<boolean>( false );

	$effect( () => {
		if ( open ) {
			selectedScope = onExportClient ? 'client' : 'server';
		}
	});

	const handleDownload = async (): Promise<void> => {
		isExporting = true;
		try {
			if ( selectedScope === 'client' && onExportClient ) {
				if ( totalCurrent === 0 ) {
					toast.error( 'No hay registros visibles en pantalla para exportar' );
					isExporting = false;
					return;
				}
				await onExportClient( selectedFormat );
				toast.success( 'Reporte descargado exitosamente' );
				onclose();
			} else {
				await onExportServer( selectedFormat );
				toast.success( 'Reporte del servidor descargado exitosamente' );
				onclose();
			}
		} catch ( error: unknown ) {
			const msg: string = error instanceof Error ? error.message : 'Error al exportar reporte';
			toast.error( msg );
		} finally {
			isExporting = false;
		}
	};
</script>

{#if ( open )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="space-y-0.5">
					<h3 class="font-display font-bold text-lg text-gold-500">
						{ title }
					</h3>
					<p class="text-xs text-secondary">
						{ description }
					</p>
				</div>
				<button
					type="button"
					onclick={ onclose }
					class="glow-interactive glow-pill-soft-hover p-2 rounded-2xl bg-subtle border border-border text-secondary hover:text-rose-500 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- 1. Formato de Archivo -->
			<div class="space-y-2">
				<span class="text-xs font-semibold text-secondary uppercase tracking-wider block">
					1. Formato de Archivo
				</span>
				<div class="grid grid-cols-2 gap-3">
					<button
						type="button"
						onclick={ () => ( selectedFormat = 'excel' ) }
						class="glow-interactive group flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border text-center cursor-pointer { selectedFormat === 'excel' ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 font-semibold shadow-[0_0_18px_rgba(16,185,129,0.2)]' : 'glow-pill-soft-hover border-border bg-subtle text-secondary' }"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<span class="glow-icon-box relative z-10 w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
							<FileSpreadsheet class="w-5 h-5 text-emerald-500" />
						</span>
						<div class="relative z-10 space-y-0.5">
							<span class="text-xs block">Excel (.xlsx)</span>
							<span class="text-[10px] text-secondary block">Tabular completo</span>
						</div>
					</button>

					<button
						type="button"
						onclick={ () => ( selectedFormat = 'pdf' ) }
						class="glow-interactive group flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border text-center cursor-pointer { selectedFormat === 'pdf' ? 'glow-pill-active text-white font-semibold' : 'glow-pill-soft-hover border-border bg-subtle text-secondary' }"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<span class="glow-icon-box relative z-10 w-9 h-9 rounded-xl flex items-center justify-center { selectedFormat === 'pdf' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-rose-500/10 border border-rose-400/30 text-rose-500' }">
							<FileText class="w-5 h-5" />
						</span>
						<div class="relative z-10 space-y-0.5">
							<span class="text-xs block">PDF (.pdf)</span>
							<span class="text-[10px] block { selectedFormat === 'pdf' ? 'text-white/85' : 'text-secondary' }">Diseño formal</span>
						</div>
					</button>
				</div>
			</div>

			<!-- 2. Alcance de Exportación -->
			<div class="space-y-2">
				<span class="text-xs font-semibold text-secondary uppercase tracking-wider block">
					2. Alcance de los Datos
				</span>
				<div class="grid grid-cols-2 gap-3">
					{#if ( onExportClient )}
						<button
							type="button"
							onclick={ () => ( selectedScope = 'client' ) }
							class="glow-interactive group flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border text-center cursor-pointer { selectedScope === 'client' ? 'glow-pill-active text-white font-semibold' : 'glow-pill-soft-hover border-border bg-subtle text-secondary' }"
						>
							<span aria-hidden="true" class="glow-shimmer"></span>
							<span class="glow-icon-box relative z-10 w-9 h-9 rounded-xl flex items-center justify-center { selectedScope === 'client' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-rose-500/10 border border-rose-400/30 text-rose-500' }">
								<Monitor class="w-4 h-4" />
							</span>
							<div class="relative z-10 space-y-0.5">
								<span class="text-xs block">Vista Actual</span>
								<span class="text-[10px] block { selectedScope === 'client' ? 'text-white/85' : 'text-secondary' }">({ totalCurrent } en pantalla)</span>
							</div>
						</button>
					{/if}

					<button
						type="button"
						onclick={ () => ( selectedScope = 'server' ) }
						class="glow-interactive group flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border text-center cursor-pointer { !onExportClient ? 'col-span-2' : '' } { selectedScope === 'server' ? 'glow-pill-active text-white font-semibold' : 'glow-pill-soft-hover border-border bg-subtle text-secondary' }"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<span class="glow-icon-box relative z-10 w-9 h-9 rounded-xl flex items-center justify-center { selectedScope === 'server' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-rose-500/10 border border-rose-400/30 text-rose-500' }">
							<Server class="w-4 h-4" />
						</span>
						<div class="relative z-10 space-y-0.5">
							<span class="text-xs block">Servidor Central</span>
							<span class="text-[10px] block { selectedScope === 'server' ? 'text-white/85' : 'text-secondary' }">Con filtros aplicados</span>
						</div>
					</button>
				</div>
			</div>

			<!-- Actions -->
			<div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
				<Button
					type="button"
					variant="ghost"
					size="md"
					disabled={ isExporting }
					onclick={ onclose }
				>
					Cancelar
				</Button>

				<Button
					type="button"
					variant="primary"
					size="md"
					disabled={ isExporting }
					onclick={ handleDownload }
					class="gap-2"
				>
					{#if ( isExporting )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Generando...</span>
					{:else}
						<Download class="w-4 h-4" />
						<span>Descargar { selectedFormat.toUpperCase() }</span>
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}
