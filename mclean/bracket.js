// McLean TEST - Complete Match locking verified on desktop and iPhone

const RACE_TO = 400;

const STORAGE_KEY = "jack-mclean-admin-test";

const LOAD_URL =
"/.netlify/functions/loadScoreMcLeanTest";

const SAVE_URL =
"/.netlify/functions/saveScoreMcLeanTest";

/* How often (seconds) the page checks the Sheet for other players' results */
const REFRESH_SECONDS = 60;

/* Every match id, in order (15 matches) */
const ALL_MATCHES = [
    "m1","m2","m3","m4",
    "m5","m6","m7","m8",
    "q1","q2","q3","q4",
    "s1","s2",
    "f1"
];

/* ==========================
   EXTRA STYLES
   (save messages + Android scroll fix)
========================== */

document.head.insertAdjacentHTML("beforeend", `
<style>
.save-status{
    font-size:11px;
    text-align:center;
    padding:3px;
    min-height:14px;
    color:#666;
}
.save-status.saved{
    color:#28a745;
    font-weight:bold;
}
.save-status.error{
    color:#c00;
    font-weight:bold;
    text-decoration:underline;
    cursor:pointer;
}
.bracket-wrapper{
    overflow-anchor:none;   /* stops Chrome/Android jumping the scroll */
}
#loadWarning{
    display:none;
    text-align:center;
    color:#c00;
    font-weight:bold;
    margin-bottom:10px;
}
.complete-match-button{
    display:block;
    width:calc(100% - 12px);
    margin:8px auto;
    padding:7px 5px;
    border:0;
    border-radius:5px;
    background:#176b35;
    color:white;
    font-size:12px;
    font-weight:bold;
    cursor:pointer;
}

.complete-match-button:disabled{
    background:#666;
    color:white;
    cursor:default;
}

.complete-match-button:focus-visible{
    outline:3px solid #ffcc00;
    outline-offset:2px;
}
</style>
`);

/* ==========================
   MATCH TEMPLATE
========================== */

function createMatch(id,p1,p2,isRound1=false){

    return `
    <div class="match" id="${id}">

        <div class="race">
            Race to ${RACE_TO}
        </div>

        <div class="player-wrap">

            <div class="player">
                <span id="${id}p1">${isRound1 ? p1.name : p1}</span>

                <input
                    class="score"
                    id="${id}s1"
                    type="number"
                    inputmode="numeric"
                >
            </div>

            ${isRound1 ? `
            <div class="phone">
                ${p1.phone}
            </div>

            <div class="handicap">
                HCP: ${p1.handicap}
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
                <span id="${id}p2">${isRound1 ? p2.name : p2}</span>

                <input
                    class="score"
                    id="${id}s2"
                    type="number"
                    inputmode="numeric"
                >
            </div>

            ${isRound1 ? `
            <div class="phone">
                ${p2.phone}
            </div>

            <div class="handicap">
                HCP: ${p2.handicap}
            </div>
            ` : ``}

            <input
                type="text"
                class="breaks"
                id="${id}b2"
                placeholder="Breaks"
            />

        </div>

        <div class="save-status" id="${id}status"></div>

    </div>
    `;
}

/* ==========================
   BUILD BRACKET
========================== */

for(let i=0;i<8;i++){
    document.getElementById("round1")
    .insertAdjacentHTML(
        "beforeend",
        createMatch(`m${i+1}`, PLAYERS[i*2], PLAYERS[i*2+1], true)
    );
}

for(let i=0;i<4;i++){
    document.getElementById("quarters")
    .insertAdjacentHTML("beforeend", createMatch(`q${i+1}`, "Winner", "Winner"));
}

for(let i=0;i<2;i++){
    document.getElementById("semis")
    .insertAdjacentHTML("beforeend", createMatch(`s${i+1}`, "Winner", "Winner"));
}

document.getElementById("final").innerHTML =
    createMatch("f1", "Winner", "Winner");

/* Warning line shown if the Sheet can't be reached */
document.getElementById("progressContainer")
.insertAdjacentHTML(
    "beforebegin",
    `<div id="loadWarning">Couldn't load the latest results. Showing what this device last saw.</div>`
);

/* ==========================
   WINNER LOGIC
========================== */

function getWinner(id){

    const p1 = document.getElementById(id+"p1")?.textContent.trim();
    const p2 = document.getElementById(id+"p2")?.textContent.trim();

    if(p1 === "BYE") return p2;
    if(p2 === "BYE") return p1;

    const s1 = parseInt(document.getElementById(id+"s1").value) || 0;
    const s2 = parseInt(document.getElementById(id+"s2").value) || 0;

    if(s1 >= RACE_TO && s1 > s2) return p1;
    if(s2 >= RACE_TO && s2 > s1) return p2;

    return null;
}

/* A real result - not an empty "Winner" placeholder */
function realWinner(id){
    const w = getWinner(id);
    return (w && w !== "Winner") ? w : null;
}

/* ==========================
   ADVANCEMENT
========================== */

function setPlayer(id,pos,name){

    const el = document.getElementById(id+pos);
    if(!el) return;

    /* If a score is changed or cleared, the spot goes back to "Winner" */
    el.textContent = name || "Winner";
}

function calculate(){

    /* QUARTERS */

    setPlayer("q1","p1",realWinner("m1"));
    setPlayer("q1","p2",realWinner("m2"));

    setPlayer("q2","p1",realWinner("m3"));
    setPlayer("q2","p2",realWinner("m4"));

    setPlayer("q3","p1",realWinner("m5"));
    setPlayer("q3","p2",realWinner("m6"));

    setPlayer("q4","p1",realWinner("m7"));
    setPlayer("q4","p2",realWinner("m8"));

    /* SEMIS */

    setPlayer("s1","p1",realWinner("q1"));
    setPlayer("s1","p2",realWinner("q2"));

    setPlayer("s2","p1",realWinner("q3"));
    setPlayer("s2","p2",realWinner("q4"));

    /* FINAL */

    setPlayer("f1","p1",realWinner("s1"));
    setPlayer("f1","p2",realWinner("s2"));

    /* CHAMPION */

    document.getElementById("championName").textContent =
        realWinner("f1") || "TBD";

    updateProgress();
    saveScores();

}
/* ==========================
   PROGRESS BAR
========================== */

function updateProgress(){

    let done = 0;

    ALL_MATCHES.forEach(id=>{
        const box = document.getElementById(id);
        const complete = !!realWinner(id);
        if(box) box.classList.toggle("complete", complete);
        if(complete) done++;
    });

    document.getElementById("progressText").textContent =
        `Tournament Progress: ${done} / ${ALL_MATCHES.length} Matches Complete`;

    document.getElementById("progressFill").style.width =
        Math.round(done / ALL_MATCHES.length * 100) + "%";
}

/* ==========================
   SAVE ON THIS DEVICE (backup)
========================== */

function saveScores(){

    const scores = {};

    document.querySelectorAll(".score, .breaks").forEach(box=>{
        scores[box.id] = box.value;
    });

    try{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
    }catch(e){
        /* some phones block storage inside embedded pages - the Sheet still saves */
    }
}

function loadScores(){

    let scores = {};

    try{
        scores = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    }catch(e){
        scores = {};
    }

    document.querySelectorAll(".score, .breaks").forEach(box=>{
        if(scores[box.id] !== undefined){
            box.value = scores[box.id];
        }
    });

    calculate();
}

/* ==========================
   SAVE MESSAGES UNDER EACH MATCH
========================== */

const pendingTimers = {};
const unsaved = new Set();

function setStatus(matchId,state,text){

    const el = document.getElementById(matchId+"status");
    if(!el) return;

    el.className = "save-status " + state;
    el.textContent = text;
    el.onclick = (state === "error") ? ()=>saveMatchToSheet(matchId) : null;
}

/* ==========================
   LOAD FROM GOOGLE SHEET
========================== */

async function loadSheetScores(){

    try{

        const response = await fetch(LOAD_URL, { cache:"no-store" });

        if(!response.ok){
            throw new Error("Server replied " + response.status);
        }

        const data = await response.json();

        if(!Array.isArray(data)){
            throw new Error("Unexpected data from Sheet");
        }

        const active = document.activeElement;

        data.forEach(match=>{

    const id = String(match.matchId || "").trim();

/* Ignore invalid match IDs */
if(!id) return;

/* Always check server lock status */
const locked =
    match.locked === true ||
    String(match.locked).toUpperCase() === "TRUE";

if(!finalizingMatches.has(id)){
    applyMatchLockedState(id, locked);
}

/* Don't overwrite a match being edited */
if(unsaved.has(id)) return;

    /* Load scores and breaks */
    [
        ["s1","score1"],
        ["s2","score2"],
        ["b1","breaks1"],
        ["b2","breaks2"]
    ].forEach(([suffix,key])=>{

        const box = document.getElementById(id+suffix);

        if(!box || (box === active && !locked)) return;

        const value = match[key];

        box.value =
            (value === undefined || value === null)
                ? ""
                : String(value);

    });

});

        document.getElementById("loadWarning").style.display = "none";
        return true;
    }
    catch(error){

        console.error("Sheet Load Error", error);
        document.getElementById("loadWarning").style.display = "block";
        return false;
    }
}

/* =====================================
   TEST MATCH SAVE QUEUE
===================================== */

const matchRequestQueues = new Map();

const lockedMatches = new Set();

const finalizingMatches = new Set();


function getMatchPayload(matchId){

    return {

        matchId: matchId,

        player1:
            document.getElementById(matchId+"p1")
                ?.textContent.trim() || "",

        player2:
            document.getElementById(matchId+"p2")
                ?.textContent.trim() || "",

        score1:
            document.getElementById(matchId+"s1")
                ?.value || "",

        score2:
            document.getElementById(matchId+"s2")
                ?.value || "",

        breaks1:
            document.getElementById(matchId+"b1")
                ?.value || "",

        breaks2:
            document.getElementById(matchId+"b2")
                ?.value || ""

    };

}


/* Process requests for each match in order */

function queueMatchRequest(matchId, action="save"){

    const previous =
        matchRequestQueues.get(matchId) ||
        Promise.resolve();

    const request = previous
        .catch(()=>{})
        .then(async()=>{

            if(
                action === "save" &&
                lockedMatches.has(matchId)
            ){
                return {
                    success:true,
                    locked:true,
                    skipped:true
                };
            }

            const payload = getMatchPayload(matchId);

            payload.action = action;

            const response = await fetch(
                SAVE_URL,
                {
                    method:"POST",

                    headers:{
                        "Content-Type":"application/json"
                    },

                    body:JSON.stringify(payload)
                }
            );

            if(!response.ok){
                throw new Error(
                    "Server replied " + response.status
                );
            }

            const result = await response.json();

            if(result.success !== true){
                throw new Error(
                    result.error || "Save failed"
                );
            }

            return result;

        });

    matchRequestQueues.set(matchId,request);

    request.then(
        ()=>{
            if(matchRequestQueues.get(matchId) === request){
                matchRequestQueues.delete(matchId);
            }
        },
        ()=>{
            if(matchRequestQueues.get(matchId) === request){
                matchRequestQueues.delete(matchId);
            }
        }
    );

    return request;

}


/* Normal automatic saving */

async function saveMatchToSheet(matchId){

    clearTimeout(pendingTimers[matchId]);

    if(lockedMatches.has(matchId)){
        return;
    }

    setStatus(matchId,"","Saving…");

    try{

        const result =
            await queueMatchRequest(matchId,"save");

        unsaved.delete(matchId);

        if(result.locked === true){
            applyMatchLockedState(matchId,true);
        }

        setStatus(
            matchId,
            "saved",
            "✓ Saved"
        );

        setTimeout(()=>{

            const el =
                document.getElementById(matchId+"status");

            if(
                el &&
                el.classList.contains("saved")
            ){
                setStatus(matchId,"","");
            }

        },4000);

        return result;

    }
    catch(error){

        console.error(
            "Save Error",
            matchId,
            error
        );

        setStatus(
            matchId,
            "error",
            "Not saved – tap here to try again"
        );

        return null;

    }

}
/* =====================================
   COMPLETE MATCH - TEST VERSION
===================================== */

function applyMatchLockedState(matchId,locked){

    if(finalizingMatches.has(matchId)){
        return;
    }

    if(locked){
        lockedMatches.add(matchId);
    }else{
        lockedMatches.delete(matchId);
    }

    ["s1","s2","b1","b2"].forEach(field=>{

        const box =
            document.getElementById(
                matchId + field
            );

        if(box){
            box.disabled = locked;
        }

    });

    const button =
        document.getElementById(
            matchId+"completeButton"
        );

    if(button){

        button.disabled = locked;

        button.textContent = locked
            ? "🔒 Match Locked"
            : "✅ Complete Match";

    }

}


/* Validate final result before submission */

function validateCompletedMatch(matchId){

    const payload = getMatchPayload(matchId);

    const p1 = payload.player1;
    const p2 = payload.player2;

    if(
        !p1 ||
        !p2 ||
        p1 === "BYE" ||
        p2 === "BYE" ||
        p1 === "Winner" ||
        p2 === "Winner"
    ){
        throw new Error(
            "Both players must be assigned"
        );
    }

    if(
        payload.score1 === "" ||
        payload.score2 === ""
    ){
        throw new Error(
            "Both final scores are required"
        );
    }

    const s1 = Number(payload.score1);
    const s2 = Number(payload.score2);

    if(
        !Number.isInteger(s1) ||
        !Number.isInteger(s2) ||
        s1 < 0 ||
        s2 < 0
    ){
        throw new Error("Invalid score");
    }

    if(
        !(
            (s1 >= RACE_TO && s1 > s2) ||
            (s2 >= RACE_TO && s2 > s1)
        )
    ){
        throw new Error(
            "A player must reach the winning score"
        );
    }

    return true;

}


/* Finalize and lock a completed match */

async function completeMatch(matchId){

    if(
        lockedMatches.has(matchId) ||
        finalizingMatches.has(matchId)
    ){
        return;
    }

    try{

        validateCompletedMatch(matchId);

    }catch(error){

        alert(error.message);
        return;

    }

    if(!confirm(
        "Complete this match and lock the scores and breaks?"
    )){
        return;
    }

    clearTimeout(pendingTimers[matchId]);

    finalizingMatches.add(matchId);

    const button =
        document.getElementById(
            matchId+"completeButton"
        );

    if(button){
        button.disabled = true;
        button.textContent = "Saving & Locking…";
    }

    ["s1","s2","b1","b2"].forEach(field=>{

        const box =
            document.getElementById(matchId+field);

        if(box){
            box.disabled = true;
        }

    });

    setStatus(matchId,"","Finalizing match…");

    try{

        const result =
            await queueMatchRequest(
                matchId,
                "finalize"
            );

        if(result.locked !== true){
            throw new Error(
                "Server did not confirm match lock"
            );
        }

        unsaved.delete(matchId);

        lockedMatches.add(matchId);

        setStatus(
            matchId,
            "saved",
            "✓ Match completed and locked"
        );

    }catch(error){

        console.error(
            "Finalize Error",
            matchId,
            error
        );

        setStatus(
            matchId,
            "error",
            "Match not finalized"
        );

        alert(error.message);

    }finally{

        finalizingMatches.delete(matchId);

        applyMatchLockedState(
            matchId,
            lockedMatches.has(matchId)
        );

    }

}


/* Create Complete Match buttons */

ALL_MATCHES.forEach(matchId=>{

    const match =
        document.getElementById(matchId);

    if(!match) return;

    const button =
        document.createElement("button");

    button.type = "button";

    button.id =
        matchId+"completeButton";

    button.className =
        "complete-match-button";

    button.textContent =
        "✅ Complete Match";

    button.addEventListener(
        "click",
        ()=>completeMatch(matchId)
    );

    match.appendChild(button);

});
/* ==========================
   SCROLLING (Android fix)
========================== */

const wrapper = document.querySelector(".bracket-wrapper");

/* Once the person swipes, leave their scroll position alone */
["touchstart","pointerdown","wheel"].forEach(evt=>{
    wrapper.addEventListener(evt, ()=>{ wrapper.dataset.touched = "1"; }, { passive:true });
});

function resetScroll(){
    if(wrapper && !wrapper.dataset.touched){
        wrapper.scrollLeft = 0;   /* start at Round 1 */
    }
}
/* =====================================
   MCLEAN PLAYER NAME SYNCHRONIZATION
===================================== */

const MCLEAN_ADVANCEMENT_MATCHES = [
    "q1","q2","q3","q4",
    "s1","s2",
    "f1"
];

const playerNameTimers = {};

/* Read the current player names from a match */

function getMcLeanPlayerNames(matchId){

    return {
        player1:
            document.getElementById(matchId+"p1")
                ?.textContent.trim() || "",

        player2:
            document.getElementById(matchId+"p2")
                ?.textContent.trim() || ""
    };

}

/* Remember names before advancement recalculates */

function snapshotMcLeanNames(){

    const names = {};

    MCLEAN_ADVANCEMENT_MATCHES.forEach(id=>{
        names[id] = getMcLeanPlayerNames(id);
    });

    return names;
}

/* Save only player names, not scores or breaks */

async function saveMcLeanPlayerNames(matchId){

    const names = getMcLeanPlayerNames(matchId);

    try{

        const response = await fetch(
            SAVE_URL,
            {
                method:"POST",

                headers:{
                    "Content-Type":"application/json"
                },

                body:JSON.stringify({
                    matchId:matchId,
                    player1:names.player1,
                    player2:names.player2
                })
            }
        );

        if(!response.ok){
            throw new Error(
                "HTTP " + response.status
            );
        }

        const result = await response.json();

        if(result.success !== true){
            throw new Error(
                result.error || "Player name save failed"
            );
        }

        console.log(
            "Player names saved:",
            matchId,
            names.player1,
            names.player2
        );

    }
    catch(error){

        console.error(
            "McLean player name save error:",
            matchId,
            error
        );

    }

}

/* Detect name changes and schedule their save */

function queueMcLeanNameChanges(previousNames){

    MCLEAN_ADVANCEMENT_MATCHES.forEach(id=>{

        const before = previousNames[id];
        const after = getMcLeanPlayerNames(id);

        if(
            before.player1 !== after.player1 ||
            before.player2 !== after.player2
        ){

            clearTimeout(playerNameTimers[id]);

            playerNameTimers[id] = setTimeout(()=>{
                saveMcLeanPlayerNames(id);
            },2200);

        }

    });

}
/* ==========================
   EVENTS
========================== */

function isScoreBox(el){
    return el &&
           el.matches &&
           el.matches(".score, .breaks");
}

function matchIdFromBox(box){
    return box.id.replace(/[sb][12]$/,"");
}

/* Save scores after typing stops */

document.addEventListener("input",(e)=>{

    if(!isScoreBox(e.target)) return;

    const matchId = matchIdFromBox(e.target);

    /* Remember player names before recalculation */

    const previousNames = snapshotMcLeanNames();

    unsaved.add(matchId);

    /* Update bracket and advancement */

    calculate();

    /* Queue only changed advancing names */

    queueMcLeanNameChanges(previousNames);

    setStatus(matchId,"","Not saved yet…");

    clearTimeout(pendingTimers[matchId]);

    pendingTimers[matchId] = setTimeout(()=>{
        saveMatchToSheet(matchId);
    },1500);

});

/* Save immediately when leaving a field */

document.addEventListener("change",(e)=>{

    if(!isScoreBox(e.target)) return;

    const matchId = matchIdFromBox(e.target);

    const previousNames = snapshotMcLeanNames();

    calculate();

    queueMcLeanNameChanges(previousNames);

    saveMatchToSheet(matchId);

    setTimeout(centerBracket,25);

});

/* Save pending changes when leaving the page */

document.addEventListener("visibilitychange",()=>{

    if(document.visibilityState === "hidden"){

        unsaved.forEach(matchId=>{
            saveMatchToSheet(matchId);
        });

    }

});

/* Load existing scores */

window.addEventListener("load",async()=>{

    loadScores();

    centerBracket();
    resetScroll();

    await loadSheetScores();

    calculate();

    setTimeout(()=>{
        centerBracket();
        resetScroll();
    },300);

});

/* Refresh scores from Google Sheets */

setInterval(async()=>{

    if(document.visibilityState !== "visible"){
        return;
    }

    const ok = await loadSheetScores();

    if(ok){
        calculate();
        centerBracket();
    }

},REFRESH_SECONDS * 1000);

/* Maintain bracket alignment */

window.addEventListener("resize",()=>{

    setTimeout(centerBracket,100);

});

/* ==========================
   LINE UP THE MATCHES
========================== */

function centerMatch(topId,bottomId,targetId){

    const top = document.getElementById(topId);
    const bottom = document.getElementById(bottomId);
    const target = document.getElementById(targetId);

    if(!top || !bottom || !target) return;

    const topCenter = top.offsetTop + (top.offsetHeight / 2);
    const bottomCenter = bottom.offsetTop + (bottom.offsetHeight / 2);

    target.style.position = "absolute";
    target.style.top =
        ((topCenter + bottomCenter) / 2) - (target.offsetHeight / 2) + "px";
}

function centerBracket(){

    centerMatch("m1","m2","q1");
    centerMatch("m3","m4","q2");
    centerMatch("m5","m6","q3");
    centerMatch("m7","m8","q4");

    centerMatch("q1","q2","s1");
    centerMatch("q3","q4","s2");

    centerMatch("s1","s2","f1");

    positionChampion();
}

function positionChampion(){

    const finalMatch = document.getElementById("f1");
    const champion = document.querySelector(".champion-section");

    if(!finalMatch || !champion) return;

    champion.style.position = "absolute";
    champion.style.top = (finalMatch.offsetTop + 220) + "px";
}

setTimeout(centerBracket, 50);
