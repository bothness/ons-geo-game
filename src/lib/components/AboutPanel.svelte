<script>
	/** @type {{ onBack: () => void }} */
	let { onBack } = $props();
</script>

<div class="sheet-head mono-label">
	<span>Notes</span>
	<button class="sheet-link" onclick={onBack}>Menu</button>
</div>

<div class="body">
	<h1 class="heading">About the game</h1>
	<p>
		The game shows you the boundary of a randomly chosen place. Pick its name from three options.
		Use the keys <kbd>A</kbd>, <kbd>B</kbd> and <kbd>C</kbd> (or <kbd>1</kbd>, <kbd>2</kbd> and
		<kbd>3</kbd>) to answer, and <kbd>N</kbd> for the next place. Get 3 in a row to earn a stamp.
	</p>
	<p>
		Area names and codes come from <a
			href="https://github.com/ONSdigital/geo-scripts/tree/main/output/lists"
			target="_blank"
			rel="noreferrer">ONS geography lists</a
		>, and boundaries from the ONS boundary files used by other ONS products. Wards and built-up
		areas cover England and Wales only. The aerial imagery is
		<a
			href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9"
			target="_blank"
			rel="noreferrer">Esri World Imagery</a
		>.
	</p>
	<p>
		The game was made by <a href="https://github.com/bothness" target="_blank" rel="noreferrer"
			>Ahmad Barclay</a
		>
		using <a href="https://svelte.dev/" target="_blank" rel="noreferrer">Svelte</a> and
		<a href="https://maplibre.org/" target="_blank" rel="noreferrer">MapLibre GL JS</a>. Your scores
		are only saved in this browser.
	</p>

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
	p {
		font-size: 0.9375rem;
	}
	a {
		color: var(--ink);
	}
	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 1.4em;
		border: 1.5px solid var(--ink);
		background: #fff;
		font-family: var(--mono);
		font-size: 0.8125rem;
		font-weight: 700;
	}
</style>
