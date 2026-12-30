<script lang="ts">
	import {
		Users,
		Plus,
		AlertCircle,
	} from '@lucide/svelte';
	import { createQuery, createMutation, useQueryClient } from '@tanstack/svelte-query';
	import toast from 'svelte-5-french-toast';
	import Button from '$lib/components/ui/Button.svelte';
	import Skeleton from '$lib/components/ui/Skeleton.svelte';
	import { authStore } from '$lib/stores/auth.svelte';
	import {
		getUsers,
		createUser,
		updateUser,
		deleteUser,
	} from '$lib/services/user.service';
	import type {
		User,
		UserFilterState,
		CreateUserDto,
		UpdateUserDto,
	} from '$lib/types/user';

	import UserTopFilters from '$lib/components/users/UserTopFilters.svelte';
	import UserCardAdmin from '$lib/components/users/UserCardAdmin.svelte';
	import UserDialog from '$lib/components/users/UserDialog.svelte';
	import DeleteUserDialog from '$lib/components/users/DeleteUserDialog.svelte';

	const queryClient = useQueryClient();

	// Local Filter State (Top Bar)
	let filters = $state<UserFilterState>({
		query  : '',
		status : 'ALL',
		role   : 'ALL',
		sort   : 'recientes',
	});

	// Dialog States
	let isUserDialogOpen = $state<boolean>( false );
	let selectedUser = $state<User | null>( null );

	let isDeleteDialogOpen = $state<boolean>( false );
	let userToDelete = $state<User | null>( null );

	// TanStack Query for Users
	const usersQuery = createQuery( () => ({
		queryKey : [ 'users', filters.query, filters.status, filters.role ],
		queryFn  : async (): Promise<User[]> => {
			return await getUsers({
				query  : filters.query || undefined,
				status : filters.status,
				role   : filters.role,
			});
		},
	}) );

	// Mutations
	const createUserMutation = createMutation( () => ({
		mutationFn : async ( dto: CreateUserDto ): Promise<void> => {
			await createUser( dto, authStore.user?.id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Usuario creado exitosamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'users' ] });
		},
		onError : ( error: Error ): void => {
			toast.error( error.message || 'Error al registrar el usuario' );
		},
	}) );

	const updateUserMutation = createMutation( () => ({
		mutationFn : async ( payload: { id: string; dto: UpdateUserDto } ): Promise<void> => {
			await updateUser( payload.id, payload.dto, authStore.user?.id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Usuario actualizado exitosamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'users' ] });
		},
		onError : ( error: Error ): void => {
			toast.error( error.message || 'Error al actualizar el usuario' );
		},
	}) );

	const deleteUserMutation = createMutation( () => ({
		mutationFn : async ( id: string ): Promise<void> => {
			await deleteUser( id, authStore.user?.id );
		},
		onSuccess : async (): Promise<void> => {
			toast.success( 'Usuario eliminado exitosamente' );
			await queryClient.invalidateQueries({ queryKey: [ 'users' ] });
		},
		onError : ( error: Error ): void => {
			toast.error( error.message || 'Error al eliminar el usuario' );
		},
	}) );

	// Handlers
	const handleOpenCreateUser = (): void => {
		selectedUser = null;
		isUserDialogOpen = true;
	};

	const handleOpenEditUser = ( user: User ): void => {
		selectedUser = user;
		isUserDialogOpen = true;
	};

	const handleOpenDeleteUser = ( user: User ): void => {
		userToDelete = user;
		isDeleteDialogOpen = true;
	};

	const handleUserDialogSubmit = async ( dto: CreateUserDto | UpdateUserDto ): Promise<void> => {
		if ( selectedUser ) {
			await updateUserMutation.mutateAsync({
				id  : selectedUser.id,
				dto : dto as UpdateUserDto,
			});
		} else {
			await createUserMutation.mutateAsync( dto as CreateUserDto );
		}
	};

	// Sorted data list
	const rawUsers = $derived<User[]>( usersQuery.data ?? [] );
	const sortedUsers = $derived.by<User[]>( (): User[] => {
		const list: User[] = [ ...rawUsers ];
		switch ( filters.sort ) {
			case 'nombre-asc'  : return list.sort( ( a, b ) => a.name.localeCompare( b.name ) );
			case 'nombre-desc' : return list.sort( ( a, b ) => b.name.localeCompare( a.name ) );
			case 'recientes'   :
			default            : return list.sort( ( a, b ) => new Date( b.createdAt ).getTime() - new Date( a.createdAt ).getTime() );
		}
	});
</script>

<svelte:head>
	<title>Usuarios y Permisos | GlowByAri Admin</title>
</svelte:head>

<div class="space-y-6">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2">
		<div class="space-y-1">
			<div class="inline-flex items-center gap-2 text-rose-500 font-semibold text-xs tracking-wider uppercase">
				<Users class="w-4 h-4" />
				<span>Seguridad & Accesos</span>
			</div>
			<h1 class="font-display font-normal leading-snug text-2xl sm:text-3xl text-gold-500">
				Usuarios y Permisos
			</h1>
			<p class="text-xs sm:text-sm text-secondary">
				Administra las cuentas de administradores, super administradores y clientes de GlowByAri.
			</p>
		</div>

		<!-- Action Button -->
		<div>
			<Button
				variant="primary"
				size="sm"
				onclick={ handleOpenCreateUser }
				class="gap-2 text-xs shadow-md shadow-rose-500/20"
			>
				<Plus class="w-4 h-4" />
				<span>Nuevo Usuario</span>
			</Button>
		</div>
	</div>

	<!-- Top Horizontal Filter Bar -->
	<UserTopFilters
		{ filters }
		totalCount={ sortedUsers.length }
		onchange={ ( updated ) => { filters = { ...filters, ...updated }; } }
		onreset={ () => { filters = { query: '', status: 'ALL', role: 'ALL', sort: 'recientes' }; } }
	/>

	<!-- Cards Grid Container -->
	<div class="space-y-6 w-full">
		{#if ( usersQuery.isLoading )}
			<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
				{#each [ 1, 2, 3, 4, 5, 6 ] as _ ( _ )}
					<div class="p-5 rounded-3xl bg-subtle border border-border space-y-4">
						<div class="flex items-center justify-between">
							<Skeleton class="w-20 h-6" rounded="xl" />
							<Skeleton class="w-16 h-4" rounded="md" />
						</div>
						<div class="flex items-center gap-3">
							<Skeleton class="w-14 h-14" rounded="2xl" />
							<div class="space-y-2 flex-1">
								<Skeleton class="w-3/4 h-5" rounded="md" />
								<Skeleton class="w-1/2 h-3" rounded="md" />
							</div>
						</div>
						<div class="pt-3 border-t border-border flex justify-between">
							<Skeleton class="w-24 h-4" rounded="md" />
							<Skeleton class="w-16 h-7" rounded="xl" />
						</div>
					</div>
				{/each}
			</div>
		{:else if ( usersQuery.isError )}
			<div class="p-12 rounded-3xl bg-subtle border border-rose-500/20 text-center space-y-4">
				<div class="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
					<AlertCircle class="w-6 h-6" />
				</div>
				<div class="space-y-1">
					<h3 class="font-bold text-gold-500">No se pudieron cargar los usuarios</h3>
					<p class="text-xs text-secondary">
						{ usersQuery.error instanceof Error ? usersQuery.error.message : 'Error inesperado al conectar con el servidor.' }
					</p>
				</div>
				<Button
					variant="outline"
					size="sm"
					onclick={ () => usersQuery.refetch() }
				>
					Reintentar
				</Button>
			</div>
		{:else if ( sortedUsers.length === 0 )}
			<div class="p-16 rounded-3xl bg-subtle border border-border text-center space-y-4">
				<div class="w-16 h-16 rounded-3xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
					<Users class="w-8 h-8 opacity-80" />
				</div>
				<div class="space-y-1.5 max-w-sm mx-auto">
					<h3 class="font-bold text-gold-500">No hay usuarios que coincidan</h3>
					<p class="text-xs text-secondary leading-relaxed">
						{ filters.query || filters.status !== 'ALL' || filters.role !== 'ALL' ? 'No se encontraron resultados para los filtros seleccionados. Prueba a restablecerlos.' : 'Aún no hay usuarios registrados en el sistema.' }
					</p>
				</div>
				{#if ( !filters.query && filters.status === 'ALL' && filters.role === 'ALL' )}
					<Button
						variant="primary"
						size="sm"
						onclick={ handleOpenCreateUser }
						class="gap-2 mt-2"
					>
						<Plus class="w-4 h-4" />
						<span>Registrar Primer Usuario</span>
					</Button>
				{/if}
			</div>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
				{#each sortedUsers as user ( user.id )}
					<UserCardAdmin
						{ user }
						currentUser={ authStore.user }
						onEdit={ handleOpenEditUser }
						onDelete={ handleOpenDeleteUser }
					/>
				{/each}
			</div>
		{/if}
	</div>
</div>

<!-- User Create / Edit Dialog -->
<UserDialog
	open={ isUserDialogOpen }
	user={ selectedUser }
	currentUser={ authStore.user }
	isPending={ createUserMutation.isPending || updateUserMutation.isPending }
	onSubmit={ handleUserDialogSubmit }
	onClose={ () => { isUserDialogOpen = false; selectedUser = null; } }
/>

<!-- Delete User Dialog (with RBAC & self-protection) -->
<DeleteUserDialog
	open={ isDeleteDialogOpen }
	user={ userToDelete }
	currentUser={ authStore.user }
	isPending={ deleteUserMutation.isPending }
	onConfirm={ async ( id: string ) => { await deleteUserMutation.mutateAsync( id ); } }
	onClose={ () => { isDeleteDialogOpen = false; userToDelete = null; } }
/>
