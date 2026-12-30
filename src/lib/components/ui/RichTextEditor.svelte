<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Editor } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import Link from '@tiptap/extension-link';
	import Placeholder from '@tiptap/extension-placeholder';
	import { TableKit } from '@tiptap/extension-table';
	import {
		Bold,
		Italic,
		List,
		ListOrdered,
		Link2,
		Table2,
		Undo2,
		Redo2,
		Trash2,
		Plus,
		Minus,
		X,
		Check,
	} from '@lucide/svelte';

	interface Props {
		value?       : string;
		id?          : string;
		label?       : string;
		labelClass?  : string;
		placeholder? : string;
		disabled?    : boolean;
		error?       : string;
		class?       : string;
	}

	let {
		value       = $bindable<string>( '' ),
		id,
		label,
		labelClass  = '',
		placeholder = 'Escribe una descripción detallada...',
		disabled    = false,
		error,
		class       : className = '',
	}: Props = $props();

	let editorElement     = $state<HTMLDivElement | null>( null );
	let editor            = $state.raw<Editor | null>( null );
	let editorVersion     = $state<number>( 0 );
	let lastEmittedHtml   = '';
	let isSyncingFromProp = false;

	let isLinkBarOpen = $state<boolean>( false );
	let linkUrlDraft  = $state<string>( '' );

	const normalizeInputToHtml = ( raw: string ): string => {
		const trimmed: string = raw.trim();
		if ( !trimmed ) {
			return '';
		}
		if ( /<[a-z][\s\S]*>/i.test( trimmed ) ) {
			return raw;
		}
		return trimmed
			.split( /\n{2,}/ )
			.map( ( block: string ): string => {
				const escaped: string = block
					.trim()
					.replace( /&/g, '&amp;' )
					.replace( /</g, '&lt;' )
					.replace( />/g, '&gt;' )
					.replace( /\n/g, '<br />' );
				return `<p>${ escaped }</p>`;
			})
			.join( '' );
	};

	const bumpVersion = (): void => {
		editorVersion += 1;
	};

	onMount( (): void => {
		if ( !editorElement ) {
			return;
		}

		const initialHtml: string = normalizeInputToHtml( value );
		lastEmittedHtml = value;

		editor = new Editor({
			element    : editorElement,
			editable   : !disabled,
			content    : initialHtml,
			extensions : [
				StarterKit.configure({
					link : false,
				}),
				Link.configure({
					openOnClick    : false,
					autolink       : true,
					defaultProtocol: 'https',
					HTMLAttributes : {
						rel    : 'noopener noreferrer',
						target : '_blank',
					},
				}),
				TableKit.configure({
					table : {
						resizable : false,
					},
				}),
				Placeholder.configure({
					placeholder,
				}),
			],
			onUpdate : ( { editor: currentEditor } ): void => {
				if ( isSyncingFromProp ) {
					return;
				}
				const nextHtml: string = currentEditor.isEmpty ? '' : currentEditor.getHTML();
				lastEmittedHtml = nextHtml;
				value           = nextHtml;
			},
			onTransaction : (): void => {
				if ( isSyncingFromProp ) {
					return;
				}
				bumpVersion();
			},
		});
	});

	onDestroy( (): void => {
		editor?.destroy();
		editor = null;
	});

	$effect( () => {
		const externalValue: string       = value;
		const currentEditor: Editor | null = editor;
		if ( !currentEditor || externalValue === lastEmittedHtml ) {
			return;
		}

		untrack( (): void => {
			isSyncingFromProp = true;
			try {
				lastEmittedHtml = externalValue;
				currentEditor.commands.setContent( normalizeInputToHtml( externalValue ), { emitUpdate : false } );
			} finally {
				isSyncingFromProp = false;
			}
		});
	});

	$effect( () => {
		const nextEditable: boolean        = !disabled;
		const currentEditor: Editor | null = editor;
		if ( !currentEditor ) {
			return;
		}

		untrack( (): void => {
			if ( currentEditor.isEditable !== nextEditable ) {
				isSyncingFromProp = true;
				try {
					currentEditor.setEditable( nextEditable, false );
				} finally {
					isSyncingFromProp = false;
				}
			}
		});
	});

	const isBoldActive = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.isActive( 'bold' ) ?? false;
	});

	const isItalicActive = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.isActive( 'italic' ) ?? false;
	});

	const isBulletListActive = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.isActive( 'bulletList' ) ?? false;
	});

	const isOrderedListActive = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.isActive( 'orderedList' ) ?? false;
	});

	const isLinkActive = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.isActive( 'link' ) ?? false;
	});

	const isTableActive = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.isActive( 'table' ) ?? false;
	});

	const canUndo = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.can().undo() ?? false;
	});

	const canRedo = $derived.by<boolean>( (): boolean => {
		void editorVersion;
		return editor?.can().redo() ?? false;
	});

	const openLinkBar = (): void => {
		if ( !editor ) {
			return;
		}
		if ( isLinkBarOpen ) {
			isLinkBarOpen = false;
			return;
		}
		const currentHref: unknown = editor.getAttributes( 'link' ).href;
		linkUrlDraft  = typeof currentHref === 'string' ? currentHref : '';
		isLinkBarOpen = true;
	};

	const applyLink = (): void => {
		if ( !editor ) {
			return;
		}
		const trimmed: string = linkUrlDraft.trim();
		if ( !trimmed ) {
			editor.chain().focus().extendMarkRange( 'link' ).unsetLink().run();
			isLinkBarOpen = false;
			return;
		}

		const normalizedUrl: string = /^(?:https?:\/\/|mailto:|\/)/i.test( trimmed )
			? trimmed
			: `https://${ trimmed }`;

		editor.chain().focus().extendMarkRange( 'link' ).setLink({ href : normalizedUrl }).run();
		isLinkBarOpen = false;
	};

	const removeLink = (): void => {
		editor?.chain().focus().extendMarkRange( 'link' ).unsetLink().run();
		linkUrlDraft  = '';
		isLinkBarOpen = false;
	};

	const handleLinkKeydown = ( e: KeyboardEvent ): void => {
		if ( e.key === 'Enter' ) {
			e.preventDefault();
			applyLink();
		} else if ( e.key === 'Escape' ) {
			e.preventDefault();
			isLinkBarOpen = false;
		}
	};

	const toolbarBtnClass = ( active: boolean ): string => {
		return active
			? 'w-8 h-8 rounded-xl border bg-rose-500/18 border-rose-400/60 text-rose-600 dark:text-rose-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed'
			: 'w-8 h-8 rounded-xl border border-transparent text-secondary hover:text-gold-600 dark:hover:text-gold-300 hover:bg-gold-500/12 hover:border-gold-500/35 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed';
	};
</script>

<div class="w-full flex flex-col gap-1.5 { className }">
	{#if ( label )}
		<button
			type="button"
			onclick={ () => editor?.commands.focus() }
			class="block w-fit text-left text-xs font-semibold text-secondary leading-4 cursor-pointer { labelClass }"
		>
			{ label }
		</button>
	{/if}

	<div
		class="glow-field w-full rounded-2xl border overflow-hidden { error ? 'glow-field-error' : '' } { disabled ? 'opacity-60 cursor-not-allowed' : '' }"
	>
		<!-- Toolbar -->
		<div class="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-rose-400/20 bg-linear-to-r from-rose-500/6 via-elevated/80 to-gold-500/6">
			<button
				type="button"
				{ disabled }
				onclick={ () => editor?.chain().focus().toggleBold().run() }
				class={ toolbarBtnClass( isBoldActive ) }
				title="Negrita (Ctrl+B)"
				aria-label="Negrita"
			>
				<Bold class="w-4 h-4" />
			</button>

			<button
				type="button"
				{ disabled }
				onclick={ () => editor?.chain().focus().toggleItalic().run() }
				class={ toolbarBtnClass( isItalicActive ) }
				title="Cursiva (Ctrl+I)"
				aria-label="Cursiva"
			>
				<Italic class="w-4 h-4" />
			</button>

			<span class="w-px h-5 bg-border mx-1" aria-hidden="true"></span>

			<button
				type="button"
				{ disabled }
				onclick={ () => editor?.chain().focus().toggleBulletList().run() }
				class={ toolbarBtnClass( isBulletListActive ) }
				title="Lista con viñetas"
				aria-label="Lista con viñetas"
			>
				<List class="w-4 h-4" />
			</button>

			<button
				type="button"
				{ disabled }
				onclick={ () => editor?.chain().focus().toggleOrderedList().run() }
				class={ toolbarBtnClass( isOrderedListActive ) }
				title="Lista numerada"
				aria-label="Lista numerada"
			>
				<ListOrdered class="w-4 h-4" />
			</button>

			<span class="w-px h-5 bg-border mx-1" aria-hidden="true"></span>

			<button
				type="button"
				{ disabled }
				onclick={ openLinkBar }
				class={ toolbarBtnClass( isLinkActive || isLinkBarOpen ) }
				title="Insertar o editar enlace"
				aria-label="Enlace"
			>
				<Link2 class="w-4 h-4" />
			</button>

			<button
				type="button"
				{ disabled }
				onclick={ () => editor?.chain().focus().insertTable({ rows : 3, cols : 3, withHeaderRow : true }).run() }
				class={ toolbarBtnClass( isTableActive ) }
				title="Insertar tabla 3×3"
				aria-label="Insertar tabla"
			>
				<Table2 class="w-4 h-4" />
			</button>

			<div class="ml-auto flex items-center gap-1">
				<button
					type="button"
					disabled={ disabled || !canUndo }
					onclick={ () => editor?.chain().focus().undo().run() }
					class={ toolbarBtnClass( false ) }
					title="Deshacer (Ctrl+Z)"
					aria-label="Deshacer"
				>
					<Undo2 class="w-4 h-4" />
				</button>

				<button
					type="button"
					disabled={ disabled || !canRedo }
					onclick={ () => editor?.chain().focus().redo().run() }
					class={ toolbarBtnClass( false ) }
					title="Rehacer (Ctrl+Y)"
					aria-label="Rehacer"
				>
					<Redo2 class="w-4 h-4" />
				</button>
			</div>
		</div>

		<!-- Inline Link Editor -->
		{#if ( isLinkBarOpen )}
			<div class="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-rose-400/20 bg-elevated/90">
				<input
					type="url"
					bind:value={ linkUrlDraft }
					onkeydown={ handleLinkKeydown }
					placeholder="https://ejemplo.com"
					class="glow-field flex-1 min-w-44 h-8 px-3 rounded-xl border text-xs text-primary placeholder:text-muted-text"
				/>
				<button
					type="button"
					onclick={ applyLink }
					class="h-8 px-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
				>
					<Check class="w-3.5 h-3.5" />
					<span>Aplicar</span>
				</button>
				{#if ( isLinkActive )}
					<button
						type="button"
						onclick={ removeLink }
						class="h-8 px-2.5 rounded-xl bg-red-500/12 border border-red-500/35 text-red-500 hover:bg-red-500/20 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
					>
						<Trash2 class="w-3.5 h-3.5" />
						<span>Quitar</span>
					</button>
				{/if}
				<button
					type="button"
					onclick={ () => { isLinkBarOpen = false; } }
					class="w-8 h-8 rounded-xl text-secondary hover:text-primary flex items-center justify-center cursor-pointer"
					aria-label="Cerrar barra de enlace"
				>
					<X class="w-3.5 h-3.5" />
				</button>
			</div>
		{/if}

		<!-- Contextual Table Controls -->
		{#if ( isTableActive )}
			<div class="flex flex-wrap items-center gap-1.5 px-3 py-1.5 border-b border-gold-500/25 bg-gold-500/[0.07] text-[11px] font-semibold">
				<span class="text-gold-700 dark:text-gold-300 mr-1">Tabla:</span>
				<button
					type="button"
					onclick={ () => editor?.chain().focus().addRowAfter().run() }
					class="px-2 py-1 rounded-lg bg-elevated border border-border hover:border-gold-500/50 text-primary inline-flex items-center gap-1 cursor-pointer"
				>
					<Plus class="w-3 h-3" />
					<span>Fila</span>
				</button>
				<button
					type="button"
					onclick={ () => editor?.chain().focus().deleteRow().run() }
					class="px-2 py-1 rounded-lg bg-elevated border border-border hover:border-red-500/45 text-secondary hover:text-red-500 inline-flex items-center gap-1 cursor-pointer"
				>
					<Minus class="w-3 h-3" />
					<span>Fila</span>
				</button>
				<button
					type="button"
					onclick={ () => editor?.chain().focus().addColumnAfter().run() }
					class="px-2 py-1 rounded-lg bg-elevated border border-border hover:border-gold-500/50 text-primary inline-flex items-center gap-1 cursor-pointer"
				>
					<Plus class="w-3 h-3" />
					<span>Col</span>
				</button>
				<button
					type="button"
					onclick={ () => editor?.chain().focus().deleteColumn().run() }
					class="px-2 py-1 rounded-lg bg-elevated border border-border hover:border-red-500/45 text-secondary hover:text-red-500 inline-flex items-center gap-1 cursor-pointer"
				>
					<Minus class="w-3 h-3" />
					<span>Col</span>
				</button>
				<button
					type="button"
					onclick={ () => editor?.chain().focus().deleteTable().run() }
					class="ml-auto px-2 py-1 rounded-lg bg-red-500/12 border border-red-500/35 text-red-600 dark:text-red-400 hover:bg-red-500/20 inline-flex items-center gap-1 cursor-pointer"
				>
					<Trash2 class="w-3 h-3" />
					<span>Eliminar tabla</span>
				</button>
			</div>
		{/if}

		<!-- Editable Surface -->
		<div
			{ id }
			bind:this={ editorElement }
			class="glow-editor-surface bg-elevated/40 text-primary"
		></div>
	</div>

	{#if ( error )}
		<span class="text-xs text-red-500 pl-3 font-medium">
			{ error }
		</span>
	{/if}
</div>

<style>
	.glow-editor-surface :global( .tiptap ) {
		min-height  : 9.5rem;
		padding     : 0.9rem 1rem;
		font-size   : 0.875rem;
		line-height : 1.6;
		color       : var( --fg-primary );
		outline     : none;
	}

	.glow-editor-surface :global( .tiptap p ) {
		margin-bottom : 0.6rem;
	}

	.glow-editor-surface :global( .tiptap p:last-child ) {
		margin-bottom : 0;
	}

	.glow-editor-surface :global( .tiptap p.is-editor-empty:first-child::before ) {
		content        : attr( data-placeholder );
		color          : var( --fg-muted );
		float          : left;
		height         : 0;
		pointer-events : none;
	}

	.glow-editor-surface :global( .tiptap strong ) {
		font-weight : 700;
	}

	.glow-editor-surface :global( .tiptap em ) {
		font-style : italic;
	}

	.glow-editor-surface :global( .tiptap ul ) {
		list-style-type : disc;
		padding-left    : 1.4rem;
		margin-bottom   : 0.65rem;
	}

	.glow-editor-surface :global( .tiptap ol ) {
		list-style-type : decimal;
		padding-left    : 1.4rem;
		margin-bottom   : 0.65rem;
	}

	.glow-editor-surface :global( .tiptap ul li::marker ) {
		color : #EC4899;
	}

	.glow-editor-surface :global( .tiptap ol li::marker ) {
		color       : #D4AF37;
		font-weight : 600;
	}

	.glow-editor-surface :global( .tiptap a ) {
		color                 : #EC4899;
		text-decoration       : underline;
		text-underline-offset : 3px;
	}

	.glow-editor-surface :global( .tiptap table ) {
		border-collapse : collapse;
		table-layout    : fixed;
		width           : 100%;
		margin          : 0.75rem 0;
		overflow        : hidden;
		border-radius   : 0.75rem;
		border          : 1px solid rgba( 236, 72, 153, 0.35 );
	}

	.glow-editor-surface :global( .tiptap th ),
	.glow-editor-surface :global( .tiptap td ) {
		border     : 1px solid var( --border-default );
		padding    : 0.45rem 0.65rem;
		text-align : left;
		min-width  : 4.5rem;
		vertical-align : top;
	}

	.glow-editor-surface :global( .tiptap th ) {
		background  : linear-gradient( 135deg, rgba( 236, 72, 153, 0.14 ) 0%, rgba( 212, 175, 55, 0.12 ) 100% );
		font-weight : 700;
		font-size   : 0.75rem;
	}

	.glow-editor-surface :global( .tiptap .selectedCell ) {
		background : rgba( 212, 175, 55, 0.16 );
	}
</style>
