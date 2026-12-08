<script lang="ts">
	import { Download } from '@lucide/svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import ExportDialog from '$lib/components/ui/ExportDialog.svelte';

	interface Props {
		title?          : string;
		description?    : string;
		totalCurrent?   : number;
		onExportClient? : ( format: 'excel' | 'pdf' ) => Promise<void> | void;
		onExportServer  : ( format: 'excel' | 'pdf' ) => Promise<void> | void;
	}

	let {
		title = 'Exportar Catálogo',
		description = 'Selecciona el formato deseado para generar el reporte.',
		totalCurrent = 0,
		onExportClient,
		onExportServer,
	}: Props = $props();

	let isOpen = $state<boolean>( false );
</script>

<Button
	variant="secondary"
	size="md"
	onclick={ () => ( isOpen = true ) }
	class="gap-2 border-border"
>
	<Download class="w-4 h-4 text-rose-500" />
	<span>Exportar</span>
</Button>

<ExportDialog
	open={ isOpen }
	onclose={ () => ( isOpen = false ) }
	{ title }
	{ description }
	{ totalCurrent }
	{ onExportClient }
	{ onExportServer }
/>
