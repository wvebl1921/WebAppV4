// Fix admin Save and Relock confirmation
// Fix Complete Match confirmation for mobile and Google Sites
// Prepare McLean LIVE admin connections
// Trigger Netlify staging deployment
// ============================================
// JACK MCLEAN LIVE - ADMIN LOCK
// Production configuration
// ============================================
// Connect McLean admin staging to TEST environment

const RACE_TO = 400;
const STORAGE_KEY = "jack-mclean";
const LOAD_URL = "/.netlify/functions/loadScoreMcLean";
const SAVE_URL = "/.netlify/functions/saveScoreMcLean";
const ADMIN_AUTH_URL = "/.netlify/functions/verifyMcLeanAdmin";
const REFRESH_SECONDS = 60;

const ALL_MATCHES = [
  "m1","m2","m3","m4","m5","m6","m7","m8",
  "q1","q2","q3","q4","s1","s2","f1"
];

const MCLEAN_ADVANCEMENT_MATCHES = [
  "q1","q2","q3","q4","s1","s2","f1"
];

// Admin authorization is kept in memory only.

let adminToken = null;
let adminExpiresAt = 0;
let adminEditingMatch = null;
let adminOriginalValues = null;
let adminSaving = false;

const pendingTimers = {};
const playerNameTimers = {};
const unsaved = new Set();
const matchRequestQueues = new Map();
const lockedMatches = new Set();
const finalizingMatches = new Set();

// ============================================
// STYLES
// ============================================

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
.complete-match-button,
.admin-edit-button,
.admin-save-button,
.admin-cancel-button{
  display:block;
  width:calc(100% - 12px);
  margin:8px auto;
  padding:7px 5px;
  border:0;
  border-radius:5px;
  color:white;
  font-size:12px;
  font-weight:bold;
  cursor:pointer;
}
.complete-match-button{
  background:#176b35;
}
.complete-match-button:disabled{
  background:#666;
  cursor:default;
}
.admin-edit-button{
  background:#2459a6;
}
.admin-save-button{
  background:#176b35;
}
.admin-cancel-button{
  background:#777;
}
.admin-edit-button[hidden],
.admin-save-button[hidden],
.admin-cancel-button[hidden]{
  display:none;
}
.complete-match-button:focus-visible,
.admin-edit-button:focus-visible,
.admin-save-button:focus-visible,
.admin-cancel-button:focus-visible,
#adminPanel button:focus-visible,
#adminPassword:focus-visible{
  outline:3px solid #ffcc00;
  outline-offset:2px;
}
#adminPanel{
  box-sizing:border-box;
  max-width:520px;
  margin:8px auto 14px;
  padding:10px;
  border:1px solid #9fb6cf;
  border-radius:8px;
  background:#eef5ff;
  color:#17324d;
  font-size:13px;
  text-align:center;
}
#adminPanel label{
  display:block;
  font-weight:bold;
  margin-bottom:5px;
}
#adminPanel input{
  box-sizing:border-box;
  max-width:100%;
  width:210px;
  padding:7px;
  margin:3px;
}
#adminPanel button{
  padding:7px 10px;
  margin:3px;
  border:0;
  border-radius:5px;
  background:#2459a6;
  color:white;
  font-weight:bold;
  cursor:pointer;
}
#adminPanel [hidden]{
  display:none;
}
#adminMessage{
  min-height:16px;
  margin:5px 0;
  font-size:12px;
}
.match.admin-editing{
  outline:3px solid #2459a6;
  outline-offset:2px;
}
@media(prefers-color-scheme:dark){
  #adminPanel{
    background:#1e3045;
    color:#f3f6fb;
    border-color:#7794b5;
  }
  .save-status{
    color:#b6bec8;
  }
}
</style>
`);

// ============================================
// MATCH TEMPLATE
// ============================================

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
      <div class="phone">${p1.phone}</div>
      <div class="handicap">HCP: ${p1.handicap}</div>
      ` : ``}

      <input
        type="text"
        class="breaks"
        id="${id}b1"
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
        >
      </div>

      ${isRound1 ? `
      <div class="phone">${p2.phone}</div>
      <div class="handicap">HCP: ${p2.handicap}</div>
      ` : ``}

      <input
        type="text"
        class="breaks"
        id="${id}b2"
        placeholder="Breaks"
      >
    </div>

    <div
      class="save-status"
      id="${id}status"
      aria-live="polite">
    </div>

  </div>`;
}

// ============================================
// BUILD BRACKET
// ============================================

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
      createMatch(`q${i+1}`,"Winner","Winner")
    );
}

for(let i=0;i<2;i++){

  document.getElementById("semis")
    .insertAdjacentHTML(
      "beforeend",
      createMatch(`s${i+1}`,"Winner","Winner")
    );
}

document.getElementById("final").innerHTML =
  createMatch("f1","Winner","Winner");

document.getElementById("progressContainer")
  .insertAdjacentHTML(
    "beforebegin",
    `<div id="loadWarning">
      Couldn't load the latest results.
      Showing what this device last saw.
    </div>`
  );

// ============================================
// ADMIN PANEL
// ============================================

document.getElementById("progressContainer")
  .insertAdjacentHTML("beforebegin",`

  <section
    id="adminPanel"
    aria-label="McLean LIVE administrator controls">

    <div id="adminLoginControls">

      <label for="adminPassword">
        Administrator Login
      </label>

      <input
        id="adminPassword"
        type="password"
        autocomplete="current-password"
        placeholder="Administrator password">

      <button
        id="adminLoginButton"
        type="button">
        Admin Login
      </button>

    </div>

    <div id="adminSessionControls" hidden>

      <strong>
        Administrator authorized (LIVE)
      </strong>

      <span id="adminTimer"></span>

      <button
        id="adminLogoutButton"
        type="button">
        Log Out
      </button>

    </div>

    <div
      id="adminMessage"
      role="status"
      aria-live="polite">
      Locked matches can be corrected after login.
    </div>

  </section>
`);

// ============================================
// WINNER LOGIC
// ============================================

function getWinner(id){

  const p1 = document.getElementById(id+"p1")
    ?.textContent.trim();

  const p2 = document.getElementById(id+"p2")
    ?.textContent.trim();

  if(p1==="BYE") return p2;
  if(p2==="BYE") return p1;

  const s1 = parseInt(
    document.getElementById(id+"s1")?.value,10
  ) || 0;

  const s2 = parseInt(
    document.getElementById(id+"s2")?.value,10
  ) || 0;

  if(s1>=RACE_TO && s1>s2) return p1;
  if(s2>=RACE_TO && s2>s1) return p2;

  return null;
}

function realWinner(id){

  const w=getWinner(id);

  return w && w!=="Winner" ? w : null;
}

// ============================================
// PLAYER ADVANCEMENT
// ============================================

function setPlayer(id,pos,name){

  const el=document.getElementById(id+pos);

  if(el){
    el.textContent=name || "Winner";
  }
}

function calculate(){

  setPlayer("q1","p1",realWinner("m1"));
  setPlayer("q1","p2",realWinner("m2"));

  setPlayer("q2","p1",realWinner("m3"));
  setPlayer("q2","p2",realWinner("m4"));

  setPlayer("q3","p1",realWinner("m5"));
  setPlayer("q3","p2",realWinner("m6"));

  setPlayer("q4","p1",realWinner("m7"));
  setPlayer("q4","p2",realWinner("m8"));

  setPlayer("s1","p1",realWinner("q1"));
  setPlayer("s1","p2",realWinner("q2"));

  setPlayer("s2","p1",realWinner("q3"));
  setPlayer("s2","p2",realWinner("q4"));

  setPlayer("f1","p1",realWinner("s1"));
  setPlayer("f1","p2",realWinner("s2"));

  document.getElementById("championName")
    .textContent=realWinner("f1") || "TBD";

  updateProgress();
  saveScores();
}

// ============================================
// PROGRESS
// ============================================

function updateProgress(){

  let done=0;

  ALL_MATCHES.forEach(id=>{

    const box=document.getElementById(id);
    const complete=!!realWinner(id);

    if(box){
      box.classList.toggle("complete",complete);
    }

    if(complete) done++;
  });

  document.getElementById("progressText")
    .textContent=
      `Tournament Progress: ${done} / ${ALL_MATCHES.length} Matches Complete`;

  document.getElementById("progressFill")
    .style.width=
      Math.round(done/ALL_MATCHES.length*100)+"%";
}

// ============================================
// LOCAL BACKUP
// ============================================

function saveScores(){

  const scores={};

  document.querySelectorAll(".score, .breaks")
    .forEach(box=>{
      scores[box.id]=box.value;
    });

  try{
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(scores)
    );
  }catch(e){}
}

function loadScores(){

  let scores={};

  try{
    scores=JSON.parse(
      localStorage.getItem(STORAGE_KEY)||"{}"
    );
  }catch(e){}

  document.querySelectorAll(".score, .breaks")
    .forEach(box=>{
      if(scores[box.id]!==undefined){
        box.value=scores[box.id];
      }
    });

  calculate();
}

// ============================================
// STATUS MESSAGES
// ============================================

function setStatus(matchId,state,text){

  const el=document.getElementById(matchId+"status");

  if(!el)return;

  el.className="save-status "+state;
  el.textContent=text;

  el.onclick=
    state==="error" && !lockedMatches.has(matchId)
      ? ()=>saveMatchToSheet(matchId)
      : null;
}

// ============================================
// MATCH PAYLOAD
// ============================================

function getMatchPayload(matchId){

  return {

    matchId,

    player1:
      document.getElementById(matchId+"p1")
        ?.textContent.trim()||"",

    player2:
      document.getElementById(matchId+"p2")
        ?.textContent.trim()||"",

    score1:
      document.getElementById(matchId+"s1")
        ?.value||"",

    score2:
      document.getElementById(matchId+"s2")
        ?.value||"",

    breaks1:
      document.getElementById(matchId+"b1")
        ?.value||"",

    breaks2:
      document.getElementById(matchId+"b2")
        ?.value||""
  };
}

// ============================================
// POST JSON
// ============================================

async function postJson(url,payload){

  const response=await fetch(url,{
    method:"POST",
    headers:{
      "Content-Type":"application/json"
    },
    body:JSON.stringify(payload)
  });

  const result=await response.json()
    .catch(()=>({}));

  if(!response.ok || result.success!==true){
    throw new Error(
      result.error ||
      ("Server replied "+response.status)
    );
  }

  return result;
}

// ============================================
// QUEUED MATCH SAVING
// ============================================

function queueMatchRequest(
  matchId,
  action="save",
  overrides={}
){

  const previous=
    matchRequestQueues.get(matchId) ||
    Promise.resolve();

  const request=previous.catch(()=>{})
    .then(async()=>{

      if(
        action==="save" &&
        lockedMatches.has(matchId)
      ){
        return {
          success:true,
          locked:true,
          skipped:true
        };
      }

      const payload={
        ...getMatchPayload(matchId),
        action,
        ...overrides
      };

      return postJson(SAVE_URL,payload);
    });

  matchRequestQueues.set(matchId,request);

  request.finally(()=>{
    if(matchRequestQueues.get(matchId)===request){
      matchRequestQueues.delete(matchId);
    }
  }).catch(()=>{});

  return request;
}

// ============================================
// SAVE MATCH
// ============================================

async function saveMatchToSheet(matchId){

  clearTimeout(pendingTimers[matchId]);

  if(
    lockedMatches.has(matchId) ||
    adminEditingMatch===matchId
  ){
    return null;
  }

  setStatus(matchId,"","Saving…");

  try{

    const result=await queueMatchRequest(
      matchId,"save"
    );

    unsaved.delete(matchId);

    if(result.locked===true){
      applyMatchLockedState(matchId,true);
    }

    setStatus(matchId,"saved","✓ Saved");

    setTimeout(()=>{

      const el=document.getElementById(
        matchId+"status"
      );

      if(el?.classList.contains("saved")){
        setStatus(matchId,"","");
      }

    },4000);

    return result;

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

    return null;
  }
}

// ============================================
// ADMIN SESSION
// ============================================

function sessionValid(){

  return !!adminToken &&
    Date.now()<adminExpiresAt;
}

function adminMessage(text){

  document.getElementById("adminMessage")
    .textContent=text;
}

function renderAdminControls(){

  const valid=sessionValid();

  if(!valid){
    adminToken=null;
    adminExpiresAt=0;
  }

  document.getElementById("adminLoginControls")
    .hidden=valid;

  document.getElementById("adminSessionControls")
    .hidden=!valid;

  document.getElementById("adminTimer")
    .textContent=valid
      ? ` (${Math.max(
          0,
          Math.ceil(
            (adminExpiresAt-Date.now())/1000
          )
        )}s left)`
      : "";

  ALL_MATCHES.forEach(id=>{

    const edit=document.getElementById(
      id+"adminEditButton"
    );

    const save=document.getElementById(
      id+"adminSaveButton"
    );

    const cancel=document.getElementById(
      id+"adminCancelButton"
    );

    if(edit){
      edit.hidden=!(
        valid &&
        lockedMatches.has(id) &&
        adminEditingMatch===null
      );
    }

    if(save){
      save.hidden=adminEditingMatch!==id;
      save.disabled=adminSaving;
    }

    if(cancel){
      cancel.hidden=adminEditingMatch!==id;
      cancel.disabled=adminSaving;
    }
  });
}

// ============================================
// APPLY LOCK STATE
// ============================================

function applyMatchLockedState(matchId,locked){

  if(finalizingMatches.has(matchId))return;

  if(locked){
    lockedMatches.add(matchId);
  }else{
    lockedMatches.delete(matchId);
  }

  if(adminEditingMatch!==matchId){

    ["s1","s2","b1","b2"].forEach(field=>{

      const box=document.getElementById(
        matchId+field
      );

      if(box)box.disabled=locked;
    });
  }

  const button=document.getElementById(
    matchId+"completeButton"
  );

  if(button){

    button.disabled=
      locked || adminEditingMatch===matchId;

    button.textContent=locked
      ? "🔒 Match Locked"
      : "✅ Complete Match";
  }

  renderAdminControls();
}

// ============================================
// VALIDATE COMPLETED MATCH
// ============================================

function validateCompletedMatch(matchId){

  const p=getMatchPayload(matchId);

  if(
    !p.player1 ||
    !p.player2 ||
    ["BYE","Winner"].includes(p.player1) ||
    ["BYE","Winner"].includes(p.player2)
  ){
    throw new Error(
      "Both players must be assigned"
    );
  }

  if(
    p.score1==="" ||
    p.score2===""
  ){
    throw new Error(
      "Both final scores are required"
    );
  }

  const s1=Number(p.score1);
  const s2=Number(p.score2);

  if(
    !Number.isInteger(s1) ||
    !Number.isInteger(s2) ||
    s1<0 ||
    s2<0
  ){
    throw new Error("Invalid score");
  }

  if(!(
    (s1>=RACE_TO && s1>s2) ||
    (s2>=RACE_TO && s2>s1)
  )){
    throw new Error(
      "A player must reach the winning score"
    );
  }

  return true;
}

// ============================================
// COMPLETE MATCH
// ============================================

async function completeMatch(matchId){

  if(
    lockedMatches.has(matchId) ||
    finalizingMatches.has(matchId) ||
    adminEditingMatch
  )return;

  try{
    validateCompletedMatch(matchId);
  }catch(e){
    alert(e.message);
    return;
  }

  // Two-click confirmation without browser popups
  const confirmButton = document.getElementById(
    matchId + "completeButton"
  );

  if (!confirmButton) return;

  if (confirmButton.dataset.confirming !== "yes") {

    confirmButton.dataset.confirming = "yes";
    confirmButton.textContent = "Confirm Lock?";
    confirmButton.style.backgroundColor = "#d97706";

    setTimeout(() => {

      if (confirmButton.dataset.confirming === "yes") {
        confirmButton.dataset.confirming = "";
        confirmButton.textContent = "Complete Match";
        confirmButton.style.backgroundColor = "";
      }

    }, 10000);

    return;
  }

  confirmButton.dataset.confirming = "";
  confirmButton.style.backgroundColor = "";

  clearTimeout(pendingTimers[matchId]);

  finalizingMatches.add(matchId);

  const button=document.getElementById(
    matchId+"completeButton"
  );

  if(button){
    button.disabled=true;
    button.textContent="Saving & Locking…";
  }

  ["s1","s2","b1","b2"].forEach(field=>{

    const box=document.getElementById(
      matchId+field
    );

    if(box)box.disabled=true;
  });

  setStatus(
    matchId,
    "",
    "Finalizing match…"
  );

  try{

    const result=await queueMatchRequest(
      matchId,"finalize"
    );

    if(result.locked!==true){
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

  }catch(e){

    console.error(
      "Finalize Error",
      matchId,
      e
    );

    setStatus(
      matchId,
      "error",
      "Match not finalized"
    );

    alert(e.message);

  }finally{

    finalizingMatches.delete(matchId);

    applyMatchLockedState(
      matchId,
      lockedMatches.has(matchId)
    );
  }
}

// ============================================
// CREATE MATCH BUTTONS
// ============================================

ALL_MATCHES.forEach(matchId=>{

  const match=document.getElementById(matchId);

  if(!match)return;

  const complete=document.createElement("button");

  complete.type="button";
  complete.id=matchId+"completeButton";
  complete.className="complete-match-button";
  complete.textContent="✅ Complete Match";

  complete.addEventListener(
    "click",
    ()=>completeMatch(matchId)
  );

  match.appendChild(complete);

  const edit=document.createElement("button");

  edit.type="button";
  edit.id=matchId+"adminEditButton";
  edit.className="admin-edit-button";
  edit.textContent="Edit Locked Match";
  edit.hidden=true;

  edit.addEventListener(
    "click",
    ()=>beginAdminEdit(matchId)
  );

  match.appendChild(edit);

  const save=document.createElement("button");

  save.type="button";
  save.id=matchId+"adminSaveButton";
  save.className="admin-save-button";
  save.textContent="Save & Relock";
  save.hidden=true;

  save.addEventListener(
    "click",
    ()=>saveAdminCorrection(matchId)
  );

  match.appendChild(save);

  const cancel=document.createElement("button");

  cancel.type="button";
  cancel.id=matchId+"adminCancelButton";
  cancel.className="admin-cancel-button";
  cancel.textContent="Cancel Correction";
  cancel.hidden=true;

  cancel.addEventListener(
    "click",
    ()=>cancelAdminEdit()
  );

  match.appendChild(cancel);
});

// ============================================
// ADMIN LOGIN
// ============================================

async function loginAdmin(){

  const input=document.getElementById(
    "adminPassword"
  );

  const button=document.getElementById(
    "adminLoginButton"
  );

  if(!input.value){

    adminMessage(
      "Enter the administrator password."
    );

    return;
  }

  button.disabled=true;

  adminMessage(
    "Verifying administrator…"
  );

  try{

    const result=await postJson(
      ADMIN_AUTH_URL,
      {password:input.value}
    );

    if(
      result.authorized!==true ||
      !result.token ||
      !Number.isFinite(result.expiresIn)
    ){
      throw new Error(
        "Invalid administrator response"
      );
    }

    adminToken=result.token;

    adminExpiresAt=
      Date.now()+
      Math.min(600,result.expiresIn)*1000;

    input.value="";

    adminMessage(
      "Authorized. Select Edit Locked Match on a locked match."
    );

  }catch(e){

    adminToken=null;
    adminExpiresAt=0;
    input.value="";

    adminMessage(
      "Login failed: "+e.message
    );

  }finally{

    button.disabled=false;
    renderAdminControls();
  }
}

document.getElementById("adminLoginButton")
  .addEventListener("click",loginAdmin);

document.getElementById("adminPassword")
  .addEventListener("keydown",e=>{

    if(e.key==="Enter"){
      e.preventDefault();
      loginAdmin();
    }
  });

document.getElementById("adminLogoutButton")
  .addEventListener("click",()=>{

    if(
      adminEditingMatch &&
      !confirm(
        "Discard the unfinished correction and log out?"
      )
    )return;

    if(adminEditingMatch){
      cancelAdminEdit();
    }

    adminToken=null;
    adminExpiresAt=0;

    adminMessage("Logged out.");

    renderAdminControls();
  });

// ============================================
// ADMIN TIMER
// ============================================

setInterval(()=>{

  const wasValid=!!adminToken;

  renderAdminControls();

  if(wasValid && !adminToken){

    adminMessage(
      "Authorization expired. Log in again before saving."
    );
  }

},1000);

// ============================================
// ADMIN FIELD HELPERS
// ============================================

function readFields(id){

  const values={};

  ["s1","s2","b1","b2"].forEach(f=>{
    values[f]=document.getElementById(id+f).value;
  });

  return values;
}

function restoreFields(id,values){

  ["s1","s2","b1","b2"].forEach(f=>{
    document.getElementById(id+f).value=values[f];
  });
}

// ============================================
// BEGIN ADMIN EDIT
// ============================================

async function beginAdminEdit(id){

  if(!sessionValid()){

    adminMessage(
      "Log in again before editing."
    );

    renderAdminControls();
    return;
  }

  if(
    adminEditingMatch ||
    !lockedMatches.has(id)
  )return;

  try{

    await (
      matchRequestQueues.get(id) ||
      Promise.resolve()
    ).catch(()=>{});

  }catch(e){}

  if(
    !sessionValid() ||
    !lockedMatches.has(id)
  )return;

  clearTimeout(pendingTimers[id]);
  unsaved.delete(id);

  const loaded=await loadSheetScores();

  if(!loaded){

    adminMessage(
      "Could not refresh Sheet. Try again before editing."
    );

    return;
  }

  adminOriginalValues={
    ...readFields(id),
    winner:realWinner(id)
  };

  adminEditingMatch=id;

  ["s1","s2","b1","b2"].forEach(f=>{

    document.getElementById(id+f).disabled=false;
  });

  document.getElementById(id)
    .classList.add("admin-editing");

  adminMessage(
    `Editing ${id}. Change scores/breaks, then Save & Relock or Cancel. Winner must not change in this version.`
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

function finishAdminEdit(id){

  adminEditingMatch=null;
  adminOriginalValues=null;
  adminSaving=false;

  document.getElementById(id)
    .classList.remove("admin-editing");

  applyMatchLockedState(id,true);

  renderAdminControls();
  centerBracket();
}

// ============================================
// CANCEL ADMIN EDIT
// ============================================

async function cancelAdminEdit(){

  if(
    !adminEditingMatch ||
    adminSaving
  )return;

  const id=adminEditingMatch;

  if(adminOriginalValues){
    restoreFields(id,adminOriginalValues);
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
    "Correction cancelled. No correction was sent."
  );
}

// ============================================
// SAVE ADMIN CORRECTION
// ============================================

async function saveAdminCorrection(id){

  if(
    adminEditingMatch!==id ||
    adminSaving
  )return;

  if(!sessionValid()){

    adminMessage(
      "Token expired. Log in again, then Save & Relock."
    );

    renderAdminControls();
    return;
  }

  try{

    validateCompletedMatch(id);

    if(
      realWinner(id)!==
      adminOriginalValues.winner
    ){
      throw new Error(
        "Winner-changing corrections are not enabled yet. Restore the original winner or Cancel."
      );
    }

  }catch(e){

    alert(e.message);
    return;
  }

  // Two-click confirmation for administrator corrections
  const confirmButton = document.getElementById(
    id + "adminSaveButton"
  );

  if (!confirmButton) return;

  if (confirmButton.dataset.confirming !== "yes") {

    confirmButton.dataset.confirming = "yes";
    confirmButton.textContent = "Confirm Save & Relock?";
    confirmButton.style.backgroundColor = "#d97706";

    setTimeout(() => {

      if (confirmButton.dataset.confirming === "yes") {
        confirmButton.dataset.confirming = "";
        confirmButton.textContent = "Save & Relock";
        confirmButton.style.backgroundColor = "";
      }

    }, 10000);

    return;
  }

  confirmButton.dataset.confirming = "";
  confirmButton.style.backgroundColor = "";

  adminSaving=true;
  renderAdminControls();

  setStatus(
    id,
    "",
    "Saving administrator correction…"
  );

  const code=adminToken;

  try{

    const result=await queueMatchRequest(
      id,
      "adminCorrect",
      {adminToken:code}
    );

    if(result.locked!==true){
      throw new Error(
        "Server did not confirm relock"
      );
    }

    unsaved.delete(id);

    finishAdminEdit(id);

    setStatus(
      id,
      "saved",
      "✓ Admin correction saved & locked"
    );

    adminMessage(
      `Match ${id} saved and relocked. Verify Column I is TRUE in LIVE Sheet.`
    );

    const loaded=await loadSheetScores();

    if(!loaded){

      adminMessage(
        "Correction was saved, but refresh failed. Check Google Sheet and reload."
      );
    }

    calculate();

  }catch(e){

    console.error(
      "Admin correction failed",
      id,
      e
    );

    setStatus(
      id,
      "error",
      "Admin correction failed – use Save & Relock to retry"
    );

    adminMessage(
      "Correction NOT confirmed: "+e.message
    );

    if(e.message.includes("ADMIN_UNAUTHORIZED")){

      adminToken=null;
      adminExpiresAt=0;

      adminMessage(
        "Authorization failed or expired. Log in again and retry Save & Relock."
      );
    }

  }finally{

    adminSaving=false;
    renderAdminControls();
  }
}

// ============================================
// LOAD GOOGLE SHEET
// ============================================

async function loadSheetScores(){

  try{

    const response=await fetch(
      LOAD_URL,
      {cache:"no-store"}
    );

    if(!response.ok){
      throw new Error(
        "Server replied "+response.status
      );
    }

    const data=await response.json();

    if(!Array.isArray(data)){
      throw new Error(
        "Unexpected data from Sheet"
      );
    }

    const active=document.activeElement;

    data.forEach(match=>{

      const id=String(
        match.matchId||""
      ).trim();

      if(!ALL_MATCHES.includes(id))return;

      const locked=
        match.locked===true ||
        String(match.locked).toUpperCase()==="TRUE";

      if(adminEditingMatch===id)return;

      if(!finalizingMatches.has(id)){
        applyMatchLockedState(id,locked);
      }

      if(unsaved.has(id))return;

      [
        ["s1","score1"],
        ["s2","score2"],
        ["b1","breaks1"],
        ["b2","breaks2"]
      ].forEach(([suffix,key])=>{

        const box=document.getElementById(
          id+suffix
        );

        if(
          !box ||
          (box===active && !locked)
        )return;

        const val=match[key];

        box.value=val==null
          ? ""
          : String(val);
      });
    });

    document.getElementById("loadWarning")
      .style.display="none";

    return true;

  }catch(e){

    console.error(
      "Sheet Load Error",
      e
    );

    document.getElementById("loadWarning")
      .style.display="block";

    return false;
  }
}

// ============================================
// MOBILE SCROLLING
// ============================================

const wrapper=document.querySelector(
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
        wrapper.dataset.touched="1";
      },
      {passive:true}
    );
  });
}

function resetScroll(){

  if(
    wrapper &&
    !wrapper.dataset.touched
  ){
    wrapper.scrollLeft=0;
  }
}

// ============================================
// PLAYER NAME SYNCHRONIZATION
// ============================================

function getMcLeanPlayerNames(id){

  return {

    player1:
      document.getElementById(id+"p1")
        ?.textContent.trim()||"",

    player2:
      document.getElementById(id+"p2")
        ?.textContent.trim()||""
  };
}

function snapshotMcLeanNames(){

  const names={};

  MCLEAN_ADVANCEMENT_MATCHES.forEach(id=>{

    names[id]=getMcLeanPlayerNames(id);
  });

  return names;
}

async function saveMcLeanPlayerNames(id){

  if(adminEditingMatch)return;

  const names=getMcLeanPlayerNames(id);

  try{

    const result=await postJson(
      SAVE_URL,
      {
        matchId:id,
        player1:names.player1,
        player2:names.player2
      }
    );

    console.log(
      "Player names saved:",
      id,
      names.player1,
      names.player2,
      result
    );

  }catch(e){

    console.error(
      "McLean player name save error:",
      id,
      e
    );
  }
}

function queueMcLeanNameChanges(previousNames){

  if(adminEditingMatch)return;

  MCLEAN_ADVANCEMENT_MATCHES.forEach(id=>{

    const before=previousNames[id];
    const after=getMcLeanPlayerNames(id);

    if(
      before.player1!==after.player1 ||
      before.player2!==after.player2
    ){

      clearTimeout(playerNameTimers[id]);

      playerNameTimers[id]=setTimeout(
        ()=>saveMcLeanPlayerNames(id),
        2200
      );
    }
  });
}

// ============================================
// SCORE INPUT EVENTS
// ============================================

function isScoreBox(el){

  return !!(
    el &&
    el.matches &&
    el.matches(".score, .breaks")
  );
}

function matchIdFromBox(box){

  return box.id.replace(
    /[sb][12]$/,
    ""
  );
}

document.addEventListener("input",e=>{

  if(!isScoreBox(e.target))return;

  const id=matchIdFromBox(e.target);

  if(adminEditingMatch===id){

    setStatus(
      id,
      "",
      "Administrator correction not saved"
    );

    return;
  }

  if(lockedMatches.has(id))return;

  const previous=snapshotMcLeanNames();

  unsaved.add(id);

  calculate();
  queueMcLeanNameChanges(previous);

  setStatus(
    id,
    "",
    "Not saved yet…"
  );

  clearTimeout(pendingTimers[id]);

  pendingTimers[id]=setTimeout(
    ()=>saveMatchToSheet(id),
    1500
  );
});

document.addEventListener("change",e=>{

  if(!isScoreBox(e.target))return;

  const id=matchIdFromBox(e.target);

  if(
    adminEditingMatch===id ||
    lockedMatches.has(id)
  )return;

  const previous=snapshotMcLeanNames();

  calculate();
  queueMcLeanNameChanges(previous);

  saveMatchToSheet(id);

  setTimeout(centerBracket,25);
});

// ============================================
// SAVE WHEN PAGE IS HIDDEN
// ============================================

document.addEventListener(
  "visibilitychange",
  ()=>{

    if(document.visibilityState==="hidden"){

      unsaved.forEach(id=>{

        if(id!==adminEditingMatch){
          saveMatchToSheet(id);
        }
      });
    }
  }
);

// ============================================
// INITIAL LOAD
// ============================================

window.addEventListener("load",async()=>{

  loadScores();

  centerBracket();
  resetScroll();

  await loadSheetScores();

  calculate();
  renderAdminControls();

  setTimeout(()=>{

    centerBracket();
    resetScroll();

  },300);
});

// ============================================
// AUTOMATIC REFRESH
// ============================================

setInterval(async()=>{

  if(document.visibilityState!=="visible"){
    return;
  }

  const ok=await loadSheetScores();

  if(ok && !adminEditingMatch){

    calculate();
    centerBracket();
  }

},REFRESH_SECONDS*1000);

// ============================================
// BRACKET ALIGNMENT
// ============================================

window.addEventListener(
  "resize",
  ()=>setTimeout(centerBracket,100)
);

function centerMatch(topId,bottomId,targetId){

  const top=document.getElementById(topId);
  const bottom=document.getElementById(bottomId);
  const target=document.getElementById(targetId);

  if(!top || !bottom || !target)return;

  const topCenter=
    top.offsetTop+top.offsetHeight/2;

  const bottomCenter=
    bottom.offsetTop+bottom.offsetHeight/2;

  target.style.position="absolute";

  target.style.top=
    (
      (topCenter+bottomCenter)/2 -
      target.offsetHeight/2
    )+"px";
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

  const finalMatch=document.getElementById("f1");

  const champion=document.querySelector(
    ".champion-section"
  );

  if(!finalMatch || !champion)return;

  champion.style.position="absolute";

  champion.style.top=
    (finalMatch.offsetTop+220)+"px";
}

// ============================================
// STARTUP
// ============================================

renderAdminControls();
setTimeout(centerBracket,50);
