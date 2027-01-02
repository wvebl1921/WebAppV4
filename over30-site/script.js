/* =====================================
   WVEBL BREAKS OVER 30
   GOOGLE SHEETS CONNECTION
   ===================================== */

const CSV_URL =
"https://docs.google.com/spreadsheets/d/e/2PACX-1vT9-4plH3pekUC_vgIrSz9BdJy3cj8Ce-NqSlf1F18rCLJLziManeRckQmHZCSg1p2eZXOLcZqRp66k/pub?gid=0&single=true&output=csv";

const searchEl = document.getElementById("search");
const statusEl = document.getElementById("status");
const tbody = document.querySelector("#breaksTable tbody");

let players = [];

/* =====================================
   READ SPREADSHEET
   ===================================== */

function parseBreaks(rows){

    const headerRow = rows.findIndex(row =>
        row.some(cell =>
            String(cell).trim().toUpperCase() === "PLAYER"
        )
    );

    if(headerRow < 0) return [];

    const headers = rows[headerRow].map(cell =>
        String(cell).trim().toUpperCase()
    );

    const playerIndex = headers.indexOf("PLAYER");
    const breaksIndex = headers.indexOf("BREAKS");

    if(playerIndex < 0 || breaksIndex < 0){
        return [];
    }

    return rows
        .slice(headerRow + 1)
        .map(row => ({

            player: String(row[playerIndex] || "").trim(),

            breaks: String(row[breaksIndex] || "").trim()

        }))
        .filter(row =>

            row.player !== "" &&
            row.breaks !== "" &&
            row.player.toUpperCase() !== "LEAGUE BREAKS"

        );
}

/* =====================================
   DISPLAY TABLE
   ===================================== */

function render(){

    const query = searchEl.value.trim().toLowerCase();

    const filtered = players.filter(player =>
        player.player.toLowerCase().includes(query)
    );

    tbody.replaceChildren();

    filtered.forEach(player => {

        const tr = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = player.player;

        const breaksCell = document.createElement("td");
        breaksCell.textContent = player.breaks;

        tr.appendChild(nameCell);
        tr.appendChild(breaksCell);

        tbody.appendChild(tr);

    });

    statusEl.textContent =
        `Showing ${filtered.length} of ${players.length} players`;

}

/* =====================================
   LOAD CSV
   ===================================== */

Papa.parse(CSV_URL,{

    download:true,
    skipEmptyLines:true,

    complete: result => {

        players = parseBreaks(result.data);

        if(!players.length){

            statusEl.textContent =
                "No breaks data found.";

            return;
        }

        searchEl.addEventListener("input",render);

        render();

    },

    error: () => {

        statusEl.textContent =
            "Unable to load breaks. Please try again later.";

    }

});
