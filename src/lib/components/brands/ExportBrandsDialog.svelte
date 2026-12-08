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
	import Badge from '$lib/components/ui/Badge.svelte';
	import type { BrandWithCounts, BrandFilterState } from '$lib/types/brand';
	import {
		exportBrandsClientSideExcel,
		exportBrandsClientSidePdf,
	} from '$lib/utils/export-brands';
	import { downloadBrandsExportServer } from '$lib/services/brand.service';

	interface Props {
		open          : boolean;
		onclose       : () => void;
		currentBrands : BrandWithCounts[];
		filters       : BrandFilterState;
	}

	let {
		open,
		onclose,
		currentBrands,
		filters,
	}: Props = $props();

	let format = $state<'excel' | 'pdf'>( 'excel' );
	let source = $state<'client' | 'server'>( 'client' );
	let isExporting = $state<boolean>( false );

	const handleDownload = async (): Promise<void> => {
		isExporting = true;
		try {
			if ( source === 'client' ) {
				if ( currentBrands.length === 0 ) {
					toast.error( 'No hay marcas en pantalla para exportar' );
					return;
				}

				if ( format === 'excel' ) {
					exportBrandsClientSideExcel( currentBrands );
				} else {
					exportBrandsClientSidePdf( currentBrands );
				}
				toast.success( `Reporte de marcas (${ format.toUpperCase() }) generado exitosamente` );
				onclose();
			} else {
				await downloadBrandsExportServer( format, {
					query  : filters.query || undefined,
					status : filters.status !== 'ALL' ? filters.status : undefined,
				});
				toast.success( `Reporte descargado desde el servidor (${ format.toUpperCase() })` );
				onclose();
			}
		} catch ( error: unknown ) {
			const msg: string = error instanceof Error ? error.message : 'Error al exportar marcas';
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
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
						<Download class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">Exportar Marcas</h3>
						<p class="text-xs text-secondary">Descarga el catálogo de fabricantes y diseñadores</p>
					</div>
				</div>

				<button
					type="button"
					onclick={ onclose }
					class="p-2 text-secondary hover:text-primary rounded-xl hover:bg-subtle transition-colors focus:outline-none"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Options Form -->
			<div class="space-y-5">
				<!-- Format Selection -->
				<div class="space-y-2">
					<span class="block text-xs font-semibold text-primary">Formato de Archivo</span>
					<div class="grid grid-cols-2 gap-3">
						<button
							type="button"
							onclick={ () => ( format = 'excel' ) }
							class="glow-interactive group flex items-center gap-3 p-3.5 rounded-2xl border text-left cursor-pointer { format === 'excel' ? 'border-emerald-400/60 bg-emerald-500/12 text-primary shadow-[0_0_16px_rgba(16,185,129,0.18)]' : 'glow-pill-soft-hover border-border bg-subtle text-secondary' }"
						>
							<span aria-hidden="true" class="glow-shimmer"></span>
							<div class="glow-icon-box relative z-10 w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center shrink-0">
								<FileSpreadsheet class="w-4 h-4" />
							</div>
							<div class="relative z-10">
								<span class="block text-xs font-bold text-primary">Excel</span>
								<span class="block text-[10px] text-secondary">Hoja de cálculo (.xlsx)</span>
							</div>
						</button>

						<button
							type="button"
							onclick={ () => ( format = 'pdf' ) }
							class="glow-interactive group flex items-center gap-3 p-3.5 rounded-2xl border text-left cursor-pointer { format === 'pdf' ? 'glow-pill-active text-white' : 'glow-pill-soft-hover border-border bg-subtle text-secondary' }"
						>
							<span aria-hidden="true" class="glow-shimmer"></span>
							<div class="glow-icon-box relative z-10 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 { format === 'pdf' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-rose-500/10 border border-rose-400/25 text-rose-500' }">
								<FileText class="w-4 h-4" />
							</div>
							<div class="relative z-10">
								<span class="block text-xs font-bold { format === 'pdf' ? 'text-white' : 'text-primary' }">PDF</span>
								<span class="block text-[10px] { format === 'pdf' ? 'text-white/85' : 'text-secondary' }">Documento formal (.pdf)</span>
							</div>
						</button>
					</div>
				</div>

				<!-- Source Selection -->
				<div class="space-y-2">
					<span class="block text-xs font-semibold text-primary">Origen de los Datos</span>
					<div class="space-y-2">
						<label class="glow-interactive glow-pill-soft-hover flex items-start gap-3 p-3.5 rounded-2xl border bg-subtle cursor-pointer { source === 'client' ? 'border-rose-400/60 bg-rose-500/10 shadow-[0_0_14px_rgba(244,114,182,0.16)]' : 'border-border' }">
							<input
								type="radio"
								name="export-source"
								value="client"
								checked={ source === 'client' }
								onchange={ () => ( source = 'client' ) }
								class="mt-0.5 text-rose-500 focus:ring-rose-500"
							/>
							<div class="space-y-0.5">
								<div class="flex items-center gap-1.5">
									<Monitor class="w-3.5 h-3.5 text-rose-500" />
									<span class="text-xs font-bold text-primary">Lo que ves en pantalla</span>
									<Badge variant="rose" size="sm">{ currentBrands.length } marcas</Badge>
								</div>
								<p class="text-[11px] text-secondary leading-relaxed">
									Genera el archivo al instante con las marcas actualmente visibles y ordenadas.
								</p>
							</div>
						</label>

						<label class="glow-interactive glow-pill-soft-hover flex items-start gap-3 p-3.5 rounded-2xl border bg-subtle cursor-pointer { source === 'server' ? 'border-rose-400/60 bg-rose-500/10 shadow-[0_0_14px_rgba(244,114,182,0.16)]' : 'border-border' }">
							<input
								type="radio"
								name="export-source"
								value="server"
								checked={ source === 'server' }
								onchange={ () => ( source = 'server' ) }
								class="mt-0.5 text-rose-500 focus:ring-rose-500"
							/>
							<div class="space-y-0.5">
								<div class="flex items-center gap-1.5">
									<Server class="w-3.5 h-3.5 text-rose-500" />
									<span class="text-xs font-bold text-primary">Todo el catálogo desde el servidor</span>
								</div>
								<p class="text-[11px] text-secondary leading-relaxed">
									Solicita al backend generar el reporte aplicando los filtros activos sobre toda la base de datos.
								</p>
							</div>
						</label>
					</div>
				</div>
			</div>

			<!-- Actions -->
			<div class="pt-4 border-t border-border flex items-center justify-end gap-3">
				<Button
					type="button"
					variant="ghost"
					size="sm"
					onclick={ onclose }
					disabled={ isExporting }
				>
					Cancelar
				</Button>

				<Button
					type="button"
					variant="primary"
					size="sm"
					onclick={ handleDownload }
					disabled={ isExporting }
					class="gap-2 min-w-[120px]"
				>
					{#if ( isExporting )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Generando...</span>
					{:else}
						<Download class="w-4 h-4" />
						<span>Descargar</span>
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}
