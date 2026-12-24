# Windowseat website design

This file covers the website only. The app has its own look, and nothing here changes it.

## The idea

A railway map that someone drew with markers on thick paper, and that kept moving. One canvas carries the home page: the whole network first, then one train, then the window.

**The one main action** is joining the wishlist. It is blue, and blue is used for nothing decorative.

## Choices and reasons

| Part | Choice | Why |
| --- | --- | --- |
| Canvas | Warm fibrous paper, `#eadfca` | Window light, not screen light |
| Press color | Blue, `#275280` | Calm, and easy to tell from the red train |
| Words and people | Ink, `#231b17` | Passengers are the only other black things |
| Titles | Hammersmith One | Painted station signs. One weight |
| Reading | Cabin | The same family of ideas, easier in long text |
| Depth | Cut paper. A slip has a thin shadow, and nothing floats | It should feel like a desk |
| Header | Name left, links right, not sticky | Few places to go, and the drawing needs the room |
| Geography | An invented country with ten network lines and three branches | No real map is copied |

Values live in `src/tokens.json`. Drawing colors live in `PAL` in `src/art/ink.mjs` and match the line tokens.

## The pen

- A line has two edges that wander apart from each other. Width changes by up to 10%.
- Each line is several strokes. Where one starts on another, a dark knot shows.
- Ink multiplies with the paper and with other ink. `lift()` brightens the color first, so the result on paper is the named color.
- A train erases the ink around it by about 4.5 units on each side. It cuts its own line and any line it crosses. Water stays, because it is on a lower sheet.
- A carriage is 35 by 18.5 units with a 5.5 gap. Both ends sit on the line, so each one has its own angle.
- A passenger is a seven sided dot. It is never a perfect circle.

## Motion

- Twelve drawings a second for trains, people and edges. The camera draws on every frame, and only while it moves.
- **Trains and people travel. Words don't.**
- Scrolling chooses a place in the story. The train follows and slows down into it. Scroll back and it goes back.
- Passengers are never created, removed or faded.
- The wishlist train boards while the form sends. It leaves only after the server says the address is saved.
- Finding a train takes 1.5 seconds. Going back takes 1.05 and can start halfway.
- Reduced motion or "Pause drawings": no running clock. Each part of the story has one finished still picture.
- Nothing draws out of view or in a hidden tab. A slow device gets a softer picture, not a slower one.

## Layout

- Two columns from 53.75rem, or on a short wide screen. `home.css` and `ride.mjs` ask the same question.
- Words over a drawing always sit on a slip, except in the first view, where the map keeps to its own side.
- Long text is at most 38rem wide. Controls are at least 2.75rem high.

## Words

Simple English with a little warmth. No en or em dashes. No dates, numbers of users or claims that we can't show. Say "preview" when it is a preview.

## Don't

- Straighten an edge, add a gradient or put a word in a line color.
- Put names of real railways on the drawing.
- Move a button, a field or a paragraph.
- Use a film, a photo or someone else's artwork.
