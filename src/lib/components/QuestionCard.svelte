<script>
	import { tick } from "svelte";
	import { game } from "$lib/game.svelte.js";
	import { history } from "$lib/history.svelte.js";

	const KEYS = ["A", "B", "C"];
	const STREAK_FROM = 2; // show the streak chip from this many in a row

	/** Chip colour, which changes as the streak grows @param {number} n */
	const tier = (n) => (n >= 20 ? "t20" : n >= 10 ? "t10" : n >= 5 ? "t5" : "t2");

	/** @type {{ compact?: boolean }} */
	let { compact = false } = $props();

	let mode = $derived(game.modeConfig);
	let revealed = $derived(game.phase === "revealed");
	let pct = $derived(game.turn > 0 ? Math.round((game.score / game.turn) * 100) : null);
	let best = $derived(game.mode ? history[game.mode].maxstreak : 0);

	/** @type {HTMLButtonElement | undefined} */
	let nextButton = $state();

	// Move focus to the "next" button once an answer is revealed, so Enter carries on
	$effect(() => {
		if (revealed) tick().then(() => nextButton?.focus());
	});

	/** @param {KeyboardEvent} e */
	function onkeydown(e) {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const key = e.key.toLowerCase();
		if (game.phase === "question" && game.round) {
			const i = ["1", "2", "3"].indexOf(key) >= 0 ? Number(key) - 1 : ["a", "b", "c"].indexOf(key);
			const option = game.round.options[i];
			if (option) game.answer(option.code);
		} else if (game.phase === "revealed" && key === "n") {
			game.next();
		}
	}

	/** @param {import("$lib/data.js").Area} option */
	function optionState(option) {
		if (!revealed || !game.round) return "";
		if (option.code === game.round.answer.code) return "correct";
		if (option.code === game.chosen) return "wrong";
		return "dim";
	}
</script>

<svelte:window {onkeydown} />

<div class="qc" class:compact>
	<div class="sheet-head mono-label">
		<span>{mode?.label}</span>
		<button class="sheet-link" onclick={() => game.quit()}>Menu</button>
	</div>

	<div class="body">
		{#if game.streak >= STREAK_FROM}
			{#key game.streak}
				<span class="streak-chip {tier(game.streak)}">Streak ×{game.streak}</span>
			{/key}
		{:else if revealed && game.lostStreak >= STREAK_FROM}
			<span class="streak-chip lost">Streak ×{game.lostStreak} lost</span>
		{/if}

		<!-- <p class="mono-label fig">Fig. {game.turn + (revealed ? 0 : 1)} — unidentified boundary</p> -->
		<h1 class="question">Which {mode?.noun} is this?</h1>

		{#if game.phase === "loading" || !game.round}
			<div class="options" aria-busy="true">
				<p class="ons-u-vh">Finding somewhere new…</p>
				{#each KEYS as key (key)}
					<div class="skeleton"><span class="key">{key}</span><span class="bar"></span></div>
				{/each}
			</div>
		{:else}
			<p class="mono-label legend">Legend — choose one</p>
			<ol class="options">
				{#each game.round.options as option, i (option.code)}
					{@const state = optionState(option)}
					<li>
						<button
							class="sheet-btn option {state}"
							disabled={revealed}
							onclick={() => game.answer(option.code)}
						>
							<span class="key" aria-hidden="true">{KEYS[i]}</span>
							<span class="option-text">
								<span class="name">{option.name}</span>
								{#if mode?.showParent && option.parent}
									<span class="parent">{option.parent}</span>
								{/if}
							</span>
							{#if state === "correct"}
								<span class="ons-u-vh">(correct answer)</span>
							{:else if state === "wrong"}
								<span class="ons-u-vh">(your answer)</span>
							{/if}
						</button>
					</li>
				{/each}
			</ol>
		{/if}

		<div aria-live="polite">
			{#if revealed && game.result}
				<div class="result" class:correct={game.result.correct}>
					<p class="result-title">
						<span aria-hidden="true">{game.result.correct ? "✓" : "✕"}</span>
						{game.result.title}
					</p>
					<p class="result-detail">
						{game.result.detail}
						{#if game.result.note}<small>{game.result.note}</small>{/if}
					</p>
				</div>
			{/if}
		</div>

		{#if revealed}
			<div class="actions">
				<button
					class="sheet-btn sheet-btn--primary"
					bind:this={nextButton}
					onclick={() => game.next()}
				>
					{game.labels.next} →
				</button>
				<button class="sheet-link" onclick={() => game.quit()}>{game.labels.quit}</button>
			</div>
		{/if}
	</div>

	<div class="sheet-stats">
		<div>
			<span class="mono-label">Score</span>
			<strong>{game.score}/{game.turn}</strong>
			{#if pct !== null}<span class="sub">{pct}%</span>{/if}
		</div>
		<div>
			<span class="mono-label">Streak</span>
			<strong>{game.streak}</strong>
		</div>
		<div>
			<span class="mono-label">Best</span>
			<strong>{best}</strong>
		</div>
	</div>
</div>

<style>
	.sheet-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 10px 18px;
		border-bottom: var(--rule);
		color: var(--ink);
	}
	.sheet-head .sheet-link {
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
	}
	.body {
		position: relative;
		padding: 14px 20px 12px;
	}
	.streak-chip {
		position: absolute;
		top: -11px;
		right: 14px;
		padding: 1px 8px;
		border: 1.5px solid currentColor;
		background: var(--paper);
		font-family: var(--mono);
		font-size: 0.8125rem;
		font-weight: 700;
		transform: rotate(3deg);
		animation: pop 0.35s ease-out;
	}
	.streak-chip.t2 {
		color: #206095;
	}
	.streak-chip.t5 {
		color: #0f8243;
	}
	.streak-chip.t10 {
		color: #c5221f;
	}
	.streak-chip.t20 {
		color: #5a4fa0;
	}
	.streak-chip.lost {
		color: #707071;
		text-decoration: line-through;
		animation: none;
	}
	.fig {
		margin: 0 0 4px;
		text-transform: none;
		letter-spacing: 0.02em;
		font-size: 0.75rem;
	}
	.question {
		margin: 10px 0 10px;
		font-size: clamp(1.4rem, 4vw, 1.85rem);
		line-height: 1.1;
		letter-spacing: -0.01em;
	}
	.legend {
		margin: 0 0 8px;
	}
	.options {
		display: grid;
		gap: 6px;
		margin: 0 0 10px;
		padding: 0;
		list-style: none;
	}
	.options li {
		margin: 0;
	}
	.option-text {
		display: flex;
		flex: 1;
		flex-direction: column;
	}
	.name {
		font-size: 1.0625rem;
	}
	.parent {
		font-family: var(--mono);
		font-weight: 400;
		font-size: 0.75rem;
		color: var(--ink-muted);
	}
	.option.correct {
		border-color: var(--game-correct);
		background: var(--game-correct-tint);
		color: var(--game-correct-dark);
	}
	.option.correct .key {
		border-color: var(--game-correct);
		background: var(--game-correct);
		color: #fff;
	}
	.option.wrong {
		border-color: var(--game-wrong);
		background: var(--game-wrong-tint);
		color: var(--game-wrong-dark);
	}
	.option.wrong .name {
		text-decoration: line-through;
	}
	.option.wrong .key {
		border-color: var(--game-wrong);
		background: var(--game-wrong);
		color: #fff;
	}
	.option.dim {
		border-color: #bcbcbd;
		color: #707071;
	}
	.option.dim .key {
		border-color: #bcbcbd;
	}
	.option.correct .parent,
	.option.wrong .parent,
	.option.dim .parent {
		color: inherit;
	}
	.skeleton {
		display: flex;
		align-items: center;
		gap: 14px;
		height: 52px;
		padding: 0 14px;
		box-sizing: border-box;
		border: 1.5px dashed #bcbcbd;
		color: #bcbcbd;
	}
	.skeleton .key {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: 1.5px dashed #bcbcbd;
		font-family: var(--mono);
		font-size: 0.8125rem;
	}
	.skeleton .bar {
		flex: 1;
		max-width: 60%;
		height: 12px;
		background: linear-gradient(90deg, #ebe6d9 25%, #f6f2e8 50%, #ebe6d9 75%) 0 0 / 200% 100%;
		animation: shimmer 1.2s infinite linear;
	}
	.result {
		margin-bottom: 10px;
		padding: 6px 12px;
		border: 1.5px dashed var(--game-wrong);
		color: var(--game-wrong-dark);
	}
	.result.correct {
		border-color: var(--game-correct);
		color: var(--game-correct-dark);
	}
	.result-title {
		margin: 0;
		font-size: 1.125rem;
		font-weight: 700;
	}
	.result-detail {
		margin: 0;
		font-family: var(--mono);
		font-size: 0.8125rem;
		color: var(--ink);
	}
	.result-detail small {
		display: block;
		color: var(--ink-muted);
	}
	.actions {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
	}
	.sub {
		font-size: 0.75rem;
		color: var(--ink-muted);
	}
	/* Phones: a shorter sheet, so more of the map shows above it */
	.compact .sheet-head {
		padding: 8px 14px;
	}
	.compact .body {
		padding: 10px 14px 8px;
	}
	.compact .fig,
	.compact .legend {
		display: none;
	}
	.compact .question {
		margin-bottom: 8px;
		font-size: 1.25rem;
	}
	.compact .option,
	.compact .skeleton {
		min-height: 44px;
		height: auto;
	}
	.compact .skeleton {
		height: 44px;
	}
	.compact .result {
		margin-bottom: 8px;
		padding: 4px 10px;
	}
	.compact .result-title {
		font-size: 1rem;
	}
	/* The map label and the green option already say which it was: keep this for screen readers */
	.compact .result-detail {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.compact .option.dim {
		min-height: 36px;
		padding-block: 2px;
	}
	.compact .option.dim .parent {
		display: none;
	}
	.compact .sheet-stats > div {
		flex-direction: row;
		align-items: baseline;
		gap: 6px;
		padding: 6px 14px;
	}
	.compact .sheet-stats strong {
		font-size: 1rem;
	}
	.compact .sub {
		display: none;
	}
	@keyframes pop {
		0% {
			transform: rotate(3deg) scale(1);
		}
		40% {
			transform: rotate(3deg) scale(1.25);
		}
		100% {
			transform: rotate(3deg) scale(1);
		}
	}
	@keyframes shimmer {
		to {
			background-position: -200% 0;
		}
	}
</style>
