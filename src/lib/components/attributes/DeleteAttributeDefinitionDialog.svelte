<script lang="ts">
	import {
		TriangleExclamationPoint,
		X,
		Loader,
		ShieldAlert,
		Package,
		SlidersVertical,
	} from '@lucide/svelte';

    import Button                       from '$lib/components/ui/Button.svelte';
	import type { AttributeDefinition } from '$lib/types/attribute';


    interface Props {
		open        : boolean;
		attribute   : AttributeDefinition | null;
		userRole?   : string;
		isPending   : boolean;
		onConfirm   : ( id: string ) => Promise<void>;
		onClose     : () => void;
	}


    let {
		open,
		attribute,
		userRole = 'ADMIN',
		isPending,
		onConfirm,
		onClose,
	}: Props = $props();


    const totalProducts = $derived<number>(
		( attribute?.options || [] ).reduce(
			( sum: number, opt ): number => sum + ( opt._count?.productAttributes || 0 ),
			0
		)
	);


    const hasProducts       = $derived<boolean>( totalProducts > 0 );
	const hasOptions        = $derived<boolean>( ( attribute?.options?.length || 0 ) > 0 );
	const isBlockedForAdmin = $derived<boolean>( hasOptions && userRole !== 'SUPER_ADMIN' );
	const canDelete         = $derived<boolean>( !hasProducts && !isBlockedForAdmin );
</script>

{#if ( open && attribute )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl { !canDelete ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500' } flex items-center justify-center">
						{#if ( !canDelete )}
							<ShieldAlert class="w-5 h-5" />
						{:else}
							<TriangleExclamationPoint class="w-5 h-5" />
						{/if}
					</div>

                    <div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ !canDelete ? 'Eliminación Bloqueada' : 'Eliminar Atributo' }
						</h3>

                        <p class="text-xs text-secondary">
							{ hasProducts ? 'Prendas vinculadas en catálogo' : ( isBlockedForAdmin ? 'Permisos insuficientes' : 'Confirmación requerida' ) }
						</p>
					</div>
				</div>

				<button
					type    = "button"
					onclick = { onClose }
					class   = "p-2 rounded-2xl bg-subtle text-secondary hover:text-primary transition-colors cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Body -->
			{#if ( hasProducts )}
				<div class="space-y-4">
					<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
						<div class="flex items-center gap-2 text-amber-500 font-semibold text-xs uppercase tracking-wider">
							<Package class="w-4 h-4" />

                            <span>{ totalProducts } prendas vinculadas</span>
						</div>

                        <p class="text-xs text-secondary leading-relaxed">
							No se puede eliminar el atributo <span class="font-bold text-gold-500">"{ attribute.name }"</span> porque sus opciones están asignadas a prendas activas. Ningún usuario puede eliminarlo mientras existan productos asociados.
						</p>
					</div>

					<p class="text-xs text-muted-text leading-relaxed">
						Para proteger la integridad del catálogo, primero debes desvincular o reasignar las prendas que usan este atributo.
					</p>
				</div>
			{:else if ( isBlockedForAdmin )}
				<div class="space-y-4">
					<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
						<div class="flex items-center gap-2 text-amber-500 font-semibold text-xs uppercase tracking-wider">
							<SlidersVertical class="w-4 h-4" />

                            <span>{ attribute.options?.length } opción(es) secundaria(s)</span>
						</div>

                        <p class="text-xs text-secondary leading-relaxed">
							El atributo <span class="font-bold text-gold-500">"{ attribute.name }"</span> contiene opciones registradas. Solo un <span class="font-bold text-rose-500">Super Admin</span> tiene autorización para forzar la eliminación jerárquica en cascada.
						</p>
					</div>

					<p class="text-xs text-muted-text leading-relaxed">
						Como administrador estándar, puedes eliminar las opciones hijas individualmente o solicitar a un Super Administrador que realice esta acción.
					</p>
				</div>
			{:else}
				<div class="space-y-3">
					<p class="text-xs sm:text-sm text-secondary leading-relaxed">
						¿Estás seguro de que deseas eliminar permanentemente el atributo <span class="font-bold text-gold-500">"{ attribute.name }"</span>?
					</p>

					{#if ( hasOptions && userRole === 'SUPER_ADMIN' )}
						<div class="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500 space-y-1">
							<p class="font-bold">Privilegio de Super Admin:</p>

                            <p>Se eliminarán en cascada las <span class="font-bold">{ attribute.options?.length }</span> opción(es) asociadas a este atributo.</p>
						</div>
					{/if}

					<p class="text-[11px] text-muted-text">
						Esta acción es irreversible y no se podrá deshacer.
					</p>
				</div>
			{/if}

			<!-- Footer Actions -->
			<div class="flex items-center justify-end gap-3 pt-4 border-t border-border">
				<Button
					type        = "button"
					variant     = "ghost"
					size        = "md"
					disabled    = { isPending }
					onclick     = { onClose }
				>
					{ !canDelete ? 'Entendido' : 'Cancelar' }
				</Button>

				{#if ( canDelete )}
					<Button
						type        = "button"
						variant     = "danger"
						size        = "md"
						disabled    = { isPending }
						onclick     = { () => onConfirm( attribute.id ) }
						class       = "gap-2 shadow-lg shadow-rose-500/20 glow-rose"
					>
						{#if ( isPending )}
							<Loader class="w-4 h-4 animate-spin" />
							<span>Eliminando...</span>
						{:else}
							<span>Confirmar Eliminación</span>
						{/if}
					</Button>
				{/if}
			</div>
		</div>
	</div>
{/if}
