# Dawnspire — The Verdant Crossing

An original single-player 3D training lane for mobile browsers. All models, animations and interface artwork are generated locally with Three.js, CSS and SVG. No account, game server, API key or asset download is needed to play.

## Publish from your phone

1. Open [the repository](https://github.com/capistranojheff-dev/moba-3d) in Safari or Chrome and sign in as a repository administrator. If a tab is missing, use the browser menu to request the desktop site.
2. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**. GitHub Free supports Pages for public repositories. A published game can be publicly accessible.
3. Make sure the game files, including `.github/workflows/pages.yml`, are on **main**. If Codex offers **Create PR**, use it and merge the pull request on GitHub. Every push to main builds and publishes the game.
4. Open **Actions → Deploy Dawnspire to Pages**. If the files were merged before Pages was enabled, tap **Run workflow**, choose **main**, and confirm. Wait for both build and deploy to turn green.
5. Open the URL shown under **deploy**. The expected address is [capistranojheff-dev.github.io/moba-3d/](https://capistranojheff-dev.github.io/moba-3d/). It will only work after publication. If you see a 404, check **Settings → Pages** for the published URL and reload after a few minutes.

## Play

Use a current WebGL 2 browser. Turn the phone sideways, tap **Play**, and drag the left joystick. Move right toward the bullseye on the bridge. Tap or hold the sword while close to the target. Three hits earn 25 gold. The target returns after three seconds. The top-left map tracks your position between the two bases.

Use **WASD** and **Space** on desktop. The fullscreen toggle appears when the browser supports it. On iPhone, Safari's **Share → Add to Home Screen** is another way to launch the game. If graphics fail to load, try an updated browser outside any in-app web view.

Skills I–III are placeholders. Health, mana and level are starting indicators. This phase has no enemy AI, progression, multiplayer or win condition. Reload to restart.

## Develop in the cloud

Use Node.js 24 from the checkout root.

```sh
npm ci
npm run dev
```

Run `npm run build` and then `npm run preview` to test the static site. Vite uses relative asset paths for project subdirectories. GitHub Actions publishes only `dist/`.

- `src/main.js` runs rendering, camera follow, combat and HUD updates.
- `src/models.js` builds the articulated warrior and batches static geometry.
- `src/world.js` generates the seeded terrain, bases, river, target and movement limits.
- `src/input.js` handles independent pointer capture and keyboard input.
- `index.html` and `src/style.css` provide the responsive interface.

The renderer uses contact shadows and a capped pixel budget, reducing resolution when measured frame rate falls below 27 FPS. Verify sustained frame rate on target phones using the HUD.
