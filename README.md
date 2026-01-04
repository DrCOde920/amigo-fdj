# Amigo FDJ — Web Replica

A fully client-side replica of the Amigo FDJ lottery game built with HTML, CSS and JavaScript.

## How to run

1. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
2. No server or build steps required — everything runs client-side.

## How to play

- Select exactly 7 numbers from the grid of 1 to 28 by tapping/clicking them.
- Once you have 7 numbers selected the **Draw Numbers** button becomes active.
- Click **Draw Numbers** to run the draw.

## Draw rules

- Each draw randomly picks:
  - 7 **blue** numbers (main draw)
  - 5 **yellow** numbers (bonus draw)
- Blue and yellow numbers are unique across both draws (no duplicates between them).
- Matches are determined by how many of your selected numbers match the **blue** numbers.

## Prizes (in Euros)

- 0–3 matches → **€0**
- 4 matches → **€5**
- 5 matches → **€20**
- 6 matches → **€100**
- 7 matches → **€500**

> Matches are counted only against the main (blue) draw.

## 5-minute draw mechanic

- After a draw completes, a **5-minute countdown** (300 seconds) begins.
- During the countdown:
  - Number selection and the Draw button are disabled.
  - The countdown timer is displayed and updated every second.
- When the countdown completes, the game automatically resets for the next draw.
- If you prefer, press **Play Again** to immediately stop the timer and reset the game for a new selection.

## UI notes

- The UI is mobile-responsive and will reflow the grid for small screens.
- Drawn blues are shown in blue, yellows in yellow, and **matches** are highlighted in a special color.

## Implementation notes

- Everything is implemented in `index.html`, `style.css`, and `script.js`.
- The JavaScript file contains full comments explaining every function and logic block.
- No server-side code is used.

Have fun! 🎯
