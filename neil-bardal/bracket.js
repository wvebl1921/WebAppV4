// Triger deploy
// ============================================
// NEIL BARDAL TEST - ADMIN LOCK ROLLOUT
// Race to 400 - 31 Matches
// ============================================

const RACE_TO = 400;
const STORAGE_KEY = "neil-bardal";

const LOAD_URL = "/.netlify/functions/loadScoreBardal";
const SAVE_URL = "/.netlify/functions/saveScoreBardal";
const ADMIN_AUTH_URL = "/.netlify/functions/verifyBardalAdmin";

const REFRESH_SECONDS = 60;

const ALL_MATCHES = [
  "m1","m2","m3","m4","m5","m6","m7","m8",
  "m9","m10","m11","m12","m13","m14","m15","m16",
  "r1","r2","r3","r4","r5","r6","r7","r8",
  "q1","q2","q3","q4",
  "s1","s2","f1"
];

const ADVANCEMENT_MATCHES = ALL_MATCHES.filter(
  id => !id.startsWith("m")
);

// ============================================
// STATE
// ============================================

let adminToken = null;
let adminExpiresAt = 0;
let adminEditingMatch = null;
let adminOriginalValues = null;
let adminSaving = false;

const pendingTimers = {};
const playerNameTimers = {};

const unsaved = new Set();
const lockedMatches = new Set();
const finalizingMatches = new Set();

const matchRequestQueues = new Map();
const nameVersions = new Map();
const latestSavedNames = new Map();

let sheetLoaded = false;
let loadInProgress = false;

// ============================================
// STYLES
// ============================================

document.head.insertAdjacentHTML("beforeend", `
<style>

.save-status {
  font-size: 11px;
  text-align: center;
  padding: 3px;
  min-height: 14px;
  color: #666;
}

.save-status.saved {
  color: #176b35;
  font-weight: bold;
}

.save-status.error {
  color: #b00020;
  font-weight: bold;
}

.bracket-wrapper {
  overflow-anchor: none;
}

#loadWarning {
  display: none;
  text-align: center;
  color: #b00020;
  font-weight: bold;
  margin-bottom: 10px;
}

.complete-match-button,
.admin-edit-button,
.admin-save-button,
.admin-cancel-button {
  display: block;
  width: calc(100% - 12px);
  margin: 8px auto;
  padding: 8px 5px;
  border: 0;
  border-radius: 5px;
  color: white;
  font-size: 12px;
  font-weight: bold;
  cursor: pointer;
}

.complete-match-button,
.admin-save-button {
  background: #176b35;
}

.complete-match-button:disabled {
  background: #777;
  cursor: default;
}

.admin-edit-button {
  background: #2459a6;
}

.admin-cancel-button {
  background: #777;
}

.admin-edit-button[hidden],
.admin-save-button[hidden],
.admin-cancel-button[hidden] {
  display: none;
}

#adminPanel {
  box-sizing: border-box;
  max-width: 520px;
  margin: 8px auto 14px;
  padding: 12px;
  border: 1px solid #9fb6cf;
  border-radius: 8px;
  background: #eef5ff;
  color: #17324d;
  font-size: 13px;
  text-align: center;
}

#adminPanel label {
  display: block;
  font-weight: bold;
  margin-bottom: 5px;
}

#adminPanel input {
  width: 210px;
  max-width: 100%;
  padding: 7px;
  margin: 4px;
}

#adminPanel button {
  padding: 8px 12px;
  margin: 4px;
  border: 0;
  border-radius: 5px;
  background: #2459a6;
  color: white;
  font-weight: bold;
  cursor: pointer;
}

#adminPanel [hidden] {
  display: none;
}

#adminMessage {
  min-height: 16px;
  margin-top: 6px;
}

.match.admin-editing {
  outline: 3px solid #2459a6;
  outline-offset: 2px;
}

button:focus-visible,
input:focus-visible {
  outline: 3px solid #ffcc00;
  outline-offset: 2px;
}

</style>
`);

// ============================================
// MATCH TEMPLATE
// ============================================

function createMatch(id, p1, p2, isRound1 = false) {

  return `
  <div class="match" id="${id}">

    <div class="race">
      Race to ${RACE_TO}
    </div>

    <div class="player-wrap">

      <div class="player">
        <span id="${id}p1">
          ${isRound1 ? p1.name : p1}
        </span>

        <input
          class="score"
          id="${id}s1"
          type="number"
          inputmode="numeric"
          min="0"
        >
      </div>

      ${isRound1 ? `
        <div class="phone">${p1.phone}</div>
        <div class="handicap">
          HCP: ${p1.handicap}
        </div>
      ` : ""}

      <input
        class="breaks"
        id="${id}b1"
        type="text"
        placeholder="Breaks"
      >

    </div>

    <div class="player-wrap">

      <div class="player">
        <span id="${id}p2">
          ${isRound1 ? p2.name : p2}
        </span>

        <input
          class="score"
          id="${id}s2"
          type="number"
          inputmode="numeric"
          min="0"
        >
      </div>

      ${isRound1 ? `
        <div class="phone">${p2.phone}</div>
        <div class="handicap">
          HCP: ${p2.handicap}
        </div>
      ` : ""}

      <input
        class="breaks"
        id="${id}b2"
        type="text"
        placeholder="Breaks"
      >

    </div>

    <div
      class="save-status"
      id="${id}status"
      aria-live="polite"
    ></div>

  </div>`;
}

// ============================================
// BUILD ALL 31 MATCHES
// ============================================

for (let i = 0; i < 16; i++) {
  document.getElementById("round1")
    .insertAdjacentHTML(
      "beforeend",
      createMatch(
        `m${i + 1}`,
        PLAYERS[i * 2],
        PLAYERS[i * 2 + 1],
        true
      )
    );
}

for (let i = 0; i < 8; i++) {
  document.getElementById("round2")
    .insertAdjacentHTML(
      "beforeend",
      createMatch(`r${i + 1}`, "Winner", "Winner")
    );
}

for (let i = 0; i < 4; i++) {
  document.getElementById("quarters")
    .insertAdjacentHTML(
      "beforeend",
      createMatch(`q${i + 1}`, "Winner", "Winner")
    );
}

for (let i = 0; i < 2; i++) {
  document.getElementById("semis")
    .insertAdjacentHTML(
      "beforeend",
      createMatch(`s${i + 1}`, "Winner", "Winner")
    );
}

document.getElementById("final").innerHTML =
  createMatch("f1", "Winner", "Winner");

// ============================================
// ADMIN PANEL
// ============================================

document.getElementById("progressContainer")
  .insertAdjacentHTML("beforebegin", `

  <section
    id="adminPanel"
    aria-label="Bardal TEST administrator controls"
  >

    <div id="adminLoginControls">

      <label for="adminPassword">
        Administrator Login
      </label>

      <input
        id="adminPassword"
        type="password"
        autocomplete="current-password"
        placeholder="Administrator password"
      >

      <button
        id="adminLoginButton"
        type="button"
      >
        Admin Login
      </button>

    </div>

    <div id="adminSessionControls" hidden>

      <strong>
        Administrator authorized (TEST)
      </strong>

      <span id="adminTimer"></span>

      <button
        id="adminLogoutButton"
        type="button"
      >
        Log Out
      </button>

    </div>

    <div
      id="adminMessage"
      role="status"
      aria-live="polite"
    >
      Locked matches can be corrected after login.
    </div>

  </section>
`);

document.getElementById("progressContainer")
  .insertAdjacentHTML(
    "beforebegin",
    `<div id="loadWarning">
      Couldn't load the latest results.
      Showing what this device last saw.
    </div>`
  );

// ============================================
// WINNER LOGIC
// ============================================

function getWinner(id) {

  const p1 = document.getElementById(id + "p1")
    ?.textContent.trim();

  const p2 = document.getElementById(id + "p2")
    ?.textContent.trim();

  if (p1 === "BYE") return p2;
  if (p2 === "BYE") return p1;

  const s1 = parseInt(
    document.getElementById(id + "s1")?.value,
    10
  ) || 0;

  const s2 = parseInt(
    document.getElementById(id + "s2")?.value,
    10
  ) || 0;

  if (s1 >= RACE_TO && s1 > s2) return p1;
  if (s2 >= RACE_TO && s2 > s1) return p2;

  return null;
}

function realWinner(id) {
  const winner = getWinner(id);
  return winner && winner !== "Winner"
    ? winner
    : null;
}

// ============================================
// PLAYER ADVANCEMENT
// ============================================

function setPlayer(id, position, name) {

  const element = document.getElementById(
    id + position
  );

  if (element) {
    element.textContent = name || "Winner";
  }
}

function calculate() {

  const previousNames = sheetLoaded
    ? snapshotAdvancementNames()
    : null;

  for (let i = 1; i <= 8; i++) {
    setPlayer(
      `r${i}`,
      "p1",
      realWinner(`m${i * 2 - 1}`)
    );

    setPlayer(
      `r${i}`,
      "p2",
      realWinner(`m${i * 2}`)
    );
  }

  for (let i = 1; i <= 4; i++) {
    setPlayer(
      `q${i}`,
      "p1",
      realWinner(`r${i * 2 - 1}`)
    );

    setPlayer(
      `q${i}`,
      "p2",
      realWinner(`r${i * 2}`)
    );
  }

  for (let i = 1; i <= 2; i++) {
    setPlayer(
      `s${i}`,
      "p1",
      realWinner(`q${i * 2 - 1}`)
    );

    setPlayer(
      `s${i}`,
      "p2",
      realWinner(`q${i * 2}`)
    );
  }

  setPlayer("f1", "p1", realWinner("s1"));
  setPlayer("f1", "p2", realWinner("s2"));

  document.getElementById("championName")
    .textContent = realWinner("f1") || "TBD";

  updateProgress();
  saveScores();

  if (previousNames && !adminEditingMatch) {
    queueAdvancementChanges(previousNames);
  }
}

// ============================================
// PROGRESS BAR
// ============================================

function updateProgress() {

  let done = 0;

  ALL_MATCHES.forEach(id => {

    const complete = !!realWinner(id);
    const box = document.getElementById(id);

    if (box) {
      box.classList.toggle("complete", complete);
    }

    if (complete) done++;
  });

  document.getElementById("progressText")
    .textContent =
      `Tournament Progress: ${done} / ${ALL_MATCHES.length} Matches Complete`;

  document.getElementById("progressFill")
    .style.width =
      Math.round(done / ALL_MATCHES.length * 100) + "%";
}

// ============================================
// LOCAL BACKUP
// ============================================

function saveScores() {

  const scores = {};

  document.querySelectorAll(".score, .breaks")
    .forEach(box => {
      scores[box.id] = box.value;
    });

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(scores)
    );
  } catch (error) {}
}

function loadScores() {

  let scores = {};

  try {
    scores = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "{}"
    );
  } catch (error) {}

  document.querySelectorAll(".score, .breaks")
    .forEach(box => {

      if (scores[box.id] !== undefined) {
        box.value = scores[box.id];
      }
    });

  calculate();
}

// ============================================
// STATUS MESSAGES
// ============================================

function setStatus(id, state, text) {

  const element = document.getElementById(
    id + "status"
  );

  if (!element) return;

  element.className = "save-status " + state;
  element.textContent = text;

  element.onclick =
    state === "error" &&
    !lockedMatches.has(id) &&
    adminEditingMatch !== id
      ? () => saveMatchToSheet(id)
      : null;
}

// ============================================
// MATCH DATA
// ============================================

function getMatchPayload(id) {

  return {
    matchId: id,

    player1:
      document.getElementById(id + "p1")
        ?.textContent.trim() || "",

    player2:
      document.getElementById(id + "p2")
        ?.textContent.trim() || "",

    score1:
      document.getElementById(id + "s1")
        ?.value || "",

    score2:
      document.getElementById(id + "s2")
        ?.value || "",

    breaks1:
      document.getElementById(id + "b1")
        ?.value || "",

    breaks2:
      document.getElementById(id + "b2")
        ?.value || ""
  };
}

// ============================================
// SECURE POST
// ============================================

async function postJson(url, payload) {

  const response = await fetch(url, {
    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify(payload)
  });

  const result = await response.json()
    .catch(() => ({}));

  if (!response.ok || result.success !== true) {
    throw new Error(
      result.error ||
      "Server replied " + response.status
    );
  }

  return result;
}

// ============================================
// PER-MATCH REQUEST SEQUENCING
// ============================================

function queueMatchRequest(
  matchId,
  action = "save",
  overrides = {}
) {

  const previous =
    matchRequestQueues.get(matchId) ||
    Promise.resolve();

  const request = previous
    .catch(() => {})
    .then(async () => {

      if (
        action === "save" &&
        (
          lockedMatches.has(matchId) ||
          finalizingMatches.has(matchId) ||
          adminEditingMatch === matchId
        )
      ) {
        return {
          success: true,
          skipped: true
        };
      }

      const payload = {
        ...getMatchPayload(matchId),
        action,
        ...overrides
      };

      return postJson(SAVE_URL, payload);
    });

  matchRequestQueues.set(matchId, request);

  request.finally(() => {

    if (matchRequestQueues.get(matchId) === request) {
      matchRequestQueues.delete(matchId);
    }

  }).catch(() => {});

  return request;
}

// ============================================
// SAVE MATCH
// ============================================

async function saveMatchToSheet(id) {

  clearTimeout(pendingTimers[id]);

  if (
    lockedMatches.has(id) ||
    finalizingMatches.has(id) ||
    adminEditingMatch === id
  ) {
    return null;
  }

  setStatus(id, "", "Saving…");

  try {

    const result = await queueMatchRequest(
      id,
      "save"
    );

    if (result.skipped) return result;

    unsaved.delete(id);

    if (result.locked === true) {
      applyMatchLockedState(id, true);
    }

    setStatus(id, "saved", "✓ Saved");

    setTimeout(() => {
      const element = document.getElementById(
        id + "status"
      );

      if (element?.classList.contains("saved")) {
        setStatus(id, "", "");
      }
    }, 4000);

    return result;

  } catch (error) {

    console.error("Bardal Save Error:", error);

    setStatus(
      id,
      "error",
      "Not saved - tap here to retry"
    );

    return null;
  }
}

// ============================================
// ADMINISTRATOR SESSION
// ============================================

function sessionValid() {

  return !!adminToken &&
    Date.now() < adminExpiresAt;
}

function adminMessage(text) {

  document.getElementById("adminMessage")
    .textContent = text;
}

function renderAdminControls() {

  const valid = sessionValid();

  if (!valid) {
    adminToken = null;
    adminExpiresAt = 0;
  }

  document.getElementById("adminLoginControls")
    .hidden = valid;

  document.getElementById("adminSessionControls")
    .hidden = !valid;

  document.getElementById("adminTimer")
    .textContent = valid
      ? ` (${Math.max(
          0,
          Math.ceil(
            (adminExpiresAt - Date.now()) / 1000
          )
        )}s left)`
      : "";

  ALL_MATCHES.forEach(id => {

    const edit = document.getElementById(
      id + "adminEditButton"
    );

    const save = document.getElementById(
      id + "adminSaveButton"
    );

    const cancel = document.getElementById(
      id + "adminCancelButton"
    );

    if (edit) {
      edit.hidden = !(
        valid &&
        lockedMatches.has(id) &&
        adminEditingMatch === null
      );
    }

    if (save) {
      save.hidden = adminEditingMatch !== id;
      save.disabled = adminSaving;
    }

    if (cancel) {
      cancel.hidden = adminEditingMatch !== id;
      cancel.disabled = adminSaving;
    }
  });
}

// ============================================
// MATCH LOCKING
// ============================================

function applyMatchLockedState(id, locked) {

  if (finalizingMatches.has(id)) return;

  if (locked) {
    lockedMatches.add(id);
  } else {
    lockedMatches.delete(id);
  }

  if (adminEditingMatch !== id) {

    ["s1","s2","b1","b2"].forEach(field => {

      const box = document.getElementById(
        id + field
      );

      if (box) box.disabled = locked;
    });
  }

  const button = document.getElementById(
    id + "completeButton"
  );

  if (button) {

    button.disabled =
      locked || adminEditingMatch === id;

    button.textContent = locked
      ? "🔒 MATCH LOCKED"
      : "Complete Match";
  }

  renderAdminControls();
}

// ============================================
// VALIDATE COMPLETED MATCH
// ============================================

function validateCompletedMatch(id) {

  const p = getMatchPayload(id);

  if (
    !p.player1 ||
    !p.player2 ||
    ["BYE","Winner"].includes(p.player1) ||
    ["BYE","Winner"].includes(p.player2)
  ) {
    throw new Error(
      "Both players must be assigned"
    );
  }

  if (p.score1 === "" || p.score2 === "") {
    throw new Error(
      "Both final scores are required"
    );
  }

  const s1 = Number(p.score1);
  const s2 = Number(p.score2);

  if (
    !Number.isSafeInteger(s1) ||
    !Number.isSafeInteger(s2) ||
    s1 < 0 ||
    s2 < 0
  ) {
    throw new Error("Invalid score");
  }

  if (!(
    (s1 >= RACE_TO && s1 > s2) ||
    (s2 >= RACE_TO && s2 > s1)
  )) {
    throw new Error(
      "A player must reach 400 and have the winning score"
    );
  }

  return true;
}

// ============================================
// COMPLETE MATCH
// ============================================

async function completeMatch(id) {

  if (
    lockedMatches.has(id) ||
    finalizingMatches.has(id) ||
    adminEditingMatch
  ) return;

  try {
    validateCompletedMatch(id);
  } catch (error) {
    alert(error.message);
    return;
  }

  const button = document.getElementById(
    id + "completeButton"
  );

  if (!button) return;

  if (button.dataset.confirming !== "yes") {

    button.dataset.confirming = "yes";
    button.textContent = "Confirm Lock?";
    button.style.backgroundColor = "#d97706";

    setTimeout(() => {

      if (button.dataset.confirming === "yes") {
        button.dataset.confirming = "";
        button.textContent = "Complete Match";
        button.style.backgroundColor = "";
      }

    }, 10000);

    return;
  }

  button.dataset.confirming = "";
  button.style.backgroundColor = "";

  clearTimeout(pendingTimers[id]);

  // ============================================
// WAIT FOR PENDING SAVES BEFORE FINALIZING
// ============================================

try {

  await waitForMatchRequests(id);
  await flushAdvancementRequests();

} catch (error) {

  console.error(
    "Bardal pre-finalization synchronization failed:",
    id,
    error
  );

  setStatus(
    id,
    "error",
    "Cannot complete match: pending save failed"
  );

  alert(
    "The match could not be completed because " +
    "a pending Google Sheets save failed. " +
    "Please retry after checking the connection."
  );

  button.disabled = false;
  button.textContent = "Complete Match";

  return;
}

finalizingMatches.add(id);

  button.disabled = true;
  button.textContent = "Saving & Locking…";

  ["s1","s2","b1","b2"].forEach(field => {
    document.getElementById(id + field)
      .disabled = true;
  });

  setStatus(id, "", "Finalizing match…");

  try {

    const result = await queueMatchRequest(
      id,
      "finalize"
    );

    if (result.locked !== true) {
      throw new Error(
        "Server did not confirm match lock"
      );
    }

    lockedMatches.add(id);
    unsaved.delete(id);

    setStatus(
      id,
      "saved",
      "✓ Match completed and locked"
    );

  } catch (error) {

    console.error("Finalize Error:", error);

    setStatus(
      id,
      "error",
      "Match not finalized"
    );

    alert(error.message);

  } finally {

    finalizingMatches.delete(id);

    applyMatchLockedState(
      id,
      lockedMatches.has(id)
    );
  }
}

// ============================================
// MATCH BUTTONS
// ============================================

ALL_MATCHES.forEach(id => {

  const match = document.getElementById(id);

  if (!match) return;

  const complete = document.createElement("button");

  complete.type = "button";
  complete.id = id + "completeButton";
  complete.className = "complete-match-button";
  complete.textContent = "Complete Match";

  complete.addEventListener(
    "click",
    () => completeMatch(id)
  );

  match.appendChild(complete);

  const edit = document.createElement("button");

  edit.type = "button";
  edit.id = id + "adminEditButton";
  edit.className = "admin-edit-button";
  edit.textContent = "Edit Locked Match";
  edit.hidden = true;

  edit.addEventListener(
    "click",
    () => beginAdminEdit(id)
  );

  match.appendChild(edit);

  const save = document.createElement("button");

  save.type = "button";
  save.id = id + "adminSaveButton";
  save.className = "admin-save-button";
  save.textContent = "Save & Relock";
  save.hidden = true;

  save.addEventListener(
    "click",
    () => saveAdminCorrection(id)
  );

  match.appendChild(save);

  const cancel = document.createElement("button");

  cancel.type = "button";
  cancel.id = id + "adminCancelButton";
  cancel.className = "admin-cancel-button";
  cancel.textContent = "Cancel Correction";
  cancel.hidden = true;

  cancel.addEventListener(
    "click",
    () => cancelAdminEdit()
  );

  match.appendChild(cancel);
});

// ============================================
// ADMIN LOGIN
// ============================================

async function loginAdmin() {

  const input = document.getElementById(
    "adminPassword"
  );

  const button = document.getElementById(
    "adminLoginButton"
  );

  if (!input.value) {
    adminMessage(
      "Enter the administrator password."
    );
    return;
  }

  button.disabled = true;

  adminMessage("Verifying administrator…");

  try {

    const result = await postJson(
      ADMIN_AUTH_URL,
      { password: input.value }
    );

    if (
      result.authorized !== true ||
      !result.token ||
      !Number.isFinite(result.expiresIn)
    ) {
      throw new Error(
        "Invalid administrator response"
      );
    }

    adminToken = result.token;

    adminExpiresAt =
      Date.now() +
      Math.min(600, result.expiresIn) * 1000;

    input.value = "";

    adminMessage(
      "Authorized. Select Edit Locked Match."
    );

  } catch (error) {

    adminToken = null;
    adminExpiresAt = 0;
    input.value = "";

    adminMessage(
      "Login failed: " + error.message
    );

  } finally {

    button.disabled = false;
    renderAdminControls();
  }
}

document.getElementById("adminLoginButton")
  .addEventListener("click", loginAdmin);

document.getElementById("adminPassword")
  .addEventListener("keydown", event => {

    if (event.key === "Enter") {
      event.preventDefault();
      loginAdmin();
    }
  });

document.getElementById("adminLogoutButton")
  .addEventListener("click", () => {

    if (adminEditingMatch) {
      cancelAdminEdit();
    }

    adminToken = null;
    adminExpiresAt = 0;

    adminMessage("Logged out.");

    renderAdminControls();
  });

// ============================================
// ADMIN SESSION TIMER
// ============================================

setInterval(() => {

  const wasValid = !!adminToken;

  renderAdminControls();

  if (wasValid && !adminToken) {

    adminMessage(
      "Authorization expired. Log in again."
    );
  }

}, 1000);

// ============================================
// ADMIN FIELD HELPERS
// ============================================

function readFields(id) {

  const values = {};

  ["s1","s2","b1","b2"].forEach(field => {

    values[field] = document.getElementById(
      id + field
    ).value;
  });

  return values;
}

function restoreFields(id, values) {

  ["s1","s2","b1","b2"].forEach(field => {

    document.getElementById(
      id + field
    ).value = values[field];
  });
}

// ============================================
// BEGIN ADMIN EDIT
// ============================================

async function beginAdminEdit(id) {

  if (
    !sessionValid() ||
    adminEditingMatch ||
    !lockedMatches.has(id)
  ) return;

  await waitForMatchRequests(id);

  if (!sessionValid()) return;

  const loaded = await loadSheetScores();

  if (!loaded) {
    adminMessage(
      "Could not refresh Google Sheets."
    );
    return;
  }

  adminOriginalValues = {
    ...readFields(id),
    winner: realWinner(id)
  };

  adminEditingMatch = id;

  ["s1","s2","b1","b2"].forEach(field => {
    document.getElementById(id + field)
      .disabled = false;
  });

  document.getElementById(id)
    .classList.add("admin-editing");

  adminMessage(
    `Editing ${id}. Save & Relock or Cancel. Winner must remain unchanged.`
  );

  setStatus(
    id,
    "",
    "Administrator correction not saved"
  );

  renderAdminControls();
  centerBracket();
}

// ============================================
// FINISH ADMIN EDIT
// ============================================

function finishAdminEdit(id) {

  adminEditingMatch = null;
  adminOriginalValues = null;
  adminSaving = false;

  document.getElementById(id)
    .classList.remove("admin-editing");

  applyMatchLockedState(id, true);

  renderAdminControls();
  centerBracket();
}

// ============================================
// CANCEL CORRECTION
// ============================================

async function cancelAdminEdit() {

  if (!adminEditingMatch || adminSaving) return;

  const id = adminEditingMatch;

  if (adminOriginalValues) {
    restoreFields(id, adminOriginalValues);
  }

  finishAdminEdit(id);
  calculate();

  setStatus(
    id,
    "",
    "Correction cancelled"
  );

  await loadSheetScores();
  calculate();

  adminMessage(
    "Correction cancelled. No changes sent."
  );
}

// ============================================
// SAVE ADMIN CORRECTION
// ============================================

async function saveAdminCorrection(id) {

  if (
    adminEditingMatch !== id ||
    adminSaving
  ) return;

  if (!sessionValid()) {

    adminMessage(
      "Session expired. Log in again."
    );

    renderAdminControls();
    return;
  }

  try {

    validateCompletedMatch(id);

    if (
      realWinner(id) !==
      adminOriginalValues.winner
    ) {
      throw new Error(
        "Winner-changing corrections are not enabled."
      );
    }

  } catch (error) {
    alert(error.message);
    return;
  }

  const button = document.getElementById(
    id + "adminSaveButton"
  );

  if (!button) return;

  if (button.dataset.confirming !== "yes") {

    button.dataset.confirming = "yes";
    button.textContent = "Confirm Save & Relock?";
    button.style.backgroundColor = "#d97706";

    setTimeout(() => {

      if (button.dataset.confirming === "yes") {
        button.dataset.confirming = "";
        button.textContent = "Save & Relock";
        button.style.backgroundColor = "";
      }

    }, 10000);

    return;
  }

  button.dataset.confirming = "";
  button.style.backgroundColor = "";

  adminSaving = true;

  renderAdminControls();

  setStatus(
    id,
    "",
    "Saving administrator correction…"
  );

  try {

    const result = await queueMatchRequest(
      id,
      "adminCorrect",
      { adminToken }
    );

    if (result.locked !== true) {
      throw new Error(
        "Server did not confirm relock"
      );
    }

    unsaved.delete(id);

    finishAdminEdit(id);

    setStatus(
      id,
      "saved",
      "✓ Correction saved and locked"
    );

    await loadSheetScores();
    calculate();

    adminMessage(
      `Match ${id} saved and relocked.`
    );

  } catch (error) {

    console.error(
      "Administrator correction failed:",
      error
    );

    setStatus(
      id,
      "error",
      "Administrator correction failed"
    );

    adminMessage(
      "Correction not confirmed: " + error.message
    );

  } finally {

    adminSaving = false;
    renderAdminControls();
  }
}

// ============================================
// LOAD GOOGLE SHEETS
// ============================================

async function loadSheetScores() {

  if (loadInProgress) return false;

  loadInProgress = true;

  try {

    const response = await fetch(
      LOAD_URL,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error(
        "Server replied " + response.status
      );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error(
        "Unexpected Google Sheets response"
      );
    }

    const active = document.activeElement;

    data.forEach(match => {

      const id = String(
        match.matchId || ""
      ).trim();

      if (!ALL_MATCHES.includes(id)) return;

      if (adminEditingMatch === id) return;

      const locked =
        match.locked === true ||
        String(match.locked).toUpperCase() === "TRUE";

      if (!finalizingMatches.has(id)) {
        applyMatchLockedState(id, locked);
      }

      if (unsaved.has(id)) return;

      [
        ["s1","score1"],
        ["s2","score2"],
        ["b1","breaks1"],
        ["b2","breaks2"]
      ].forEach(([suffix, key]) => {

        const box = document.getElementById(
          id + suffix
        );

        if (!box) return;

        if (box === active && !locked) return;

        const value = match[key];

        box.value =
          value === null || value === undefined
            ? ""
            : String(value);
      });
    });

    sheetLoaded = true;

    document.getElementById("loadWarning")
      .style.display = "none";

    return true;

  } catch (error) {

    console.error(
      "Bardal Sheet Load Error:",
      error
    );

    document.getElementById("loadWarning")
      .style.display = "block";

    return false;

  } finally {

    loadInProgress = false;
  }
}

// ============================================
// ADVANCEMENT NAME SYNCHRONIZATION
// ============================================

function getPlayerNames(id) {

  return {
    player1:
      document.getElementById(id + "p1")
        ?.textContent.trim() || "Winner",

    player2:
      document.getElementById(id + "p2")
        ?.textContent.trim() || "Winner"
  };
}

function snapshotAdvancementNames() {

  const snapshot = {};

  ADVANCEMENT_MATCHES.forEach(id => {
    snapshot[id] = getPlayerNames(id);
  });

  return snapshot;
}

function queueAdvancementChanges(previousNames) {

  ADVANCEMENT_MATCHES.forEach(id => {

    if (
      lockedMatches.has(id) ||
      finalizingMatches.has(id)
    ) return;

    const before = previousNames[id];
    const after = getPlayerNames(id);

    if (
      !before ||
      (
        before.player1 === after.player1 &&
        before.player2 === after.player2
      )
    ) return;

    const version =
      (nameVersions.get(id) || 0) + 1;

    nameVersions.set(id, version);

    clearTimeout(playerNameTimers[id]);

    playerNameTimers[id] = setTimeout(
      () => saveAdvancementNames(id, version),
      2200
    );
  });
}

async function saveAdvancementNames(id, version) {

  if (
    nameVersions.get(id) !== version ||
    lockedMatches.has(id) ||
    finalizingMatches.has(id) ||
    adminEditingMatch
  ) return;

  const names = getPlayerNames(id);
  const signature = JSON.stringify(names);

  if (latestSavedNames.get(id) === signature) {
    return;
  }

  // Use the same per-match queue as score saving.
  const previous =
    matchRequestQueues.get(id) ||
    Promise.resolve();

  const request = previous
    .catch(() => {})
    .then(async () => {

      // Recheck after earlier requests finish.
      if (
        nameVersions.get(id) !== version ||
        lockedMatches.has(id) ||
        finalizingMatches.has(id) ||
        adminEditingMatch
      ) {
        return { skipped: true };
      }

      // Send player names only.
      // Existing scores, breaks and lock status
      // are preserved by the secure backend.
      const result = await postJson(
        SAVE_URL,
        {
          matchId: id,
          action: "save",
          player1: names.player1,
          player2: names.player2
        }
      );

      if (result.locked === true) {
        applyMatchLockedState(id, true);
      }

      latestSavedNames.set(id, signature);

      return result;
    });

  matchRequestQueues.set(id, request);

  request.finally(() => {
    if (matchRequestQueues.get(id) === request) {
      matchRequestQueues.delete(id);
    }
  }).catch(() => {});

  try {
    await request;
  } catch (error) {
    console.error(
      "Bardal advancement save failed:",
      id,
      error
    );
    throw error;
  }
}

    // Wait for existing requests to this match.
    await waitForMatchRequests(id);

    if (
      nameVersions.get(id) !== version ||
      lockedMatches.has(id) ||
      finalizingMatches.has(id) ||
      adminEditingMatch
    ) return;

    const result = await postJson(
      SAVE_URL,
      {
        matchId: id,
        action: "save",
        ...names
      }
    );

    if (result.success === true) {
      latestSavedNames.set(id, signature);
    }

  } catch (error) {

    console.error(
      "Bardal advancement save failed:",
      id,
      error
    );
  }
}

async function waitForMatchRequests(id) {

  const pending = matchRequestQueues.get(id);

  if (pending) {
    await pending.catch(() => {});
  }
}

async function flushAdvancementRequests() {

  const tasks = [];

  // Cancel pending advancement timers and
  // immediately queue their latest updates.
  ADVANCEMENT_MATCHES.forEach(id => {

    clearTimeout(playerNameTimers[id]);

    if (
      lockedMatches.has(id) ||
      finalizingMatches.has(id) ||
      adminEditingMatch
    ) return;

    const version = nameVersions.get(id);

    if (version) {
      tasks.push(
        saveAdvancementNames(id, version)
      );
    }
  });

  // Wait for advancement updates to finish.
  await Promise.all(tasks);

  // Also wait for all queued match requests,
  // including ordinary score saves.
  const pendingRequests = [
    ...matchRequestQueues.values()
  ];

  await Promise.all(
    pendingRequests.map(request =>
      request.catch(() => {})
    )
  );
}

// ============================================
// SCORE INPUT EVENTS
// ============================================

function isScoreBox(element) {

  return !!(
    element &&
    element.matches &&
    element.matches(".score, .breaks")
  );
}

function matchIdFromBox(box) {

  return box.id.replace(/[sb][12]$/, "");
}

document.addEventListener("input", event => {

  if (!isScoreBox(event.target)) return;

  const id = matchIdFromBox(event.target);

  if (adminEditingMatch === id) {

    setStatus(
      id,
      "",
      "Administrator correction not saved"
    );

    return;
  }

  if (
    lockedMatches.has(id) ||
    finalizingMatches.has(id)
  ) return;

  unsaved.add(id);

  calculate();

  setStatus(
    id,
    "",
    "Not saved yet…"
  );

  clearTimeout(pendingTimers[id]);

  pendingTimers[id] = setTimeout(
    () => saveMatchToSheet(id),
    1500
  );
});

document.addEventListener("change", event => {

  if (!isScoreBox(event.target)) return;

  const id = matchIdFromBox(event.target);

  if (
    adminEditingMatch === id ||
    lockedMatches.has(id) ||
    finalizingMatches.has(id)
  ) return;

  calculate();

  saveMatchToSheet(id);

  setTimeout(centerBracket, 25);
});

// ============================================
// SAVE ON PAGE HIDE
// ============================================

document.addEventListener(
  "visibilitychange",
  () => {

    if (document.visibilityState === "hidden") {

      unsaved.forEach(id => {

        if (
          id !== adminEditingMatch &&
          !lockedMatches.has(id)
        ) {
          saveMatchToSheet(id);
        }
      });
    }
  }
);

// ============================================
// MOBILE SCROLLING
// ============================================

const wrapper = document.querySelector(
  ".bracket-wrapper"
);

if (wrapper) {

  [
    "touchstart",
    "pointerdown",
    "wheel"
  ].forEach(eventName => {

    wrapper.addEventListener(
      eventName,
      () => {
        wrapper.dataset.touched = "1";
      },
      { passive: true }
    );
  });
}

function resetScroll() {

  if (
    wrapper &&
    !wrapper.dataset.touched
  ) {
    wrapper.scrollLeft = 0;
  }
}

// ============================================
// BRACKET ALIGNMENT
// ============================================

function centerMatch(topId, bottomId, targetId) {

  const top = document.getElementById(topId);
  const bottom = document.getElementById(bottomId);
  const target = document.getElementById(targetId);

  if (!top || !bottom || !target) return;

  const topCenter =
    top.offsetTop + top.offsetHeight / 2;

  const bottomCenter =
    bottom.offsetTop + bottom.offsetHeight / 2;

  target.style.position = "absolute";

  target.style.top =
    (
      (topCenter + bottomCenter) / 2 -
      target.offsetHeight / 2
    ) + "px";
}

function centerBracket() {

  for (let i = 1; i <= 8; i++) {
    centerMatch(
      `m${i * 2 - 1}`,
      `m${i * 2}`,
      `r${i}`
    );
  }

  for (let i = 1; i <= 4; i++) {
    centerMatch(
      `r${i * 2 - 1}`,
      `r${i * 2}`,
      `q${i}`
    );
  }

  for (let i = 1; i <= 2; i++) {
    centerMatch(
      `q${i * 2 - 1}`,
      `q${i * 2}`,
      `s${i}`
    );
  }

  centerMatch("s1", "s2", "f1");

  positionChampion();
}

function positionChampion() {

  const finalMatch = document.getElementById("f1");

  const champion = document.querySelector(
    ".champion-section"
  );

  if (!finalMatch || !champion) return;

  champion.style.position = "absolute";

  champion.style.top =
    (finalMatch.offsetTop + 220) + "px";
}

// ============================================
// INITIAL LOAD
// ============================================

window.addEventListener("load", async () => {

  loadScores();

  centerBracket();
  resetScroll();

  await loadSheetScores();

  calculate();
  renderAdminControls();

  setTimeout(() => {
    centerBracket();
    resetScroll();
  }, 300);
});

// ============================================
// AUTOMATIC REFRESH
// ============================================

setInterval(async () => {

  if (document.visibilityState !== "visible") {
    return;
  }

  if (adminEditingMatch) return;

  const loaded = await loadSheetScores();

  if (loaded) {
    calculate();
    centerBracket();
  }

}, REFRESH_SECONDS * 1000);

// ============================================
// RESIZE
// ============================================

window.addEventListener(
  "resize",
  () => setTimeout(centerBracket, 100)
);

// ============================================
// STARTUP
// ============================================

renderAdminControls();

setTimeout(centerBracket, 50);
