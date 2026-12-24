# Words on the website

What each important line says, why, and where the app proves it. Written on December 24, 2026.

## The headline

At 390 pixels the lines break like this.

| | Headline | Lines on a phone | Why |
| --- | --- | --- | --- |
| **Used** | See where you are on your train journey. | See where you / are on your / train journey. | Says what a person gets, in words they would use. It is true of the app in both modes |
| Shorter | Follow your train journey. | Follow your / train journey. | One line less. But "follow" can sound like tracking a real train on a live feed, which the app doesn't do |
| Shorter | Your train journey, on a map. | Your train / journey, on a / map. | Names a thing and not a use for it. One word is left alone on the last line |

The paragraph below it does the rest: follow, check, arrive, no account, **coming soon to Android**. The button says "Join the wishlist".

## Claims and their proof

Paths start at the top folder of the repository.

| The website says | The app |
| --- | --- |
| Start from your location, a station or a point on the map | `src/components/PlannerScreen.tsx` |
| Speed, distance left and an estimate of the time left | `src/hooks/useJourney.ts`, `src/lib/geo.ts` |
| A moving preview when GPS isn't used | `src/hooks/useJourney.ts` |
| Window View and a soft rail sound | `src/components/WindowScreen.tsx`, `src/lib/audio.ts` |
| Three map styles | `src/components/JourneyMap.tsx` |
| Ten large stations in India are built in | `src/data/stations.ts` |
| The last route is already filled in | `src/App.tsx` |
| We don't receive your location | There is no server for the app in this repository |

`tests/site.mjs` reads the app's code for the claims that code can prove, so a change in the app can fail the website's tests.

## Never said

A reserved seat, a live railway feed, a promised arrival time, a date, a price, a download, a number of users or an iPhone version. The page says plainly that the time left is an estimate and that the line is not the real track.
