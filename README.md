# Manda's Pet Tycoon

Rescue Tycoon: a cozy pixel-art game where Manda runs an animal sanctuary in a tower that never stops growing. 18 kinds of rooms, unlocked region by region, make 34 ingredients. Recipes attract new animals, and every animal has skills and a dream job. Each region of 8 rooms ends with a hungry boss, who moves in on a two-room floor of its own once it is fed.

New players get a guided start, and one-time tips after it. Guests ride up to buy what they like, and now and then one asks the player to drive the lift. Residents post on PawBook, the scrapbook pays for full pages, and a save code moves a tower between devices.

How long the climb takes is set by the `PACE` table near the top of `rules.js`.

There is no build step. Serve the folder and open it: `python3 -m http.server 8000`

- `rules.js`: animals, rooms, recipes, bosses and timers, with no drawing
- `draw.js`: everything on the canvas
- `game.js`: buttons, sound and saving
- `art.js`: sprites, costumes, bosses and the Hill Country backdrop, copied from Legend of Manda
- `audio/`: sounds and the Hill Country song from Legend of Manda, and the `lofi-*` songs, made with ElevenLabs

Every push to `main` runs `npm test` and, only if it passes, publishes the game with GitHub Pages (Settings, Pages, Source: GitHub Actions).
