# Camp Tools (unofficial guide and toolkit for Monsters & Memories)

An offline field guide for the MMORPG *Monsters & Memories*: races, classes, spells, zones, leveling route, maps and dungeons, quests, items, armour sets, tradeskills and factions, plus personal tools (notes, pins, spreadsheet, character progress and loot tracker) and an overlay mode that floats over the game.

**Unofficial fan project. Not made by, endorsed by or affiliated with Niche Worlds Cult.** Game names belong to their owners. Game facts come from community sources and can be wrong or out of date. All artwork is original.

## Download and install
Get the zip for your computer from the **Releases** page, unzip it and run **Camp Tools**.

| Computer | File |
|---|---|
| Windows 10/11 (64-bit) | `Camp-Tools-win32-x64.zip` |
| Mac with Apple silicon (M1 or newer) | `Camp-Tools-darwin-arm64.zip` |
| Mac with an Intel chip | `Camp-Tools-darwin-x64.zip` |

The app is **not code-signed**, so your computer will warn you the first time:
- **Windows:** SmartScreen says "Windows protected your PC". Choose **More info**, then **Run anyway**.
- **Mac:** right-click the app and choose **Open**, then **Open** again. If that is not offered, open **System Settings, Privacy & Security** and choose **Open Anyway**.

### Check your download
`releases/SHA256SUMS.txt` lists the SHA-256 of each zip. They should match.
- Windows (PowerShell): `Get-FileHash .\Camp-Tools-win32-x64.zip -Algorithm SHA256`
- Mac (Terminal): `shasum -a 256 Camp-Tools-darwin-arm64.zip`

## On a phone (web app)

Camp Tools also runs as a web app. Open https://justaguyblazing.github.io/mnm-guidebook-updates/ in Safari (iPhone) or Chrome (Android), then Share, **Add to Home Screen**. It opens full screen and keeps working offline once loaded. The guide, maps, search, notes, spreadsheet, language swap and news all work. The game trackers (My characters, Loot tracker, live zone) and overlay mode need the desktop app, because they read the PC game's files. Your notes stay on that phone; use Backup to move them.

## Sync between PC and phone

In Settings & View there is a **Sync** card. It keeps notes, pins, marks, guide edits, the spreadsheet and items, characters and loot, and the PvP log the same on your devices. The data is stored in a secret gist on your own free GitHub account (optionally encrypted with a passphrase), so there is no server run by anyone else. You create a GitHub token that only has the "gist" permission, paste it once, then copy a pairing code to your phone. Characters and loot are view-only on a phone, because only the PC app can read the game's files. Nothing syncs unless you turn it on.

## Feedback and bugs
Press **Feedback & bugs** at the bottom of the chapter list. It opens a ready-made message in your email, or on GitHub as a public issue, and you press Send. The app sends nothing itself. If you leave the box ticked, the message includes the app build, system, open page and window size, and you can see these before you send.

## Game rules notice

Camp Tools is an unofficial fan-made tool, not made by or affiliated with Niche Worlds Cult, the makers of Monsters & Memories. We described the app to them, including the log reading and the overlay, and on December 21, 2026 they told us it does not seem to violate anything in their agreements.

- The desktop app only **reads** the game's character ledger files and `Player.log` (in `AppData\LocalLow\Niche Worlds Cult`) to show your own progress. It never changes them.
- It does not touch game memory or game files, does not read the game's network traffic or your keyboard and mouse, and does not automate anything.
- The game's rules can change, so use it at your own discretion.
- The guide, maps, notes and spreadsheet work without any game access. You can choose no game folder, or use the web version.

## Privacy
- Your notes, pins, edits, spreadsheet, character history and settings stay on your computer. There is no account, no tracking and nothing is uploaded.
- The desktop app reads only the character ledger files and `Player.log` in the game's data folder (Windows: `AppData\LocalLow\Niche Worlds Cult\Monsters and Memories`), read-only, to show your own progress. It does not change game files and does not read game memory or network traffic.
- It fetches from the internet only: the guide update from this repository, and the Clickies list from the community wiki when you press **Load from wiki**.
- Automatic backups are saved in `Documents\Camp Tools\Backups (older installs used Monsters and Memories Guidebook)`.

## Updates
The app checks this repository when it opens and every few hours, downloads a newer `index.html`, verifies it against the SHA-256 in `latest.json`, and offers **Reload now**. Your data is kept and a snapshot is taken first. If a new version fails to start, the app returns to the built-in guide. Camp Tools, View, Updates has **Check now** and **Use built-in guide**. Changes to the app shell itself need a new download, which is rare.

## Files here
- `index.html`, `latest.json`: the current guide and its checksum
- `archive/`: earlier guide builds
- `shell/`, `tools/`, `MAINTAINING.md`: how the app is built and published
