import { browser } from "$app/environment";
import { modes } from "./geographies.js";

// All-time scores, saved in localStorage under "history". The shape matches the original
// (Svelte 4) version of the game, so returning players keep their scores.

const KEY = "history";

/** @typedef {{ turns: number, score: number, streak: number, maxstreak: number }} Record */

/** @returns {Record} */
const blank = () => ({ turns: 0, score: 0, streak: 0, maxstreak: 0 });

/** @returns {{ [key: string]: Record }} */
function load() {
	/** @type {{ [key: string]: Record }} */
	let saved = {};
	if (browser) {
		try {
			saved = JSON.parse(localStorage.getItem(KEY) || "null") || {};
		} catch {
			saved = {};
		}
	}
	// Backfill any modes missing from the saved history (eg. ones added since)
	for (const { key } of modes) saved[key] = { ...blank(), ...(saved[key] || {}) };
	return saved;
}

export const history = $state(load());

export function saveHistory() {
	if (browser) localStorage.setItem(KEY, JSON.stringify(history));
}

/** Reload from localStorage (the module is created before hydration, so call this on mount) */
export function initHistory() {
	Object.assign(history, load());
	saveHistory();
}
