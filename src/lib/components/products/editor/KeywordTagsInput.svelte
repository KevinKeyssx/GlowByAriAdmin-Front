<script lang="ts">
	import {
		Tag,
		X,
		Check,
		Plus,
		Sparkles,
		CornerDownLeft,
	} from '@lucide/svelte';
	import { tick } from 'svelte';
	import toast from 'svelte-5-french-toast';

	import Input from '$lib/components/ui/Input.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';

	interface KeywordSuggestionGroup {
		category : string;
		words    : string[];
	}

	interface EditingKeywordState {
		value : string;
		index : number;
	}

	interface Props {
		keywords     : string[];
		label?       : string;
		placeholder? : string;
		id?          : string;
	}

	const SUGGESTED_KEYWORD_GROUPS: Record<string, string[]> = {
		'Prendas'              : [ 'vestido', 'polera', 'blusa', 'top', 'chaqueta', 'pantalón', 'jeans', 'falda', 'abrigo', 'conjunto' ],
		'Calzado y Accesorios' : [ 'zapato', 'calzado', 'zapatilla', 'bota', 'sandalia', 'cartera', 'mochila', 'bolso', 'cinturón', 'gorro' ],
		'Estilos y Ocasiones'  : [ 'casual', 'elegante', 'fiesta', 'urbano', 'deportivo', 'oversize', 'básico', 'clásico', 'formal', 'noche' ],
		'Material y Temporada' : [ 'algodón', 'seda', 'satín', 'denim', 'cuero', 'lino', 'lana', 'verano', 'invierno', 'media estación' ],
	};

	let {
		keywords    = $bindable( [] ),
		label       = 'Palabras Clave de Búsqueda',
		placeholder = 'Escribe una palabra y presiona Enter para agregar...',
		id          = 'keyword-tags-input',
	}: Props = $props();

	let inputValue   = $state<string>( '' );
	let inputRef     = $state<HTMLInputElement | null>( null );
	let editingEntry = $state<EditingKeywordState | null>( null );

	const suggestionGroups = $derived<KeywordSuggestionGroup[]>(
		Object.entries( SUGGESTED_KEYWORD_GROUPS ).map(
			( [ category, words ]: [ string, string[] ] ): KeywordSuggestionGroup => ({
				category,
				words,
			})
		)
	);

	const hasKeyword = ( candidate: string ): boolean => {
		const normalized: string = candidate.trim().toLowerCase();
		return keywords.some( ( k: string ): boolean => k.trim().toLowerCase() === normalized );
	};

	const commitInputKeyword = (): void => {
		const clean: string = inputValue.trim();

		if ( !clean ) {
			if ( editingEntry ) {
				cancelEdit();
			}
			return;
		}

		if ( hasKeyword( clean ) ) {
			toast.error( `La palabra "${ clean }" ya está agregada` );
			return;
		}

		if ( editingEntry ) {
			const next: string[] = [ ...keywords ];
			const insertAt: number = Math.min( editingEntry.index, next.length );
			next.splice( insertAt, 0, clean );
			keywords     = next;
			editingEntry = null;
		} else {
			keywords = [ ...keywords, clean ];
		}

		inputValue = '';
	};

	const cancelEdit = (): void => {
		if ( !editingEntry ) {
			inputValue = '';
			return;
		}

		if ( !hasKeyword( editingEntry.value ) ) {
			const next: string[] = [ ...keywords ];
			const insertAt: number = Math.min( editingEntry.index, next.length );
			next.splice( insertAt, 0, editingEntry.value );
			keywords = next;
		}

		editingEntry = null;
		inputValue   = '';
	};

	const handleKeyDown = ( e: KeyboardEvent ): void => {
		if ( e.key === 'Enter' ) {
			e.preventDefault();
			commitInputKeyword();
		} else if ( e.key === 'Escape' && editingEntry ) {
			e.preventDefault();
			cancelEdit();
		}
	};

	const handleRemoveKeyword = ( index: number ): void => {
		keywords = keywords.filter( ( _word: string, i: number ): boolean => i !== index );
	};

	const handleDoubleClickBadge = async ( word: string, index: number ): Promise<void> => {
		if ( editingEntry ) {
			cancelEdit();
		}

		editingEntry = { value: word, index };
		keywords     = keywords.filter( ( _item: string, i: number ): boolean => i !== index );
		inputValue   = word;

		await tick();
		inputRef?.focus();
		inputRef?.select();
	};

	const handleToggleSuggestion = ( word: string ): void => {
		const normalized: string = word.trim().toLowerCase();
		const exists: boolean    = hasKeyword( normalized );

		if ( exists ) {
			keywords = keywords.filter( ( k: string ): boolean => k.trim().toLowerCase() !== normalized );
		} else {
			keywords = [ ...keywords, word ];
		}
	};
</script>

{#snippet tagIcon()}
	<Tag class="w-4 h-4 text-rose-500" />
{/snippet}

{#snippet enterHint()}
	<button
		type="button"
		onclick={ commitInputKeyword }
		class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-subtle border border-border text-[10px] font-semibold text-secondary hover:text-rose-500 hover:border-rose-400 transition-colors cursor-pointer"
	>
		<CornerDownLeft class="w-3 h-3" />
		<span>Enter</span>
	</button>
{/snippet}

<div class="w-full space-y-4">
	<!-- Input de palabra clave -->
	<div class="space-y-2">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<label for={ id } class="block text-xs font-semibold text-secondary leading-4">
				{ label }
			</label>

			{#if ( editingEntry )}
				<span class="text-[11px] font-semibold text-gold-500 animate-pulse">
					Editando "{ editingEntry.value }" · Enter para guardar o Esc para cancelar
				</span>
			{:else}
				<span class="text-[11px] text-muted-text">
					Presiona Enter para crear · Doble clic en un badge para editar
				</span>
			{/if}
		</div>

		<Input
			{ id }
			type="text"
			bind:inputRef={ inputRef }
			bind:value={ inputValue }
			{ placeholder }
			icon={ tagIcon }
			suffix={ enterHint }
			onkeydown={ handleKeyDown }
			class="pr-18"
		/>
	</div>

	<!-- Badges creados -->
	{#if ( keywords.length > 0 )}
		<div class="p-3.5 rounded-2xl bg-elevated/50 border border-border space-y-2">
			<div class="flex items-center justify-between text-[11px] text-secondary">
				<span>
					Palabras activas (<strong class="text-gold-500">{ keywords.length }</strong>)
				</span>
				<span class="text-muted-text">Doble clic para editar</span>
			</div>

			<div class="flex flex-wrap gap-2">
				{#each keywords as word, idx ( `${ word }-${ idx }` )}
					<Tooltip text="Doble clic para editar">
						{#snippet children()}
							<span
								role="button"
								tabindex="0"
								ondblclick={ () => handleDoubleClickBadge( word, idx ) }
								onkeydown={ ( e: KeyboardEvent ) => {
									if ( e.key === 'F2' ) {
										e.preventDefault();
										void handleDoubleClickBadge( word, idx );
									}
								} }
								class="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-primary hover:border-gold-500/60 transition-all select-none cursor-pointer group"
							>
								<span>{ word }</span>
								<button
									type="button"
									onclick={ ( e: MouseEvent ) => {
										e.stopPropagation();
										handleRemoveKeyword( idx );
									} }
									class="w-4 h-4 rounded-full bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
									aria-label="Eliminar palabra clave { word }"
								>
									<X class="w-3 h-3" />
								</button>
							</span>
						{/snippet}
					</Tooltip>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Sugerencias rápidas agrupadas -->
	<div class="p-4 rounded-2xl bg-elevated/35 border border-border/80 space-y-3">
		<div class="flex items-center gap-1.5 text-xs font-bold text-gold-500">
			<Sparkles class="w-3.5 h-3.5 text-rose-500" />
			<span>Sugerencias rápidas (haz clic para agregar o quitar)</span>
		</div>

		<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
			{#each suggestionGroups as group ( group.category )}
				<div class="space-y-1.5">
					<span class="block text-[11px] font-semibold text-secondary">
						{ group.category }
					</span>
					<div class="flex flex-wrap gap-1.5">
						{#each group.words as word ( word )}
							{@const isActive = hasKeyword( word )}
							<button
								type="button"
								onclick={ () => handleToggleSuggestion( word ) }
								class="glow-interactive inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer { isActive ? 'glow-pill-active text-white' : 'glow-pill-soft-hover bg-subtle text-secondary border-border hover:text-primary' }"
							>
								<span aria-hidden="true" class="glow-shimmer"></span>
								{#if ( isActive )}
									<Check class="relative z-10 w-3 h-3" />
								{:else}
									<Plus class="relative z-10 w-3 h-3 opacity-60" />
								{/if}
								<span class="relative z-10">{ word }</span>
							</button>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</div>
</div>
