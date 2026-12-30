<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import Sidebar from '$lib/components/layout/Sidebar.svelte';
	import Header from '$lib/components/layout/Header.svelte';
	import { authStore } from '$lib/stores/auth.svelte';
	import type { User } from '$lib/types/user';

	interface Props {
		data     : LayoutData;
		children : Snippet;
	}

	let { data, children }: Props = $props();

	let isSidebarOpen = $state<boolean>( false );

	$effect( () => {
		if ( data.user ) {
			authStore.setUser({
				...data.user,
				createdAt : '',
				updatedAt : '',
			} as User );
		}
	});
</script>

<div class="min-h-screen bg-base text-primary flex">
	<!-- Left Sidebar / Responsive Drawer -->
	<Sidebar bind:isOpen={ isSidebarOpen } />

	<!-- Main Content Area -->
	<div class="flex-1 flex flex-col min-w-0">
		<Header
			isMenuOpen={ isSidebarOpen }
			onMenuClick={ () => ( isSidebarOpen = true ) }
		/>
		<main class="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-clip">
			<div class="max-w-7xl mx-auto">
				{@render children()}
			</div>
		</main>
	</div>
</div>
