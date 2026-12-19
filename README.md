# Dawnspire — The Verdant Crossing

An original single-player three-lane 3D training battlefield for mobile browsers. The game ships with locally hosted KayKit models and animations, plus original Dawnspire artwork and effects. See [asset sources and licenses](ASSET_CREDITS.md). No account, game server, API key or separate asset installation is needed.

## Publish from your phone

1. Open [the repository](https://github.com/capistranojheff-dev/moba-3d) in Safari or Chrome and sign in as a repository administrator. If a tab is missing, use the browser menu to request the desktop site.
2. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**. GitHub Free supports Pages for public repositories. A published game can be publicly accessible.
3. Make sure the game files, including `.github/workflows/pages.yml`, are on **main**. If Codex offers **Create PR**, use it and merge the pull request on GitHub. Every push to main builds and publishes the game.
4. Open **Actions → Deploy Dawnspire to Pages**. If the files were merged before Pages was enabled, tap **Run workflow**, choose **main**, and confirm. Wait for both build and deploy to turn green.
5. Open the URL shown under **deploy**. The expected address is [capistranojheff-dev.github.io/moba-3d/](https://capistranojheff-dev.github.io/moba-3d/). It will only work after publication. If you see a 404, check **Settings → Pages** for the published URL and reload after a few minutes.

## Play

Open the game in a current WebGL 2 browser and turn the phone sideways. **Battle** requests fullscreen and landscape where supported. Either landscape direction works. If the browser declines the request, rotate manually and turn off the phone’s rotation lock if necessary. Portrait and Settings pause the match. Returning to landscape resumes it.

Choose **Battle → Practice**, **VS AI**, or **Custom**. Select Aurel under Fighter, then confirm. Practice offers stationary, moving or durable targets. VS AI fields three enemy heroes. Custom lets you choose 0–3 AI heroes and core health. All modes run locally. Classic, Ranked and more heroes are unavailable.

Tap the lobby avatar to rename your local profile. Account level increases every three completed battles. Profile name, matches and victories stay in this browser when local storage is available. Hero progression starts over each match.

From the blue base, go up for **EXP**, right for **Mid**, or down for **Gold**. Follow any lane across the bridge to the red base. The purple map markers are jungle camps. The two jungle trails also cross the shallow river. The white dot tracks you. Tower rings show attack range. Stay behind allied minions. Hitting a defending hero can draw tower fire.

Drag the joystick to move and hold the sword for a three-hit combo. Tap **+** to learn Whirlwind Slash at level 1, or save your point. Tap a learned skill for quick targeting, or hold and drag to preview the area. Release to cast. Drag onto **× Cancel** before releasing to keep your mana and cooldown. Desktop controls are **WASD**, **Space** and **Q / E / R**.

| Skill | Rank unlock levels | Mana | Cooldown | Effect |
| --- | --- | ---: | ---: | --- |
| Whirlwind Slash | 1, 3, 5, 7, 9, 11 | 40 | 6 s | Move at reduced speed and hit each nearby enemy once. |
| Blade Rush | 2, 3, 5, 7, 9, 11 | 50 | 9 s | Dash up to five units. Walls stop the dash. |
| Titan Cleave | 4, 8, 12 | 100 | 35 s | Strike a forward sector and stun for 1.4 seconds. |

### Battle objectives

Destroy the red core before the opposing team takes yours. Towers and cores fire projectiles. Defeating a tower clears the path and awards gold. Use the gold button to buy one of each equipment item per match. Kills, deaths and assists count heroes.

**Recall** channels for three seconds. Movement, taking damage or attacking interrupts it. **Regen** heals 35% over five seconds. **Blink** travels up to 3.2 units in the facing or dragged direction and stops at obstacles.

Melee and ranged minions advance in all three lanes during battles. Stay within ten units of an enemy minion when it falls for 36 EXP, or 54 in the EXP lane. Last hits give more gold. A hero kill gives 165 EXP. Damage an enemy hero within six seconds of an allied kill for a 92 EXP assist. Jungle monsters award 108 EXP and practice targets award 25.

The bars above your warrior show health, mana and EXP. Each level through 15 grants a skill point and increases health, mana, attack and defense. Upgrade with the gold plus buttons. Mana regenerates anywhere. Return to the blue base to heal. Death triggers a six-second respawn and keeps your progress.

Use the gear for camera distance, graphics quality, sound and hit-stop. Choose **End practice** to see training results or **Leave match** to abandon an active battle. Finished battles show results and return to the lobby through **Main lobby**. There is no online multiplayer.

## Develop in the cloud

Use Node.js 24 from the checkout root.

```sh
npm ci
node --test
npm run dev
```

Run `npm run build` and then `npm run preview` to test the static site. Vite uses relative asset paths for project subdirectories. GitHub Actions publishes only `dist/`.

- `src/boot.js` and `src/lobby.js` load the showcase, local profile and match selection. Percentages measure completed loading tasks, including module loading, image decoding and scene preparation.
- `src/forts.js`, `src/surfaces.js` and `src/spells.js` provide structures, terrain materials, battle spells and equipment.
- `src/main.js` runs rendering, camera follow, combat and HUD updates.
- `src/combat.js` handles action timing, procedural sound and pooled effects.
- `src/skills.js` defines progression, skill balance, timing, damage areas and dash collision.
- `src/units.js` controls waves, enemy AI, rewards and respawn.
- `src/skill-ui.js` and `src/skill-fx.js` handle touch aiming, upgrades, targeting previews and reusable effects.
- `src/display.js` manages orientation, settings and minimap coordinates.
- `src/assets.js` loads the local GLBs, plays skeletal clips and batches scenery. `src/blade.js` follows the animated sword to draw its trail.
- `src/models.js` provides geometry helpers and the earlier warrior rig used by the original simulation tests.
- `src/world.js` generates the seeded terrain, bases, river, target and movement limits.
- `src/input.js` handles independent pointer capture and keyboard input.
- `index.html` and `src/style.css` provide the responsive interface.

The renderer uses contact shadows and a capped pixel budget, reducing resolution when measured frame rate falls below 27 FPS. Verify sustained frame rate on target phones using the HUD.
