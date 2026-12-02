<script>
	import { onMount } from "svelte";
	import GameMap from "$lib/components/GameMap.svelte";
	import ModeMenu from "$lib/components/ModeMenu.svelte";
	import QuestionCard from "$lib/components/QuestionCard.svelte";
	import ScoresPanel from "$lib/components/ScoresPanel.svelte";
	import AboutPanel from "$lib/components/AboutPanel.svelte";
	import { game } from "$lib/game.svelte.js";
	import { initHistory } from "$lib/history.svelte.js";

	/** Which menu panel is open */
	let view = $state(/** @type {"menu" | "scores" | "about"} */ ("menu"));

	let innerWidth = $state(1024);
	let cardWidth = $state(0);
	let cardHeight = $state(0);
	const MARGIN = 32;

	let mobile = $derived(innerWidth < 640);

	// Keep the area clear of the game card: to its right on wider screens, above it on mobile
	let padding = $derived(
		mobile
			? { top: 48, right: 24, bottom: cardHeight + 24, left: 24 }
			: { top: 60, right: 60, bottom: 60, left: cardWidth + MARGIN + 56 }
	);

	/** @type {"question" | "correct" | "wrong" | null} */
	let status = $derived(
		game.phase === "question"
			? "question"
			: game.phase === "revealed"
				? game.result?.correct
					? "correct"
					: "wrong"
				: null
	);

	let label = $derived(game.round ? game.displayName(game.round.answer) : null);

	onMount(initHistory);

	/** @param {string} key */
	function start(key) {
		view = "menu";
		game.start(key);
	}
</script>

<a class="skip" href="#game">Skip to the game</a>

<GameMap area={game.phase === "menu" ? null : game.round?.answer} {status} {label} {padding} />

<svelte:window bind:innerWidth />

<main id="game" class="card" bind:clientWidth={cardWidth} bind:clientHeight={cardHeight}>
	{#if game.phase === "menu"}
		{#if view === "scores"}
			<ScoresPanel onBack={() => (view = "menu")} />
		{:else if view === "about"}
			<AboutPanel onBack={() => (view = "menu")} />
		{:else}
			<ModeMenu
				onStart={start}
				onScores={() => (view = "scores")}
				onAbout={() => (view = "about")}
			/>
		{/if}
	{:else if game.phase === "error"}
		<div class="error">
			<p class="mono-label">Survey abandoned</p>
			<h1 class="error-title">Oops, the map's gone walkabout</h1>
			<p>{game.error}</p>
			<div class="error-actions">
				<button class="sheet-btn sheet-btn--primary" onclick={() => game.start(game.mode)}>
					Try again
				</button>
				<button class="sheet-link" onclick={() => game.quit()}>Back to menu</button>
			</div>
		</div>
	{:else}
		<QuestionCard compact={mobile} />
	{/if}
</main>

<style>
	.skip {
		position: absolute;
		top: -100px;
		left: 16px;
		z-index: 10;
		padding: 8px 12px;
		background: var(--ons-color-focus, #fbc900);
		color: var(--ons-color-black, #222);
		font-weight: 700;
	}
	.skip:focus {
		top: 16px;
	}
	.card {
		position: fixed;
		top: 32px;
		left: 32px;
		z-index: 2;
		box-sizing: border-box;
		width: min(420px, calc(100vw - 64px));
		max-height: calc(100dvh - 64px);
		overflow-y: auto;
		border: var(--rule);
		background: var(--paper);
		/* A double rule round the sheet */
		box-shadow:
			0 0 0 5px var(--paper),
			0 0 0 6.5px var(--ink),
			0 24px 60px rgb(0 0 0 / 40%);
	}
	.error {
		padding: 18px 20px;
	}
	.error .mono-label {
		margin: 0;
	}
	.error-title {
		margin: 4px 0 8px;
		font-size: 1.5rem;
	}
	.error-actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
	}
	@media (max-width: 639px) {
		.card {
			top: auto;
			right: 0;
			bottom: 0;
			left: 0;
			width: 100%;
			max-height: 68dvh;
			padding-bottom: env(safe-area-inset-bottom);
			border-width: 1.5px 0 0;
			box-shadow:
				0 -5px 0 var(--paper),
				0 -6.5px 0 var(--ink),
				0 -12px 40px rgb(0 0 0 / 35%);
		}
	}
</style>
