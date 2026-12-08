<script lang="ts">
	import {
		X,
		Loader,
		Shield,
		User as UserIcon,
	} from '@lucide/svelte';
	import toast from 'svelte-5-french-toast';
	import Button from '$lib/components/ui/Button.svelte';
	import Input from '$lib/components/ui/Input.svelte';
	import Switch from '$lib/components/ui/Switch.svelte';
	import Select, { type SelectOption } from '$lib/components/ui/Select.svelte';
	import type {
		User,
		UserRole,
		CreateUserDto,
		UpdateUserDto,
	} from '$lib/types/user';


    interface Props {
		open        : boolean;
		user        : User | null;
		currentUser : User | null;
		isPending   : boolean;
		onSubmit    : ( dto: CreateUserDto | UpdateUserDto ) => Promise<void>;
		onClose     : () => void;
	}


    let {
		open,
		user,
		currentUser,
		isPending,
		onSubmit,
		onClose,
	}: Props = $props();


    let name                = $state<string>( '' );
	let email               = $state<string>( '' );
	let avatarUrl           = $state<string>( '' );
	let role                = $state<UserRole>( 'ADMIN' );
	let isActive            = $state<boolean>( true );
	let avatarPreviewError  = $state<boolean>( false );

	const isEditing             = $derived<boolean>( user !== null );
	const isSelf                = $derived<boolean>( currentUser?.id === user?.id );
	const isCurrentSuperAdmin   = $derived<boolean>( currentUser?.role === 'SUPER_ADMIN' );

	const roleOptions = $derived.by<SelectOption[]>( (): SelectOption[] => {
		const opts: SelectOption[] = [];

        if ( isCurrentSuperAdmin ) {
			opts.push({ value: 'SUPER_ADMIN', label: '👑 Super Admin (Control total del sistema)' });
		}

        opts.push(
			{ value: 'ADMIN', label: '🛡️ Administrador (Acceso al panel administrativo)' },
			{ value: 'CUSTOMER', label: '👤 Cliente (Acceso a la tienda pública)' },
		);

        return opts;
	});

	$effect( () => {
		if ( open ) {
            name        = user?.name        ??  '';
			email       = user?.email       ?? '';
			avatarUrl   = user?.avatarUrl   ?? '';
			role        = user?.role        ?? 'ADMIN';
			isActive    = user?.isActive    ?? true;

            avatarPreviewError = false;
		}
	});

	const handleFormSubmit = async ( e: SubmitEvent ): Promise<void> => {
		e.preventDefault();

		if ( !name.trim() ) {
			toast.error( 'El nombre del usuario es requerido' );
			return;
		}

		if ( !isEditing && !email.trim() ) {
			toast.error( 'El correo electrónico es requerido' );
			return;
		}

		try {
			if ( isEditing ) {
				const updateDto: UpdateUserDto = {
					name      : name.trim(),
					avatarUrl : avatarUrl.trim() || null,
					role,
					isActive,
				};
				await onSubmit( updateDto );
			} else {
				const createDto: CreateUserDto = {
					name      : name.trim(),
					email     : email.trim().toLowerCase(),
					avatarUrl : avatarUrl.trim() || null,
					role,
					isActive,
				};
				await onSubmit( createDto );
			}
			onClose();
		} catch ( err ) {
			// Error managed by mutation
		}
	};
</script>

{#if ( open )}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
		<div class="glow-surface-panel relative w-full max-w-lg bg-elevated border rounded-3xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
			<!-- Header -->
			<div class="flex items-center justify-between pb-4 border-b border-border">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
						<Shield class="w-5 h-5" />
					</div>
					<div>
						<h3 class="font-display font-bold text-lg text-gold-500">
							{ isEditing ? 'Editar Usuario' : 'Nuevo Usuario' }
						</h3>
						<p class="text-xs text-secondary">
							{ isEditing ? 'Actualiza los permisos y perfil del usuario' : 'Crea una cuenta con acceso al sistema' }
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

			<!-- Form -->
			<form onsubmit={ handleFormSubmit } class="space-y-5">
				<!-- Name -->
				<div class="space-y-2">
					<label for="user-name" class="block text-xs font-semibold text-primary">
						Nombre Completo <span class="text-rose-500">*</span>
					</label>
					<Input
						id="user-name"
						type="text"
						placeholder="Ej. Sofía Mendoza"
						bind:value={ name }
						required
					/>
				</div>

				<!-- Email -->
				<div class="space-y-2">
					<label for="user-email" class="block text-xs font-semibold text-primary">
						Correo Electrónico <span class="text-rose-500">*</span>
					</label>
					<Input
						id="user-email"
						type="email"
						placeholder="usuario@glowbyari.cl"
						bind:value={ email }
						disabled={ isEditing }
						required
					/>
					{#if ( isEditing )}
						<p class="text-[11px] text-muted-text">
							El correo electrónico no puede modificarse una vez registrado para mantener la consistencia de sesión.
						</p>
					{/if}
				</div>

				<!-- Avatar URL with live preview -->
				<div class="space-y-2">
					<label for="user-avatar" class="block text-xs font-semibold text-primary">
						URL de Avatar / Foto de Perfil (Opcional)
					</label>
					<div class="flex gap-3 items-center">
						<div class="flex-1">
							<Input
								id="user-avatar"
								type="url"
								placeholder="https://ejemplo.com/avatar.jpg"
								bind:value={ avatarUrl }
								oninput={ () => ( avatarPreviewError = false ) }
							/>
						</div>

						<!-- Mini Preview Box -->
						<div class="w-11 h-11 rounded-xl bg-subtle border border-border flex items-center justify-center overflow-hidden shrink-0">
							{#if ( avatarUrl && !avatarPreviewError )}
								<img
									src={ avatarUrl }
									alt="Vista previa"
									class="w-full h-full object-cover"
									onerror={ () => ( avatarPreviewError = true ) }
								/>
							{:else}
								<UserIcon class="w-5 h-5 text-muted-text/50" />
							{/if}
						</div>
					</div>
				</div>

				<!-- Role Selector (Restricted by RBAC) -->
				<div class="space-y-1.5">
					<Select
						id="user-role"
						label="Rol y Nivel de Acceso *"
						items={ roleOptions }
						value={ role }
						onchange={ ( val: string ): void => { role = val as UserRole; } }
					/>
					<p class="text-[11px] text-secondary">
						{#if ( !isCurrentSuperAdmin )}
							Como Administrador puedes otorgar roles de Administrador o Cliente. El rol Super Admin requiere permisos superiores.
						{:else}
							El rol Super Admin tiene facultades para gestionar y revocar otros administradores.
						{/if}
					</p>
				</div>

				<!-- Active Status Switch -->
				<div class="flex items-center justify-between p-3.5 rounded-2xl bg-subtle border border-border">
					<div class="space-y-0.5">
						<span class="block text-xs font-semibold text-primary">Cuenta Activa</span>
						<p class="text-[11px] text-secondary">
							{#if ( isSelf )}
								No puedes desactivar tu propia cuenta en sesión para evitar pérdida de acceso.
							{:else}
								Los usuarios inactivos no podrán acceder al sistema ni iniciar sesión.
							{/if}
						</p>
					</div>

					<Switch
						checked={ isActive }
						disabled={ isSelf }
						onchange={ ( val: boolean ) => ( isActive = val ) }
					/>
				</div>

				<!-- Actions -->
				<div class="pt-4 border-t border-border flex items-center justify-end gap-3">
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
						type="submit"
						variant="primary"
						size="sm"
						disabled={ isPending }
						class="gap-2 min-w-30"
					>
						{#if ( isPending )}
							<Loader class="w-4 h-4 animate-spin" />
							<span>Guardando...</span>
						{:else}
							<span>{ isEditing ? 'Guardar Cambios' : 'Crear Usuario' }</span>
						{/if}
					</Button>
				</div>
			</form>
		</div>
	</div>
{/if}
