# Maintaining the guidebook

The desktop app loads `index.html` from this repository (checked at launch and every few hours) and verifies it against `latest.json` before using it. Players keep their data in the app's local storage under key `mnm.guidebook.user.v1`; never rename it or change its shape.

## Monthly publish
1. Edit `index.html` (data arrays, REFS seed rows and their `ver`, CHANGELOG entry at the top of the array).
2. Set `const BUILD="YYYY-MM-DD-NN"` to a value that sorts after the current one (two-digit NN). The app only accepts newer builds.
3. `node --check` the script, then `NODE_PATH=$(npm root -g) node tools/smoke.js index.html`.
4. `python3 tools/make-feed.py index.html . "short notes"` writes `latest.json` (build, sha256, shell version 2).
5. Commit `index.html` and `latest.json` together and push to `main`.

## Shell
`shell/` holds the Electron wrapper (main.js, preload.js, package.json). The in-app updater only replaces `index.html`. If a change needs new main.js or preload.js code, raise `SHELL` in main.js and `shell` in make-feed.py together; older apps then show "needs a newer app" instead of loading incompatible content. Package with `@electron/packager` (productName "Monsters and Memories Guidebook", `--asar`).
