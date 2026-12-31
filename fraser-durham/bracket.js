// Advancement Fix
const PLAYERS = [

{
    name:"Fraser Durham",
    phone:"431-997-1628"
},
{
    name:"Shane Bartelette",
    phone:"204-237-0015"
},
{
    name:"Alan Simpson",
    phone:"204-792-6685"
},
{
    name:"Richard Urbanik",
    phone:"204-661-5923"
},
{
    name:"Steve Kingyens",
    phone:"204-794-0237"
},
{
    name:"Jon Miller",
    phone:"204-295-0724"
},
{
    name:"Kevin Augusta",
    phone:"204-292-8243"
},
{
    name:"Tim Fulcher",
    phone:"204-981-7133"
},
{
    name:"Dave Blacklaw",
    phone:"204-771-1277"
},
{
    name:"Jules Mortinson",
    phone:"204-955-5267"
},
{
    name:"Steve Jones",
    phone:"204-771-5132"
},
{
    name:"Marvin Quiambao",
    phone:"204-955-3891"
},
{
    name:"Garry Marshall",
    phone:"204-801-2891"
},
{
    name:"Henry Salcedo",
    phone:"204-771-9592"
},
{
    name:"Guy Smith",
    phone:"204-299-8996"
},
{
    name:"Dan Lougheed",
    phone:"204-795-1021"
}

];
const API_URL =
"https://script.google.com/macros/s/AKfycbwpVT9GNzdsjkeIZEtYVjuZkfI09pA9WBK7iRcwjxnFguwGCS5LvhmlPTf0e3uBe8zS/exec";

// ============================================
// DURHAM TEST - MATCH LOCK TRACKING
// ============================================

const lockedMatches = new Set();

const finalizingMatches = new Set();

let adminEditingMatch = null;

let adminToken = null;

let adminExpiresAt = 0;

let adminSaving = false;

let adminOriginalValues = null;

// ============================================
// DURHAM LIVE - ADMIN LOGIN INTERFACE
// ============================================

const adminPanel = document.createElement("section");

adminPanel.id = "durhamAdminPanel";

adminPanel.setAttribute(
    "aria-label",
    "Durham LIVE administrator controls"
);

adminPanel.innerHTML = `

    <div class="durham-admin-login">

        <label for="durhamAdminPassword">
            Administrator Login
        </label>

        <input
            type="password"
            id="durhamAdminPassword"
            placeholder="Administrator password"
            autocomplete="current-password"
        >

        <button
            type="button"
            id="durhamAdminLoginButton"
        >
            Admin Login
        </button>

        <button
            type="button"
            id="durhamAdminLogoutButton"
            hidden
        >
            Log Out
        </button>

        <div
            id="durhamAdminMessage"
            role="status"
            aria-live="polite"
        >
            Locked matches can be corrected after login.
        </div>

    </div>
`;

document.getElementById(
    "durhamAdminLocation"
).appendChild(adminPanel);

// ============================================
// DURHAM TEST - ADMIN LOGIN
// ============================================

function durhamAdminMessage(message) {

    const box = document.getElementById(
        "durhamAdminMessage"
    );

    if (box) box.textContent = message;
}
// ============================================
// DURHAM TEST - ADMIN BUTTON VISIBILITY
// ============================================

function updateDurhamAdminButtons() {

    const authorized =
        !!adminToken && Date.now() < adminExpiresAt;

    document.querySelectorAll(".admin-edit-button")
        .forEach(button => {

            const id = button.id.replace(
                "adminEditButton",
                ""
            );

            button.hidden = !(
    authorized &&
    lockedMatches.has(id) &&
    !adminEditingMatch
);
// Show correction controls only for the match being edited
const editing = adminEditingMatch === id;

const saveButton = document.getElementById(
    id + "adminSaveButton"
);

if (saveButton) {
    saveButton.hidden = !editing;
}

const cancelButton = document.getElementById(
    id + "adminCancelButton"
);

if (cancelButton) {
    cancelButton.hidden = !editing;
}
            
        });
}
function durhamSessionValid() {

    if (!adminToken) return false;

    if (Date.now() >= adminExpiresAt) {

        adminToken = null;
        adminExpiresAt = 0;

        return false;
    }

    return true;
}

async function loginDurhamAdmin() {

    const input = document.getElementById(
        "durhamAdminPassword"
    );

    const button = document.getElementById(
        "durhamAdminLoginButton"
    );

    if (!input.value) {

        durhamAdminMessage(
            "Enter the administrator password."
        );

        return;
    }

    button.disabled = true;

    durhamAdminMessage(
        "Verifying administrator..."
    );

    try {

        const response = await fetch(
            "/.netlify/functions/verifyDurhamLiveAdmin",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    password: input.value
                })
            }
        );

        const result = await response.json();

        if (
            !response.ok ||
            result.authorized !== true ||
            !result.token
        ) {
            throw new Error(
                result.error || "Login failed"
            );
        }

        adminToken = result.token;

        adminExpiresAt =
            Date.now() +
            Math.min(600, result.expiresIn) * 1000;

        input.value = "";

        durhamAdminMessage(
            "Administrator authorized for 10 minutes."
        );

        document.getElementById(
            "durhamAdminLogoutButton"
        ).hidden = false;
        
        updateDurhamAdminButtons();
        
    } catch (error) {

        adminToken = null;
        adminExpiresAt = 0;

        input.value = "";

        durhamAdminMessage(
            "Login failed: " + error.message
        );

    } finally {

        button.disabled = false;
    }
}

// ============================================
// LOGIN BUTTON EVENTS
// ============================================

document.getElementById(
    "durhamAdminLoginButton"
).addEventListener(
    "click",
    loginDurhamAdmin
);

document.getElementById(
    "durhamAdminPassword"
).addEventListener("keydown", event => {

    if (event.key === "Enter") {

        event.preventDefault();
        loginDurhamAdmin();
    }
});

document.getElementById(
    "durhamAdminLogoutButton"
).addEventListener("click", () => {

    // Cancel unfinished correction before logout.
    if (adminEditingMatch && !adminSaving) {
        cancelDurhamAdminEdit();
    }

    // Do not interrupt an active save.
    if (adminSaving) {
        durhamAdminMessage(
            "Wait for the correction to finish saving."
        );
        return;
    }

    adminToken = null;
    adminExpiresAt = 0;

    document.getElementById(
        "durhamAdminLogoutButton"
    ).hidden = true;

    durhamAdminMessage(
        "Administrator logged out."
    );

    updateDurhamAdminButtons();
});

// ============================================
// ADMIN SESSION TIMER
// ============================================

setInterval(() => {

    if (
        adminToken &&
        Date.now() >= adminExpiresAt
    ) {

        // Discard unfinished corrections.
        // Allow an active save request to finish.
        if (adminEditingMatch && !adminSaving) {
            cancelDurhamAdminEdit();
        }

        adminToken = null;
        adminExpiresAt = 0;

        document.getElementById(
            "durhamAdminLogoutButton"
        ).hidden = true;

        durhamAdminMessage(
            "Administrator session expired."
        );

        updateDurhamAdminButtons();
    }

}, 1000);

function createMatch(id,p1,p2,isRound1=false){

return `
<div class="match" id="${id}">
<div class="race">Race to 500</div>

<div class="player-wrap">

<div class="player">
<span id="${id}p1">
${isRound1 ? p1.name : p1}
</span>
<input class="score" id="${id}s1" type="number">
</div>

${isRound1 ? `
<div class="phone">
<a href="tel:${p1.phone}">
${p1.phone}
</a>
</div>
` : ``}


<input
    type="text"
    class="breaks"
    id="${id}b1"
    placeholder="Breaks"
/>

</div>

<div class="player-wrap">

<div class="player">
<span id="${id}p2">
${isRound1 ? p2.name : p2}
</span>
<input class="score" id="${id}s2" type="number">
</div>

${isRound1 ? `
<div class="phone">
<a href="tel:${p2.phone}">
${p2.phone}
</a>
</div>
` : ``}

<input
    type="text"
    class="breaks"
    id="${id}b2"
    placeholder="Breaks"
/>

</div>

<button
    type="button"
    class="complete-match-button"
    id="${id}completeButton"
>
    Complete Match
</button>
<button
    type="button"
    class="admin-edit-button"
    id="${id}adminEditButton"
    hidden
>
    Edit Locked Match
</button>

<button
    type="button"
    class="admin-save-button"
    id="${id}adminSaveButton"
    hidden
>
    Save & Relock
</button>

<button
    type="button"
    class="admin-cancel-button"
    id="${id}adminCancelButton"
    hidden
>
    Cancel Correction
</button>

<div
    class="match-status"
    id="${id}status"
    aria-live="polite"
></div>

</div>
`;

}
for(let i=0;i<8;i++){

document.getElementById("round1")
.insertAdjacentHTML(
"beforeend",
createMatch(
`m${i+1}`,
PLAYERS[i*2],
PLAYERS[i*2+1],
true
)
);

}

for(let i=0;i<4;i++){

document.getElementById("quarters")
.insertAdjacentHTML(
"beforeend",
createMatch(
`q${i+1}`,
"Winner",
"Winner"
)
);

}

for(let i=0;i<2;i++){

document.getElementById("semis")
.insertAdjacentHTML(
"beforeend",
createMatch(
`s${i+1}`,
"Winner",
"Winner"
)
);

}

document.getElementById("final")
.innerHTML =
createMatch(
"f1",
"Winner",
"Winner"
);

function getWinner(id){

const s1 =
parseInt(document.getElementById(id+"s1").value)||0;

const s2 =
parseInt(document.getElementById(id+"s2").value)||0;

const p1 =
document.getElementById(id+"p1").textContent;

const p2 =
document.getElementById(id+"p2").textContent;

if(s1 >= 500 && s1 > s2) return p1;
if(s2 >= 500 && s2 > s1) return p2;

return null;

}

function setPlayer(id,pos,name){

    const el = document.getElementById(id+pos);

    if(!el) return;

    el.textContent = name || "Winner";

}

function updateProgress(){

const ids=[
"m1","m2","m3","m4",
"m5","m6","m7","m8",
"q1","q2","q3","q4",
"s1","s2","f1"
];

let completed=0;

ids.forEach(id=>{

    const box = document.getElementById(id);

    const complete = !!getWinner(id);

    if(box){
        box.classList.toggle("complete", complete);
    }

    if(complete){
        completed++;
    }

});

document.getElementById("progressText")
.textContent=
`Tournament Progress: ${completed} / 15 Matches Complete`;

document.getElementById("progressFill")
.style.width=
(completed/15*100)+"%";

}

function calculate(){

setPlayer("q1","p1",getWinner("m1"));
setPlayer("q1","p2",getWinner("m2"));

setPlayer("q2","p1",getWinner("m3"));
setPlayer("q2","p2",getWinner("m4"));

setPlayer("q3","p1",getWinner("m5"));
setPlayer("q3","p2",getWinner("m6"));

setPlayer("q4","p1",getWinner("m7"));
setPlayer("q4","p2",getWinner("m8"));

setPlayer("s1","p1",getWinner("q1"));
setPlayer("s1","p2",getWinner("q2"));

setPlayer("s2","p1",getWinner("q3"));
setPlayer("s2","p2",getWinner("q4"));

setPlayer("f1","p1",getWinner("s1"));
setPlayer("f1","p2",getWinner("s2"));

const champion =
getWinner("f1");


if(champion){

document.getElementById(
"championName"
).textContent=champion;

}

saveScores();

updateProgress();

}

function saveScores(){

const scores={};

document
.querySelectorAll(".score, .breaks")
.forEach(box=>{

scores[box.id]=box.value;

});

localStorage.setItem(
"fraser-durham",
JSON.stringify(scores)
);

}

function loadScores(){

const scores=
JSON.parse(
localStorage.getItem(
"fraser-durham"
) || "{}"
);

document
.querySelectorAll(".score, .breaks")
.forEach(box=>{

if(scores[box.id] !== undefined){
box.value=scores[box.id];
}

});

updateProgress();
}
// ============================================
// DURHAM TEST - LOAD SCORES AND MATCH LOCKS
// ============================================

async function loadSheetScores() {

    try {

        const response = await fetch(API_URL, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                "Sheet returned HTTP " + response.status
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error(
                "Unexpected Google Sheet response"
            );
        }

        data.forEach(match => {

            const id = String(match.matchId || "").trim();

            const box = document.getElementById(id);

            if (!box) return;

            const locked =
                match.locked === true ||
                String(match.locked).toUpperCase() === "TRUE";

            if (locked) {
                lockedMatches.add(id);
            } else {
                lockedMatches.delete(id);
            }

            // Do not overwrite a match during admin editing.
            if (adminEditingMatch === id) return;

            [
                ["s1", "score1"],
                ["s2", "score2"],
                ["b1", "breaks1"],
                ["b2", "breaks2"]
            ].forEach(([suffix, key]) => {

                const input = document.getElementById(id + suffix);

                if (!input) return;

                const value = match[key];

                input.value =
                    value === null || value === undefined
                        ? ""
                        : String(value);

                input.disabled = locked;

            });

            box.classList.toggle("match-locked", locked);
            // Update Complete Match button after loading Sheet
            const button = document.getElementById(
                id + "completeButton"
            );

            if (button) {

                button.disabled = locked;

                button.textContent = locked
                    ? "Match Locked"
                    : "Complete Match";

                button.classList.toggle(
                    "confirming",
                    false
                );

                button.dataset.confirming = "";

            }

        });

        // Recalculate winner advancement.
        calculate();

        updateProgress();

        return true;

    } catch (error) {

        console.error(
            "Durham TEST Sheet Load Error:",
            error
        );

        return false;

    }

}
function getPlayerName(matchId, playerNumber){

    const match = document.getElementById(matchId);

    if(!match) return "";

    const spans = match.querySelectorAll("span");

    if(playerNumber === 1 && spans[0]){
        return spans[0].textContent.trim();
    }

    if(playerNumber === 2 && spans[1]){
        return spans[1].textContent.trim();
    }

    return "";

}
// ============================================
// DURHAM TEST - VERIFIED SCORE SAVING
// ============================================

async function saveMatchToSheet(matchId) {

    const data = {
        matchId: matchId,
        action: "save",

        player1: getPlayerName(matchId, 1),
        player2: getPlayerName(matchId, 2),

        score1:
            document.getElementById(matchId + "s1")?.value ?? "",

        score2:
            document.getElementById(matchId + "s2")?.value ?? "",

        breaks1:
            document.getElementById(matchId + "b1")?.value ?? "",

        breaks2:
            document.getElementById(matchId + "b2")?.value ?? ""
    };

    try {

        const response = await fetch(
            "/.netlify/functions/saveScoreDurhamLive",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            }
        );

        const result = await response.json();

        if (!response.ok || result.success !== true) {
            throw new Error(
                result.error || "Score save failed"
            );
        }

        console.log(
            "Durham TEST Match Saved:",
            matchId
        );

        return true;

    } catch (error) {

        console.error(
            "Durham TEST Save Error:",
            matchId,
            error
        );

        return false;
    }
}

// ============================================
// DURHAM TEST - COMPLETE MATCH
// ============================================

async function finalizeMatch(matchId) {

    if (
        lockedMatches.has(matchId) ||
        finalizingMatches.has(matchId) ||
        adminEditingMatch
    ) return;

    const button = document.getElementById(
        matchId + "completeButton"
    );

    if (!button) return;

    const s1 =
        document.getElementById(matchId + "s1")?.value ?? "";

    const s2 =
        document.getElementById(matchId + "s2")?.value ?? "";

    const p1 = getPlayerName(matchId, 1);
    const p2 = getPlayerName(matchId, 2);

    const score1 = Number(s1);
    const score2 = Number(s2);

    if (
        s1 === "" ||
        s2 === "" ||
        !p1 ||
        !p2 ||
        p1 === "Winner" ||
        p2 === "Winner" ||
        p1 === "BYE" ||
        p2 === "BYE" ||
        !(
            (score1 >= 500 && score1 > score2) ||
            (score2 >= 500 && score2 > score1)
        )
    ) {

        const status = document.getElementById(
            matchId + "status"
        );

        if (status) {
            status.textContent =
                "Both players and valid final scores are required.";
        }

        return;
    }

    // FIRST CLICK: CONFIRMATION

    if (button.dataset.confirming !== "yes") {

        button.dataset.confirming = "yes";
        button.textContent = "Confirm Lock?";
        button.classList.add("confirming");

        setTimeout(() => {

            if (button.dataset.confirming === "yes") {

                button.dataset.confirming = "";
                button.textContent = "Complete Match";
                button.classList.remove("confirming");
            }

        }, 10000);

        return;
    }

    // SECOND CLICK: FINALIZE

    button.dataset.confirming = "";
    button.classList.remove("confirming");

    finalizingMatches.add(matchId);

    button.disabled = true;
    button.textContent = "Saving & Locking...";

    const data = {
        matchId: matchId,
        action: "finalize",

        player1: p1,
        player2: p2,

        score1: s1,
        score2: s2,

        breaks1:
            document.getElementById(matchId + "b1")?.value ?? "",

        breaks2:
            document.getElementById(matchId + "b2")?.value ?? ""
    };

    try {

        const response = await fetch(
            "/.netlify/functions/saveScoreDurhamLive",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            }
        );

        const result = await response.json();

        if (
            !response.ok ||
            result.success !== true ||
            result.locked !== true
        ) {
            throw new Error(
                result.error || "Match locking failed"
            );
        }

        lockedMatches.add(matchId);
        
        ["s1", "s2", "b1", "b2"].forEach(field => {

            const input = document.getElementById(
                matchId + field
            );

            if (input) input.disabled = true;
        });

        document.getElementById(matchId)
            ?.classList.add("match-locked");

        button.textContent = "Match Locked";

    // Update advancing players after completion.
calculate();

// Synchronize advancement with Google Sheets.
try {
    await syncDurhamAdvancement(matchId);
} catch (error) {
    console.error(
        "Durham completion advancement sync error:",
        error
    );
}

        const status = document.getElementById(
            matchId + "status"
        );

        if (status) {
            status.textContent =
                "Match completed and locked";
        }

    } catch (error) {

        console.error(
            "Durham TEST Finalize Error:",
            error
        );

        button.disabled = false;
        button.textContent = "Complete Match";

        const status = document.getElementById(
            matchId + "status"
        );

        if (status) {
            status.textContent =
                "Match locking failed";
        }

    } finally {

        finalizingMatches.delete(matchId);
    }
}

// ============================================
// DURHAM TEST - COMPLETE MATCH BUTTON EVENTS
// ============================================

document.querySelectorAll(".complete-match-button")
    .forEach(button => {

        button.addEventListener("click", () => {

            const matchId = button.id.replace(
                "completeButton",
                ""
            );

            finalizeMatch(matchId);
        });
    });

// ============================================
// DURHAM TEST - ADMIN CORRECTIONS
// ============================================

function durhamReadFields(id) {
    const values = {};

    ["s1", "s2", "b1", "b2"].forEach(field => {
        values[field] =
            document.getElementById(id + field).value;
    });

    return values;
}

function durhamRestoreFields(id, values) {
    ["s1", "s2", "b1", "b2"].forEach(field => {
        document.getElementById(id + field).value =
            values[field];
    });
}

function durhamLockFields(id) {
    ["s1", "s2", "b1", "b2"].forEach(field => {
        document.getElementById(id + field).disabled = true;
    });

    document.getElementById(id)
        .classList.add("match-locked");
}

function durhamFinishAdminEdit(id) {
    adminEditingMatch = null;
    adminOriginalValues = null;
    adminSaving = false;

    durhamLockFields(id);
    updateDurhamAdminButtons();
    calculate();
}

// ============================================
// BEGIN ADMIN EDIT
// ============================================

async function beginDurhamAdminEdit(id) {

    if (
        !durhamSessionValid() ||
        adminEditingMatch ||
        !lockedMatches.has(id)
    ) return;

    const loaded = await loadSheetScores();

    if (!loaded || !durhamSessionValid()) {
        durhamAdminMessage(
            "Unable to refresh match. Please log in again."
        );
        return;
    }

    adminOriginalValues = {
        ...durhamReadFields(id),
        winner: getWinner(id)
    };

    adminEditingMatch = id;

    ["s1", "s2", "b1", "b2"].forEach(field => {
        document.getElementById(id + field).disabled = false;
    });

    durhamAdminMessage(
        "Editing " + id +
        ". Correct scores or breaks, then Save & Relock."
    );

    updateDurhamAdminButtons();
}

// ============================================
// CANCEL ADMIN CORRECTION
// ============================================

function cancelDurhamAdminEdit() {

    if (!adminEditingMatch || adminSaving) return;

    const id = adminEditingMatch;

    if (adminOriginalValues) {
        durhamRestoreFields(id, adminOriginalValues);
    }

    durhamFinishAdminEdit(id);

    durhamAdminMessage(
        "Correction cancelled. No changes saved."
    );
}

// ============================================
// SAVE AND RELOCK
// ============================================

async function saveDurhamAdminCorrection(id) {

    if (
        adminEditingMatch !== id ||
        adminSaving
    ) return;

    if (!durhamSessionValid()) {
        durhamAdminMessage(
            "Administrator session expired. Log in again."
        );
        return;
    }

    const values = durhamReadFields(id);

    const score1 = values.s1 === ""
        ? NaN : Number(values.s1);

    const score2 = values.s2 === ""
        ? NaN : Number(values.s2);

    const winner =
        score1 >= 500 && score1 > score2
            ? getPlayerName(id, 1)
            : score2 >= 500 && score2 > score1
                ? getPlayerName(id, 2)
                : null;

    if (
        !winner ||
        winner.trim() !==
            String(adminOriginalValues.winner || "").trim()
    ) {
        durhamAdminMessage(
            "Valid final scores are required. " +
            "Changing the winner is not supported."
        );
        return;
    }

    const button = document.getElementById(
        id + "adminSaveButton"
    );

    if (!button) return;

    // Two-click confirmation
    if (button.dataset.confirming !== "yes") {

        button.dataset.confirming = "yes";
        button.textContent = "Confirm Save & Relock?";
        button.classList.add("confirming");

        setTimeout(() => {
            if (button.dataset.confirming === "yes") {
                button.dataset.confirming = "";
                button.textContent = "Save & Relock";
                button.classList.remove("confirming");
            }
        }, 10000);

        return;
    }

    button.dataset.confirming = "";
    button.classList.remove("confirming");

    adminSaving = true;
    button.disabled = true;

    try {

        const response = await fetch(
            "/.netlify/functions/saveScoreDurhamLive",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    matchId: id,
                    action: "adminCorrect",
                    adminToken: adminToken,
                    player1: getPlayerName(id, 1),
                    player2: getPlayerName(id, 2),
                    score1: values.s1,
                    score2: values.s2,
                    breaks1: values.b1,
                    breaks2: values.b2
                })
            }
        );

        const result = await response.json();

        if (
            !response.ok ||
            result.success !== true ||
            result.locked !== true
        ) {
            throw new Error(
                result.error || "Correction failed"
            );
        }

        durhamFinishAdminEdit(id);

        durhamAdminMessage(
            "Match " + id + " saved and relocked."
        );

    } catch (error) {

        console.error(
            "Durham TEST Admin Save Error:",
            error
        );

        durhamAdminMessage(
            "Correction not saved: " + error.message
        );

    } finally {

        adminSaving = false;
        button.disabled = false;
        button.textContent = "Save & Relock";
    }
}

// ============================================
// ADMIN CORRECTION BUTTON EVENTS
// ============================================

document.querySelectorAll(".admin-edit-button")
    .forEach(button => {

        const id = button.id.replace(
            "adminEditButton", ""
        );

        button.addEventListener("click", () => {
            beginDurhamAdminEdit(id);
        });
    });

document.querySelectorAll(".admin-save-button")
    .forEach(button => {

        const id = button.id.replace(
            "adminSaveButton", ""
        );

        button.addEventListener("click", () => {
            saveDurhamAdminCorrection(id);
        });
    });

document.querySelectorAll(".admin-cancel-button")
    .forEach(button => {

        button.addEventListener("click", () => {
            cancelDurhamAdminEdit();
        });
    });

// ============================================
// DURHAM LIVE - SECURE WINNER ADVANCEMENT
// ============================================

// Each completed match advances to one position
// in the following round.

function getDurhamDestination(matchId) {

    const round = matchId.charAt(0);
    const number = Number(matchId.slice(1));

    if (!Number.isInteger(number) || number < 1) {
        return null;
    }

    let nextId = null;

    if (round === "m" && number <= 8) {
        nextId = "q" + Math.ceil(number / 2);
    } else if (round === "q" && number <= 4) {
        nextId = "s" + Math.ceil(number / 2);
    } else if (round === "s" && number <= 2) {
        nextId = "f1";
    } else {
        return null;
    }

    return {
        matchId: nextId,
        field: number % 2 === 1
            ? "player1"
            : "player2"
    };
}

// ============================================
// SYNCHRONIZE ONE COMPLETED MATCH
// ============================================

async function syncDurhamAdvancement(sourceMatchId) {

    const destination =
        getDurhamDestination(sourceMatchId);

    if (!destination) return false;

    // Always read the latest saved match data.

    const response = await fetch(API_URL, {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error(
            "Unable to load Durham match data"
        );
    }

    const matches = await response.json();

    if (!Array.isArray(matches)) {
        throw new Error(
            "Invalid Durham match data"
        );
    }

    const source = matches.find(
        match =>
            String(match.matchId).trim() ===
            sourceMatchId
    );

    const target = matches.find(
        match =>
            String(match.matchId).trim() ===
            destination.matchId
    );

    if (!source || !target) {
        throw new Error(
            "Advancement match not found"
        );
    }

    // Only advance a completed, locked match.

    const sourceLocked =
        source.locked === true ||
        String(source.locked).toUpperCase() === "TRUE";

    if (!sourceLocked) {
        return false;
    }

    // Never change a locked destination.

    const targetLocked =
        target.locked === true ||
        String(target.locked).toUpperCase() === "TRUE";

    if (targetLocked) {
        return false;
    }

    // Do not alter a destination match
    // that already has scores.

    const hasScore = value =>
        value !== "" &&
        value !== null &&
        value !== undefined;

    if (
        hasScore(target.score1) ||
        hasScore(target.score2)
    ) {
        return false;
    }

    const score1 = Number(source.score1);
    const score2 = Number(source.score2);

    let winner = null;

    if (
        score1 >= 500 &&
        score1 > score2
    ) {
        winner = String(source.player1 || "").trim();
    } else if (
        score2 >= 500 &&
        score2 > score1
    ) {
        winner = String(source.player2 || "").trim();
    }

    if (
        !winner ||
        winner === "Winner" ||
        winner === "BYE"
    ) {
        throw new Error(
            "No valid completed winner"
        );
    }

    const currentName = String(
        target[destination.field] || "Winner"
    ).trim();

    // Already synchronized.

    if (currentName === winner) {
        return true;
    }

    // Never overwrite another established player.

    if (
        currentName !== "Winner" &&
        currentName !== ""
    ) {
        throw new Error(
            "Destination already contains another player"
        );
    }

    // Update only the affected player position.
    // Existing scores, breaks and other player
    // names are preserved by the secure backend.

    const payload = {
        matchId: destination.matchId,
        action: "save"
    };

    payload[destination.field] = winner;

    const saveResponse = await fetch(
        "/.netlify/functions/saveScoreDurhamLive",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        }
    );

    const result = await saveResponse.json();

    if (
        !saveResponse.ok ||
        result.success !== true
    ) {
        throw new Error(
            result.error ||
            "Durham advancement save failed"
        );
    }

    console.log(
        "Durham advancement saved:",
        sourceMatchId,
        destination.matchId,
        winner
    );

    return true;
}

// ============================================
// DURHAM TEST - CONTROLLED SCORE SAVING
// ============================================

document.addEventListener("change", async (event) => {

    const box = event.target;

    if (!box.matches(".score, .breaks")) {
        return;
    }

    const matchId = box.id.replace(/[sb][12]$/, "");

    // Never send an ordinary save during admin correction
    // or while a match is being finalized.
    if (
        adminEditingMatch === matchId ||
        lockedMatches.has(matchId) ||
        finalizingMatches.has(matchId)
    ) {
        return;
    }

    // Update winner advancement and progress.
calculate();

// Save only the match that changed.
const saved = await saveMatchToSheet(matchId);

// Synchronize advancing player names only
// after the match has saved successfully.
if (saved === true) {
    try {
        await syncDurhamAdvancement(matchId);
    } catch (error) {
        console.error(
            "Durham advancement sync error:",
            error
        );
    }
}

});

function centerMatch(topId,bottomId,targetId){

    const top =
        document.getElementById(topId);

    const bottom =
        document.getElementById(bottomId);

    const target =
        document.getElementById(targetId);

    if(!top || !bottom || !target) return;

    const topCenter =
        top.offsetTop + (top.offsetHeight / 2);

    const bottomCenter =
        bottom.offsetTop + (bottom.offsetHeight / 2);

    const desiredCenter =
        (topCenter + bottomCenter) / 2;

    const targetCenter =
        target.offsetTop + (target.offsetHeight / 2);

    target.style.position = "relative";

    const currentTop =
parseInt(target.dataset.originalTop || 0);

if(!target.dataset.originalTop){
    target.dataset.originalTop = currentTop;
}

target.style.top =
(currentTop + (desiredCenter - targetCenter)) + "px";

}

function centerBracket(){

    centerMatch("m1","m2","q1");
    centerMatch("m3","m4","q2");
    centerMatch("m5","m6","q3");
    centerMatch("m7","m8","q4");

    centerMatch("q1","q2","s1");
    centerMatch("q3","q4","s2");

    /* Final positioned manually */

}
async function testGoogleSheet(){

    try{

        const response = await fetch(API_URL);

        const data = await response.json();

        console.log("Google Sheet Connected", data);

    }
    catch(error){

        console.error(
            "Google Sheet Error",
            error
        );

    }

}

window.addEventListener("load",async()=>{

    loadScores();

    await loadSheetScores();

    testGoogleSheet();

    setTimeout(centerBracket,300);

});

// setInterval(
//     loadSheetScores,
//     15000
// );
