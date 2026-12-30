<script lang="ts">
	import { Edit2, Trash2 } from '@lucide/svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';

	interface Props {
		onEdit?               : () => void;
		onDelete?             : () => void;
		editTooltip?          : string;
		deleteTooltip?        : string;
		isEditDisabled?       : boolean;
		isDeleteDisabled?     : boolean;
		editDisabledReason?   : string;
		deleteDisabledReason? : string;
		size?                 : 'xs' | 'sm' | 'md';
		variant?              : 'default' | 'overlay' | 'inline';
		class?                : string;
	}

	let {
		onEdit,
		onDelete,
		editTooltip = 'Editar',
		deleteTooltip = 'Eliminar',
		isEditDisabled = false,
		isDeleteDisabled = false,
		editDisabledReason,
		deleteDisabledReason,
		size = 'sm',
		variant = 'default',
		class: className = '',
	}: Props = $props();

	const sizeClasses = $derived.by<string>( (): string => {
		switch ( size ) {
			case 'xs':
				return 'w-6 h-6 p-0.5 rounded-lg';
			case 'md':
				return 'w-9 h-9 p-2 rounded-2xl';
			case 'sm':
			default:
				return 'w-8 h-8 p-1.5 rounded-xl';
		}
	});

	const iconSizeClasses = $derived.by<string>( (): string => {
		switch ( size ) {
			case 'xs':
				return 'w-3 h-3';
			case 'md':
				return 'w-4 h-4';
			case 'sm':
			default:
				return 'w-3.5 h-3.5';
		}
	});

	const editVariantClasses = $derived.by<string>( (): string => {
		switch ( variant ) {
			case 'overlay':
				return 'bg-black/60 hover:bg-linear-to-br hover:from-rose-500 hover:to-pink-400 text-white shadow-lg backdrop-blur-md border border-white/15 hover:border-gold-400/60 hover:shadow-[0_0_16px_rgba(244,114,182,0.5)]';
			case 'inline':
				return 'glow-pill-soft-hover border border-transparent text-secondary hover:text-rose-500';
			case 'default':
			default:
				return 'glow-pill-soft-hover bg-elevated text-secondary hover:text-rose-500 border border-border shadow-sm';
		}
	});

	const deleteVariantClasses = $derived.by<string>( (): string => {
		switch ( variant ) {
			case 'overlay':
				return 'bg-red-600/75 hover:bg-linear-to-br hover:from-red-600 hover:to-red-500 text-white shadow-lg backdrop-blur-md border border-red-300/35 hover:border-red-200/60 hover:shadow-[0_0_18px_rgba(239,68,68,0.65)]';
			case 'inline':
				return 'border border-transparent text-red-500/85 hover:text-red-500 hover:bg-red-500/12 hover:border-red-500/35 hover:shadow-[0_0_12px_rgba(239,68,68,0.25)]';
			case 'default':
			default:
				return 'glow-danger-icon border shadow-sm';
		}
	});
</script>

<div class="inline-flex items-center gap-1.5 { className }">
	{#if ( onEdit )}
		{@const resolvedEditTip = isEditDisabled && editDisabledReason ? editDisabledReason : editTooltip}
		<Tooltip text={ resolvedEditTip }>
			<button
				type="button"
				onclick={ onEdit }
				disabled={ isEditDisabled }
				aria-label={ editTooltip }
				class="glow-interactive group inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent { sizeClasses } { editVariantClasses }"
			>
				<span
					aria-hidden="true"
					class="glow-shimmer"
				></span>
				<span class="glow-icon-box relative z-10 inline-flex items-center justify-center">
					<Edit2 class={ iconSizeClasses } />
				</span>
			</button>
		</Tooltip>
	{/if}

	{#if ( onDelete )}
		{@const resolvedDeleteTip = isDeleteDisabled && deleteDisabledReason ? deleteDisabledReason : deleteTooltip}
		<Tooltip text={ resolvedDeleteTip }>
			<button
				type="button"
				onclick={ onDelete }
				disabled={ isDeleteDisabled }
				aria-label={ deleteTooltip }
				class="glow-interactive group inline-flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent { sizeClasses } { deleteVariantClasses }"
			>
				<span
					aria-hidden="true"
					class="glow-shimmer"
				></span>
				<span class="glow-icon-box relative z-10 inline-flex items-center justify-center">
					<Trash2 class={ iconSizeClasses } />
				</span>
			</button>
		</Tooltip>
	{/if}
</div>
