<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends HTMLInputAttributes {
		value?      : string | number;
		inputRef?   : HTMLInputElement | null;
		label?      : string;
		labelClass? : string;
		icon?       : Snippet;
		suffix?     : Snippet;
		error?      : string;
	}

	let {
		value      = $bindable( '' ),
		inputRef   = $bindable<HTMLInputElement | null>( null ),
		label,
		labelClass = '',
		icon,
		suffix,
		error,
		id,
		class      : className = '',
		...rest
	}: Props = $props();
</script>

<div class="relative w-full flex flex-col gap-1.5">
	{#if ( label )}
		<label
			for={ id }
			class="block text-xs font-semibold text-secondary leading-4 { labelClass }"
		>
			{ label }
		</label>
	{/if}

	<div class="relative flex items-center w-full">
		{#if ( icon )}
			<div class="absolute left-3.5 flex items-center pointer-events-none text-muted-text">
				{@render icon()}
			</div>
		{/if}

		<input
			{ id }
			bind:this={ inputRef }
			bind:value
			class="glow-field w-full h-10.5 bg-elevated text-primary border border-border rounded-2xl py-2.5 text-sm leading-5 placeholder:text-muted-text disabled:opacity-50 disabled:cursor-not-allowed { icon ? 'pl-10' : 'pl-4' } { suffix ? 'pr-10' : 'pr-4' } { error ? 'glow-field-error' : '' } { className }"
			{ ...rest }
		/>

		{#if ( suffix )}
			<div class="absolute right-3.5 flex items-center text-muted-text">
				{@render suffix()}
			</div>
		{/if}
	</div>

	{#if ( error )}
		<span class="text-xs text-rose-500 pl-3 font-medium">
			{ error }
		</span>
	{/if}
</div>
