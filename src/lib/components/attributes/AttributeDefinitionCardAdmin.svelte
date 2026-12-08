<script lang="ts">
	import {
		Sliders,
		Plus,
		Package,
		XCircle,
		Filter,
	} from '@lucide/svelte';

	import type {
        AttributeDefinition,
        AttributeOption
    }                   from '$lib/types/attribute';
    import Badge        from '$lib/components/ui/Badge.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';


    interface Props {
		attribute    : AttributeDefinition;
		userRole?    : string;
		onEdit       : ( attribute: AttributeDefinition ) => void;
		onDelete     : ( attribute: AttributeDefinition ) => void;
		onAddOption  : ( attribute: AttributeDefinition ) => void;
		onEditOption : ( option: AttributeOption ) => void;
		onDeleteOption : ( option: AttributeOption ) => void;
	}


    let {
		attribute,
		userRole = 'ADMIN',
		onEdit,
		onDelete,
		onAddOption,
		onEditOption,
		onDeleteOption,
	}: Props = $props();


    const totalProducts = $derived<number>(
		( attribute.options || [] ).reduce(
			( sum: number, opt ): number => sum + ( opt._count?.productAttributes || 0 ),
			0
		)
	);


    const deleteDisabledReason = $derived.by<string | undefined>( (): string | undefined => {
		if ( totalProducts > 0 ) {
			return `No se puede eliminar: tiene ${ totalProducts } prenda(s) asociada(s)`;
		}

        if ( ( attribute.options?.length || 0 ) > 0 && userRole !== 'SUPER_ADMIN' ) {
			return 'Solo un Super Admin puede eliminar atributos con opciones registradas';
		}

        return undefined;
	});
</script>

<div class="glow-card flex flex-col bg-subtle border border-border rounded-3xl shadow-sm group">
	<!-- Card Header without image -->
	<div class="relative z-10 p-5 pb-4 bg-elevated/40 border-b border-border space-y-3">
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2">
				<div class="glow-icon-box glow-icon-box-inactive w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shadow-inner">
					<Sliders class="w-4 h-4" />
				</div>

                <div>
					<h3 class="font-display font-bold text-gold-500 group-hover:text-rose-500 transition-colors truncate max-w-45">
						{ attribute.name }
					</h3>

                    <p class="text-xs text-secondary font-mono">
						#{ attribute.slug }
					</p>
				</div>
			</div>

			<Badge variant={ attribute.isActive ? 'success' : 'neutral' } size="sm">
				{ attribute.isActive ? 'Activo' : 'Inactivo' }
			</Badge>
		</div>

		<!-- Attributes Badges -->
		<div class="flex items-center justify-between gap-2 pt-1">
			<div class="flex items-center gap-1.5">
				{#if ( attribute.isFilterable )}
					<span class="inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-medium">
						<Filter class="w-3 h-3" />
						<span>Filtrable</span>
					</span>
				{:else}
					<span class="inline-flex items-center gap-1 text-[11px] text-secondary bg-subtle border border-border px-2.5 py-0.5 rounded-full">
						<XCircle class="w-3 h-3" />
						<span>No filtrable</span>
					</span>
				{/if}
			</div>

			<Badge variant="rose" size="sm" class="gap-1 bg-black/40 backdrop-blur-md">
				<Package class="w-3 h-3" />
				<span>{ totalProducts } prendas</span>
			</Badge>
		</div>
	</div>

	<!-- Content Area: Options Section -->
	<div class="p-5 flex-1 flex flex-col justify-between space-y-4">
		<div class="space-y-2.5">
			<div class="flex items-center justify-between">
				<span class="text-xs font-semibold text-secondary uppercase tracking-wider">
					Opciones ({ attribute.options?.length || 0 })
				</span>

				<button
					type    = "button"
					onclick = { () => onAddOption( attribute ) }
					class   = "inline-flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 font-semibold transition-colors cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" />
					<span>Añadir</span>
				</button>
			</div>

			{#if ( ( attribute.options || [] ).length === 0 )}
				<p class="text-xs text-muted-text italic py-2">
					Sin opciones registradas
				</p>
			{:else}
				<div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
					{#each attribute.options || [] as opt ( opt.id )}
						<div class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-elevated border border-border text-xs text-primary group/chip hover:border-rose-400/50 transition-colors">
							<span class="truncate max-w-30 font-medium">{ opt.displayValue }</span>

                            {#if ( opt._count?.productAttributes !== undefined && opt._count.productAttributes > 0 )}
								<span class="text-[10px] text-muted-text font-mono">({ opt._count.productAttributes })</span>
							{/if}

							<div class="inline-flex items-center gap-0.5 pl-1 border-l border-border">
								<ActionButton
									size                    = "xs"
									variant                 = "inline"
									onEdit                  = { () => onEditOption( opt ) }
									onDelete                = { () => onDeleteOption( opt ) }
									isDeleteDisabled        = { ( opt._count?.productAttributes || 0 ) > 0 }
									deleteDisabledReason    = { ( opt._count?.productAttributes || 0 ) > 0 ? `Asignada a ${ opt._count?.productAttributes } prenda(s)` : undefined }
									editTooltip             = "Editar opción"
									deleteTooltip           = "Eliminar opción"
								/>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Card Actions -->
		<div class="flex items-center justify-end gap-2 pt-3 border-t border-border">
			<ActionButton
				{ deleteDisabledReason }
				onEdit              = { () => onEdit( attribute ) }
				onDelete            = { () => onDelete( attribute ) }
				isDeleteDisabled    = { deleteDisabledReason !== undefined }
				editTooltip         = "Editar atributo"
				deleteTooltip       = "Eliminar atributo"
			/>
		</div>
	</div>
</div>
