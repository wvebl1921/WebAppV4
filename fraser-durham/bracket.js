const PLAYERS = [
<br>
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
<br>
];
const RACE_TO = 500;
<br>
function createMatch(id,p1,p2,isRound1=false){
<br>
return `
&lt;div class="match" id="${id}"&gt;
&lt;div class="race"&gt;Race to 500&lt;/div&gt;
<br>
&lt;div class="player-wrap"&gt;
<br>
&lt;div class="player"&gt;
&lt;span id="${id}p1"&gt;
${isRound1 ? p1.name : p1}
&lt;/span&gt;
&lt;input class="score" id="${id}s1" type="number"&gt;
&lt;/div&gt;
<br>
${isRound1 ? `
&lt;div class="phone"&gt;
&lt;a href="tel:${p1.phone}"&gt;
${p1.phone}
&lt;/a&gt;
&lt;/div&gt;
` : ``}
<br>
<br>
&lt;input
    type="text"
    class="breaks"
    id="${id}b1"
    placeholder="Breaks"
/&gt;
<br>
&lt;/div&gt;
<br>
&lt;div class="player-wrap"&gt;
<br>
&lt;div class="player"&gt;
&lt;span id="${id}p2"&gt;
${isRound1 ? p2.name : p2}
&lt;/span&gt;
&lt;input class="score" id="${id}s2" type="number"&gt;
&lt;/div&gt;
<br>
${isRound1 ? `
&lt;div class="phone"&gt;
&lt;a href="tel:${p2.phone}"&gt;
${p2.phone}
&lt;/a&gt;
&lt;/div&gt;
` : ``}
<br>
&lt;input
    type="text"
    class="breaks"
    id="${id}b2"
    placeholder="Breaks"
/&gt;
<br>
&lt;/div&gt;
`;
<br>
}
<br>
for(let i=0;i&lt;8;i++){
<br>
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
<br>
}
<br>
for(let i=0;i&lt;4;i++){
<br>
document.getElementById("quarters")
.insertAdjacentHTML(
"beforeend",
createMatch(
`q${i+1}`,
"Winner",
"Winner"
)
);
<br>
}
<br>
for(let i=0;i&lt;2;i++){
<br>
document.getElementById("semis")
.insertAdjacentHTML(
"beforeend",
createMatch(
`s${i+1}`,
"Winner",
"Winner"
)
);
<br>
}
<br>
document.getElementById("final")
.innerHTML =
createMatch(
"f1",
"Winner",
"Winner"
);
<br>
function getWinner(id){
<br>
const s1 =
parseInt(document.getElementById(id+"s1").value)||0;
<br>
const s2 =
parseInt(document.getElementById(id+"s2").value)||0;
<br>
const p1 =
document.getElementById(id+"p1").textContent;
<br>
const p2 =
document.getElementById(id+"p2").textContent;
<br>
if(s1 &gt;= 500 &amp;&amp; s1 &gt; s2) return p1;
if(s2 &gt;= 500 &amp;&amp; s2 &gt; s1) return p2;
<br>
return null;
<br>
}
<br>
function setPlayer(id,pos,name){
<br>
const el=document.getElementById(id+pos);
<br>
if(el &amp;&amp; name){
el.textContent=name;
}
<br>
}
<br>
function updateProgress(){
<br>
const ids=[
"m1","m2","m3","m4",
"m5","m6","m7","m8",
"q1","q2","q3","q4",
"s1","s2","f1"
];
<br>
let completed=0;
<br>
ids.forEach(id=&gt;{
if(getWinner(id)) completed++;
});
<br>
document.getElementById("progressText")
.textContent=
`Tournament Progress: ${completed} / 15 Matches Complete`;
<br>
document.getElementById("progressFill")
.style.width=
(completed/15*100)+"%";
<br>
}
<br>
function calculate(){
<br>
setPlayer("q1","p1",getWinner("m1"));
setPlayer("q1","p2",getWinner("m2"));
<br>
setPlayer("q2","p1",getWinner("m3"));
setPlayer("q2","p2",getWinner("m4"));
<br>
setPlayer("q3","p1",getWinner("m5"));
setPlayer("q3","p2",getWinner("m6"));
<br>
setPlayer("q4","p1",getWinner("m7"));
setPlayer("q4","p2",getWinner("m8"));
<br>
setPlayer("s1","p1",getWinner("q1"));
setPlayer("s1","p2",getWinner("q2"));
<br>
setPlayer("s2","p1",getWinner("q3"));
setPlayer("s2","p2",getWinner("q4"));
<br>
setPlayer("f1","p1",getWinner("s1"));
setPlayer("f1","p2",getWinner("s2"));
<br>
const champion =
getWinner("f1");
<br>
if(champion){
<br>
document.getElementById(
"championName"
).textContent=champion;
<br>
}
<br>
saveScores();
updateProgress();
<br>
}
<br>
function saveScores(){
<br>
    const scores = {};
<br>
    document
    .querySelectorAll(".score, .breaks")
    .forEach(box =&gt; {
<br>
        scores[box.id] = box.value;
<br>
    });
<br>
    localStorage.setItem(
        "fraser-durham",
        JSON.stringify(scores)
    );
}
<br>
function loadScores(){
<br>
    const scores =
        JSON.parse(
            localStorage.getItem(
                "fraser-durham"
            ) || "{}"
        );
<br>
    document
    .querySelectorAll(".score, .breaks")
    .forEach(box =&gt; {
<br>
        if(scores[box.id] !== undefined){
<br>
            box.value = scores[box.id];
<br>
        }
<br>
    });
<br>
    calculate();
}
<br>
document.addEventListener(
"input",
calculate
);
<br>
function centerMatch(topId,bottomId,targetId){
<br>
    const top =
        document.getElementById(topId);
<br>
    const bottom =
        document.getElementById(bottomId);
<br>
    const target =
        document.getElementById(targetId);
<br>
    if(!top || !bottom || !target) return;
<br>
    const topCenter =
        top.offsetTop + (top.offsetHeight / 2);
<br>
    const bottomCenter =
        bottom.offsetTop + (bottom.offsetHeight / 2);
<br>
    const desiredCenter =
        (topCenter + bottomCenter) / 2;
<br>
    const targetCenter =
        target.offsetTop + (target.offsetHeight / 2);
<br>
    target.style.position = "relative";
<br>
    const currentTop =
parseInt(target.dataset.originalTop || 0);
<br>
if(!target.dataset.originalTop){
    target.dataset.originalTop = currentTop;
}
<br>
target.style.top =
(currentTop + (desiredCenter - targetCenter)) + "px";
<br>
}
<br>
function centerBracket(){
<br>
    centerMatch("m1","m2","q1");
    centerMatch("m3","m4","q2");
    centerMatch("m5","m6","q3");
    centerMatch("m7","m8","q4");
<br>
    centerMatch("q1","q2","s1");
    centerMatch("q3","q4","s2");
<br>
    /* Final positioned manually */
<br>
}
<br>
window.addEventListener("load",()=&gt;{
<br>
    loadScores();
<br>
    setTimeout(centerBracket,300);
<br>
});