import { csvParse } from "d3-dsv";

// Area lists (CSV: areacd, areanm), served from GitHub
export const LISTS_BASE =
	"https://raw.githubusercontent.com/ONSdigital/geo-scripts/main/output/lists";
// One GeoJSON Feature per area, at {CDN_BASE}/{first 3 chars of code}/{code}.json
export const CDN_BASE = "https://cdn.ons.gov.uk/maptiles/ap-geos/v5";

/** @typedef {{ code: string, name: string }} Place */
/**
 * @typedef {object} Area
 * @property {string} code
 * @property {string} name
 * @property {string | null} parent - name of the first parent area (the local authority for wards and BUAs)
 * @property {[number, number, number, number]} bounds - [w, s, e, n]
 * @property {object} feature - GeoJSON Feature
 */

/** @type {Record<string, Promise<Place[]>>} */
const listCache = {};

/**
 * Load the list of places for a geo-scripts list name (eg. "ltla25"). Cached per list.
 * @param {string} list
 * @returns {Promise<Place[]>}
 */
export function loadPlaces(list) {
	if (!listCache[list]) {
		listCache[list] = fetch(`${LISTS_BASE}/${list}.csv`)
			.then((res) => {
				if (!res.ok) throw new Error(`Couldn't load the ${list} list (${res.status})`);
				return res.text();
			})
			.then((text) =>
				csvParse(text)
					.filter((d) => d.areacd && d.areanm)
					.map((d) => ({ code: d.areacd, name: d.areanm }))
			)
			.catch((err) => {
				delete listCache[list]; // allow a retry
				throw err;
			});
	}
	return listCache[list];
}

/**
 * Load an area's boundary and metadata from the CDN
 * @param {string} code
 * @returns {Promise<Area>}
 */
export async function loadArea(code) {
	const res = await fetch(`${CDN_BASE}/${code.slice(0, 3)}/${code}.json`);
	if (!res.ok) throw new Error(`Couldn't load the boundary for ${code} (${res.status})`);
	const feature = await res.json();
	const props = feature.properties;
	return {
		code,
		name: props.areanm,
		parent: props.parents?.[0]?.areanm ?? null,
		bounds: props.bounds,
		feature: { type: "Feature", properties: { areacd: code }, geometry: feature.geometry }
	};
}

/**
 * A random item from an array
 * @template T
 * @param {T[]} array
 * @returns {T}
 */
export function random(array) {
	return array[Math.floor(Math.random() * array.length)];
}

/**
 * A shuffled copy of an array (Fisher-Yates)
 * @template T
 * @param {T[]} array
 * @returns {T[]}
 */
export function shuffle(array) {
	const out = [...array];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}
