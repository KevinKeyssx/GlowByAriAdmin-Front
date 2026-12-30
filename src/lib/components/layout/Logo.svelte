<script lang="ts">
	interface Props {
		size?          : 'sm' | 'md' | 'lg';
		fullWidth?     : boolean;
		wordmarkClass? : string;
		class?         : string;
	}

	let {
		size          = 'md',
		fullWidth     = true,
		wordmarkClass = '',
		class         : className = '',
	}: Props = $props();

	const textSizes: Record<'sm' | 'md' | 'lg', string> = {
		sm : 'text-lg',
		md : 'text-2xl',
		lg : 'text-3xl',
	};

	const logoSizes: Record<'sm' | 'md' | 'lg', string> = {
		sm : 'w-8 h-8',
		md : 'w-12 h-12',
		lg : 'w-16 h-16 sm:w-20 sm:h-20',
	};

	const wordmarkSizes: Record<'sm' | 'md' | 'lg', string> = {
		sm : 'w-28',
		md : 'w-36',
		lg : 'w-56 sm:w-72',
	};

	const resolvedWordmarkClass = $derived<string>(
		wordmarkClass.trim().length > 0
			? wordmarkClass
			: ( fullWidth ? 'w-full' : wordmarkSizes[ size ] )
	);
</script>

<a
	href="/"
	class="inline-flex items-center gap-2.5 group select-none transition-transform duration-200 hover:scale-102 { className }"
>
	<img
		src="/logo.avif"
		alt="GlowByAri"
		class="{ logoSizes[ size ] } object-contain shrink-0 drop-shadow-sm transition-transform duration-200 group-hover:scale-105"
	/>

	<div class="flex flex-col items-center gap-1.5 leading-snug">
        <img
            src="/glowbyari.avif"
            alt="GlowByAri"
            class="{ resolvedWordmarkClass } h-auto object-contain block"
        />
		<!-- <div class="flex items-center gap-1.5">
			<span class="font-display font-normal leading-snug text-primary { textSizes[ size ] } -space-x-1">
                <span>Glow</span>
                <span class="text-amber-500 italic font-normal">By</span>
                <span class="text-rose-500 italic font-normal">Ari</span>
			</span>
		</div> -->

		{#if ( size !== 'sm' )}
			<span class="font-sans leading-normal tracking-[0.2em] uppercase font-semibold text-gold-500 text-center { size === 'lg' ? 'text-[11px] mt-1' : 'text-[9px] mt-0.5' }">
				Panel de Control
			</span>
		{/if}
	</div>
</a>
