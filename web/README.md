# Windowseat website

The coming soon website for Windowseat, with a wishlist for launch updates. It is separate from the app in this repository: its own packages, tests and release.

**Address:** https://trains.abhiigatty.com

![A drawn railway network beside the words: See where you are on your train journey.](public/og/index.jpg)

## Run it

You need Node 22 or newer.

```sh
cd web
npm ci
npm start
```

Open the address that Wrangler prints. It uses a local database, never the live one.

## Check it

```sh
npm test
npm run build
```

`npm test` builds first. Then it checks the pages, the drawings and the wishlist. The wishlist tests use Cloudflare's local runtime with a real D1 database and the real migration.

## Where things are

- `src/pages`, `src/posts`: words. Each file starts with a JSON comment.
- `src/art`: the drawings. `ink.mjs` is the pen, `world.mjs` the map, `sim.mjs` the trains and people.
- `src/client`: what runs in the browser.
- `src/tokens.json`: colors, type, space and time.
- `worker`, `migrations`: the wishlist.
- `public`: fonts and still pictures. `npm run art` makes the pictures again after the drawing code changes.
- [docs/renders](docs/renders): before and after sheets of the second design pass.
- [DESIGN.md](DESIGN.md): the reasons. [docs/deploy.md](docs/deploy.md): how it goes live. [docs/playbook.md](docs/playbook.md): what is done and what is not.

## Rights

MIT, like the rest of the repository. See [LICENSE](../LICENSE). Hammersmith One and Cabin have the SIL Open Font License, and copies are in `public/fonts`.

Questions: hello@gattyworks.com
