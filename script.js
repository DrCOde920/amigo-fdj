/*
  Amigo FDJ Replica - script.js
  All logic runs client-side. Full comments explain each function and logic.
*/

// --- Configuration constants ---
const TOTAL_NUMBERS = 28; // numbers 1..28
const PICK_COUNT = 7; // player must pick exactly 7
const BLUE_DRAW_COUNT = 7; // main draw count
const YELLOW_DRAW_COUNT = 5; // bonus draw count
const COOLDOWN_SECONDS = 300; // 5 minutes between draws

// Prize mapping for number of matches (matches are counted against main blue draw)
const PRIZE_MAP = {
  0: 0,
  1: 0,
  2: 0,
  3: 1, // changed: awarding €1 for 3 matches
  4: 5,
  5: 20,
  6: 100,
  7: 500,
};

// --- DOM references ---
const gridEl = document.getElementById("grid");
const selectedCountEl = document.getElementById("selected-count");
const drawBtn = document.getElementById("draw-button");
const playAgainBtn = document.getElementById("playagain-button");
const messageEl = document.getElementById("message");
const timerDisplayEl = document.getElementById("timer-display");
const drawBlueEl = document.getElementById("draw-blue");
const drawYellowEl = document.getElementById("draw-yellow");
const matchesEl = document.getElementById("matches");
const prizeEl = document.getElementById("prize");

// --- State ---
let selectedNumbers = new Set(); // user's current selected numbers
let blueNumbers = []; // main drawn numbers
let yellowNumbers = []; // bonus drawn numbers
let countdown = null; // countdown interval id
let remainingSeconds = 0; // remaining cooldown seconds
let isLocked = false; // true when countdown is active

// --- Utility functions ---

/**
 * Returns an array with elements [1..TOTAL_NUMBERS]
 */
function createNumberArray() {
  return Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);
}

/**
 * Fisher-Yates shuffle a copy of the input array and returns it.
 */
function shuffleArray(arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Pick 'count' unique random numbers from the provided 'pool' array.
 */
function pickUniqueRandom(pool, count) {
  const shuffled = shuffleArray(pool);
  return shuffled.slice(0, count).sort((a, b) => a - b);
}

// --- DOM & UI functions ---

/**
 * Create the grid cells for numbers 1..TOTAL_NUMBERS
 */
function generateGrid() {
  gridEl.innerHTML = "";
  for (let n = 1; n <= TOTAL_NUMBERS; n++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.textContent = n;
    cell.setAttribute("data-number", n);
    cell.setAttribute("role", "button");
    cell.setAttribute("tabindex", "0");

    // toggle selection when clicked
    cell.addEventListener("click", () => toggleSelect(n));
    // allow keyboard activation
    cell.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleSelect(n);
      }
    });

    gridEl.appendChild(cell);
  }
}

/**
 * Update the UI state for the selected count and button enabling.
 */
function updateSelectionUI() {
  selectedCountEl.textContent = selectedNumbers.size;
  // draw button only enabled when exactly PICK_COUNT numbers are selected and not locked
  drawBtn.disabled = selectedNumbers.size !== PICK_COUNT || isLocked;
  // keep "Play Again" button disabled while cooldown is active
  updatePlayAgainUI();
}

/**
 * Toggle selection of a number. Enforces selection limit and disabled state during countdown.
 */
function toggleSelect(number) {
  if (isLocked) return; // selections disabled during countdown

  const cell = gridEl.querySelector(`[data-number='${number}']`);

  if (selectedNumbers.has(number)) {
    // deselect
    selectedNumbers.delete(number);
    cell.classList.remove("selected");
    messageEl.textContent = "";
  } else {
    // try to select
    if (selectedNumbers.size >= PICK_COUNT) {
      // can't select more than PICK_COUNT
      messageEl.textContent = `You may only select exactly ${PICK_COUNT} numbers.`;
      // small timeout to clear message
      setTimeout(() => {
        if (messageEl.textContent.startsWith("You may only"))
          messageEl.textContent = "";
      }, 2200);
      return;
    }
    selectedNumbers.add(number);
    cell.classList.add("selected");
    messageEl.textContent = "";
  }
  updateSelectionUI();
}

/**
 * Clear any draw highlights and reset number cell classes
 */
function clearHighlights() {
  gridEl.querySelectorAll(".cell").forEach((cell) => {
    cell.classList.remove("draw-blue", "draw-yellow", "match");
    // don't remove 'selected' here (used for resetting vs between-draw highlights)
  });
}

/**
 * Display the drawn numbers as chips under the results area
 */
function displayDrawnLists() {
  drawBlueEl.innerHTML = "";
  drawYellowEl.innerHTML = "";

  blueNumbers.forEach((n) => {
    const chip = document.createElement("span");
    chip.className = "chip blue";
    chip.textContent = n;
    drawBlueEl.appendChild(chip);
  });

  yellowNumbers.forEach((n) => {
    const chip = document.createElement("span");
    chip.className = "chip yellow";
    chip.textContent = n;
    drawYellowEl.appendChild(chip);
  });
}

/**
 * Highlight cells for drawn numbers and matches. Match color overrides draw color.
 */
function highlightDrawResults() {
  // first clear previous draw classes
  clearHighlights();

  // mark blues and yellows
  blueNumbers.forEach((n) => {
    const cell = gridEl.querySelector(`[data-number='${n}']`);
    if (cell) cell.classList.add("draw-blue");
  });
  yellowNumbers.forEach((n) => {
    const cell = gridEl.querySelector(`[data-number='${n}']`);
    if (cell) cell.classList.add("draw-yellow");
  });

  // then highlight matches between selectedNumbers and blueNumbers
  const matches = [...selectedNumbers].filter((x) => blueNumbers.includes(x));
  matches.forEach((n) => {
    const cell = gridEl.querySelector(`[data-number='${n}']`);
    if (cell) {
      // match overrides draw color for clarity
      cell.classList.remove("draw-blue", "draw-yellow");
      cell.classList.add("match");
    }
  });
}

/**
 * Compute prize and display outcome based on matches with the main (blue) draw
 */
function computeAndShowOutcome() {
  const matchCount = [...selectedNumbers].filter((x) =>
    blueNumbers.includes(x)
  ).length;
  matchesEl.textContent = matchCount;
  const prize = PRIZE_MAP[matchCount] ?? 0;
  prizeEl.textContent = `€${prize}`;
}

// --- Draw & Timer logic ---

/**
 * Perform a draw: pick blue and yellow numbers, highlight results and start cooldown timer.
 * Requires selectedNumbers.size === PICK_COUNT.
 */
function drawNumbers() {
  if (isLocked) return; // can't draw while locked
  if (selectedNumbers.size !== PICK_COUNT) {
    messageEl.textContent = `Please select exactly ${PICK_COUNT} numbers before drawing.`;
    return;
  }

  // Build pool of numbers
  const pool = createNumberArray();

  // Pick unique blue numbers
  blueNumbers = pickUniqueRandom(pool, BLUE_DRAW_COUNT);

  // Remove blue numbers from pool for bonus draw to ensure uniqueness across both draws
  const remainingPool = pool.filter((n) => !blueNumbers.includes(n));

  // Pick unique yellow numbers from remaining pool
  yellowNumbers = pickUniqueRandom(remainingPool, YELLOW_DRAW_COUNT);

  // Display and highlight draws
  displayDrawnLists();
  highlightDrawResults();

  // compute matches and prize
  computeAndShowOutcome();

  // Start the cooldown timer and lock selections
  startCooldown(COOLDOWN_SECONDS);
}

/**
 * Start a countdown in seconds. Disables UI interactions during countdown and
 * automatically resets the game when countdown reaches zero.
 */
function startCooldown(seconds) {
  // clear existing timer if any
  stopCooldown();

  remainingSeconds = seconds;
  // persist the cooldown expiry so reloads can't bypass the timer
  localStorage.setItem(
    "amigoCooldownUntil",
    String(Date.now() + seconds * 1000)
  );
  isLocked = true;
  document.body.classList.add("locked");
  updateSelectionUI(); // this will disable draw button
  updateTimerDisplay();

  countdown = setInterval(() => {
    remainingSeconds -= 1;
    updateTimerDisplay();

    if (remainingSeconds <= 0) {
      // Timer done: stop and reset game for next draw
      stopCooldown();
      // auto reset for the next draw
      resetForNextDraw();
    }
  }, 1000);
}

/**
 * Stop cooldown timer (if running) and unlock UI. Does not automatically reset all game state.
 */
function stopCooldown() {
  if (countdown) {
    clearInterval(countdown);
    countdown = null;
  }
}

/**
 * Format remaining seconds to MM:SS and show it in the UI
 */
function updateTimerDisplay() {
  const mins = Math.floor(remainingSeconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (remainingSeconds % 60).toString().padStart(2, "0");
  timerDisplayEl.textContent = `${mins}:${secs}`;
}

/**
 * Format seconds into MM:SS for messages
 */
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

/**
 * Update Play Again button disabled state
 */
function updatePlayAgainUI() {
  playAgainBtn.disabled = isLocked;
}

/**
 * Reset the state *for the next draw* (automatic after countdown):
 * - clear selections
 * - clear draw highlights
 * - clear results
 * - unlock UI
 */
function resetForNextDraw() {
  // Clear selection
  selectedNumbers.clear();
  gridEl
    .querySelectorAll(".cell")
    .forEach((c) => c.classList.remove("selected"));

  // Clear draws and results
  clearHighlights();
  blueNumbers = [];
  yellowNumbers = [];
  drawBlueEl.innerHTML = "";
  drawYellowEl.innerHTML = "";
  matchesEl.textContent = "0";
  prizeEl.textContent = "€0";
  messageEl.textContent = "";

  // Unlock UI
  isLocked = false;
  document.body.classList.remove("locked");
  // remove persisted cooldown so page reloads won't see an active timer
  localStorage.removeItem("amigoCooldownUntil");
  remainingSeconds = 0;
  timerDisplayEl.textContent = "--:--";
  updateSelectionUI();
}

/**
 * Manual Play Again: user may request a reset, but this cannot cancel an active cooldown.
 */
function playAgain() {
  if (isLocked && remainingSeconds > 0) {
    messageEl.textContent = `Please wait ${formatTime(
      remainingSeconds
    )} before playing again.`;
    return;
  }

  stopCooldown();
  resetForNextDraw();
}

/**
 * Initialize UI, generate grid and hookup event handlers
 */
function init() {
  generateGrid();
  updateSelectionUI();

  // restore persisted cooldown if it exists and is still active
  const stored = localStorage.getItem("amigoCooldownUntil");
  if (stored) {
    const until = parseInt(stored, 10);
    const now = Date.now();
    if (until > now) {
      const secs = Math.ceil((until - now) / 1000);
      startCooldown(secs);
    } else {
      // expired, clear stored value
      localStorage.removeItem("amigoCooldownUntil");
    }
  }

  drawBtn.addEventListener("click", drawNumbers);
  playAgainBtn.addEventListener("click", playAgain);

  // Initialize timer display
  timerDisplayEl.textContent = "--:--";
}

// Run initialization on page load
init();
