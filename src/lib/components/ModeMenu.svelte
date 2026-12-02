<script>
	import { modes } from "$lib/geographies.js";
	import { history } from "$lib/history.svelte.js";

	/** @type {{ onStart: (key: string) => void, onScores: () => void, onAbout: () => void }} */
	let { onStart, onScores, onAbout } = $props();

	const KEYS = ["1", "2", "3", "4"];
</script>

<div class="body">
	<h1 class="title">Guess the geography</h1>

	<p class="mono-label legend">Choose a game mode</p>
	<ul class="modes">
		{#each modes as mode, i (mode.key)}
			<li>
				<button class="sheet-btn mode" onclick={() => onStart(mode.key)}>
					<span class="key" aria-hidden="true">{KEYS[i]}</span>
					<span class="mode-text">
						<span class="mode-label">{mode.label}</span>
						<span class="mode-blurb">
							{mode.blurb}{#if mode.coverage}&ensp;·&ensp;{mode.coverage}{/if}
						</span>
					</span>
					<span class="difficulty" aria-label="Difficulty {mode.difficulty} out of 4">
						{#each [1, 2, 3, 4] as n (n)}
							<span class="pip" class:on={n <= mode.difficulty}></span>
						{/each}
					</span>
				</button>
				{#if history[mode.key].maxstreak > 0}
					<span class="best">Best ×{history[mode.key].maxstreak}</span>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<div class="foot">
	<button class="sheet-link" onclick={onScores}>Show my scores</button>
	<button class="sheet-link" onclick={onAbout}>About the game</button>
</div>

<style>
	.body {
		padding: 18px 20px 16px;
	}
	.title {
		margin: 0 0 6px;
		font-size: clamp(1.75rem, 5vw, 2.25rem);
		line-height: 1.05;
		letter-spacing: -0.02em;
	}
	.intro {
		margin: 0 0 16px;
	}
	.legend {
		margin: 0 0 8px;
	}
	.modes {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.modes li {
		position: relative;
		margin: 0;
	}
	.mode-text {
		display: flex;
		flex: 1;
		flex-direction: column;
	}
	.mode {
		min-height: 0;
		padding-block: 7px;
	}
	.mode-label {
		font-size: 1.0625rem;
		line-height: 1.3;
	}
	.mode-blurb {
		line-height: 1.35;
		font-family: var(--mono);
		font-weight: 400;
		font-size: 0.75rem;
		color: var(--ink-muted);
	}
	.difficulty {
		display: flex;
		gap: 3px;
	}
	.pip {
		width: 8px;
		height: 8px;
		border: 1.5px solid var(--ink);
	}
	.pip.on {
		background: var(--ink);
	}
	.best {
		position: absolute;
		top: -8px;
		right: 64px;
		padding: 0 6px;
		background: var(--paper);
		border: 1.5px solid #c5221f;
		color: #c5221f;
		font-family: var(--mono);
		font-size: 0.6875rem;
		font-weight: 700;
		transform: rotate(3deg);
		pointer-events: none;
	}
	.foot {
		display: flex;
		justify-content: space-between;
		padding: 10px 18px;
		border-top: var(--rule);
		font-family: var(--mono);
		font-size: 0.8125rem;
	}
</style>
