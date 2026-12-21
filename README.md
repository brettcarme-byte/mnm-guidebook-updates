# mnm-guidebook-updates

Update files for the unofficial Monsters and Memories Guidebook desktop app.

- `index.html` is the whole guide as a single page.
- `latest.json` names the newest build and its SHA-256 checksum. The app checks it, downloads `index.html`, verifies the checksum and only then uses it.

This repository holds guide content only. It never contains anyone's saved notes or game data.
