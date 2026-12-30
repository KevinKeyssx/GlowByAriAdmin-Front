<script lang="ts">
	import { page }                from '$app/state';
	import { LogOut, Sparkles, X } from '@lucide/svelte';

	import Logo                    from './Logo.svelte';
	import { authStore }           from '$lib/stores/auth.svelte';
	import { authClient }          from '$lib/client';
	import { logoutAdminBackend }  from '$lib/services/auth.service';
	import { clientEnv }           from '$lib/config/client-env';
	import {
		getSidebarNavItems,
		type NavItem,
	}                              from '$lib/config/navigation';

	interface Props {
		isOpen?  : boolean;
		onClose? : () => void;
		class?   : string;
	}

	let {
		isOpen  = $bindable( false ),
		onClose,
		class   : className = '',
	}: Props = $props();

	const navItems: NavItem[] = getSidebarNavItems( clientEnv.IS_DEV );
	let lastPathname: string  = page.url.pathname;

	const closeDrawer = (): void => {
		isOpen = false;
		onClose?.();
	};

	const handleKeyDown = ( e: KeyboardEvent ): void => {
		if ( isOpen && e.key === 'Escape' ) {
			closeDrawer();
		}
	};

	$effect( () => {
		const currentPath: string = page.url.pathname;
		if ( currentPath !== lastPathname ) {
			lastPathname = currentPath;
			if ( isOpen ) {
				closeDrawer();
			}
		}
	});

	$effect( () => {
		if ( typeof document === 'undefined' ) {
			return;
		}

		const shouldLock: boolean    = isOpen && window.innerWidth < 1024;
		document.body.style.overflow = shouldLock ? 'hidden' : '';

		return (): void => {
			document.body.style.overflow = '';
		};
	});


    const isItemActive = ( href: string ): boolean => {
		return page.url.pathname === href || ( href !== '/dashboard' && page.url.pathname.startsWith( href ) );
	};


	const handleSignOut = async (): Promise<void> => {
		try {
			await Promise.allSettled([
				logoutAdminBackend(),
				authClient.signOut(),
			]);
		} catch ( error: unknown ) {
			console.error( 'Error al cerrar sesión:', error );
		} finally {
			authStore.clear();
			window.location.href = '/login';
		}
	};
</script>

<svelte:window onkeydown={ handleKeyDown } />

{#if ( isOpen )}
	<button
		type="button"
		aria-label="Cerrar menú lateral"
		onclick={ closeDrawer }
		class="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs lg:hidden transition-opacity duration-300 cursor-default"
	></button>
{/if}

<aside
	aria-label="Menú lateral"
	class="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] lg:w-64 shrink-0 bg-subtle border-r border-border h-screen lg:sticky lg:top-0 lg:z-auto overflow-y-auto flex flex-col justify-between p-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none { isOpen ? 'translate-x-0 glow-surface-panel lg:shadow-none' : '-translate-x-full lg:translate-x-0' } { className }"
>
	<div class="space-y-6">
		<!-- Brand Logo & Mobile Close -->
		<div class="flex items-center justify-between gap-2 px-2 py-3 border-b border-border/60">
			<div class="min-w-0 flex-1">
				<Logo size="md" />
			</div>

			<button
				type="button"
				onclick={ closeDrawer }
				aria-label="Cerrar menú"
				class="lg:hidden glow-interactive glow-pill-soft-hover group relative w-8 h-8 rounded-xl bg-elevated border border-border flex items-center justify-center text-secondary hover:text-rose-500 shrink-0 cursor-pointer"
			>
				<span
					aria-hidden="true"
					class="glow-shimmer"
				></span>
				<span class="glow-icon-box relative z-10 inline-flex items-center justify-center">
					<X class="w-4 h-4" />
				</span>
			</button>
		</div>

		<!-- Navigation Links -->
		<nav class="space-y-1.5" aria-label="Navegación principal">
			{#each navItems as item ( item.href )}
				{@const isActive = isItemActive( item.href )}
				{@const IconComponent = item.icon}
				<a
					href={ item.href }
					onclick={ closeDrawer }
					aria-current={ isActive ? 'page' : undefined }
					class="nav-item group relative overflow-hidden flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold select-none { isActive ? 'nav-item-active text-white border border-gold-400/60 dark:border-gold-400/50' : 'nav-item-inactive text-gold-600 dark:text-gold-500 hover:text-rose-500 dark:hover:text-rose-400 border border-transparent hover:border-rose-400/30 dark:hover:border-rose-400/25' }"
				>
					<!-- Shimmer Sweep -->
					<span
						aria-hidden="true"
						class="nav-shimmer pointer-events-none absolute inset-0"
					></span>

					<!-- Cute Icon Capsule -->
					<span
						class="nav-icon-box relative z-10 w-7 h-7 rounded-xl flex items-center justify-center shrink-0 { isActive ? 'nav-icon-active bg-white/20 border border-amber-200/60 text-white' : 'nav-icon-inactive bg-elevated/90 dark:bg-white/5 border border-border/80 dark:border-white/10 text-secondary group-hover:text-rose-500 dark:group-hover:text-rose-400' }"
					>
						<IconComponent class="w-3.5 h-3.5" />
					</span>

					<!-- Label -->
					<span
						class="nav-label relative z-10 truncate { isActive ? 'nav-label-active tracking-wide' : 'group-hover:translate-x-0.5' }"
					>
						{ item.label }
					</span>

					<!-- Active Sparkle / Hover Glow Dot -->
					{#if ( isActive )}
						<span
							aria-hidden="true"
							class="relative z-10 ml-auto flex items-center gap-1.5 shrink-0"
						>
							<span class="nav-dot-active w-1.5 h-1.5 rounded-full bg-amber-200"></span>
							<span class="nav-sparkle inline-flex items-center justify-center text-amber-200">
								<Sparkles class="w-3.5 h-3.5" />
							</span>
						</span>
					{:else}
						<span
							aria-hidden="true"
							class="nav-dot-hover relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-rose-400/80 shrink-0"
						></span>
					{/if}
				</a>
			{/each}
		</nav>
	</div>

	<!-- Bottom Section: User Info & Sign Out -->
	<div class="pt-4 border-t border-border/60 space-y-3">
		{#if ( authStore.user )}
			<div class="flex items-center gap-3 px-2 py-1.5 rounded-2xl bg-elevated/40 border border-border/60">
				{#if ( authStore.user.avatarUrl )}
					<img
						src={ authStore.user.avatarUrl }
						alt={ authStore.user.name }
						class="w-8 h-8 rounded-full border border-gold-400/50 object-cover shadow-[0_0_12px_rgba(244,114,182,0.3)]"
					/>
				{:else}
					<div class="w-8 h-8 rounded-full bg-rose-500/20 text-rose-500 font-bold text-xs flex items-center justify-center border border-gold-400/40 shadow-[0_0_12px_rgba(244,114,182,0.25)]">
						{ authStore.user.name.charAt( 0 ).toUpperCase() }
					</div>
				{/if}

				<div class="flex flex-col min-w-0 flex-1">
					<span class="text-xs font-bold text-gold-500 truncate">
						{ authStore.user.name }
					</span>
					<span class="text-[10px] text-muted-text truncate">
						{ authStore.user.email }
					</span>
				</div>
			</div>
		{/if}

		<button
			type="button"
			onclick={ handleSignOut }
			class="glow-interactive glow-pill-hover group w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-gold-600 dark:text-gold-500 hover:text-rose-500 dark:hover:text-rose-400 border border-transparent cursor-pointer select-none"
		>
			<span
				aria-hidden="true"
				class="glow-shimmer"
			></span>
			<span class="glow-icon-box glow-icon-box-inactive relative z-10 w-7 h-7 rounded-xl bg-elevated/90 dark:bg-white/5 border border-border/80 dark:border-white/10 text-secondary group-hover:text-rose-500 dark:group-hover:text-rose-400 flex items-center justify-center shrink-0">
				<LogOut class="w-3.5 h-3.5" />
			</span>
			<span class="relative z-10">Cerrar sesión</span>
			<span
				aria-hidden="true"
				class="glow-dot-hover relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-rose-400/80 shrink-0"
			></span>
		</button>
	</div>
</aside>

<style>
	.nav-item {
		transition : transform 0.32s cubic-bezier( 0.34, 1.56, 0.64, 1 ), box-shadow 0.3s ease, border-color 0.25s ease, color 0.2s ease, background 0.3s ease;
	}

	.nav-item:active {
		transform : scale( 0.98 );
	}

	.nav-item-inactive:hover {
		transform  : translateX( 3px );
		background : linear-gradient( 135deg, rgba( 244, 114, 182, 0.11 ) 0%, rgba( 212, 175, 55, 0.08 ) 100% );
		box-shadow : 0 4px 14px -2px rgba( 244, 114, 182, 0.18 ), inset 0 1px 0 rgba( 255, 255, 255, 0.65 );
	}

	:global( .dark ) .nav-item-inactive:hover {
		background : linear-gradient( 135deg, rgba( 244, 114, 182, 0.15 ) 0%, rgba( 245, 158, 11, 0.1 ) 100% );
		box-shadow : 0 4px 18px -2px rgba( 244, 114, 182, 0.24 ), inset 0 1px 0 rgba( 255, 255, 255, 0.08 );
	}

	.nav-item-active {
		background : linear-gradient( 135deg, #DB2777 0%, #EC4899 48%, #F472B6 100% );
		box-shadow : inset 0 1px 1px rgba( 255, 255, 255, 0.5 ), 0 6px 20px -2px rgba( 236, 72, 153, 0.42 ), 0 0 16px rgba( 212, 175, 55, 0.28 );
		animation  : navGlowBreathe 3.8s ease-in-out infinite;
	}

	:global( .dark ) .nav-item-active {
		box-shadow : inset 0 1px 1px rgba( 255, 255, 255, 0.4 ), 0 6px 24px -2px rgba( 244, 114, 182, 0.5 ), 0 0 20px rgba( 245, 158, 11, 0.3 );
		animation  : navGlowBreatheDark 3.8s ease-in-out infinite;
	}

	.nav-shimmer {
		background : linear-gradient( 110deg, transparent 20%, rgba( 255, 255, 255, 0.36 ) 48%, rgba( 253, 230, 138, 0.26 ) 56%, transparent 80% );
		transform  : translateX( -120% );
		transition : transform 0.72s cubic-bezier( 0.22, 1, 0.36, 1 );
	}

	.nav-item:hover .nav-shimmer {
		transform : translateX( 120% );
	}

	.nav-icon-box {
		transition : transform 0.35s cubic-bezier( 0.34, 1.56, 0.64, 1 ), box-shadow 0.3s ease, background-color 0.25s ease, border-color 0.25s ease, color 0.2s ease;
	}

	.nav-item:hover .nav-icon-box {
		transform : scale( 1.12 ) rotate( -6deg );
	}

	.nav-item-inactive:hover .nav-icon-inactive {
		background-color : rgba( 244, 114, 182, 0.16 );
		border-color     : rgba( 244, 114, 182, 0.45 );
		box-shadow       : 0 0 12px rgba( 244, 114, 182, 0.32 );
	}

	.nav-icon-active {
		box-shadow : 0 0 12px rgba( 255, 255, 255, 0.35 ), inset 0 1px 1px rgba( 255, 255, 255, 0.45 );
	}

	.nav-label {
		transition : transform 0.3s cubic-bezier( 0.34, 1.56, 0.64, 1 ), text-shadow 0.3s ease;
	}

	.nav-label-active {
		text-shadow : 0 1px 8px rgba( 255, 255, 255, 0.35 );
	}

	.nav-dot-active {
		box-shadow : 0 0 8px rgba( 253, 230, 138, 0.95 );
		animation  : navDotPulse 2.4s ease-in-out infinite;
	}

	.nav-sparkle {
		filter    : drop-shadow( 0 0 6px rgba( 253, 230, 138, 0.9 ) );
		animation : navSparkleTwinkle 3.2s ease-in-out infinite;
	}

	.nav-dot-hover {
		opacity    : 0;
		transform  : scale( 0.4 );
		box-shadow : 0 0 8px rgba( 244, 114, 182, 0.7 );
		transition : opacity 0.28s ease, transform 0.35s cubic-bezier( 0.34, 1.56, 0.64, 1 );
	}

	.nav-item-inactive:hover .nav-dot-hover {
		opacity   : 1;
		transform : scale( 1 );
	}

	@keyframes navGlowBreathe {
		0%, 100% {
			box-shadow : inset 0 1px 1px rgba( 255, 255, 255, 0.5 ), 0 6px 20px -2px rgba( 236, 72, 153, 0.42 ), 0 0 16px rgba( 212, 175, 55, 0.26 );
		}
		50% {
			box-shadow : inset 0 1px 1px rgba( 255, 255, 255, 0.58 ), 0 8px 26px -2px rgba( 236, 72, 153, 0.52 ), 0 0 22px rgba( 212, 175, 55, 0.38 );
		}
	}

	@keyframes navGlowBreatheDark {
		0%, 100% {
			box-shadow : inset 0 1px 1px rgba( 255, 255, 255, 0.4 ), 0 6px 24px -2px rgba( 244, 114, 182, 0.48 ), 0 0 18px rgba( 245, 158, 11, 0.28 );
		}
		50% {
			box-shadow : inset 0 1px 1px rgba( 255, 255, 255, 0.48 ), 0 8px 30px -2px rgba( 244, 114, 182, 0.6 ), 0 0 24px rgba( 245, 158, 11, 0.4 );
		}
	}

	@keyframes navDotPulse {
		0%, 100% {
			opacity   : 0.7;
			transform : scale( 0.85 );
		}
		50% {
			opacity   : 1;
			transform : scale( 1.2 );
		}
	}

	@keyframes navSparkleTwinkle {
		0%, 100% {
			opacity   : 0.85;
			transform : scale( 0.92 ) rotate( -6deg );
		}
		50% {
			opacity   : 1;
			transform : scale( 1.12 ) rotate( 8deg );
		}
	}

	@media ( prefers-reduced-motion: reduce ) {
		.nav-item,
		.nav-shimmer,
		.nav-icon-box,
		.nav-label,
		.nav-dot-hover {
			transition : none;
		}

		.nav-item-active,
		:global( .dark ) .nav-item-active,
		.nav-dot-active,
		.nav-sparkle {
			animation : none;
		}

		.nav-item-inactive:hover,
		.nav-item:hover .nav-icon-box,
		.nav-item:active {
			transform : none;
		}
	}
</style>
