# Guess the geography

Name the UK local authority, constituency, ward or built-up area from its outline on an aerial map. Play it at https://bothness.github.io/ons-geo-game.

Area lists come from [ONSdigital/geo-scripts](https://github.com/ONSdigital/geo-scripts/tree/main/output/lists), and boundaries from the ONS CDN. It's built with SvelteKit and Svelte 5, using tooling from [ONSdigital/sveltekit-starter](https://github.com/ONSdigital/sveltekit-starter).

```bash
npm install
npm run dev     # http://localhost:5173
npm run verify  # checks and a production build
```

See `AGENTS.md` for how the app works.
