# Website playbook record

From the [GattyWorks website playbook](https://github.com/gattyworks/website-playbook), version of December 24, 2026.

- **For whom:** people who travel by train and would like to look out of the window. Not confirmed.
- **What they can do here:** see the idea in one moving drawing, follow a train, and ask to be told about the launch.
- **The one main action:** join the wishlist.
- **What must stay as it is:** the Android app, any iOS version and the app's design.
- **What we must not claim:** a release date, a download, a price, numbers of users, live timetables, real tracks or an iPhone version.
- **Writing style:** Simple English
- **Pages left out, and why:** Shots, because there are no approved product pictures. About, because no facts about the people were given. Contact page, because an email link in the footer is enough. Copying notice, because the repository is under MIT.
- **Repository:** public.

| # | Step | Status | Why, and the evidence | Still open |
| --- | --- | --- | --- | --- |
| 1 | Understand | done | Read the app: features, limits and what it sends. The owner's brief of December 24, 2026 | The first line above |
| 2 | Identity and design guide | done | Second pass on December 24, 2026: white paper, crisper ink, one accent for each section. `DESIGN.md`, `/design`, a kit that a test opens | Owner's eye. Design prompt is off, the playbook's default |
| 3 | Core pages and components | doing | Home, 404, forms and shared parts. Tests for names, headings and links | Look at 320 to 2560px in a real browser |
| 4 | Blog | done | Four notes, search, two layouts, a train beside the headings | Scheduling left out: posts go live by a merge |
| 5 | Motion | doing | Tests for the opening, the camera's owner, the footer station, reduced motion, pause and focus | Watch it on a phone. `smooth.mjs` |
| 6 | Images | done | All made by `npm run art` from our own code. Seven previews | See a shared link in a real chat |
| 7 | Policy pages | done | Facts below | Owner to confirm the points below |
| 8 | Forms | doing | 12 tests in Cloudflare's local runtime | One real request on the live site |
| 9 | Search and answers | done | Titles, addresses, sitemap, feed, `llms.txt`, 404 | Search Console, `cold-reader` |
| 10 | Reviews | doing | Tests, a static layout check and still frames only | All browser reviews, screen readers, Safari |
| 11 | Release | ask | `docs/deploy.md` | Codex reviews, merges and deploys |

## Facts behind the policy pages

| Fact | Source | Page |
| --- | --- | --- |
| Email, consent version and time are stored | `migrations/0001_wishlist.sql`, a test | Privacy |
| IP address is counted for about a minute and not stored | `worker/wishlist.mjs`, `wrangler.jsonc` | Privacy |
| One value in the browser, the pause choice | `src/client/clock.mjs`, a test | Privacy |
| No outside scripts, fonts or analytics | `_headers` in `build.mjs`, a test | Privacy |
| The app sends searches of three letters or more to Nominatim | `src/hooks/usePlaceSearch.ts` in the app | Privacy |
| The app loads map pictures from OpenStreetMap, OpenStreetMap France, CARTO or Google | `src/components/JourneyMap.tsx` in the app | Privacy, Credits |
| The app loads fonts from Google Fonts | `src/index.css` in the app | Privacy |
| The app saves the last route on the phone | `src/App.tsx` in the app | Privacy |
| MIT license, public repository | `LICENSE` | Terms |

## For the owner to confirm

- `hello@gattyworks.com` is the right address for privacy and security reports, and someone reads it.
- The list is kept until people leave or the list closes.
- `ai-train=no` in `robots.txt`, the playbook's default.
- No paid rewards for security reports.

## Decisions

- December 24, 2026, owner, second pass: neutral white paper on every page, a much larger map on phones that shows cars and people, an opening that starts close and draws back, a camera that the visitor can take, a station as the footer, and an explaining shape for each page. Keep the journey and the window with its two passengers.
- December 24, 2026, builder: no shader. The reason is in `DESIGN.md`.
- December 24, 2026, owner: warm paper, live marker drawings, an original geography, no reference files in git or on the site, no en or em dashes, no outbound mail.
- December 24, 2026, owner: Codex does browser QA, Cloudflare setup, review, merge and deploy. The builder uses no browser.
- December 24, 2026, builder: no Turnstile, so nothing outside the site loads. `docs/deploy.md` says when to add it.
