# Windowseat website design

This file covers the website only. The app has its own look, and nothing here changes it.

## The idea

A railway map that someone drew with markers on white paper, and that kept moving. One canvas carries the home page: one platform up close, then the network around it, then a journey, then the window.

**The one main action** is joining the wishlist. It is blue, and blue is used for nothing decorative.

## Choices and reasons

| Part | Choice | Why |
| --- | --- | --- |
| Canvas | Neutral white, `#ffffff`, with faint gray fibers | The color comes from the ink. A test fails if any paper turns cream |
| Press color | Blue, `#1f558f` | Calm, and easy to tell from the red train |
| Words and people | Ink, `#1b1c1f` | Passengers are the only other black things |
| Titles | Hammersmith One | Painted station signs. One weight |
| Reading | Cabin | The same family of ideas, easier in long text |
| Depth | None. A slip is a second sheet with a pen outline | Shadows would gray the paper |
| Accents | One railway color for the shapes of each section. Never for words or controls | You can tell where you are, and blue still means press |
| Header | Name left, links right, not sticky | Few places to go, and the drawing needs the room |
| Geography | An invented country with ten network lines and three branches | No real map is copied |

Values live in `src/tokens.json`. Drawing colors live in `PAL` in `src/art/ink.mjs` and match the line tokens.

## The pen

- A line has two edges that wander apart from each other. Width changes by up to 10%.
- Each line is several strokes. Where one starts on another, a dark knot shows.
- Ink multiplies with the paper and with other ink. White paper leaves the color as it is named.
- Up close, a carriage shows streaks, and now and then a slit of bare paper. They change with each drawing.
- A train erases the ink around it by about 4.5 units on each side. It cuts its own line and any line it crosses. Water stays, because it is on a lower sheet.
- A carriage is 35 by 18.5 units with a 5.5 gap. Both ends sit on the line, so each one has its own angle.
- A passenger is a seven sided dot. It is never a perfect circle.

## Motion

- Twelve drawings a second for trains, people and edges. The camera draws on every frame, and only while it moves.
- **Trains and people travel. Words don't.**
- Passengers are never created, removed or faded.
- Reduced motion or "Pause drawings": no running clock. Each scene rests on one finished picture with a train in view.
- Nothing draws out of view or in a hidden tab. A slow device gets a softer picture, not a slower one.

### The opening

| Time | What happens |
| --- | --- |
| 0 to about 4.5 seconds | Close on one platform, a little tilted. People gather and board |
| To about 11 seconds | The train leaves. The camera stays with its last carriage around the bend |
| 3.2 seconds more | It draws back to show the network, and stops |

**The camera has one owner at a time.** `story` plays the opening. `yours` starts with the first drag, pinch, key or button, and nothing moves the camera after that. `rest` means it stands still. The opening plays again only when someone asks.

A finger that moves up or down always scrolls the page. The mouse wheel does too. Only a pinch zooms.

### The journey

- Scrolling chooses a place in the story. The train follows and slows down into it. Scroll back and it goes back.
- The window grows out of the carriage. The two passengers sway, and now and then one leans over to point something out.

### The station at the foot of every page

Two tracks share one platform. A train slows, people get off, others board, it leaves and the platform settles. The next one comes about a quarter of a minute later. The links below never move.

### Why there is no shader

We looked for a scene where one would help. The drawings need hard, uneven edges and flat ink, which a 2D canvas already gives. A shader would add a second drawing system and more work for a phone, and the picture would not be better.

## Shapes that explain

| Place | Drawing | It says |
| --- | --- | --- |
| What it does | A line with a stop for each thing, and a dashed siding that ends at buffers | This works. This track is closed |
| Privacy | A train that goes around inside a phone | It stays on your device |
| Questions | A question mark drawn as a line, with a passenger as its point | Someone is waiting for an answer |
| Wishlist | A train with a ring around one free seat. It fills when the address is saved | That seat is yours |
| Terms | A punched ticket | What you agree to |
| Security | A closed gate, and a train that waits | We check before anything passes |
| Accessibility | Raised dots along a platform edge | Help that you can feel |
| Leave the list | One passenger who walks away | You can go at any time |
| 404 | A line that ends at the buffers | There is nothing further |

They are in `src/art/scenes.mjs`. Each one covers its box, so a phone sees less of the line and the same large cars.

## Layout

- Two columns from 53.75rem, or on a short wide screen. `home.css` and `ride.mjs` ask the same question.
- On a phone the map is as wide as the screen and takes all the height that the words leave. On a wide screen it runs off three sides, and fades before it reaches the words.
- Words over a drawing always sit on a slip.
- Long text is at most 38rem wide. Controls are at least 2.75rem high.

## Words

Simple English with a little warmth. No en or em dashes. No dates, numbers of users or claims that we can't show. Say "preview" when it is a preview.

## Don't

- Straighten an edge, warm the paper or put a word in a line color.
- Let two things move the camera.
- Put names of real railways on the drawing.
- Move a button, a field or a paragraph.
- Use a film, a photo or someone else's artwork.
