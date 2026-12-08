<script lang="ts">
	import {
		Shield,
		Crown,
		User as UserIcon,
		Mail,
		Calendar,
		Lock,
		CheckCircle2,
		XCircle,
	} from '@lucide/svelte';
	import Badge from '$lib/components/ui/Badge.svelte';
	import Tooltip from '$lib/components/ui/Tooltip.svelte';
	import ActionButton from '$lib/components/ui/ActionButton.svelte';
	import type { User } from '$lib/types/user';

	interface Props {
		user        : User;
		currentUser : User | null;
		onEdit      : ( user: User ) => void;
		onDelete    : ( user: User ) => void;
	}

	let {
		user,
		currentUser,
		onEdit,
		onDelete,
	}: Props = $props();

	let avatarError = $state<boolean>( false );

	const isSelf = $derived<boolean>( currentUser?.id === user.id );
	const isCurrentSuperAdmin = $derived<boolean>( currentUser?.role === 'SUPER_ADMIN' );
	const isCurrentAdmin = $derived<boolean>( currentUser?.role === 'ADMIN' );

	// RBAC hierarchy:
	// - Super Admin can edit and delete anyone (except delete self).
	// - Admin can create, but CANNOT edit or delete another Admin or Super Admin.
	// - Admin CAN edit themselves (e.g. name, avatar).
	// - Nobody can delete themselves.
	const canEdit = $derived.by<boolean>( (): boolean => {
		if ( isCurrentSuperAdmin ) return true;
		if ( isCurrentAdmin ) {
			if ( isSelf ) return true;
			return user.role === 'CUSTOMER';
		}
		return false;
	});

	const canDelete = $derived.by<boolean>( (): boolean => {
		if ( isSelf ) return false;
		if ( isCurrentSuperAdmin ) return true;
		if ( isCurrentAdmin ) {
			return user.role === 'CUSTOMER';
		}
		return false;
	});

	const initials = $derived.by<string>( (): string => {
		if ( !user.name ) return 'FG';
		const parts: string[] = user.name.trim().split( ' ' );
		if ( parts.length >= 2 ) {
			return `${ parts[ 0 ][ 0 ] }${ parts[ 1 ][ 0 ] }`.toUpperCase();
		}
		return user.name.slice( 0, 2 ).toUpperCase();
	});
</script>

<div class="glow-card flex flex-col bg-subtle border border-border rounded-3xl p-5 shadow-sm group">
	<!-- Top Bar: Role & Status -->
	<div class="relative z-10 flex items-center justify-between gap-2 pb-3 border-b border-border/60">
		<div class="flex items-center gap-1.5">
			{#if ( user.role === 'SUPER_ADMIN' )}
				<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border border-purple-500/30 text-purple-600 dark:text-purple-400">
					<Crown class="w-3.5 h-3.5 text-purple-500" />
					<span>Super Admin</span>
				</span>
			{:else if ( user.role === 'ADMIN' )}
				<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">
					<Shield class="w-3.5 h-3.5 text-rose-500" />
					<span>Admin</span>
				</span>
			{:else}
				<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-elevated border border-border text-secondary">
					<UserIcon class="w-3.5 h-3.5 text-secondary" />
					<span>Cliente</span>
				</span>
			{/if}

			{#if ( isSelf )}
				<span class="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400">
					Tu cuenta
				</span>
			{/if}
		</div>

		<!-- Status indicator -->
		<div class="flex items-center gap-1.5">
			<span class="relative flex h-2 w-2">
				{#if ( user.isActive )}
					<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
					<span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
				{:else}
					<span class="relative inline-flex rounded-full h-2 w-2 bg-zinc-400"></span>
				{/if}
			</span>
			<span class="text-[11px] font-medium { user.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-text' }">
				{ user.isActive ? 'Activo' : 'Inactivo' }
			</span>
		</div>
	</div>

	<!-- Main Profile Block -->
	<div class="pt-4 pb-2 flex items-start gap-4">
		<!-- Avatar Frame -->
		<div class="glow-icon-box relative w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500/15 to-gold-500/15 border border-rose-400/25 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
			{#if ( user.avatarUrl && !avatarError )}
				<img
					src={ user.avatarUrl }
					alt={ user.name }
					class="w-full h-full object-cover"
					onerror={ () => ( avatarError = true ) }
				/>
			{:else}
				<span class="font-display font-bold text-base text-rose-500">
					{ initials }
				</span>
			{/if}
		</div>

		<!-- Name & Email Info -->
		<div class="flex-1 min-w-0 space-y-1">
			<h3 class="font-display font-bold text-base text-gold-500 truncate group-hover:text-rose-500 transition-colors" title={ user.name }>
				{ user.name }
			</h3>
			<div class="flex items-center gap-1.5 text-xs text-secondary truncate">
				<Mail class="w-3 h-3 text-muted-text shrink-0" />
				<span class="truncate" title={ user.email }>{ user.email }</span>
			</div>
		</div>
	</div>

	<!-- Footer with date & actions -->
	<div class="pt-4 mt-auto border-t border-border/60 flex items-center justify-between gap-3">
		<div class="flex items-center gap-1 text-[11px] text-muted-text">
			<Calendar class="w-3 h-3" />
			<span>{ new Date( user.createdAt ).toLocaleDateString( 'es-CL' ) }</span>
		</div>

		<div class="flex items-center gap-1.5">
			{#if ( !canEdit && !canDelete )}
				<Tooltip text="Solo un Super Admin puede modificar o eliminar a este administrador">
					<div class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-elevated border border-border text-[11px] text-muted-text select-none">
						<Lock class="w-3.5 h-3.5" />
						<span>Protegido</span>
					</div>
				</Tooltip>
			{:else}
				<ActionButton
					onEdit={ canEdit ? () => onEdit( user ) : undefined }
					onDelete={ canDelete ? () => onDelete( user ) : undefined }
					editTooltip="Editar datos de usuario"
					deleteTooltip="Eliminar usuario"
				/>
			{/if}
		</div>
	</div>
</div>
