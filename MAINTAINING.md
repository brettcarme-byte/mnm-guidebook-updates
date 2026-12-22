# Maintaining Camp Tools

The desktop app loads `index.html` from this repository (checked at launch and every few hours) and verifies it against `latest.json` before using it. Players keep their data in the app's local storage under key `mnm.guidebook.user.v1`; never rename it or change its shape.

## Monthly publish
1. Edit `index.html` (data arrays, REFS seed rows and their `ver`, CHANGELOG entry at the top of the array).
2. Set `const BUILD="YYYY-MM-DD-NN"` to a value that sorts after the current one (two-digit NN). The app only accepts newer builds.
3. `node --check` the script, then `NODE_PATH=$(npm root -g) node tools/smoke.js index.html`.
4. `python3 tools/make-feed.py index.html . "short notes"` writes `latest.json` (build, sha256, shell version 2).
5. Commit `index.html` and `latest.json` together and push to `main`.

A monthly refresh changes game data, dates, `BUILD` and one CHANGELOG entry only. Before committing, check `git diff` on `index.html` for anything else. Always start from the newest `main`, and never force-push.

## Keep as is
- **Public edition only:** this repository, its releases and the web app carry the public edition. Private add-ons are never committed here, not even briefly. Start every update from this repository, never from a copy on someone's computer. `tools/make-feed.py` stops if it finds private add-on code; do not work around it.
- **Project address:** the project lives at `justaguyblazing/mnm-guidebook-updates`. Desktop apps released up to v2026.12.21 still check the original address, which GitHub forwards here. Never create a repository with this name on the original account: that would end the forwarding and stop updates for those apps.
- **Releases:** publish them through `.github/workflows/`, so they are posted by the GitHub Actions account.
- **PvP tracker:** fights are logged by hand only. Do not detect or suggest kills from the ledger or log.
- **"Checked with the developers" notices:** keep the wording, neither stronger nor weaker.
- **News:** `news.json` is written by `.github/workflows/news.yml` (`tools/news.py`). Do not edit it by hand.
- **Web app:** `manifest.webmanifest`, `sw.js` and the icons serve the phone version through GitHub Pages.
- **Saved data keys:** `mnm.guidebook.user.v1`, `mnm.sync.v1`, `mnm.tr.v1` and `mnm.news.v1`.
- **`PARTY`:** the celebration ends by itself after January 21, 2027.

## New desktop release
After publishing new zips as a GitHub Release, update `releases/SHA256SUMS.txt`, then set `DESK` in `index.html` (`electron` to the new major version, `id` to the release) so older desktop apps show the "New desktop version available" message. The message depends on the Electron major version, so a release that keeps the same major version will not trigger it.

## Shell
`shell/` holds the Electron wrapper (main.js, preload.js, package.json). The in-app updater only replaces `index.html`. If a change needs new main.js or preload.js code, raise `SHELL` in main.js and `shell` in make-feed.py together; older apps then show "needs a newer app" instead of loading incompatible content. Package with `@electron/packager` (productName "Camp Tools", `--asar`).
