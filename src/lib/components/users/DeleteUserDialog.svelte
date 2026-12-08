<script lang="ts">
	import {
		AlertTriangle,
		X,
		Loader2,
		ShieldAlert,
		Lock,
	} from '@lucide/svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import type { User } from '$lib/types/user';

	interface Props {
		open        : boolean;
		user        : User | null;
		currentUser : User | null;
		isPending   : boolean;
		onConfirm   : ( id: string ) => Promise<void>;
		onClose     : () => void;
	}

	let {
		open,
		user,
		currentUser,
		isPending,
		onConfirm,
		onClose,
	}: Props = $props();

	const isSelf = $derived<boolean>( currentUser?.id === user?.id );
	const isTargetAdmin = $derived<boolean>( user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' );
	const isCurrentAdmin = $derived<boolean>( currentUser?.role === 'ADMIN' );
	const isBlocked = $derived<boolean>( isSelf || ( isCurrentAdmin && isTargetAdmin ) );
</script>

{#if ( open && user )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-md bg-elevated border rounded-3xl p-6 space-y-6">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl { isBlocked ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500' } flex items-center justify-center">
						{#if ( isBlocked )}
							<ShieldAlert class="w-5 h-5" />
						{:else}
							<AlertTriangle class="w-5 h-5" />
						{/if}
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ isBlocked ? 'Acción Restringida' : 'Eliminar Usuario' }
						</h3>
						<p class="text-xs text-secondary">
							{ isBlocked ? 'Restricción de seguridad' : 'Confirmación requerida' }
						</p>
					</div>
				</div>

				<button
					type="button"
					onclick={ onClose }
					class="p-2 text-secondary hover:text-primary rounded-xl hover:bg-subtle transition-colors focus:outline-none"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Body -->
			<div class="space-y-4">
				<div class="p-4 rounded-2xl bg-subtle border border-border space-y-1.5">
					<div class="flex items-center justify-between">
						<span class="font-bold text-sm text-gold-500">{ user.name }</span>
						<Badge variant="rose" size="sm">
							{ user.role }
						</Badge>
					</div>
					<div class="text-xs text-secondary">
						{ user.email }
					</div>
				</div>

				{#if ( isSelf )}
					<!-- Blocked: Own account -->
					<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 space-y-2">
						<div class="flex items-center gap-2 font-semibold text-xs">
							<ShieldAlert class="w-4 h-4 shrink-0" />
							<span>Protección de Cuenta Activa [FG-USR-004]</span>
						</div>
						<p class="text-xs leading-relaxed text-secondary">
							No puedes eliminar la cuenta de usuario con la que te encuentras autenticado en este momento.
						</p>
					</div>
				{:else if ( isCurrentAdmin && isTargetAdmin )}
					<!-- Blocked: Admin trying to delete another admin -->
					<div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 space-y-2">
						<div class="flex items-center gap-2 font-semibold text-xs">
							<Lock class="w-4 h-4 shrink-0" />
							<span>Permisos Insuficientes [FG-USR-005]</span>
						</div>
						<p class="text-xs leading-relaxed text-secondary">
							Un administrador no tiene autorización para eliminar a otro administrador ni a un Super Admin. Solicita esta acción a un usuario con rol <strong>Super Admin</strong>.
						</p>
					</div>
				{:else}
					<p class="text-xs text-secondary leading-relaxed">
						¿Estás seguro de que deseas eliminar permanentemente al usuario <strong>{ user.name }</strong> ({ user.email })?
						Esta acción revocará todo acceso al sistema de forma inmediata.
					</p>
				{/if}
			</div>

			<!-- Actions -->
			<div class="pt-4 border-t border-border flex items-center justify-end gap-3">
				{#if ( isBlocked )}
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={ onClose }
					>
						Entendido
					</Button>
				{:else}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onclick={ onClose }
						disabled={ isPending }
					>
						Cancelar
					</Button>

					<Button
						type="button"
						variant="primary"
						size="sm"
						onclick={ () => onConfirm( user.id ) }
						disabled={ isPending }
						class="bg-rose-600 hover:bg-rose-700 text-white gap-2"
					>
						{#if ( isPending )}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>Eliminando...</span>
						{:else}
							<span>Sí, Eliminar</span>
						{/if}
					</Button>
				{/if}
			</div>
		</div>
	</div>
{/if}
