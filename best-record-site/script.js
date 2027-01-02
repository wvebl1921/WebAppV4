/* =====================================
   WVEBL BEST RECORD
   GOOGLE SITES VERSION
   ===================================== */

const CSV_URL =
"https://docs.google.com/spreadsheets/d/e/2PACX-1vR4YH_mnKYi29QPxCnku2S1cQKd3qAiHqvWmd1nGNfo62eYA_Jcze3DU9B_OnvleQ/pub?gid=1842832977&single=true&output=csv";

const COLUMNS = [
    {key:"Player", label:"Player"},
    {key:"Team", label:"Team"},
    {key:"HNDCP", label:"HNDCP", num:true},
    {key:"Win", label:"Win", num:true},
    {key:"Loss", label:"Loss", num:true}
];

const searchEl = document.getElementById("search");
const teamEl = document.getElementById("team");
const statusEl = document.getElementById("status");
const tableEl = document.getElementById("recordsTable");

let records = [];
let sortKey = null;
let sortDir = 1;

/* =====================================
   READ GOOGLE SHEETS
   ===================================== */

function parseRecords(rows) {

    const headerRow = rows.findIndex(row =>
        row.some(cell =>
            String(cell).trim().toLowerCase() === "player"
        )
    );

    if (headerRow < 0) return [];

    const headers = rows[headerRow].map(cell =>
        String(cell).trim()
    );

    return rows
        .slice(headerRow + 1)
        .map(row => {

            const record = {};

            headers.forEach((name,index) => {

                if (name) {
                    record[name] =
                        String(row[index] || "").trim();
                }

            });

            return record;

        })
        .filter(record => record.Player);
}

/* =====================================
   NUMERIC CONVERSION
   ===================================== */

function toNumber(value) {

    const number = parseFloat(value);

    return Number.isFinite(number)
        ? number
        : null;
}

/* =====================================
   DISPLAY TABLE
   ===================================== */

function render() {

    const query = searchEl.value.trim().toLowerCase();
    const selectedTeam = teamEl.value;

    let list = records.filter(record => {

        const matchesName =
            !query ||
            record.Player.toLowerCase().includes(query);

        const matchesTeam =
            !selectedTeam ||
            record.Team === selectedTeam;

        return matchesName && matchesTeam;

    });

    if (sortKey) {

        const column = COLUMNS.find(col =>
            col.key === sortKey
        );

        list = [...list].sort((a,b) => {

            if (column.num) {

                const x = toNumber(a[sortKey]);
                const y = toNumber(b[sortKey]);

                if (x === null && y === null) return 0;
                if (x === null) return 1;
                if (y === null) return -1;

                return (x-y) * sortDir;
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

        th.addEventListener("click", () => {

            if (sortKey === column.key) {
                sortDir = -sortDir;
            } else {
                sortKey = column.key;
                sortDir = 1;
            }

            render();
        });

        headerRow.appendChild(th);

    });

    const tbody = document.createElement("tbody");

    list.forEach(record => {

        const tr = tbody.insertRow();

        COLUMNS.forEach(column => {

            const td = tr.insertCell();

            const value = record[column.key] || "";

            td.textContent = value;

            // Player identification colours
            if (column.key === "Player") {

                const name = String(value).trim();

                if (name.endsWith("**")) {
                    td.classList.add("new-player");
                }
                else if (name.endsWith("^^")) {
                    td.classList.add("returning-player");
                }
            }

        });

    });

    tableEl.replaceChildren(thead,tbody);

    statusEl.textContent =
        `Showing ${list.length} of ${records.length} records`;
}

/* =====================================
   LOAD GOOGLE SHEETS CSV
   ===================================== */

Papa.parse(CSV_URL, {

    download:true,
    skipEmptyLines:true,

    complete: result => {

        records = parseRecords(result.data);

        if (!records.length) {

            statusEl.textContent =
                "No best record data found.";

            return;
        }

        const teams = [
            ...new Set(
                records.map(record => record.Team)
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
            "Unable to load best records.";

    }
});
