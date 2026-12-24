# Working on Windowseat

Two separate things live here. The **app** is React and Capacitor for Android, in the top folder. The **website** for trains.abhiigatty.com is in `web/`, with its own packages. Neither imports from the other.

## Commands

| | App, top folder | Website, `web/` |
| --- | --- | --- |
| Install | `npm ci` | `npm ci` |
| Start | `npm run dev` | `npm start` |
| Test | `npm test` and `npm run lint` | `npm test` |
| Build | `npm run build` | `npm run build` |

## Keep

- A website change never touches `src/`, `android/`, `assets/` or `public/` in the top folder.
- The app and the website have different designs on purpose. `web/DESIGN.md` is for the website only.
- Name website tests `web/tests/<name>.mjs`. The app's test runner picks up any file named `*.test.*`.
- No en or em dashes on the website. A test checks this.
- The website describes the app. If a change alters what the app stores, sends or does, check `web/src/pages/privacy.html` and `web/src/pages/index.html`.
- A migration that has run is never edited. Add a new one.
- The wishlist gives the same answer for new, repeated and unknown addresses. Keep it that way, and never log an address.

## Ask the owner first

Merging, deploying, reading or exporting the wishlist, sending any message, or stating a date, price or platform.

## Before you say it is done

Run the tests and the build of the part you changed. Look at website changes at 390 and 1440 pixels, moving and paused. Say what you did not check.
