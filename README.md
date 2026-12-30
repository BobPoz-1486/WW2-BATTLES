# WW2 Battles

A first-person World War II game you play in the browser, one battle per page. Each page is a single HTML file using three.js, with nothing to install.

| File | Battle |
|---|---|
| `index.html` | Pearl Harbor, 7 Dec 1941: anti-aircraft gunner on USS Nevada, then P-40 fighter pilot |
| `midway.html` | Midway, 4 June 1942: the search, the dive, the last carrier |
| `dday.html` | D-Day, 6 June 1944: paratrooper drop at night, then Omaha Beach |
| `pointe.html` | Pointe du Hoc, 6 to 8 June 1944: the cliff, the guns, hold on |
| `carentan.html` | Carentan, June 1944: the causeway, the town, the counterattack |
| `stalingrad.html` | Stalingrad, 1942–43: across the Volga, the house on the square, the last push |
| `bastogne.html` | Bastogne, Dec 1944: the foxhole line, the supply drop, Christmas Day |
| `alamein.html` | El Alamein, October and November 1942: the minefield, the gun line, the breakout |
| `iwo.html` | Iwo Jima, February 1945: the black sand, the caves, the flag |
| `berlin.html` | Berlin, April 1945: Seelow Heights, into the city, the Reichstag |

## How to play

Open any of the HTML files in a browser. It works with a keyboard and mouse or on a phone or tablet with touch buttons. On GitHub Pages, `index.html` (Pearl Harbor) is the front page.

## Settings

Each game has a `CONFIG` section near the top of its file for difficulty, scoring, medals and picture settings (`CONFIG.polish`).

## Source

`src/` holds the pieces each page is built from, plus the Python scripts that put them together. The scripts still point at the folders they were made in, so change the paths at the top of each script before running one.

## Credits

Some pieces come from the Cozy Game Kit (MIT License, Copyright (c) 2026 GENERAL009). The license text is in each `src/*/LICENSE.txt`. three.js is loaded from cdnjs.
