<script lang="ts">
	import { Accordion } from 'bits-ui';
	import type { Snippet } from 'svelte';

	interface Props {
		type?           : 'single' | 'multiple';
		value?          : string;
		values?         : string[];
		disabled?       : boolean;
		class?          : string;
		onValueChange?  : ( next: string ) => void;
		onValuesChange? : ( next: string[] ) => void;
		children        : Snippet;
	}

	let {
		type           = 'single',
		value          = $bindable<string>( '' ),
		values         = $bindable<string[]>( [] ),
		disabled       = false,
		class          : className = '',
		onValueChange,
		onValuesChange,
		children,
	}: Props = $props();
</script>

{#if ( type === 'multiple' )}
	<Accordion.Root
		type="multiple"
		bind:value={ values }
		onValueChange={ onValuesChange }
		{ disabled }
		class="space-y-4 { className }"
	>
		{@render children()}
	</Accordion.Root>
{:else}
	<Accordion.Root
		type="single"
		bind:value={ value }
		onValueChange={ onValueChange }
		{ disabled }
		class="space-y-4 { className }"
	>
		{@render children()}
	</Accordion.Root>
{/if}
