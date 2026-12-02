// Game modes. The keys (lad, con, war, cit) are also the keys of the score history saved in
// localStorage, so keep them stable or players lose their scores.
//
// `list` is a CSV in https://github.com/ONSdigital/geo-scripts/tree/main/output/lists
// (columns: areacd, areanm). Boundaries come from the ONS CDN (see src/lib/data.js).

/**
 * @typedef {object} Mode
 * @property {string} key
 * @property {string} label - name on the menu
 * @property {string} blurb - difficulty quip on the menu
 * @property {number} difficulty - 1 to 4, shown as pips
 * @property {string} noun - "Can you guess the {noun}?"
 * @property {string} list - geo-scripts list name
 * @property {boolean} showParent - label options with their local authority (for ambiguous names)
 * @property {string} [coverage] - note on which countries are included
 */

/** @type {Mode[]} */
export const modes = [
	{
		key: "lad",
		label: "Local authorities",
		blurb: "Not exactly easy",
		difficulty: 1,
		noun: "local authority",
		list: "ltla25",
		showParent: false
	},
	{
		key: "con",
		label: "Parliamentary constituencies",
		blurb: "A bit harder",
		difficulty: 2,
		noun: "constituency",
		list: "wpc24",
		showParent: false
	},
	{
		key: "war",
		label: "Electoral wards",
		blurb: "Rather hard",
		difficulty: 3,
		noun: "ward",
		list: "wd25",
		showParent: true
		// coverage: "England and Wales"
	},
	{
		key: "cit",
		label: "Built-up areas",
		blurb: "Impossible",
		difficulty: 4,
		noun: "built-up area",
		list: "bua24",
		showParent: true
		// coverage: "England and Wales"
	}
];

/** @type {Record<string, Mode>} */
export const modeLookup = Object.fromEntries(modes.map((m) => [m.key, m]));

export const texts = {
	next: ["Show me another", "Gimme more", "More, more, more", "Just one more", "Keep 'em coming"],
	quit: [
		"Enough already!",
		"I'm done!",
		"I quit!",
		"I'm bored!",
		"I can't take this any more!",
		"I need a break!",
		"Please stop!"
	],
	right: ["You got it!", "Nailed it!", "Spot on!", "Correct!", "Show-off!", "Too easy?"],
	wrong: [
		"Nope!",
		"Sorry!",
		"Bad luck!",
		"Are you serious?",
		"Time to learn your geography",
		"You're just guessing!"
	]
};

// UK bounding box [w, s, e, n], used for the menu view
export const ukBounds = [-10.76, 49.864, 1.863, 59.479];
