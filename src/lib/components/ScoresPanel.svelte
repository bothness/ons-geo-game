<script>
	import { modes } from "$lib/geographies.js";
	import { history } from "$lib/history.svelte.js";

	/** @type {{ onBack: () => void }} */
	let { onBack } = $props();

	/** @param {{ score: number, turns: number }} r */
	const pct = (r) => (r.turns > 0 ? `${Math.round((r.score / r.turns) * 100)}%` : "–");
</script>

<div class="sheet-head mono-label">
	<span>Survey record</span>
	<button class="sheet-link" onclick={onBack}>Menu</button>
</div>

<div class="body">
	<h1 class="heading">Your all-time record</h1>

	<table class="scores">
		<thead>
			<tr>
				<th scope="col" class="mono-label">Sheet</th>
				<th scope="col" class="mono-label">Score</th>
				<th scope="col" class="mono-label">Best</th>
			</tr>
		</thead>
		<tbody>
			{#each modes as mode (mode.key)}
				{@const r = history[mode.key]}
				<tr>
					<th scope="row">{mode.label}</th>
					<td>
						{r.score}/{r.turns}
						<span class="pct">{pct(r)}</span>
					</td>
					<td>×{r.maxstreak}</td>
				</tr>
			{/each}
		</tbody>
	</table>

	<button class="sheet-btn sheet-btn--primary" onclick={onBack}>← Back to menu</button>
</div>

<style>
	.sheet-head {
		display: flex;
		justify-content: space-between;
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
		padding: 18px 20px 18px;
	}
	.heading {
		margin: 0 0 12px;
		font-size: 1.75rem;
	}
	.scores {
		width: 100%;
		margin-bottom: 16px;
		border: var(--rule);
		border-collapse: collapse;
		background: #fff;
	}
	th,
	td {
		padding: 8px 10px;
		border-bottom: 1px solid #d8d2c4;
		text-align: left;
		vertical-align: top;
	}
	td {
		font-family: var(--mono);
		font-weight: 700;
	}
	thead th {
		border-bottom: var(--rule);
	}
	.pct {
		display: block;
		color: var(--ink-muted);
		font-weight: 400;
		font-size: 0.75rem;
	}
</style>
