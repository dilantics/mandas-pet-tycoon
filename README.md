# Manda's Pet Tycoon

Rescue Tycoon: a cozy pixel-art game where Manda runs an animal sanctuary in a tower that never stops growing. 18 kinds of rooms, unlocked region by region, make 34 ingredients. Recipes attract new animals, and every animal has skills and a dream job. Each region of 8 rooms ends with a hungry boss, who moves in on a two-room floor of its own once it is fed.

How long the climb takes is set by the `PACE` table near the top of `rules.js`.

There is no build step. Serve the folder and open it: `python3 -m http.server 8000`

- `rules.js`: animals, rooms, recipes, bosses and timers, with no drawing
- `draw.js`: everything on the canvas
- `game.js`: buttons, sound and saving
- `art.js`: sprites, costumes, bosses and the Hill Country backdrop, copied from Legend of Manda
- `audio/`: music and sounds, also from Legend of Manda

Every push to `main` runs `npm test` and, only if it passes, publishes the game with GitHub Pages (Settings, Pages, Source: GitHub Actions).
