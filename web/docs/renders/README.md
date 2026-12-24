# Previews for review

**How they were made.** WeasyPrint, a print renderer, laid out the built pages. The site's own drawing code ran on a Node canvas and filled in the pictures. No browser took part, so treat them as drawings of the pages and not as screenshots.

| Sheet | What it shows |
| --- | --- |
| 1 | Every kind of button at rest, hover, press, focus and not available |
| 2 | The mark at 16, 32 and 64 pixels and in the header. The live drawing is above or first, the refined one below or second |
| 3 | The headline and two shorter ones on a phone |
| 4, 5 | The first view today and after this change |
| 6 | The menu and the footer |
| 7 | The Shots page |
| 8, 9 | Every poster in four shapes, and both carousels. The site's code drew these directly |

Known differences from a browser:

- The focus ring has square corners here. Browsers round it.
- The buttons for the map on the live page look flat here, and the words in the Shots tabs sit too high and have lost their small shapes.
- The cross in the open menu shows as two lines.
- Movement, page transitions and the list of sizes can't be seen.

They are for review only. The build doesn't publish them.
