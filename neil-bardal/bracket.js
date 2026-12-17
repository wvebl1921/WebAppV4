/* ============================================
   NEIL BARDAL TOURNAMENT
   COMPLETE BRACKET.JS

   Scores and Breaks
   Player Name Synchronization
   BYE Advancement
   Green Completed Match Borders
   Google Sheets Synchronization
   Local Backup
============================================ */

const RACE_TO = 400;

const STORAGE_KEY = "neil-bardal";

const LOAD_URL =
    "/.netlify/functions/loadScoreBardal";

const SAVE_URL =
    "/.netlify/functions/saveScoreBardal";

const REFRESH_SECONDS = 60;


/* ============================================
   MATCH IDENTIFIERS
============================================ */

const ALL_MATCHES = [
    "m1","m2","m3","m4",
    "m5","m6","m7","m8",
    "m9","m10","m11","m12",
    "m13","m14","m15","m16",
    "r1","r2","r3","r4",
    "r5","r6","r7","r8",
    "q1","q2","q3","q4",
    "s1","s2",
    "f1"
];


/* ============================================
   EXTRA STYLES
============================================ */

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
    overflow-anchor:none;
}

#loadWarning{
    display:none;
    text-align:center;
    color:#c00;
    font-weight:bold;
    margin-bottom:10px;
}
</style>
`);


/* ============================================
   MATCH TEMPLATE
============================================ */

function createMatch(id,p1,p2,isRound1=false){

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

                <span id="${id}p2">
                    ${isRound1 ? p2.name : p2}
                </span>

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

        <div
            class="save-status"
            id="${id}status"
        ></div>

    </div>
    `;
}


/* ============================================
   BUILD BRACKET
============================================ */

for(let i=0;i<16;i++){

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

for(let i=0;i<8;i++){

    document.getElementById("round2")
        .insertAdjacentHTML(
            "beforeend",
            createMatch(
                `r${i+1}`,
                "Winner",
                "Winner"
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

document.getElementById("final").innerHTML =
    createMatch(
        "f1",
        "Winner",
        "Winner"
    );

document.getElementById("progressContainer")
    .insertAdjacentHTML(
        "beforebegin",
        `<div id="loadWarning">
        Couldn't load the latest results.
        Showing what this device last saw.
        </div>`
    );


/* ============================================
   WINNER LOGIC
============================================ */

function getWinner(id){

    const p1 =
        document.getElementById(id+"p1")
            ?.textContent.trim();

    const p2 =
        document.getElementById(id+"p2")
            ?.textContent.trim();

    if(!p1 || !p2) return null;

    if(p1 === "Winner" || p2 === "Winner"){
        return null;
    }

    if(p1 === "BYE" && p2 !== "BYE"){
        return p2;
    }

    if(p2 === "BYE" && p1 !== "BYE"){
        return p1;
    }

    const s1 =
        parseInt(
            document.getElementById(id+"s1").value
        ) || 0;

    const s2 =
        parseInt(
            document.getElementById(id+"s2").value
        ) || 0;

    if(s1 >= RACE_TO && s1 > s2){
        return p1;
    }

    if(s2 >= RACE_TO && s2 > s1){
        return p2;
    }

    return null;
}


function realWinner(id){

    const winner = getWinner(id);

    return (
        winner &&
        winner !== "Winner" &&
        winner !== "BYE"
    ) ? winner : null;
}


/* ============================================
   PLAYER ADVANCEMENT
============================================ */

function setPlayer(id,pos,name){

    const el =
        document.getElementById(id+pos);

    if(!el) return;

    el.textContent = name || "Winner";
}


function calculate(){

    /* ROUND 2 */

    for(let i=1;i<=8;i++){

        setPlayer(
            `r${i}`,
            "p1",
            realWinner(`m${i*2-1}`)
        );

        setPlayer(
            `r${i}`,
            "p2",
            realWinner(`m${i*2}`)
        );
    }

    /* QUARTER FINALS */

    for(let i=1;i<=4;i++){

        setPlayer(
            `q${i}`,
            "p1",
            realWinner(`r${i*2-1}`)
        );

        setPlayer(
            `q${i}`,
            "p2",
            realWinner(`r${i*2}`)
        );
    }

    /* SEMIFINALS */

    for(let i=1;i<=2;i++){

        setPlayer(
            `s${i}`,
            "p1",
            realWinner(`q${i*2-1}`)
        );

        setPlayer(
            `s${i}`,
            "p2",
            realWinner(`q${i*2}`)
        );
    }

    /* FINAL */

    setPlayer(
        "f1",
        "p1",
        realWinner("s1")
    );

    setPlayer(
        "f1",
        "p2",
        realWinner("s2")
    );

    /* CHAMPION */

    document.getElementById("championName")
        .textContent =
            realWinner("f1") || "TBD";

    updateProgress();

    saveScores();
}


/* ============================================
   PROGRESS AND GREEN BORDERS
============================================ */

function updateProgress(){

    let completed = 0;

    ALL_MATCHES.forEach(id=>{

        const box =
            document.getElementById(id);

        const complete =
            !!realWinner(id);

        if(box){
            box.classList.toggle(
                "complete",
                complete
            );
        }

        if(complete){
            completed++;
        }
    });

    document.getElementById("progressText")
        .textContent =
        `Tournament Progress: ${completed} / ${ALL_MATCHES.length} Matches Complete`;

    document.getElementById("progressFill")
        .style.width =
        Math.round(
            completed / ALL_MATCHES.length * 100
        ) + "%";
}


/* ============================================
   LOCAL BACKUP
============================================ */

function saveScores(){

    const scores = {};

    document.querySelectorAll(
        ".score, .breaks"
    ).forEach(box=>{

        scores[box.id] = box.value;

    });

    try{

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(scores)
        );

    }catch(error){

        console.warn(
            "Local storage unavailable",
            error
        );

    }
}


function loadScores(){

    let scores = {};

    try{

        scores = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "{}"
        );

    }catch(error){

        scores = {};

    }

    document.querySelectorAll(
        ".score, .breaks"
    ).forEach(box=>{

        if(scores[box.id] !== undefined){
            box.value = scores[box.id];
        }

    });

    calculate();
}


/* ============================================
   SAVE STATUS
============================================ */

const pendingTimers = {};

const unsaved = new Set();

function setStatus(matchId,state,text){

    const el =
        document.getElementById(
            matchId+"status"
        );

    if(!el) return;

    el.className =
        "save-status " + state;

    el.textContent = text;

    el.onclick =
        state === "error"
        ? ()=>saveMatchToSheet(matchId)
        : null;
}


/* ============================================
   PLAYER NAME SYNCHRONIZATION
============================================ */

const sheetPlayerNames = new Map();

const pendingNameUpdates = new Map();

let nameSyncRunning = false;

let sheetLoadRunning = false;


/* Get the names currently displayed */

function getMatchPlayerNames(matchId){

    return {

        player1:
            document.getElementById(
                matchId+"p1"
            )?.textContent.trim() || "",

        player2:
            document.getElementById(
                matchId+"p2"
            )?.textContent.trim() || ""

    };
}


/* Names from Google Sheets */

function rememberSheetNames(data){

    data.forEach(match=>{

        const id =
            String(match.matchId || "").trim();

        if(!ALL_MATCHES.includes(id)){
            return;
        }

        sheetPlayerNames.set(id,{

            player1:
                String(match.player1 ?? "").trim(),

            player2:
                String(match.player2 ?? "").trim()

        });

    });
}


/* Queue a name-only update */

function queueNameUpdate(matchId){

    if(!ALL_MATCHES.includes(matchId)){
        return;
    }

    const names =
        getMatchPlayerNames(matchId);

    const existing =
        sheetPlayerNames.get(matchId);

    if(
        existing &&
        existing.player1 === names.player1 &&
        existing.player2 === names.player2
    ){
        return;
    }

    pendingNameUpdates.set(
        matchId,
        names
    );

    processNameUpdates();
}


/* Send name-only updates sequentially */

async function processNameUpdates(){

    if(nameSyncRunning) return;

    nameSyncRunning = true;

    try{

        while(pendingNameUpdates.size > 0){

            const entry =
                pendingNameUpdates.entries()
                    .next().value;

            if(!entry) break;

            const [matchId,names] = entry;

            pendingNameUpdates.delete(matchId);

            /* Do not interfere with unsaved scores */

            if(unsaved.has(matchId)){
                continue;
            }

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

                const result =
                    await response.json();

                if(result.success !== true){
                    throw new Error(
                        result.error ||
                        "Player name update failed"
                    );
                }

                sheetPlayerNames.set(
                    matchId,
                    names
                );

                console.log(
                    "Bardal player names saved:",
                    matchId
                );

            }catch(error){

                console.error(
                    "Bardal name synchronization error:",
                    matchId,
                    error
                );

                /* Retry on a later refresh */

                sheetPlayerNames.delete(matchId);

            }

        }

    }finally{

        nameSyncRunning = false;

    }
}


/* Compare all match names with the Sheet */

function synchronizePlayerNames(){

    ALL_MATCHES.forEach(id=>{

        if(unsaved.has(id)){
            return;
        }

        queueNameUpdate(id);

    });
}


/* ============================================
   LOAD FROM GOOGLE SHEETS
============================================ */

async function loadSheetScores(){

    if(sheetLoadRunning){
        return false;
    }

    sheetLoadRunning = true;

    try{

        const response = await fetch(
            LOAD_URL,
            {
                cache:"no-store"
            }
        );

        if(!response.ok){
            throw new Error(
                "Server replied " + response.status
            );
        }

        const data =
            await response.json();

        if(!Array.isArray(data)){
            throw new Error(
                "Unexpected data from Sheet"
            );
        }

        const active =
            document.activeElement;

        data.forEach(match=>{

            const id =
                String(match.matchId || "").trim();

            if(
                !ALL_MATCHES.includes(id) ||
                unsaved.has(id)
            ){
                return;
            }

            [
                ["s1","score1"],
                ["s2","score2"],
                ["b1","breaks1"],
                ["b2","breaks2"]
            ].forEach(([suffix,key])=>{

                const box =
                    document.getElementById(
                        id+suffix
                    );

                if(!box || box === active){
                    return;
                }

                const value =
                    match[key];

                box.value =
                    value === undefined ||
                    value === null
                    ? ""
                    : String(value);

            });

        });

        /* Rebuild advancement and borders */

        calculate();

        /* Remember what Google Sheets contains */

        rememberSheetNames(data);

        /* Queue missing or changed names */

        synchronizePlayerNames();

        document.getElementById(
            "loadWarning"
        ).style.display = "none";

        setTimeout(
            centerBracket,
            50
        );

        return true;

    }catch(error){

        console.error(
            "Sheet Load Error",
            error
        );

        document.getElementById(
            "loadWarning"
        ).style.display = "block";

        return false;

    }finally{

        sheetLoadRunning = false;

    }
}


/* ============================================
   SAVE SCORES AND BREAKS
============================================ */

async function saveMatchToSheet(matchId){

    clearTimeout(
        pendingTimers[matchId]
    );

    unsaved.add(matchId);

    setStatus(
        matchId,
        "",
        "Saving…"
    );

    const names =
        getMatchPlayerNames(matchId);

    const payload = {

        matchId:matchId,

        player1:names.player1,

        player2:names.player2,

        score1:
            document.getElementById(
                matchId+"s1"
            )?.value || "",

        score2:
            document.getElementById(
                matchId+"s2"
            )?.value || "",

        breaks1:
            document.getElementById(
                matchId+"b1"
            )?.value || "",

        breaks2:
            document.getElementById(
                matchId+"b2"
            )?.value || ""

    };

    try{

        const response = await fetch(
            SAVE_URL,
            {
                method:"POST",

                keepalive:true,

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

        const result =
            await response.json();

        if(result.success !== true){
            throw new Error(
                result.error || "Save failed"
            );
        }

        unsaved.delete(matchId);

        sheetPlayerNames.set(
            matchId,
            names
        );

        setStatus(
            matchId,
            "saved",
            "✓ Saved"
        );

        setTimeout(()=>{

            const el =
                document.getElementById(
                    matchId+"status"
                );

            if(
                el &&
                el.classList.contains("saved")
            ){
                setStatus(
                    matchId,
                    "",
                    ""
                );
            }

        },4000);

    }catch(error){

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

    }
}


/* ============================================
   SCROLLING
============================================ */

const wrapper =
    document.querySelector(
        ".bracket-wrapper"
    );

if(wrapper){

    [
        "touchstart",
        "pointerdown",
        "wheel"
    ].forEach(evt=>{

        wrapper.addEventListener(
            evt,
            ()=>{
                wrapper.dataset.touched = "1";
    
