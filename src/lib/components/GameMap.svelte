<script>
	import { onMount } from "svelte";
	import maplibregl from "maplibre-gl";
	import { ukBounds } from "$lib/geographies.js";
	import baseStyle from "$lib/mapstyle.json";

	/**
	 * @type {{
	 *   area?: import("$lib/data.js").Area | null,
	 *   status?: "question" | "correct" | "wrong" | null,
	 *   label?: string | null,
	 *   padding?: { top: number, right: number, bottom: number, left: number }
	 * }}
	 */
	let {
		area = null,
		status = null,
		label = null,
		padding = { top: 20, right: 20, bottom: 20, left: 20 }
	} = $props();

	// Outline colours: white for a question, then green or red once answered
	const colors = { question: "#ffffff", correct: "#3ed180", wrong: "#ff5a5f" };

	/** @type {GeoJSON.FeatureCollection} */
	const empty = { type: "FeatureCollection", features: [] };

	/** @type {HTMLDivElement} */
	let container;
	/** @type {maplibregl.Map | null} */
	let map = $state.raw(null);
	let loaded = $state(false);
	/** @type {maplibregl.Marker | null} */
	let marker = null;

	const reducedMotion = () =>
		typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	/** @param {number[]} b [w, s, e, n] */
	const toLngLat = (b) => /** @type {maplibregl.LngLatBoundsLike} */ ([b[0], b[1], b[2], b[3]]);

	/** Grow a bounding box by a factor around its centre, to zoom out and show the area in context */
	function expand(b, factor) {
		const [w, s, e, n] = b;
		const cx = (w + e) / 2,
			cy = (s + n) / 2;
		const dx = Math.max((e - w) / 2, 0.02) * factor,
			dy = Math.max((n - s) / 2, 0.012) * factor;
		return [cx - dx, cy - dy, cx + dx, cy + dy];
	}

	/**
	 * The map style (bundled, so it needs no extra request). Esri's imagery has no high-resolution
	 * (@2x) tiles, so on high-density screens the tiles are drawn at half size (128px), which loads
	 * tiles one zoom level more detailed. Standard screens keep 256px tiles, which load a quarter as
	 * many tiles.
	 * @returns {maplibregl.StyleSpecification}
	 */
	function mapStyle() {
		const style = structuredClone(/** @type {maplibregl.StyleSpecification} */ (baseStyle));
		const source = /** @type {maplibregl.RasterSourceSpecification} */ (style.sources.esri);
		if (window.devicePixelRatio > 1) source.tileSize = 128;
		return style;
	}

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			style: mapStyle(),
			bounds: toLngLat(ukBounds),
			fitBoundsOptions: { padding: 20 },
			interactive: false,
			maxZoom: 13.9, // the imagery layer stops at zoom 14
			attributionControl: false
		});
		// Top right, so the game card doesn't cover it on mobile
		m.addControl(new maplibregl.AttributionControl({ compact: true }), "top-right");
		m.addControl(new maplibregl.ScaleControl({ maxWidth: 140, unit: "metric" }), "bottom-right");
		m.on("load", () => {
			m.addSource("area", { type: "geojson", data: empty });
			m.addLayer({
				id: "area-line",
				type: "line",
				source: "area",
				layout: { "line-join": "round" },
				paint: { "line-color": "#fff", "line-width": 2 }
			});
			loaded = true;
		});
		// Keep the area fitted when the window (and so the map) changes size
		m.on("resize", () => {
			if (loaded) fitView(false);
		});
		map = m;
		return () => {
			marker?.remove();
			m.remove();
		};
	});

	/**
	 * Shrink the padding if it would leave less than a tenth of the map to fit the area in
	 * (eg. while the window is resized), which MapLibre can't do
	 * @param {maplibregl.Map} m
	 * @param {{ top: number, right: number, bottom: number, left: number }} p
	 */
	function fitPadding(m, p) {
		const { clientWidth: w, clientHeight: h } = m.getContainer();
		const sx = Math.min(1, (w * 0.9) / Math.max(p.left + p.right, 1));
		const sy = Math.min(1, (h * 0.9) / Math.max(p.top + p.bottom, 1));
		return { top: p.top * sy, bottom: p.bottom * sy, left: p.left * sx, right: p.right * sx };
	}

	const isRevealed = (s) => s === "correct" || s === "wrong";

	/** @param {number} value @param {string} pos @param {string} neg */
	function dms(value, pos, neg) {
		const abs = Math.abs(value);
		const deg = Math.floor(abs);
		const min = Math.round((abs - deg) * 60);
		return `${deg}°${String(min).padStart(2, "0")}′${value >= 0 ? pos : neg}`;
	}

	// Map-sheet coordinates of the area, only shown once revealed (they'd be a clue before)
	let coords = $derived.by(() => {
		if (!area || !isRevealed(status)) return null;
		const [w, s, e, n] = area.bounds;
		return [dms((s + n) / 2, "N", "S"), dms((w + e) / 2, "E", "W")];
	});

	// Draw the area's outline
	$effect(() => {
		if (!map || !loaded) return;
		const source = /** @type {maplibregl.GeoJSONSource} */ (map.getSource("area"));
		source.setData(area ? area.feature : empty);
	});

	/**
	 * Fit the map to the current view. A question shows its area (never animated: flying there would
	 * hint at where it is). Once the answer is revealed, zoom out to show the area in context. With no
	 * area, show the UK.
	 * @param {boolean} animate whether to animate (only when the view changes, not on resize)
	 */
	function fitView(animate) {
		if (!map) return;
		const pad = fitPadding(map, $state.snapshot(padding));
		const revealed = isRevealed(status);
		const duration = animate && !reducedMotion() ? (revealed ? 1200 : 1500) : 0;
		if (!area) map.fitBounds(toLngLat(ukBounds), { padding: pad, duration });
		else if (revealed) map.fitBounds(toLngLat(expand(area.bounds, 3)), { padding: pad, duration });
		else map.fitBounds(toLngLat(area.bounds), { padding: pad, duration: 0 });
	}

	/** @type {{ area: object | null, status: string | null }} */
	let lastView = { area: null, status: null };

	// Move the map when the area or answer state changes (animated), or the padding changes, eg. when
	// the game card is resized (instant)
	$effect(() => {
		if (!map || !loaded) return;
		$state.snapshot(padding); // re-run when the padding changes
		const changed = area !== lastView.area || status !== lastView.status;
		lastView = { area, status };
		fitView(changed);
	});

	// Colour the outline and label the area once the answer is revealed
	$effect(() => {
		if (!map || !loaded) return;
		const revealed = isRevealed(status);
		map.setPaintProperty("area-line", "line-color", colors[status ?? "question"]);
		map.setPaintProperty("area-line", "line-width", revealed ? 3 : 2);
		marker?.remove();
		marker = null;
		if (revealed && area && label) {
			const el = document.createElement("div");
			el.className = `map-label map-label--${status}`;
			el.textContent = label;
			const [w, , e, n] = area.bounds;
			marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
				.setLngLat([(w + e) / 2, n])
				.addTo(map);
		}
	});
</script>

<div class="map" bind:this={container} aria-hidden="true"></div>

<!-- Map-sheet furniture: a neat line, coordinates and a north arrow -->
<div class="frame" aria-hidden="true">
	{#if coords}
		<div class="coords">
			<span>{coords[0]}</span>
			<span>{coords[1]}</span>
		</div>
	{/if}
	<svg class="north" viewBox="0 0 40 58">
		<path
			d="M20 4 L32 44 L20 36 L8 44 Z"
			fill="#fff"
			stroke="#fff"
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<path d="M20 4 L20 36 L8 44 Z" fill="#222" />
		<text x="20" y="57" text-anchor="middle">N</text>
	</svg>
</div>

<style>
	.map {
		position: fixed;
		inset: 0;
		background: #2f3d27;
	}
	.frame {
		position: fixed;
		inset: 12px;
		z-index: 1;
		border: 1px solid rgb(255 255 255 / 55%);
		pointer-events: none;
	}
	.coords {
		position: absolute;
		top: 10px;
		left: 50%;
		display: flex;
		gap: 40px;
		padding: 3px 10px;
		transform: translateX(-50%);
		background: rgb(0 0 0 / 35%);
		color: #fff;
		font-family: var(--mono);
		font-size: 0.75rem;
		letter-spacing: 0.08em;
	}
	.north {
		position: absolute;
		right: 172px;
		bottom: 18px;
		width: 26px;
		height: 38px;
		filter: drop-shadow(0 1px 2px rgb(0 0 0 / 50%));
	}
	.north text {
		fill: #fff;
		font-family: var(--mono);
		font-size: 12px;
		font-weight: 700;
	}
	/* MapLibre's scale bar, restyled as a map-sheet scale */
	:global(.maplibregl-ctrl-bottom-right) {
		margin: 0 22px 22px 0;
	}
	:global(.maplibregl-ctrl-scale) {
		border: 1.5px solid #fff;
		border-top: 0;
		background: rgb(0 0 0 / 35%);
		color: #fff;
		font-family: var(--mono);
		font-size: 11px;
		text-shadow: 0 1px 2px rgb(0 0 0 / 60%);
	}
	:global(.map-label) {
		margin-bottom: 10px;
		padding: 3px 10px;
		border: 1.5px solid var(--ink);
		background: var(--paper);
		color: var(--ink);
		font-family: var(--mono);
		font-size: 0.8125rem;
		font-weight: 700;
		white-space: nowrap;
		box-shadow: 3px 3px 0 var(--ink);
		pointer-events: none;
	}
	:global(.map-label--correct) {
		box-shadow: 3px 3px 0 var(--game-correct);
	}
	:global(.map-label--wrong) {
		box-shadow: 3px 3px 0 var(--game-wrong);
	}
	@media (max-width: 639px) {
		.frame {
			inset: 8px;
			border: 0;
		}
		.north,
		:global(.maplibregl-ctrl-bottom-right) {
			display: none;
		}
	}
</style>
