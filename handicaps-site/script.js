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

    list.forEach(player => {

        const row = tbody.insertRow();

        COLUMNS.forEach(column => {

            const td = row.insertCell();

            td.textContent = player[column.key] || "";

            if(column.num){
                td.className = "num";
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
