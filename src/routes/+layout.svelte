<script lang="ts">
	import '../app.css';
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { Toaster } from 'svelte-5-french-toast';
	import { themeStore } from '$lib/stores/theme.svelte';

	interface Props {
		children : Snippet;
	}

	let { children }: Props = $props();

	const queryClient = new QueryClient({
		defaultOptions : {
			queries : {
				staleTime            : 60_000,
				gcTime               : 5 * 60_000,
				refetchOnWindowFocus : false,
				retry                : 1,
			},
		},
	});

	onMount( () => {
		themeStore.init();
	});
</script>

<QueryClientProvider client={ queryClient }>
	<Toaster
		position="bottom-right"
		toastOptions={{
			duration : 4000,
			style    : 'border-radius: 9999px; font-size: 13px; font-weight: 500; padding: 12px 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.12);',
		}}
	/>

	{@render children()}
</QueryClientProvider>
