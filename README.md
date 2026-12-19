# Dawnspire — The Verdant Crossing

An original single-player three-lane 3D training battlefield for mobile browsers. All models, animations and interface artwork are generated locally with Three.js, CSS and SVG. No account, game server, API key or asset download is needed to play.

## Publish from your phone

1. Open [the repository](https://github.com/capistranojheff-dev/moba-3d) in Safari or Chrome and sign in as a repository administrator. If a tab is missing, use the browser menu to request the desktop site.
2. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**. GitHub Free supports Pages for public repositories. A published game can be publicly accessible.
3. Make sure the game files, including `.github/workflows/pages.yml`, are on **main**. If Codex offers **Create PR**, use it and merge the pull request on GitHub. Every push to main builds and publishes the game.
4. Open **Actions → Deploy Dawnspire to Pages**. If the files were merged before Pages was enabled, tap **Run workflow**, choose **main**, and confirm. Wait for both build and deploy to turn green.
5. Open the URL shown under **deploy**. The expected address is [capistranojheff-dev.github.io/moba-3d/](https://capistranojheff-dev.github.io/moba-3d/). It will only work after publication. If you see a 404, check **Settings → Pages** for the published URL and reload after a few minutes.

## Play

Open the game in a current WebGL 2 browser and turn the phone sideways. **Play** requests fullscreen and landscape where supported. Either landscape direction works. If the browser declines the request, rotate manually and turn off the phone’s rotation lock if necessary. Portrait and Settings pause the match. Returning to landscape resumes it.

From the blue base, go up for **EXP**, right for **Mid**, or down for **Gold**. Follow any lane across the bridge to the red base. The purple map markers are jungle camps. The two jungle trails also cross the shallow river. The white dot tracks you. Towers mark defensive positions and do not yet fire.

Drag the left joystick and hold the sword near a bullseye or camp creature. The three-hit combo deals 28, 32 and 40 damage. Each defeated target grants 25 gold and returns after three seconds. The star casts a short-range pulse with a four-second cooldown. On desktop use **WASD**, **Space** and **Q**.

Use the gear to change camera distance, effects, sound or hit-stop. Choose Low for fewer particles and less vegetation detail. Settings last until reload. Skills II and III are placeholders. Health, mana and level are starting indicators. This training mode has stationary enemies, no progression, multiplayer or win condition. Reload to restart.

## Develop in the cloud

Use Node.js 24 from the checkout root.

```sh
npm ci
node --test
npm run dev
```

Run `npm run build` and then `npm run preview` to test the static site. Vite uses relative asset paths for project subdirectories. GitHub Actions publishes only `dist/`.

- `src/main.js` runs rendering, camera follow, combat and HUD updates.
- `src/combat.js` handles action timing, procedural sound and pooled effects.
- `src/display.js` manages orientation, settings and minimap coordinates.
- `src/models.js` builds the articulated warrior and batches static geometry.
- `src/world.js` generates the seeded terrain, bases, river, target and movement limits.
- `src/input.js` handles independent pointer capture and keyboard input.
- `index.html` and `src/style.css` provide the responsive interface.

The renderer uses contact shadows and a capped pixel budget, reducing resolution when measured frame rate falls below 27 FPS. Verify sustained frame rate on target phones using the HUD.
