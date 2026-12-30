<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Minus, Plus } from '@lucide/svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'type' | 'value' | 'size'> {
		value?         : number | string | null;
		min?           : number;
		max?           : number;
		step?          : number;
		label?         : string;
		labelClass?    : string;
		size?          : 'md' | 'sm';
		error?         : string;
		disabled?      : boolean;
		onValueChange? : ( nextValue: string ) => void;
	}

	let {
		value         = $bindable<number | string | null>( '' ),
		min,
		max,
		step          = 1,
		label,
		labelClass    = '',
		size          = 'md',
		error,
		disabled      = false,
		id,
		class         : className = '',
		onValueChange,
		onkeydown,
		...rest
	}: Props = $props();

	let holdTimer  : ReturnType<typeof setTimeout> | null = null;
	let holdTicks  : number = 0;

	const stopHold = (): void => {
		if ( holdTimer !== null ) {
			clearTimeout( holdTimer );
			holdTimer = null;
		}
		holdTicks = 0;
	};

	onDestroy( (): void => {
		stopHold();
	});

	const clampValue = ( num: number ): number => {
		let result: number = num;
		if ( min !== undefined && result < min ) {
			result = min;
		}
		if ( max !== undefined && result > max ) {
			result = max;
		}
		return result;
	};

	const parseCurrentNumeric = (): number | null => {
		if ( value === null || value === undefined ) {
			return null;
		}
		if ( typeof value === 'number' ) {
			return Number.isNaN( value ) ? null : value;
		}
		const trimmed: string = String( value ).trim();
		if ( trimmed.length === 0 ) {
			return null;
		}
		const parsed: number = Number( trimmed );
		return Number.isNaN( parsed ) ? null : parsed;
	};

	const emitNextValue = ( nextNum: number ): void => {
		const clamped: number = clampValue( nextNum );
		if ( typeof value === 'number' ) {
			value = clamped;
		} else {
			value = String( clamped );
		}
		onValueChange?.( String( clamped ) );
	};

	const applyStep = ( direction: -1 | 1 ): void => {
		if ( disabled ) {
			return;
		}

		const safeStep: number   = step > 0 ? step : 1;
		const current: number | null = parseCurrentNumeric();

		if ( current === null ) {
			if ( direction > 0 ) {
				const initial: number = min !== undefined && min > safeStep ? min : safeStep;
				emitNextValue( initial );
			} else {
				emitNextValue( min ?? 0 );
			}
			return;
		}

		const nextRaw: number = Number( ( current + direction * safeStep ).toFixed( 6 ) );
		emitNextValue( nextRaw );
	};

	const getNextHoldDelay = ( ticks: number ): number => {
		if ( ticks <= 4 ) return 140;
		if ( ticks <= 10 ) return 85;
		if ( ticks <= 20 ) return 45;
		return 20;
	};

	const scheduleRepeat = ( direction: -1 | 1 ): void => {
		const delay: number = holdTicks === 0 ? 320 : getNextHoldDelay( holdTicks );

		holdTimer = setTimeout( (): void => {
			if ( disabled ) {
				stopHold();
				return;
			}
			holdTicks += 1;
			applyStep( direction );
			scheduleRepeat( direction );
		}, delay );
	};

	const handlePointerDown = ( e: PointerEvent, direction: -1 | 1 ): void => {
		if ( disabled || e.button !== 0 ) {
			return;
		}
		e.preventDefault();
		stopHold();
		applyStep( direction );
		scheduleRepeat( direction );
	};

	const handleInput = ( e: Event ): void => {
		const raw: string = ( e.target as HTMLInputElement ).value;
		if ( typeof value === 'number' ) {
			const parsed: number = Number( raw );
			value = raw.trim() === '' || Number.isNaN( parsed ) ? ( min ?? 0 ) : parsed;
		} else {
			value = raw;
		}
		onValueChange?.( raw );
	};

	const handleKeyDown = ( e: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement } ): void => {
		if ( e.key === 'ArrowUp' ) {
			e.preventDefault();
			applyStep( 1 );
		} else if ( e.key === 'ArrowDown' ) {
			e.preventDefault();
			applyStep( -1 );
		}

		onkeydown?.( e );
	};

	const numericCurrent = $derived<number | null>( parseCurrentNumeric() );
	const isAtMin        = $derived<boolean>(
		min !== undefined && numericCurrent !== null && numericCurrent <= min
	);
	const isAtMax        = $derived<boolean>(
		max !== undefined && numericCurrent !== null && numericCurrent >= max
	);

	const containerSizeClasses = $derived<string>(
		size === 'sm' ? 'h-9 rounded-xl' : 'h-10.5 rounded-2xl'
	);

	const buttonSizeClasses = $derived<string>(
		size === 'sm' ? 'w-7' : 'w-10'
	);

	const inputTextClasses = $derived<string>(
		size === 'sm' ? 'text-xs px-1' : 'text-sm leading-5 px-2'
	);
</script>

<div class="relative w-full flex flex-col gap-1.5 { className }">
	{#if ( label )}
		<label
			for={ id }
			class="block text-xs font-semibold text-secondary leading-4 { labelClass }"
		>
			{ label }
		</label>
	{/if}

	<div
		class="glow-field group flex items-stretch w-full overflow-hidden bg-elevated border border-border { containerSizeClasses } { disabled ? 'opacity-50 cursor-not-allowed' : '' } { error ? 'glow-field-error' : '' }"
	>
		<button
			type="button"
			tabindex={ -1 }
			disabled={ disabled || isAtMin }
			onpointerdown={ ( e: PointerEvent ) => handlePointerDown( e, -1 ) }
			onpointerup={ stopHold }
			onpointerleave={ stopHold }
			onpointercancel={ stopHold }
			onblur={ stopHold }
			aria-label="Disminuir valor"
			class="flex items-center justify-center shrink-0 border-r border-rose-400/30 group-hover:border-gold-500/40 group-focus-within:border-gold-500/45 text-rose-500/80 dark:text-rose-400/80 hover:text-gold-600 dark:hover:text-gold-400 hover:bg-gold-500/12 active:bg-gold-500/20 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed select-none { buttonSizeClasses }"
		>
			<Minus class="w-3.5 h-3.5" />
		</button>

		<input
			{ id }
			type="number"
			step="1"
			{ min }
			{ max }
			{ disabled }
			value={ value ?? '' }
			oninput={ handleInput }
			onkeydown={ handleKeyDown }
			class="input-number-no-spin w-full min-w-0 bg-transparent text-primary text-center font-medium focus:outline-none placeholder:text-muted-text disabled:cursor-not-allowed { inputTextClasses }"
			{ ...rest }
		/>

		<button
			type="button"
			tabindex={ -1 }
			disabled={ disabled || isAtMax }
			onpointerdown={ ( e: PointerEvent ) => handlePointerDown( e, 1 ) }
			onpointerup={ stopHold }
			onpointerleave={ stopHold }
			onpointercancel={ stopHold }
			onblur={ stopHold }
			aria-label="Aumentar valor"
			class="flex items-center justify-center shrink-0 border-l border-rose-400/30 group-hover:border-gold-500/40 group-focus-within:border-gold-500/45 text-rose-500/80 dark:text-rose-400/80 hover:text-gold-600 dark:hover:text-gold-400 hover:bg-gold-500/12 active:bg-gold-500/20 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed select-none { buttonSizeClasses }"
		>
			<Plus class="w-3.5 h-3.5" />
		</button>
	</div>

	{#if ( error )}
		<span class="text-xs text-rose-500 pl-3 font-medium">
			{ error }
		</span>
	{/if}
</div>

<style>
	.input-number-no-spin {
		-moz-appearance : textfield;
		appearance      : textfield;
	}

	.input-number-no-spin::-webkit-inner-spin-button,
	.input-number-no-spin::-webkit-outer-spin-button {
		-webkit-appearance : none;
		appearance         : none;
		margin             : 0;
		display            : none;
	}
</style>
