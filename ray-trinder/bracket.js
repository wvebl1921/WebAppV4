// Ray Trinder cloud sync added
// sync to Google Sheet success
// Dec 11, 2026

const RACE_TO = 400;
const API_URL =
"/.netlify/functions/loadScoreTrinder";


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
                <span id="${id}p1">
                    ${isRound1 ? p1.name : p1}
                </span>

                <input
                    class="score"
                    id="${id}s1"
                    type="number"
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

    </div>
    `;
}

/* ==========================
   BUILD BRACKET
========================== */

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

document.getElementById("final")
.innerHTML =
createMatch(
    "f1",
    "Winner",
    "Winner"
);

/* ==========================
   WINNER LOGIC
========================== */

function getWinner(id){

    const p1 =
        document.getElementById(id+"p1")
        ?.textContent.trim();

    const p2 =
        document.getElementById(id+"p2")
        ?.textContent.trim();

    if(p1 === "BYE") return p2;

    if(p2 === "BYE") return p1;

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

/* ==========================
   ADVANCEMENT
========================== */

function setPlayer(id,pos,name){

    const el = document.getElementById(id+pos);

    if(!el) return;

    el.textContent = name || "Winner";

}

function calculate(){
   console.log(
    "m1",
    document.getElementById("m1p1")?.textContent,
    document.getElementById("m1p2")?.textContent
);

    /* ROUND 2 */

    setPlayer("r1","p1",getWinner("m1"));
    setPlayer("r1","p2",getWinner("m2"));

    setPlayer("r2","p1",getWinner("m3"));
    setPlayer("r2","p2",getWinner("m4"));

    setPlayer("r3","p1",getWinner("m5"));
    setPlayer("r3","p2",getWinner("m6"));

    setPlayer("r4","p1",getWinner("m7"));
    setPlayer("r4","p2",getWinner("m8"));

    setPlayer("r5","p1",getWinner("m9"));
    setPlayer("r5","p2",getWinner("m10"));

    setPlayer("r6","p1",getWinner("m11"));
    setPlayer("r6","p2",getWinner("m12"));

    setPlayer("r7","p1",getWinner("m13"));
    setPlayer("r7","p2",getWinner("m14"));

    setPlayer("r8","p1",getWinner("m15"));
    setPlayer("r8","p2",getWinner("m16"));

    /* QUARTERS */

    setPlayer("q1","p1",getWinner("r1"));
    setPlayer("q1","p2",getWinner("r2"));

    setPlayer("q2","p1",getWinner("r3"));
    setPlayer("q2","p2",getWinner("r4"));

    setPlayer("q3","p1",getWinner("r5"));
    setPlayer("q3","p2",getWinner("r6"));

    setPlayer("q4","p1",getWinner("r7"));
    setPlayer("q4","p2",getWinner("r8"));

    /* SEMIS */

    setPlayer("s1","p1",getWinner("q1"));
    setPlayer("s1","p2",getWinner("q2"));

    setPlayer("s2","p1",getWinner("q3"));
    setPlayer("s2","p2",getWinner("q4"));

    /* FINAL */

    setPlayer("f1","p1",getWinner("s1"));
    setPlayer("f1","p2",getWinner("s2"));

    /* CHAMPION */

    const champion =
        getWinner("f1");

    document.getElementById(
    "championName"
).textContent =
    champion || "TBD";
/* Green borders for completed matches */

[
    "m1","m2","m3","m4",
    "m5","m6","m7","m8",
    "m9","m10","m11","m12",
    "m13","m14","m15","m16",
    "r1","r2","r3","r4",
    "r5","r6","r7","r8",
    "q1","q2","q3","q4",
    "s1","s2","f1"
].forEach(id => {

    const box = document.getElementById(id);

    if(box){
        box.classList.toggle(
            "complete",
            !!getWinner(id)
        );
    }

});
saveScores();

/*
[
"m1","m2","m3","m4",
"m5","m6","m7","m8",
"m9","m10","m11","m12",
"m13","m14","m15","m16",
"r1","r2","r3","r4",
"r5","r6","r7","r8",
"q1","q2","q3","q4",
"s1","s2",
"f1"
].forEach(saveMatchToSheet);
*/
   
}
function saveScores(){

    const scores = {};

    document
    .querySelectorAll(".score, .breaks")
    .forEach(box=>{

        scores[box.id] = box.value;

    });

    localStorage.setItem(
        "ray-trinder",
        JSON.stringify(scores)
    );

}

function loadScores(){

console.log("Loading From Sheet");

    const scores =
        JSON.parse(
            localStorage.getItem(
                "ray-trinder"
            ) || "{}"
        );

    document
    .querySelectorAll(".score, .breaks")
    .forEach(box=>{

        if(scores[box.id] !== undefined){

            box.value = scores[box.id];

        }

    });

    setTimeout(centerBracket,50);
}
async function loadSheetScores(){

    console.log("Loading From Sheet");

    try{

        const response =
            await fetch(API_URL);

        const data =
            await response.json();

        data.forEach(match=>{

            const s1 =
                document.getElementById(
                    match.matchId + "s1"
                );

            const s2 =
                document.getElementById(
                    match.matchId + "s2"
                );

            const b1 =
                document.getElementById(
                    match.matchId + "b1"
                );

            const b2 =
                document.getElementById(
                    match.matchId + "b2"
                );

            if(s1) s1.value = match.score1 || "";
            if(s2) s2.value = match.score2 || "";

            if(b1) b1.value = match.breaks1 || "";
            if(b2) b2.value = match.breaks2 || "";

        });

        // Recalculate winners after Google Sheets loads
        calculate();

        setTimeout(centerBracket,50);

    }
    catch(error){

        console.error(
            "Sheet Load Error",
            error
        );

    }

}
async function saveMatchToSheet(matchId){

    console.log(
        "Saving Match:",
        matchId
    );

    try{

        await fetch(
            "/.netlify/functions/saveScoreTrinder",
            {

                method:"POST",

                headers:{
                    "Content-Type":"application/json"
                },

                body: JSON.stringify({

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

})

            }
        );

    }
    catch(error){

        console.error(
            "Save Error",
            error
        );

    }

}
setTimeout(
    centerBracket,
    50
);
/* =====================================
   AUTOMATIC PLAYER NAME SYNCHRONIZATION
===================================== */

const TRINDER_MATCH_IDS = [
    "m1","m2","m3","m4",
    "m5","m6","m7","m8",
    "m9","m10","m11","m12",
    "m13","m14","m15","m16",
    "r1","r2","r3","r4",
    "r5","r6","r7","r8",
    "q1","q2","q3","q4",
    "s1","s2","f1"
];

function getMatchPlayerNames(matchId) {

    return {
        player1:
            document.getElementById(matchId + "p1")
                ?.textContent.trim() || "",

        player2:
            document.getElementById(matchId + "p2")
                ?.textContent.trim() || ""
    };

}

async function savePlayerNamesToSheet(matchId) {

    const names = getMatchPlayerNames(matchId);

    try {

        const response = await fetch(
            "/.netlify/functions/saveScoreTrinder",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    matchId: matchId,
                    player1: names.player1,
                    player2: names.player2
                })
            }
        );

        if (!response.ok) {
            throw new Error(
                "HTTP " + response.status
            );
        }

        const result = await response.json();

        if (result.success !== true) {
            throw new Error(
                result.error || "Player save failed"
            );
        }

        console.log(
            "Player names synchronized:",
            matchId
        );

    } catch(error) {

        console.error(
            "Player synchronization error:",
            matchId,
            error
        );

    }

}
/* ==========================
   EVENTS
========================== */

document.addEventListener(
    "change",
    async (e) => {

        if (
            !e.target.matches(
                "input.score, input.breaks"
            )
        ) {
            return;
        }

        const id = e.target.id;

        if (!/[sb][12]$/.test(id)) {
            return;
        }

        const matchId =
            id.replace(/[sb][12]$/, "");

        if (!TRINDER_MATCH_IDS.includes(matchId)) {
            return;
        }

        console.log(
            "CHANGE EVENT FIRED:",
            matchId
        );

        // Remember player names before recalculation

        const previousNames = {};

        TRINDER_MATCH_IDS.forEach(id => {
            previousNames[id] =
                getMatchPlayerNames(id);
        });

        // Recalculate winner advancement

        calculate();

        // Save the match that was edited

        await saveMatchToSheet(matchId);

        // Update only advancing matches
        // whose player names have changed

        for (const id of TRINDER_MATCH_IDS) {

            if (id.startsWith("m")) {
                continue;
            }

            const before = previousNames[id];
            const after = getMatchPlayerNames(id);

            if (
                before.player1 !== after.player1 ||
                before.player2 !== after.player2
            ) {

                await savePlayerNamesToSheet(id);

            }

        }

        setTimeout(centerBracket, 50);

    }
);
setInterval(
    loadSheetScores,
    15000
);
window.addEventListener(
    "load",
    async()=>{
        loadScores();
        calculate();

        await loadSheetScores();

        calculate();
        setTimeout(centerBracket,50);
    }
);

function centerMatch(topId,bottomId,targetId){

    const top = document.getElementById(topId);
    const bottom = document.getElementById(bottomId);
    const target = document.getElementById(targetId);

    if(!top || !bottom || !target){
        return;
    }

    const topCenter =
        top.offsetTop + (top.offsetHeight / 2);

    const bottomCenter =
        bottom.offsetTop + (bottom.offsetHeight / 2);

    const targetHeight =
        target.offsetHeight;

    target.style.position = "absolute";

    target.style.top =
        ((topCenter + bottomCenter) / 2) -
        (targetHeight / 2) + "px";
}
function centerBracket(){

    centerMatch("m1","m2","r1");
    centerMatch("m3","m4","r2");
    centerMatch("m5","m6","r3");
    centerMatch("m7","m8","r4");
    centerMatch("m9","m10","r5");
    centerMatch("m11","m12","r6");
    centerMatch("m13","m14","r7");
    centerMatch("m15","m16","r8");

    centerMatch("r1","r2","q1");
    centerMatch("r3","r4","q2");
    centerMatch("r5","r6","q3");
    centerMatch("r7","r8","q4");

    centerMatch("q1","q2","s1");
    centerMatch("q3","q4","s2");

    centerMatch("s1","s2","f1");

    positionChampion();
}
window.addEventListener(
    "resize",
    ()=>{
        setTimeout(
            centerBracket,
            100
        );
    }
);
function positionChampion(){

    const finalMatch =
        document.getElementById("f1");

    const champion =
        document.querySelector(".champion-section");

    if(!finalMatch || !champion){
        return;
    }

    champion.style.position = "absolute";

    champion.style.top =
        (finalMatch.offsetTop + 220) + "px";

}
/* =====================================
   MOBILE START POSITION - ROUND 1                  // Mobile start position corrected Dec 18, 2026
===================================== */

function startTrinderAtRound1(){

    const wrapper =
        document.querySelector(".bracket-wrapper");

    if(!wrapper) return;

    wrapper.scrollLeft = 0;
}

window.addEventListener("load", ()=>{

    requestAnimationFrame(startTrinderAtRound1);

    setTimeout(startTrinderAtRound1, 300);

});
