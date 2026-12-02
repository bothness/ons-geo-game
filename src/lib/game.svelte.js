import { loadPlaces, loadArea, random, shuffle } from "./data.js";
import { modeLookup, texts } from "./geographies.js";
import { history, saveHistory } from "./history.svelte.js";

/** @typedef {import("./data.js").Place} Place */
/** @typedef {import("./data.js").Area} Area */
/** @typedef {{ answer: Area, options: Area[] }} Round */
/** @typedef {"menu" | "loading" | "question" | "revealed" | "error"} Phase */

const OPTIONS = 3;
const MAX_TRIES = 5;

/**
 * Load an area, or null if its boundary isn't available
 * @param {Place} place
 */
const tryArea = (place) => loadArea(place.code).catch(() => null);

class Game {
	/** @type {Phase} */
	phase = $state("menu");
	/** @type {string | null} */
	mode = $state(null);
	turn = $state(0);
	score = $state(0);
	streak = $state(0);
	/** @type {Round | null} */
	round = $state.raw(null);
	/** @type {string | null} code of the option the player chose */
	chosen = $state(null);
	/** @type {{ correct: boolean, title: string, detail: string, note?: string } | null} */
	result = $state(null);
	/** @type {{ next: string, quit: string }} */
	labels = $state({ next: texts.next[0], quit: texts.quit[0] });
	/** @type {string | null} */
	error = $state(null);
	/** The streak the last wrong answer ended (0 if none) */
	lostStreak = $state(0);

	/** @type {Place[]} */
	#places = [];
	#cursor = 0;
	/** @type {Promise<Round> | null} */
	#upcoming = null;
	#session = 0; // incremented on start/quit, so stale async results are ignored

	get modeConfig() {
		return this.mode ? modeLookup[this.mode] : null;
	}

	/** @param {string} key */
	async start(key) {
		const session = ++this.#session;
		this.mode = key;
		this.phase = "loading";
		this.error = null;
		this.turn = 0;
		this.score = 0;
		this.streak = history[key].streak; // streaks carry over between games
		this.round = null;
		this.result = null;
		this.chosen = null;
		try {
			const places = await loadPlaces(modeLookup[key].list);
			if (session !== this.#session) return;
			this.#places = shuffle(places);
			this.#cursor = 0;
			this.#upcoming = this.#buildRound();
			await this.next();
		} catch (err) {
			if (session !== this.#session) return;
			this.error = err instanceof Error ? err.message : String(err);
			this.phase = "error";
		}
	}

	async next() {
		const session = this.#session;
		this.phase = "loading";
		this.chosen = null;
		this.result = null;
		this.lostStreak = 0;
		try {
			const round = await (this.#upcoming ?? this.#buildRound());
			if (session !== this.#session) return;
			this.round = round;
			this.phase = "question";
			// Fetch the next round while the player thinks about this one
			const upcoming = this.#buildRound();
			this.#upcoming = upcoming;
			upcoming.catch(() => {
				if (this.#upcoming === upcoming) this.#upcoming = null; // retry on the next turn
			});
		} catch (err) {
			if (session !== this.#session) return;
			this.error = err instanceof Error ? err.message : String(err);
			this.phase = "error";
		}
	}

	/** @param {string} code */
	answer(code) {
		if (this.phase !== "question" || !this.round || !this.mode) return;
		const { answer } = this.round;
		const record = history[this.mode];
		const name = this.displayName(answer);
		this.chosen = code;

		if (code === answer.code) {
			this.score += 1;
			this.streak += 1;
			record.score += 1;
			record.streak += 1;
			if (this.streak > record.maxstreak) record.maxstreak = this.streak;
			let detail = `It was ${name}.`;
			if (this.streak >= 5) {
				detail += ` That's ${this.streak} in a row!`;
			}
			this.result = {
				correct: true,
				title: random(texts.right),
				detail,
				note: this.streak >= 5 && this.streak > this.turn + 1 ? "(including previous games)" : null
			};
		} else {
			const endedBest = this.streak >= 5 && this.streak === record.maxstreak;
			this.result = endedBest
				? {
						correct: false,
						title: "Dang!",
						detail: `That ended your longest winning streak. It was ${name}.`
					}
				: { correct: false, title: random(texts.wrong), detail: `It was ${name}.` };
			this.lostStreak = this.streak;
			this.streak = 0;
			record.streak = 0;
		}
		this.turn += 1;
		record.turns += 1;
		saveHistory();
		this.labels = { next: random(texts.next), quit: random(texts.quit) };
		this.phase = "revealed";
	}

	quit() {
		this.#session++;
		this.#upcoming = null;
		this.phase = "menu";
		this.mode = null;
		this.round = null;
		this.result = null;
		this.chosen = null;
	}

	/** @param {Area} area */
	displayName(area) {
		return this.modeConfig?.showParent && area.parent ? `${area.name}, ${area.parent}` : area.name;
	}

	/** The next place in the shuffled list (wrapping round) */
	#nextPlace() {
		const place = this.#places[this.#cursor % this.#places.length];
		this.#cursor += 1;
		return place;
	}

	/**
	 * Pick decoys with names that differ from the answer, each other and any names in `exclude`
	 * @param {Place} answer
	 * @param {number} count
	 * @param {string[]} [exclude]
	 * @returns {Place[]}
	 */
	#pickDecoys(answer, count, exclude = []) {
		const names = new Set([answer.name, ...exclude]);
		const decoys = [];
		let guard = 0;
		while (decoys.length < count && guard++ < 1000) {
			const place = random(this.#places);
			if (!names.has(place.name) && place.code !== answer.code) {
				names.add(place.name);
				decoys.push(place);
			}
		}
		return decoys;
	}

	/** @returns {Promise<Round>} */
	async #buildRound() {
		const places = this.#places;
		for (let i = 0; i < MAX_TRIES; i++) {
			const place = this.#nextPlace();
			const decoyPlaces = this.#pickDecoys(place, OPTIONS - 1);
			const [answer, ...decoys] = await Promise.all([place, ...decoyPlaces].map(tryArea));
			if (places !== this.#places) throw new Error("Game changed");
			if (!answer) continue; // no boundary for this one: skip it

			// Replace any decoys whose boundaries failed to load
			let options = [answer, ...decoys.filter(Boolean)];
			for (let j = 0; options.length < OPTIONS && j < MAX_TRIES; j++) {
				const [extra] = this.#pickDecoys(
					place,
					1,
					options.map((o) => o.name)
				);
				const area = extra ? await tryArea(extra) : null;
				if (area) options.push(area);
			}
			return { answer, options: shuffle(options) };
		}
		throw new Error("Couldn't load any boundaries. Check your connection and try again.");
	}
}

export const game = new Game();
