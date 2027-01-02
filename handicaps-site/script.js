const CSV_URL =
"https://docs.google.com/spreadsheets/d/1V5EbRdDdGe7mR9WNYnUDC8u_eNdBoVhvDoLuivYsaUM/export?format=csv&gid=1542815802";

const COLUMNS = [
    {key:"Player",label:"Player"},
    {key:"Team",label:"Team"},
    {key:"HNDCP",label:"Hcp",num:true},
    {key:"Win",label:"W",num:true},
    {key:"Loss",label:"L",num:true},
    {key:"%",label:"Win %",num:true},
    {key:"BREAK",label:"High Break",num:true},
    {key:"Start",label:"Start",num:true}
];

let players = [];
let sortKey = null;
let sortDir = 1;

/* =====================================
   WVEBL HIGH BREAK TROPHY CATEGORIES
   ===================================== */

function getTrophyCategory(handicap) {

    const hcp = Number(handicap);

    if (!Number.isFinite(hcp)) return null;

    // Tom Hargreaves Trophy
    if (hcp <= -130) return "hargreaves";

    // Peter Vosters Trophy
    if (hcp >= -125 && hcp <= -40) {
        return "vosters";
    }

    // Syd Spence Trophy
    if (hcp >= -35 && hcp <= 50) {
        return "spence";
    }

    return null;
}

function calculateHighBreakLeaders(players) {

    const leaders = {
        hargreaves: -Infinity,
        vosters: -Infinity,
        spence: -Infinity
    };

    players.forEach(player => {

        const category =
            getTrophyCategory(player.HNDCP);

        const highBreak =
            Number(player.BREAK);

        if (
            category &&
            String(player.BREAK || "").trim() !== "" &&
            Number.isFinite(highBreak)
        ) {

            leaders[category] = Math.max(
                leaders[category],
                highBreak
            );

        }

    });

    return leaders;
}

const statusEl = document.getElementById("status");
const tableEl = document.getElementById("players");
const searchEl = document.getElementById("search");
const teamEl = document.getElementById("team");

const toNum = value => {
    const n = parseFloat(String(value).replace("%",""));
    return isNaN(n) ? null : n;
};

function toPlayers(rows){

    const h = rows.findIndex(row =>
        row.some(cell =>
            String(cell).trim() === "Player"
        )
    );

    if(h < 0) return [];

    const header = rows[h].map(cell =>
        String(cell).trim()
    );

    return rows.slice(h + 1).map(row => {

        const player = {};

        header.forEach((name,index) => {

            if(name){
                player[name] =
                    String(row[index] || "").trim();
            }

        });

        return player;

    }).filter(player => player.Player);
}

function render(){

    const query = searchEl.value.trim().toLowerCase();
    const team = teamEl.value;

    let list = players.filter(player => {

        const matchesTeam =
            !team || player.Team === team;

        const matchesSearch =
            !query ||
            player.Player.toLowerCase().includes(query);

        return matchesTeam && matchesSearch;

    });

    if(sortKey){

        const column = COLUMNS.find(
            col => col.key === sortKey
        );

        list = [...list].sort((a,b) => {

            if(column.num){

                const x = toNum(a[sortKey]);
                const y = toNum(b[sortKey]);

                if(x === null && y === null) return 0;
                if(x === null) return 1;
                if(y === null) return -1;

                return (x - y) * sortDir;
            }

            return String(a[sortKey] || "")
                .localeCompare(String(b[sortKey] || ""))
                * sortDir;
        });
    }

    const thead = document.createElement("thead");
    const headerRow = thead.insertRow();

    COLUMNS.forEach(column => {

        const th = document.createElement("th");

        th.textContent =
            column.label +
            (sortKey === column.key
                ? (sortDir > 0 ? " ▲" : " ▼")
                : "");

        if(column.num){
            th.className = "num";
        }

        th.addEventListener("click", () => {

            if(sortKey === column.key){
                sortDir = -sortDir;
            }else{
                sortKey = column.key;
                sortDir = 1;
            }

            render();
        });

        headerRow.appendChild(th);
    });

    const tbody = document.createElement("tbody");

// Calculate leaders using ALL players,
// not just the currently filtered players.
const highBreakLeaders =
    calculateHighBreakLeaders(players);

list.forEach(player => {

    const row = tbody.insertRow();

    const category =
        getTrophyCategory(player.HNDCP);

    const highBreak =
        Number(player.BREAK);

    COLUMNS.forEach(column => {

        const td = row.insertCell();

        const value = player[column.key] || "";

        td.textContent = value;

        if(column.num){
            td.className = "num";
        }

        // Highlight current trophy-leading break
        if (
            column.key === "BREAK" &&
            category &&
            String(player.BREAK || "").trim() !== "" &&
            Number.isFinite(highBreak) &&
            highBreak === highBreakLeaders[category]
        ) {
            td.classList.add("trophy-leader");
        }

        // New league players
        if (
            column.key === "Player" &&
            String(value).trim().endsWith("**")
        ) {
            td.classList.add("new-player");
        }

        // Returning league players
        if (
            column.key === "Player" &&
            String(value).trim().endsWith("^^")
        ) {
            td.classList.add("returning-player");
        }

    });
});

    tableEl.replaceChildren(thead,tbody);

    statusEl.textContent =
        `Showing ${list.length} of ${players.length} players`;
}

Papa.parse(CSV_URL,{

    download:true,
    skipEmptyLines:true,

    complete: result => {

        players = toPlayers(result.data);

        if(!players.length){
            statusEl.textContent =
                "No handicap data found.";
            return;
        }

        const teams = [
            ...new Set(
                players.map(player => player.Team)
                    .filter(Boolean)
            )
        ].sort();

        teams.forEach(team => {
            teamEl.add(new Option(team,team));
        });

        searchEl.addEventListener("input",render);
        teamEl.addEventListener("change",render);

        render();
    },

    error: () => {
        statusEl.textContent =
            "Couldn't load handicaps. Please try again later.";
    }
});

/* =====================================
   WVEBL HANDICAPS MOBILE ZOOM
   ===================================== */

const tableWrap = document.getElementById("tableWrap");
const zoomOutBtn = document.getElementById("zoomOut");
const zoomInBtn = document.getElementById("zoomIn");
const fitScreenBtn = document.getElementById("fitScreen");

let currentZoom = 1;
let fitMode = true;

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.1;

/* Apply zoom to the table only */

function applyTableZoom(value) {

    currentZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, value)
    );

    tableEl.style.zoom = currentZoom;

    tableWrap.scrollLeft = 0;
}

/* Fit all columns inside the available width */

function fitTableToScreen() {

    if (!tableEl.rows.length) return;

    // Measure the table at its original size.
    tableEl.style.zoom = 1;

    const availableWidth = tableWrap.clientWidth;
    const tableWidth = tableEl.getBoundingClientRect().width;

    if (!availableWidth || !tableWidth) return;

    const fitZoom = Math.min(
        1,
        availableWidth / tableWidth
    );

    fitMode = true;
    applyTableZoom(fitZoom);
}

/* Zoom In */

zoomInBtn.addEventListener("click", () => {

    fitMode = false;

    applyTableZoom(
        currentZoom + ZOOM_STEP
    );

});

/* Zoom Out */

zoomOutBtn.addEventListener("click", () => {

    fitMode = false;

    applyTableZoom(
        currentZoom - ZOOM_STEP
    );

});

/* Fit to Screen */

fitScreenBtn.addEventListener("click", () => {

    fitTableToScreen();

});

/* Refit when the available width changes */

window.addEventListener("resize", () => {

    if (fitMode) {
        fitTableToScreen();
    }

});

/* Detect table updates from sorting or filtering */

const tableObserver = new MutationObserver(() => {

    if (fitMode) {

        requestAnimationFrame(() => {
            fitTableToScreen();
        });

    }

});

tableObserver.observe(tableEl, {
    childList: true
});

/* Automatically fit after Google Sheets data loads */

fitTableToScreen();
