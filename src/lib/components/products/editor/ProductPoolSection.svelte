<script lang="ts">
	import {
		UploadCloud,
		ImagePlus,
		Trash2,
		Loader2,
		Images,
		AlertCircle,
		CheckCircle2,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';

	import Button from '$lib/components/ui/Button.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';
	import { resolveProductImageUrl } from '$lib/utils/product-images';
	import type {
		ProductImagePoolItem,
		ProductVariantWithImages,
	} from '$lib/types/product';
	import {
		MAX_PRODUCT_IMAGE_FILES,
		MAX_PRODUCT_IMAGE_SIZE_BYTES,
		formatFileSize,
		countLivePoolImageUsage,
		type DraftPoolImage,
		type StagedEditImage,
	} from './product-editor.types';

	interface Props {
		isEditMode         : boolean;
		productSlug        : string;
		draftImages        : DraftPoolImage[];
		livePoolImages     : ProductImagePoolItem[];
		liveVariants       : ProductVariantWithImages[];
		isUploadingPool    : boolean;
		deletingImageId    : string | null;
		onAddDraftFiles    : ( items: DraftPoolImage[] ) => void;
		onUpdateDraftAlt   : ( tempId: string, altText: string ) => void;
		onRemoveDraftImage : ( tempId: string ) => void;
		onUploadToLivePool : ( files: File[], altTexts: string[] ) => Promise<void>;
		onDeleteLiveImage  : ( imageId: string ) => Promise<void>;
	}

	let {
		isEditMode,
		productSlug,
		draftImages,
		livePoolImages,
		liveVariants,
		isUploadingPool,
		deletingImageId,
		onAddDraftFiles,
		onUpdateDraftAlt,
		onRemoveDraftImage,
		onUploadToLivePool,
		onDeleteLiveImage,
	}: Props = $props();

	let fileInputEl  = $state<HTMLInputElement | null>( null );
	let isDragging   = $state<boolean>( false );
	let stagedImages = $state<StagedEditImage[]>([]);

	const remainingCreateSlots = $derived<number>(
		Math.max( 0, MAX_PRODUCT_IMAGE_FILES - draftImages.length )
	);

	const validateAndProcessFiles = ( rawFiles: FileList | File[] ): void => {
		const list: File[] = Array.from( rawFiles );
		if ( list.length === 0 ) {
			return;
		}

		const currentCount: number = isEditMode ? stagedImages.length : draftImages.length;
		const validFiles: File[]   = [];

		for ( const file of list ) {
			if ( !file.type.startsWith( 'image/' ) ) {
				toast.error( `"${ file.name }" no es una imagen válida.` );
				continue;
			}

			if ( file.size > MAX_PRODUCT_IMAGE_SIZE_BYTES ) {
				toast.error( `"${ file.name }" supera el máximo permitido de 10 MB.` );
				continue;
			}

			if ( currentCount + validFiles.length >= MAX_PRODUCT_IMAGE_FILES ) {
				toast.error( `Máximo ${ MAX_PRODUCT_IMAGE_FILES } imágenes por lote de subida.` );
				break;
			}

			validFiles.push( file );
		}

		if ( validFiles.length === 0 ) {
			return;
		}

		if ( isEditMode ) {
			const nextStaged: StagedEditImage[] = validFiles.map( ( file: File ): StagedEditImage => ({
				localId    : `stage_${ crypto.randomUUID() }`,
				file,
				previewUrl : URL.createObjectURL( file ),
				altText    : '',
			}) );
			stagedImages = [ ...stagedImages, ...nextStaged ];
		} else {
			const nextDrafts: DraftPoolImage[] = validFiles.map( ( file: File ): DraftPoolImage => ({
				tempId     : `img_${ crypto.randomUUID().slice( 0, 8 ) }`,
				file,
				previewUrl : URL.createObjectURL( file ),
				altText    : '',
			}) );
			onAddDraftFiles( nextDrafts );
		}
	};

	const handleFileChange = ( e: Event ): void => {
		const input: HTMLInputElement = e.target as HTMLInputElement;
		if ( input.files ) {
			validateAndProcessFiles( input.files );
			input.value = '';
		}
	};

	const handleDrop = ( e: DragEvent ): void => {
		e.preventDefault();
		isDragging = false;
		if ( e.dataTransfer?.files ) {
			validateAndProcessFiles( e.dataTransfer.files );
		}
	};

	const handleDragOver = ( e: DragEvent ): void => {
		e.preventDefault();
		isDragging = true;
	};

	const handleDragLeave = (): void => {
		isDragging = false;
	};

	const handleRemoveStaged = ( localId: string ): void => {
		const target: StagedEditImage | undefined = stagedImages.find( ( i: StagedEditImage ): boolean => i.localId === localId );
		if ( target ) {
			URL.revokeObjectURL( target.previewUrl );
		}
		stagedImages = stagedImages.filter( ( i: StagedEditImage ): boolean => i.localId !== localId );
	};

	const handleClearStaged = (): void => {
		for ( const item of stagedImages ) {
			URL.revokeObjectURL( item.previewUrl );
		}
		stagedImages = [];
	};

	const handleConfirmUploadStaged = async (): Promise<void> => {
		if ( stagedImages.length === 0 || isUploadingPool ) {
			return;
		}

		const files: File[]      = stagedImages.map( ( item: StagedEditImage ): File => item.file );
		const altTexts: string[] = stagedImages.map( ( item: StagedEditImage ): string => item.altText.trim() );

		try {
			await onUploadToLivePool( files, altTexts );
			handleClearStaged();
		} catch {
			// El toast de error ya se maneja en el padre
		}
	};
</script>

<div class="space-y-6">
	<!-- Header info -->
	<div class="p-4 sm:p-5 rounded-3xl bg-elevated/60 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
		<div class="space-y-1">
			<h2 class="font-display font-bold text-base sm:text-lg text-gold-500 flex items-center gap-2">
				<Images class="w-4 h-4 text-rose-500" />
				<span>Pool Central de Imágenes del Producto</span>
			</h2>
			<p class="text-xs text-secondary leading-relaxed">
				Sube todas las fotografías del producto aquí una sola vez. Luego podrás asociarlas a uno o más colores y tallas sin subir archivos duplicados.
			</p>
		</div>

		<div class="text-xs text-secondary shrink-0 bg-subtle px-3.5 py-2 rounded-2xl border border-border">
			{#if ( isEditMode )}
				En pool: <span class="font-bold text-gold-500">{ livePoolImages.length }</span> foto(s)
			{:else}
				Adjuntas: <span class="font-bold text-gold-500">{ draftImages.length }</span> / { MAX_PRODUCT_IMAGE_FILES }
			{/if}
		</div>
	</div>

	<!-- Dropzone -->
	<div
		role="button"
		tabindex="0"
		ondrop={ handleDrop }
		ondragover={ handleDragOver }
		ondragleave={ handleDragLeave }
		onclick={ () => fileInputEl?.click() }
		onkeydown={ ( e: KeyboardEvent ) => { if ( e.key === 'Enter' || e.key === ' ' ) { e.preventDefault(); fileInputEl?.click(); } } }
		class="relative rounded-3xl border-2 border-dashed p-8 sm:p-10 text-center transition-all duration-200 cursor-pointer group { isDragging ? 'border-rose-500 bg-rose-500/10 scale-[1.01]' : 'border-border hover:border-rose-500/50 hover:bg-elevated/50 bg-subtle' }"
	>
		<input
			bind:this={ fileInputEl }
			type="file"
			accept="image/*"
			multiple
			onchange={ handleFileChange }
			class="hidden"
		/>

		<div class="flex flex-col items-center justify-center gap-3">
			<div class="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center group-hover:scale-105 transition-transform">
				<UploadCloud class="w-7 h-7" />
			</div>

			<div class="space-y-1">
				<p class="text-sm font-bold text-gold-500">
					Arrastra y suelta imágenes aquí, o haz clic para explorar
				</p>
				<p class="text-xs text-secondary">
					Formatos de imagen (<span class="font-semibold text-primary">JPG, PNG, WEBP, AVIF</span>) · Máximo <span class="font-semibold text-primary">10 MB</span> c/u · Hasta <span class="font-semibold text-primary">{ MAX_PRODUCT_IMAGE_FILES }</span> fotos por envío
				</p>
			</div>

			{#if ( !isEditMode && remainingCreateSlots === 0 )}
				<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-[11px] font-semibold">
					<AlertCircle class="w-3.5 h-3.5" />
					Has alcanzado el límite de { MAX_PRODUCT_IMAGE_FILES } imágenes para la creación inicial
				</span>
			{/if}
		</div>
	</div>

	<!-- MODO EDICIÓN: Cola pendiente de subida -->
	{#if ( isEditMode && stagedImages.length > 0 )}
		<div class="p-5 rounded-3xl bg-rose-500/5 border border-rose-500/30 space-y-4">
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
				<div class="flex items-center gap-2">
					<ImagePlus class="w-4 h-4 text-rose-500" />
					<h3 class="text-sm font-bold text-gold-500">
						Imágenes listas para subir ({ stagedImages.length })
					</h3>
				</div>

				<div class="flex items-center gap-2">
					<Button
						type="button"
						variant="ghost"
						size="sm"
						disabled={ isUploadingPool }
						onclick={ handleClearStaged }
					>
						Descartar
					</Button>

					<Button
						type="button"
						variant="primary"
						size="sm"
						disabled={ isUploadingPool }
						onclick={ handleConfirmUploadStaged }
						class="gap-2 shadow-md shadow-rose-500/20"
					>
						{#if ( isUploadingPool )}
							<Loader2 class="w-3.5 h-3.5 animate-spin" />
							<span>Subiendo a Cloudinary...</span>
						{:else}
							<UploadCloud class="w-3.5 h-3.5" />
							<span>Subir { stagedImages.length } al Pool</span>
						{/if}
					</Button>
				</div>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
				{#each stagedImages as img ( img.localId )}
					<div class="p-3 rounded-2xl bg-subtle border border-border space-y-2.5">
						<div class="relative aspect-3/4 rounded-xl overflow-hidden bg-elevated border border-border">
							<img
								src={ img.previewUrl }
								alt={ img.altText || img.file.name }
								class="w-full h-full object-cover"
							/>
							<div class="absolute top-2 right-2">
								<Tooltip text="Quitar de la cola">
									{#snippet children()}
										<button
											type="button"
											disabled={ isUploadingPool }
											onclick={ () => handleRemoveStaged( img.localId ) }
											class="w-7 h-7 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
											aria-label="Quitar de la cola"
										>
											<Trash2 class="w-3.5 h-3.5" />
										</button>
									{/snippet}
								</Tooltip>
							</div>
							<span class="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-[10px] text-white font-mono">
								{ formatFileSize( img.file.size ) }
							</span>
						</div>

						<input
							type="text"
							value={ img.altText }
							oninput={ ( e: Event ) => { img.altText = ( e.target as HTMLInputElement ).value; } }
							placeholder="Texto alternativo (altText opcional)..."
							class="glow-field w-full px-3 py-1.5 rounded-xl bg-elevated border border-border text-xs text-primary"
						/>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Grid de imágenes actuales (Draft en Creación o Pool Real en Edición) -->
	{#if ( !isEditMode )}
		{#if ( draftImages.length === 0 )}
			<div class="p-8 rounded-3xl bg-subtle border border-border text-center text-xs text-secondary">
				Aún no has agregado fotografías. Puedes crear el producto sin fotos o subirlas ahora para vincularlas a tus variantes.
			</div>
		{:else}
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
				{#each draftImages as img, idx ( img.tempId )}
					<div class="p-3 rounded-2xl bg-subtle border border-border space-y-2.5 group">
						<div class="relative aspect-3/4 rounded-xl overflow-hidden bg-elevated border border-border">
							<img
								src={ img.previewUrl }
								alt={ img.altText || img.file.name }
								class="w-full h-full object-cover"
							/>

							<div class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-mono text-gold-400 border border-gold-500/30">
								#{ idx + 1 }
							</div>

							<div class="absolute top-2 right-2">
								<Tooltip text="Eliminar fotografía">
									{#snippet children()}
										<button
											type="button"
											onclick={ () => onRemoveDraftImage( img.tempId ) }
											class="w-7 h-7 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
											aria-label="Eliminar fotografía"
										>
											<Trash2 class="w-3.5 h-3.5" />
										</button>
									{/snippet}
								</Tooltip>
							</div>

							<span class="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-[10px] text-white font-mono">
								{ formatFileSize( img.file.size ) }
							</span>
						</div>

						<div class="space-y-1">
							<p class="text-[11px] font-medium text-secondary truncate">
								{ img.file.name }
							</p>
							<input
								type="text"
								value={ img.altText }
								oninput={ ( e: Event ) => onUpdateDraftAlt( img.tempId, ( e.target as HTMLInputElement ).value ) }
								placeholder="Descripción / Alt text (opcional)"
								class="glow-field w-full px-3 py-1.5 rounded-xl bg-elevated border border-border text-xs text-primary"
							/>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{:else}
		{#if ( livePoolImages.length === 0 )}
			<div class="p-8 rounded-3xl bg-subtle border border-border text-center text-xs text-secondary">
				Este producto aún no tiene fotografías registradas en su pool. Arrastra imágenes arriba y presiona <span class="font-bold text-gold-500">Subir al Pool</span>.
			</div>
		{:else}
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
				{#each livePoolImages as img ( img.id )}
					{@const usageCount = countLivePoolImageUsage( img.id, liveVariants )}
					{@const resolvedUrl = resolveProductImageUrl( img.url, productSlug )}
					{@const isDeleting = deletingImageId === img.id}

					<div class="p-3 rounded-2xl bg-subtle border border-border space-y-2.5">
						<div class="relative aspect-3/4 rounded-xl overflow-hidden bg-elevated border border-border">
							<img
								src={ resolvedUrl }
								alt={ img.altText || 'Foto de producto' }
								class="w-full h-full object-cover"
							/>

							<div class="absolute top-2 left-2">
								{#if ( usageCount > 0 )}
									<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/85 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold">
										<CheckCircle2 class="w-3 h-3" />
										En { usageCount } var.
									</span>
								{:else}
									<span class="px-2 py-0.5 rounded-full bg-black/75 text-zinc-300 text-[10px]">
										Sin asignar
									</span>
								{/if}
							</div>

							<div class="absolute top-2 right-2">
								<Tooltip text={ usageCount > 0 ? 'Eliminar del pool (se desvinculará de sus variantes)' : 'Eliminar del pool y Cloudinary' }>
									{#snippet children()}
										<button
											type="button"
											disabled={ isDeleting }
											onclick={ () => onDeleteLiveImage( img.id ) }
											class="w-7 h-7 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
											aria-label="Eliminar imagen del pool"
										>
											{#if ( isDeleting )}
												<Loader2 class="w-3.5 h-3.5 animate-spin" />
											{:else}
												<Trash2 class="w-3.5 h-3.5" />
											{/if}
										</button>
									{/snippet}
								</Tooltip>
							</div>
						</div>

						<div class="space-y-0.5">
							<p class="text-[11px] font-mono text-muted-text truncate">
								{ img.url }
							</p>
							{#if ( img.altText )}
								<p class="text-xs text-secondary truncate">
									{ img.altText }
								</p>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>
