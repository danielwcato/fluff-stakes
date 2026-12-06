# The Fluff Stakes

A silkie race from Cato's Folly, played at **https://catosfolly.com/fluff-stakes/**.

This repository holds the code that runs on that page, file for file as it is served, so that anyone can check
how a winner is picked. It is published for reading; see [LICENSE](LICENSE).

## How a winner is picked

1. **Every silkie has the same chance.** All silkies race with identical ratings, so the result is luck alone.
2. **One number decides the race.** When a race starts, the page asks the browser's secure random generator
   (`crypto.getRandomValues`) for a draw number from 1 to 4,294,967,295. See `rand32()` and `randBelow()` in
   `js/race.js` (values that would make some results more likely than others are thrown away and drawn again),
   and the line that makes the draw in `begin()` in `js/stats.js`.
3. **The race is worked out from that number.** The draw number seeds a small repeatable generator (`mulberry32()`
   in `js/model.js`), and the race model in the same file (`newRace()`, `startRace()`, `step()`) runs the whole race
   from it in fixed steps of 1/60 of a second. The same draw number always gives the same race, which is how a
   replay works.
4. **Lanes are shuffled the same way.** Shuffle lanes is a Fisher-Yates shuffle over `randBelow()`
   (`shuffleLanes()` in `js/race.js`).

The race runs in your browser. The winner is the first silkie across the finish line of the simulated race; the
confetti, colours and commentary are decoration and have no part in the result.

## What this does not cover

The code shows that each race is drawn fairly. It cannot show how a race was run on the day: the person running a
race chooses who is entered, and can start a new race or call one off.

## Where things are

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | The page and how it looks |
| `js/model.js` | The race model: every rule of how a silkie runs |
| `js/race.js` | The secure draw, lane shuffling, the race card |
| `js/stats.js` | Starting a race, results, winners, records |
| `js/` (the rest) | Drawing, the header, the menu, the race call, the winner card |
| `fonts/` | The two fonts and their licences |
| `img/` | The worn-ink picture for the winner card's OFFICIAL stamp |

## Running it yourself

Serve this folder with any static web server and open `index.html`, for example:

    python3 -m http.server 8000

Nothing is installed or built, and the page loads nothing from other sites.
