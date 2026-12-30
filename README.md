# Manda's Pet Tycoon

Rescue Tycoon: a cozy pixel-art game where Manda runs an animal sanctuary. Cook dishes to attract animals, give each one a room, find its dream spot, and cook a giant meal for the Bald Eagle.

There is no build step. Serve the folder and open it: `python3 -m http.server 8000`

- `rules.js`: the economy and timers, with no drawing
- `draw.js`: everything on the canvas
- `game.js`: buttons, sound and saving
- `art.js`: sprites and the Hill Country backdrop, copied from Legend of Manda
- `audio/`: music and sounds, also from Legend of Manda

Every push to `main` runs `npm test` and, only if it passes, publishes the game with GitHub Pages (Settings, Pages, Source: GitHub Actions).
