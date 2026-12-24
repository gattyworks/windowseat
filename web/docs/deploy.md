# How the website goes live

One Cloudflare Worker named `windowseat` serves the files in `dist/` and runs `/api/*`. The wishlist is in the D1 database `windowseat-wishlist`, bound as `WISHLIST`. Everything is in `wrangler.jsonc`.

Merging does not put anything live by itself, unless someone connects this repository to Workers Builds.

## First time

Run these in `web/`, signed in to the right Cloudflare account.

1. Install and test.
   ```sh
   npm ci
   npm test
   ```
2. Create the table. Do this before the first deploy, or the form answers with an error.
   ```sh
   npm run db:live
   ```
3. Check that `trains.abhiigatty.com` has no other DNS record. The deploy adds the custom domain, and a record with the same name stops it.
4. Commit everything first, so that `/version.json` tells the truth. Then deploy.
   ```sh
   npm run deploy
   ```

If Workers Builds does it: root directory `web`, build command `npm ci && npm test`, deploy command `npx wrangler deploy`. The build needs the git folder, because it reads the full commit from it.

There are no secrets to set.

## Check it live

```sh
curl -s https://trains.abhiigatty.com/version.json
curl -sI https://trains.abhiigatty.com/ | grep -i content-security-policy
curl -s -o /dev/null -w "%{http_code}\n" https://trains.abhiigatty.com/made-up
```

You want the commit you released, a policy, and 404. Then join the wishlist once with an address of yours, look for it, and remove it on `/leave`.

```sh
npx wrangler d1 execute WISHLIST --remote --command "SELECT count(*) AS people FROM wishlist"
```

Turn off anything in the Cloudflare dashboard that adds scripts to pages, such as Web Analytics. The security policy blocks them, and the privacy page says there is no analytics.

## What protects the form

| Risk | What happens |
| --- | --- |
| Another website posts to it | The origin must be this site |
| One machine repeats | 10 tries a minute for each IP address (`LIMITER`). It counts per Cloudflare location, so treat it as a speed bump |
| Many machines | 1,000 new addresses in 24 hours (`DAILY_LIMIT`). Then everyone gets "try tomorrow" |
| Simple bots | A hidden field, unknown fields and bodies over 1 KB are refused |
| Checking if someone joined | New, repeated and unknown addresses get the same answer |
| Not a real yes | The box starts empty, and the server refuses anything else than a yes |

Still open, on purpose:

- **Nobody proves that an address is theirs**, because the site sends no mail. Make the first email say why it came, with a link to `/leave`.
- **Anyone can remove an address they know.** It is the price of leaving without an email.
- **A large attack can use up the daily limit** and close the list for a day. If that happens, add a Cloudflare rate limiting rule for `/api/*`, or Turnstile. Turnstile needs new lines in the security policy and on the privacy page.

The Worker logs errors only, never an address. `invocation_logs` is off, because those lines would hold visitor IP addresses.

## Change the database

Add a new numbered file in `migrations/`. Never edit one that has run. Apply it with `npm run db:live` before the code that needs it.

Changing the consent sentence: add a version to `src/consent.json` and point `current` at it. Keep the old ones, because each row names the version that person agreed to.

## Send the launch news

The website can't send mail. Before anyone uses the list, name the mail service on `/privacy`, and check that people agreed to what you are about to send.

```sh
npx wrangler d1 execute WISHLIST --remote --command "SELECT email, consent, created_at FROM wishlist" --json > ../wishlist-private.json
```

That file holds people's addresses. Keep it out of git and delete it afterwards.

## Go back

- **Broken site:** `npx wrangler rollback`. It restores the last version and leaves the database alone.
- **Then in git:** `git revert -m 1 <merge commit>`, open a pull request and release again.
- **Database:** don't undo a migration by hand. D1 Time Travel can restore a moment, but it also brings back people who left after it. Remove them again.
