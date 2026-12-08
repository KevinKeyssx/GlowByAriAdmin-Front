<script lang="ts">
	import { goto }     from '$app/navigation';
	import { onMount }  from 'svelte';

    import {
        Sparkles,
        ShieldAlert,
        ArrowRight,
        Loader2
    }                           from '@lucide/svelte';
	import { createMutation }   from '@tanstack/svelte-query';
	import                      toast from 'svelte-5-french-toast';

    import Logo                         from '$lib/components/layout/Logo.svelte';
	import ThemeToggle                  from '$lib/components/layout/ThemeToggle.svelte';
	import { authClient }               from '$lib/client';
	import { authStore }                from '$lib/stores/auth.svelte';
	import { loginAdminBackend }        from '$lib/services/auth.service';
	import type { LoginAdminResponse }  from '$lib/types/user';


	let errorMessage    = $state<string | null>( null );
	let emailInput      = $state<string>( '' );


    const googleLoginMutation = createMutation( () => ({
		mutationFn : async (): Promise<void> => {
			await authClient.signIn.social({
				provider    : 'google',
				callbackURL : '/login',
			});
		},
		onError : ( error: unknown ): void => {
			const msg: string = error instanceof Error ? error.message : 'Error al conectar con Google';
			errorMessage = msg;
			toast.error( msg );
		},
	}) );

	const verifyAdminMutation = createMutation( () => ({
		mutationFn : async ( email: string ): Promise<LoginAdminResponse> => {
			return await loginAdminBackend( email );
		},
		onSuccess : async ( result: LoginAdminResponse ): Promise<void> => {
			if ( result.authorized && result.user && result.user.role?.toUpperCase() !== 'CUSTOMER' ) {
				authStore.setUser( result.user );
				toast.success( `Bienvenido, ${ result.user.name }` );
				await goto( '/dashboard' );
			} else {
				throw new Error( 'No autorizado como administrador' );
			}
		},
		onError : async ( error: unknown ): Promise<void> => {
			const msg: string = error instanceof Error ? error.message : 'No autorizado';
			errorMessage = msg;
			toast.error( msg );
			authStore.clear();
			await authClient.signOut().catch( () => ({}) );
		},
	}) );

	const isLoading = $derived<boolean>( googleLoginMutation.isPending || verifyAdminMutation.isPending );

	// Auto check session when mounting / returning from Google OAuth
	onMount( async (): Promise<void> => {
		if ( authStore.isAuthenticated ) {
			await goto( '/dashboard' );
			return;
		}

		try {
			const session = await authClient.getSession();
			if ( session?.data?.user?.email ) {
				errorMessage = null;
				verifyAdminMutation.mutate( session.data.user.email );
			}
		} catch ( error: unknown ) {
			console.error( 'Error al verificar sesión inicial:', error );
		}
	});

	const handleGoogleLogin = (): void => {
		errorMessage = null;
		googleLoginMutation.mutate();
	};

	const handleDirectLogin = ( e: SubmitEvent ): void => {
		e.preventDefault();
		if ( !emailInput.trim() ) {
			toast.error( 'Ingresa un correo electrónico' );
			return;
		}

		errorMessage = null;
		verifyAdminMutation.mutate( emailInput.trim() );
	};
</script>

<svelte:head>
	<title>Acceso Administrador | GlowByAri</title>
</svelte:head>

<div class="min-h-screen bg-base flex flex-col justify-between p-6 sm:p-10 relative overflow-hidden">
	<!-- Background glow decorations -->
	<div class="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
	<div class="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-gold-500/10 blur-3xl pointer-events-none"></div>

	<!-- Top Navigation -->
	<div class="flex items-center justify-end z-10">
		<!-- <Logo size="md" fullWidth={ false } /> -->
		<ThemeToggle />
	</div>

	<!-- Main Card Container -->
	<main class="w-full max-w-md mx-auto my-auto z-10 py-6 space-y-6">
		<!-- Centered Brand Logo Above Login Card -->
		<div class="flex justify-center">
			<Logo size="lg" fullWidth={ false } />
		</div>

		<div class="login-animated-card relative p-0.5 overflow-hidden">
			<div class="login-animated-card-inner relative z-10 bg-subtle p-8 sm:p-10 space-y-8">
				<!-- Header inside card -->
				<div class="text-center space-y-2">
					<div class="glow-pill-active inline-flex items-center justify-center w-12 h-12 rounded-2xl border text-white mb-2">
						<span class="glow-sparkle inline-flex items-center justify-center text-amber-200">
							<Sparkles class="w-6 h-6" />
						</span>
					</div>
					<h1 class="font-display font-bold text-2xl sm:text-3xl text-gold-500 glow-gold-text tracking-tight">
						Panel Administrativo
					</h1>
					<p class="text-xs sm:text-sm text-secondary leading-relaxed">
						Inicia sesión con tu cuenta de Google autorizada para gestionar el catálogo.
					</p>
				</div>

			<!-- Error Alert -->
			{#if ( errorMessage )}
				<div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-xs text-rose-500">
					<ShieldAlert class="w-4 h-4 shrink-0 mt-0.5" />
					<div class="space-y-1">
						<span class="font-bold block">Acceso denegado</span>
						<span>{ errorMessage }</span>
					</div>
				</div>
			{/if}


			<!-- Google Sign-In Button -->
			<div class="space-y-4">
				<button
					type="button"
					onclick={ handleGoogleLogin }
					disabled={ isLoading }
					class="glow-interactive glow-pill-soft-hover group w-full py-3.5 px-6 rounded-full bg-elevated border border-border text-primary font-semibold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
				>
					<span aria-hidden="true" class="glow-shimmer"></span>
					{#if ( isLoading )}
						<Loader2 class="relative z-10 w-4 h-4 animate-spin text-rose-500" />
						<span class="relative z-10">Verificando credenciales...</span>
					{:else}
						<!-- Google G Logo SVG -->
						<svg class="relative z-10 w-4 h-4 shrink-0" viewBox="0 0 24 24">
							<path
								fill="#4285F4"
								d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
							/>
							<path
								fill="#34A853"
								d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
							/>
							<path
								fill="#FBBC05"
								d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
							/>
							<path
								fill="#EA4335"
								d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
							/>
						</svg>
						<span class="relative z-10">Continuar con Google</span>
					{/if}
				</button>
			</div>

			<!-- Divider -->
			<!-- <div class="relative flex items-center justify-center">
				<div class="border-t border-border w-full"></div>
				<span class="bg-subtle px-3 text-[11px] text-muted-text font-medium uppercase tracking-wider">
					O acceso directo
				</span>
			</div> -->

			<!-- Direct Email Form (Useful during dev and quick check) -->
			<!-- <form onsubmit={ handleDirectLogin } class="space-y-4">
				<div class="space-y-1.5">
					<label for="admin-email" class="text-xs font-semibold text-secondary">
						Correo electrónico admin
					</label>
					<input
						id="admin-email"
						type="email"
						bind:value={ emailInput }
						placeholder="admin@glowbyari.com"
						class="glow-field w-full px-4 py-2.5 rounded-2xl bg-elevated border border-border text-xs sm:text-sm text-primary"
					/>
				</div>

				<button
					type="submit"
					disabled={ isLoading }
					class="glow-interactive glow-pill-active group w-full py-3 px-6 rounded-full border text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
				>
					<span aria-hidden="true" class="glow-shimmer"></span>
					{#if ( isLoading )}
						<Loader2 class="relative z-10 w-4 h-4 animate-spin" />
						<span class="relative z-10">Validando...</span>
					{:else}
						<span class="relative z-10">Acceder al Panel</span>
						<ArrowRight class="relative z-10 w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
					{/if}
				</button>
			</form> -->
			</div>
		</div>
	</main>

	<!-- Footer -->
	<footer class="text-center text-xs text-muted-text z-10 py-2">
		GlowByAri &copy; { new Date().getFullYear() } — Sistema de Gestión Interna
	</footer>
</div>

<style>
	.login-animated-card {
		border-radius : var( --radius-3xl );
		box-shadow    : 0 24px 52px -12px rgba( 24, 24, 27, 0.16 ), 0 0 32px rgba( 244, 114, 182, 0.22 ), 0 0 22px rgba( 212, 175, 55, 0.16 );
	}

	.login-animated-card-inner {
		border-radius : calc( var( --radius-3xl ) - 2px );
	}

	:global( .dark ) .login-animated-card {
		box-shadow : 0 24px 58px -12px rgba( 0, 0, 0, 0.72 ), 0 0 38px rgba( 244, 114, 182, 0.26 ), 0 0 24px rgba( 245, 158, 11, 0.18 );
	}

	.login-animated-card::before {
		content        : "";
		pointer-events : none;
		position       : absolute;
		top            : 50%;
		left           : 50%;
		width          : 220%;
		aspect-ratio   : 1 / 1;
		transform      : translate( -50%, -50% );
		background     : conic-gradient( from 0deg, #DB2777 0deg, #F472B6 75deg, #FDE68A 145deg, #D4AF37 195deg, #F472B6 280deg, #DB2777 360deg );
		animation      : loginBorderSpin 6s linear infinite;
	}

	@keyframes loginBorderSpin {
		0% {
			transform : translate( -50%, -50% ) rotate( 0deg );
		}
		100% {
			transform : translate( -50%, -50% ) rotate( 360deg );
		}
	}

	@media ( prefers-reduced-motion: reduce ) {
		.login-animated-card::before {
			animation : none;
		}
	}
</style>
