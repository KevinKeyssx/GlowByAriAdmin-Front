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
	import type { ProductWithRelations } from '$lib/types/product';
	import type { ProductFilterState } from '$lib/types/filters';
	import { exportProductsClientSideExcel, exportProductsClientSidePdf } from '$lib/utils/export-products';
	import { downloadProductsExportServer } from '$lib/services/product.service';

	interface Props {
		open            : boolean;
		onclose         : () => void;
		currentProducts : ProductWithRelations[];
		filters         : ProductFilterState;
	}

	let {
		open,
		onclose,
		currentProducts,
		filters,
	}: Props = $props();

	type ExportFormat = 'excel' | 'pdf';
	type ExportScope = 'client' | 'server';

	let selectedFormat = $state<ExportFormat>( 'excel' );
	let selectedScope = $state<ExportScope>( 'client' );
	let isExporting = $state<boolean>( false );

	const handleDownload = async (): Promise<void> => {
		isExporting = true;
		try {
			if ( selectedScope === 'client' ) {
				if ( currentProducts.length === 0 ) {
					toast.error( 'No hay prendas visibles en pantalla para exportar' );
					isExporting = false;
					return;
				}

				if ( selectedFormat === 'excel' ) {
					exportProductsClientSideExcel( currentProducts, `productos-pantalla-${ Date.now() }.xlsx` );
				} else {
					exportProductsClientSidePdf( currentProducts, `productos-pantalla-${ Date.now() }.pdf` );
				}
				toast.success( 'Reporte generado y descargado exitosamente' );
				onclose();
			} else {
				await downloadProductsExportServer( selectedFormat, {
					status          : filters.status,
					query           : filters.query,
					genders         : filters.genders,
					categorySlug    : filters.categorySlug,
					subcategorySlug : filters.subcategorySlug,
					brandSlugs      : filters.brandSlugs,
					colorFamilies   : filters.colorFamilies,
					attributes      : filters.attributes,
					priceMin        : filters.priceMin,
					priceMax        : filters.priceMax,
					onlyOnSale      : filters.onlyOnSale,
					onlyInStock     : filters.onlyInStock,
					sort            : filters.sort,
				});
				toast.success( 'Catálogo del servidor descargado exitosamente' );
				onclose();
			}
		} catch ( error: unknown ) {
			const msg: string = error instanceof Error ? error.message : 'Error al procesar la exportación';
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
						Exportar Catálogo de Productos
					</h3>
					<p class="text-xs text-secondary">
						Selecciona el formato y la modalidad de descarga.
					</p>
				</div>
				<button
					type="button"
					onclick={ onclose }
					class="p-2 rounded-2xl bg-subtle text-secondary hover:text-primary transition-colors cursor-pointer"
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
						class="glow-interactive group flex items-center gap-3 p-3.5 rounded-2xl border text-left cursor-pointer { selectedFormat === 'excel' ? 'border-emerald-400/60 bg-emerald-500/12 text-primary shadow-[0_0_16px_rgba(16,185,129,0.18)]' : 'glow-pill-soft-hover bg-subtle border-border text-secondary' }"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<div class="glow-icon-box relative z-10 w-9 h-9 rounded-xl flex items-center justify-center { selectedFormat === 'excel' ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-500' : 'bg-elevated text-secondary' }">
							<FileSpreadsheet class="w-5 h-5" />
						</div>
						<div class="relative z-10">
							<p class="font-bold text-xs text-primary">Excel (.xlsx)</p>
							<p class="text-[10px] text-secondary">Hoja de cálculo</p>
						</div>
					</button>

					<button
						type="button"
						onclick={ () => ( selectedFormat = 'pdf' ) }
						class="glow-interactive group flex items-center gap-3 p-3.5 rounded-2xl border text-left cursor-pointer { selectedFormat === 'pdf' ? 'glow-pill-active text-white' : 'glow-pill-soft-hover bg-subtle border-border text-secondary' }"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<div class="glow-icon-box relative z-10 w-9 h-9 rounded-xl flex items-center justify-center { selectedFormat === 'pdf' ? 'glow-icon-box-active bg-white/20 border border-amber-200/60 text-white' : 'glow-icon-box-inactive bg-elevated text-secondary' }">
							<FileText class="w-5 h-5" />
						</div>
						<div class="relative z-10">
							<p class="font-bold text-xs { selectedFormat === 'pdf' ? 'text-white' : 'text-primary' }">PDF (.pdf)</p>
							<p class="text-[10px] { selectedFormat === 'pdf' ? 'text-white/85' : 'text-secondary' }">Documento tabular</p>
						</div>
					</button>
				</div>
			</div>

			<!-- 2. Modalidad de Descarga -->
			<div class="space-y-2">
				<span class="text-xs font-semibold text-secondary uppercase tracking-wider block">
					2. Modalidad de Descarga
				</span>
				<div class="space-y-2.5">
					<button
						type="button"
						onclick={ () => ( selectedScope = 'client' ) }
						class="glow-interactive group w-full flex items-start gap-3 p-3.5 rounded-2xl border text-left cursor-pointer { selectedScope === 'client' ? 'border-rose-400/60 bg-rose-500/10 text-primary shadow-[0_0_16px_rgba(244,114,182,0.18)]' : 'glow-pill-soft-hover bg-subtle border-border text-secondary' }"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<div class="glow-icon-box relative z-10 w-8 h-8 rounded-xl shrink-0 flex items-center justify-center { selectedScope === 'client' ? 'glow-pill-active text-white' : 'glow-icon-box-inactive bg-elevated text-secondary' }">
							<Monitor class="w-4 h-4" />
						</div>
						<div class="space-y-0.5">
							<div class="flex items-center gap-2">
								<p class="font-bold text-xs text-primary">Vista en Pantalla</p>
								<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-500 font-semibold">
									Por defecto
								</span>
							</div>
							<p class="text-[11px] text-secondary leading-relaxed">
								Descarga rápida generada en el frontend con las { currentProducts.length } prendas actualmente visibles.
							</p>
						</div>
					</button>

					<button
						type="button"
						onclick={ () => ( selectedScope = 'server' ) }
						class="glow-interactive group w-full flex items-start gap-3 p-3.5 rounded-2xl border text-left cursor-pointer { selectedScope === 'server' ? 'border-rose-400/60 bg-rose-500/10 text-primary shadow-[0_0_16px_rgba(244,114,182,0.18)]' : 'glow-pill-soft-hover bg-subtle border-border text-secondary' }"
					>
						<span aria-hidden="true" class="glow-shimmer"></span>
						<div class="glow-icon-box relative z-10 w-8 h-8 rounded-xl shrink-0 flex items-center justify-center { selectedScope === 'server' ? 'glow-pill-active text-white' : 'glow-icon-box-inactive bg-elevated text-secondary' }">
							<Server class="w-4 h-4" />
						</div>
						<div class="space-y-0.5">
							<p class="font-bold text-xs text-primary">Catálogo Completo (Servidor)</p>
							<p class="text-[11px] text-secondary leading-relaxed">
								Procesa en el backend todo el conjunto de prendas coincidentes con los filtros actuales (o todo el catálogo si no hay filtros).
							</p>
						</div>
					</button>
				</div>
			</div>

			<!-- Actions -->
			<div class="flex items-center justify-end gap-3 pt-3 border-t border-border">
				<Button
					variant="ghost"
					size="sm"
					onclick={ onclose }
					disabled={ isExporting }
				>
					Cancelar
				</Button>

				<Button
					variant="primary"
					size="md"
					onclick={ handleDownload }
					disabled={ isExporting }
					class="gap-2 shadow-lg shadow-rose-500/20"
				>
					{#if ( isExporting )}
						<Loader2 class="w-4 h-4 animate-spin" />
						<span>Generando...</span>
					{:else}
						<Download class="w-4 h-4" />
						<span>Descargar Archivo</span>
					{/if}
				</Button>
			</div>
		</div>
	</div>
{/if}
