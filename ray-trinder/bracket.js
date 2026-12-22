// Trigger Trinder admin-lock TEST deployment #2

const RACE_TO = 400;
const TRINDER_SAVE_URL = "/.netlify/functions/saveScoreTrinderLive";
const TRINDER_AUTH_URL = "/.netlify/functions/verifyTrinderLiveAdmin";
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
// Secure TEST score sync. Only server responses establish lock status.
const trinderLocked = new Set();
const trinderEditing = new Set();
const trinderBusy = new Set();
let trinderAdminToken = null;
let trinderAdminExpires = 0;
let trinderPendingComplete = null;
const trinderSnapshot = new Map();

function trinderFields(id) {
    return {
        matchId:id,
        player1:document.getElementById(id+"p1")?.textContent.trim() || "",
        player2:document.getElementById(id+"p2")?.textContent.trim() || "",
        score1:document.getElementById(id+"s1")?.value ?? "",
        score2:document.getElementById(id+"s2")?.value ?? "",
        breaks1:document.getElementById(id+"b1")?.value ?? "",
        breaks2:document.getElementById(id+"b2")?.value ?? ""
    };
}
function trinderAdminValid() {
    return !!trinderAdminToken && Date.now() < trinderAdminExpires;
}
function trinderNotice(text) {
    const el=document.getElementById("trinderAdminMessage");
    if(el) el.textContent=text;
}
async function trinderPost(payload) {
    const response=await fetch(TRINDER_SAVE_URL,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(payload)
    });
    const result=await response.json();
    if(!response.ok || result.success !== true) throw new Error(result.error || "Save failed");
    return result;
}
function trinderRefreshControls() {
    TRINDER_MATCH_IDS.forEach(id=>{
        const locked=trinderLocked.has(id), editing=trinderEditing.has(id);
        for(const suffix of ["s1","s2","b1","b2"]){
            const el=document.getElementById(id+suffix);
            if(el) el.disabled=locked && !editing;
        }
        const box=document.getElementById(id);
        if(!box) return;
        box.classList.toggle("complete",locked || !!getWinner(id));
        const complete=box.querySelector(".trinder-complete");
        const edit=box.querySelector(".trinder-edit");
        const save=box.querySelector(".trinder-relock");
        const cancel=box.querySelector(".trinder-cancel");
        if(complete){complete.hidden=locked;complete.disabled=trinderBusy.has(id);}
        if(edit) edit.hidden=!locked || editing || !trinderAdminValid();
        if(save) save.hidden=!editing;
        if(cancel) cancel.hidden=!editing;
    });
}
async function loadSheetScores(){
    try {
        const response=await fetch(API_URL,{cache:"no-store"});
        if(!response.ok) throw new Error("Load HTTP "+response.status);
        const data=await response.json();
        if(!Array.isArray(data)) throw new Error("Unexpected sheet response");
        data.forEach(match=>{
            const id=String(match.matchId || "");
            if(!TRINDER_MATCH_IDS.includes(id) || trinderBusy.has(id) || trinderEditing.has(id)) return;
            const locked=match.locked===true || String(match.locked).toUpperCase()==="TRUE" ||
                match.Locked===true || String(match.Locked).toUpperCase()==="TRUE";
            if(locked) trinderLocked.add(id); else trinderLocked.delete(id);
            for(const [suffix,key] of [["s1","score1"],["s2","score2"],["b1","breaks1"],["b2","breaks2"]]){
                const el=document.getElementById(id+suffix);
                if(el && document.activeElement!==el) el.value=match[key] ?? "";
            }
        });
        calculate();
        trinderRefreshControls();
        setTimeout(centerBracket,50);
    } catch(error) {console.error("Trinder load error",error);trinderNotice("Sheet refresh failed: "+error.message);}
}
async function saveMatchToSheet(matchId){
    return trinderPost({...trinderFields(matchId),action:"save"});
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

async function savePlayerNamesToSheet(id) {
    if(trinderLocked.has(id)) return;
    return trinderPost({matchId:id,action:"save",...getMatchPlayerNames(id)});
}
/* ==========================
   EVENTS
========================== */

// Save only after a field change, never while a match is locked or being corrected.
document.addEventListener("change",async e=>{
    if(!e.target.matches("input.score, input.breaks")) return;
    const id=e.target.id.replace(/[sb][12]$/,"");
    if(!TRINDER_MATCH_IDS.includes(id) || trinderLocked.has(id) || trinderEditing.has(id)) return;
    const previous={};
    TRINDER_MATCH_IDS.forEach(mid=>previous[mid]=getMatchPlayerNames(mid));
    trinderBusy.add(id);
    try {
        await saveMatchToSheet(id);
        calculate();
        for(const mid of TRINDER_MATCH_IDS){
            if(mid.startsWith("m") || trinderLocked.has(mid)) continue;
            const before=previous[mid],after=getMatchPlayerNames(mid);
            if(before.player1!==after.player1 || before.player2!==after.player2){
                await savePlayerNamesToSheet(mid);
            }
        }
        saveScores();
    } catch(error){
        trinderNotice("Save failed for "+id+": "+error.message);
        await loadSheetScores();
    } finally {trinderBusy.delete(id);trinderRefreshControls();setTimeout(centerBracket,50);}
});
setInterval(()=>{if(!trinderBusy.size && !trinderEditing.size) loadSheetScores();},15000);
window.addEventListener("load",async()=>{
    loadScores();calculate();await loadSheetScores();setTimeout(centerBracket,50);
});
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
// ================================================
// TRINDER TEST: match completion and admin controls
// ================================================
(function setupTrinderAdmin(){
    const location=document.getElementById("trinderAdminLocation");
    if(!location) {console.error("Missing trinderAdminLocation");return;}
    location.innerHTML=`<div class="trinder-admin-panel" style="margin:12px 0;padding:10px;border:1px solid #999;border-radius:8px">
        <label for="trinderAdminPassword">Administrator:</label>
        <input type="password" id="trinderAdminPassword" autocomplete="off" placeholder="Password">
        <button type="button" id="trinderAdminLogin">Admin Login</button>
        <button type="button" id="trinderAdminLogout" hidden>Logout</button>
        <div id="trinderAdminMessage" role="status" aria-live="polite"></div>
    </div>`;
    document.getElementById("trinderAdminLogin").addEventListener("click",async()=>{
        const input=document.getElementById("trinderAdminPassword");
        try {
            const response=await fetch(TRINDER_AUTH_URL,{
                method:"POST",headers:{"Content-Type":"application/json"},
                body:JSON.stringify({password:input.value})
            });
            const result=await response.json();
            if(!response.ok || !result.success || !result.token) throw new Error(result.error || "Login failed");
            trinderAdminToken=result.token;
            trinderAdminExpires=Date.now()+Math.min(Number(result.expiresIn)||600,600)*1000;
            trinderNotice("Administrator authorized for 10 minutes");
        } catch(error){trinderAdminToken=null;trinderAdminExpires=0;trinderNotice(error.message);}
        finally {input.value="";trinderRefreshControls();}
    });
    document.getElementById("trinderAdminLogout").addEventListener("click",()=>{
        trinderAdminToken=null;trinderAdminExpires=0;trinderNotice("Logged out");trinderRefreshControls();
    });
    TRINDER_MATCH_IDS.forEach(id=>{
        const box=document.getElementById(id);
        if(!box) return;
        const controls=document.createElement("div");
        controls.className="trinder-match-controls";
        controls.style.cssText="display:flex;flex-wrap:wrap;gap:5px;margin:6px 0";
        controls.innerHTML=`<button type="button" class="trinder-complete">Complete Match</button>
            <button type="button" class="trinder-edit" hidden>Edit Locked Match</button>
            <button type="button" class="trinder-relock" hidden>Save &amp; Relock</button>
            <button type="button" class="trinder-cancel" hidden>Cancel</button>`;
        box.appendChild(controls);
        controls.querySelector(".trinder-complete").addEventListener("click",async()=>{
            if(trinderBusy.has(id)||trinderLocked.has(id)) return;
            const fields=trinderFields(id);
            const s1=Number(fields.score1),s2=Number(fields.score2);
            if(!fields.player1 || !fields.player2 || ["Winner","TBD"].includes(fields.player1) || ["Winner","TBD"].includes(fields.player2) ||
                fields.score1==="" || fields.score2==="" || !Number.isFinite(s1) || !Number.isFinite(s2) ||
                !((s1>=RACE_TO && s1>s2)||(s2>=RACE_TO && s2>s1))){
                trinderNotice("A valid winning score is required for "+id);return;
            }
            if(trinderPendingComplete!==id){
                trinderPendingComplete=id;
                trinderNotice("Confirm "+id+" by pressing Complete Match again.");
                setTimeout(()=>{if(trinderPendingComplete===id)trinderPendingComplete=null;},10000);
                return;
            }
            trinderPendingComplete=null;
            trinderBusy.add(id);trinderRefreshControls();
            try{
                const result=await trinderPost({...fields,action:"finalize"});
                if(result.locked!==true) throw new Error("Server did not confirm lock");
                trinderLocked.add(id);calculate();saveScores();
                trinderNotice(id+" completed and locked");
            }catch(error){trinderNotice("Completion failed: "+error.message);}
            finally{trinderBusy.delete(id);trinderRefreshControls();}
        });
        controls.querySelector(".trinder-edit").addEventListener("click",()=>{
            if(!trinderAdminValid() || !trinderLocked.has(id)) {trinderNotice("Admin login required");return;}
            trinderSnapshot.set(id,trinderFields(id));trinderEditing.add(id);
            trinderRefreshControls();trinderNotice("Editing "+id+" (winner cannot change)");
        });
        controls.querySelector(".trinder-cancel").addEventListener("click",()=>{
            const old=trinderSnapshot.get(id);
            if(old) for(const [suffix,key] of [["s1","score1"],["s2","score2"],["b1","breaks1"],["b2","breaks2"]])
                document.getElementById(id+suffix).value=old[key];
            trinderEditing.delete(id);trinderSnapshot.delete(id);trinderRefreshControls();
        });
        controls.querySelector(".trinder-relock").addEventListener("click",async()=>{
            if(!trinderAdminValid()){trinderNotice("Admin session expired. Login again.");return;}
            const old=trinderSnapshot.get(id),now=trinderFields(id);
            if(!old) return;
            const oldWinner=Number(old.score1)>Number(old.score2)?1:2;
            const newWinner=Number(now.score1)>Number(now.score2)?1:2;
            if(oldWinner!==newWinner || now.player1!==old.player1 || now.player2!==old.player2 ||
                !((Number(now.score1)>=RACE_TO && Number(now.score1)>Number(now.score2)) ||
                  (Number(now.score2)>=RACE_TO && Number(now.score2)>Number(now.score1)))){
                trinderNotice("Correction must retain players and winner");return;
            }
            if(!window.confirm("Save correction and relock "+id+"?"))return;
            trinderBusy.add(id);trinderRefreshControls();
            try {
                const result=await trinderPost({...now,action:"adminCorrect",adminToken:trinderAdminToken});
                if(result.locked!==true) throw new Error("Server did not confirm relock");
                trinderEditing.delete(id);trinderSnapshot.delete(id);
                calculate();saveScores();trinderNotice(id+" saved and relocked");
            }catch(error){trinderNotice("Correction failed: "+error.message);}
            finally{trinderBusy.delete(id);trinderRefreshControls();}
        });
    });
    setInterval(()=>{
        const valid=trinderAdminValid();
        document.getElementById("trinderAdminLogout").hidden=!valid;
        document.getElementById("trinderAdminLogin").hidden=valid;
        document.getElementById("trinderAdminPassword").hidden=valid;
        trinderRefreshControls();
    },1000);
    trinderRefreshControls();
})();
