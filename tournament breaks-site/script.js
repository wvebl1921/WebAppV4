/* =====================================
   WVEBL TOURNAMENT BREAKS
   GOOGLE SITES VERSION
   ===================================== */

const CSV_URL =
"https://docs.google.com/spreadsheets/d/e/2PACX-1vRHyYMJFYO1OZQQTebUfN1tC4YncF2sCfe1bVDpWMFPzaMHNIuhGzVngmuHd_OQgnO1_7CA891Muxxf/pub?gid=0&single=true&output=csv";

const searchEl = document.getElementById("search");
const statusEl = document.getElementById("status");
const tablesEl = document.getElementById("tournamentTables");

let tournamentWeeks = [];

/* =====================================
   READ WEEKLY TABLES FROM GOOGLE SHEETS
   ===================================== */

function parseTournamentWeeks(rows) {

    if (!rows || !rows.length) return [];

    const weeks = [];

    // Locate every PLAYER / BREAKS column pair.
    // Supports B-C, F-G and additional weekly blocks.

    rows.forEach((row, rowIndex) => {

        row.forEach((cell, colIndex) => {

            const heading = String(cell || "")
                .trim()
                .toUpperCase();

            const nextHeading = String(
                row[colIndex + 1] || ""
            ).trim().toUpperCase();

            if (
                heading !== "PLAYER" ||
                nextHeading !== "BREAKS"
            ) {
                return;
            }

            // Find the date heading above this table.

            let dateLabel = "";

            for (let r = rowIndex - 1; r >= 0; r--) {

                const value = String(
                    rows[r][colIndex] || ""
                ).trim();

                if (/^as of\b/i.test(value)) {
                    dateLabel = value;
                    break;
                }
            }

            // Read the players below this header.

            const entries = [];

            for (
                let r = rowIndex + 1;
                r < rows.length;
                r++
            ) {

                const player = String(
                    rows[r][colIndex] || ""
                ).trim();

                const breaks = String(
                    rows[r][colIndex + 1] || ""
                ).trim();

                // Ignore blank rows and decorative headings.

                if (!player || !breaks) continue;

                if (
                    player.toUpperCase() ===
                    "TOURNAMENT BREAKS"
                ) {
                    continue;
                }

                if (
                    player.toUpperCase() === "PLAYER" ||
                    breaks.toUpperCase() === "BREAKS"
                ) {
                    continue;
                }

                entries.push({
                    player,
                    breaks
                });
            }

            // Don't display weeks without recorded breaks.

            if (entries.length) {

                weeks.push({
                    date: dateLabel,
                    entries
                });

            }

        });

    });

    return weeks;
}

/* =====================================
   CREATE A WEEKLY TABLE
   ===================================== */

function createWeekTable(week, query) {

    const entries = week.entries.filter(entry =>
        entry.player.toLowerCase().includes(query)
    );

    if (!entries.length) return null;

    const section = document.createElement("section");
    section.className = "tournament-week";

    // Date heading

    if (week.date) {

        const dateHeading = document.createElement("h2");
        dateHeading.className = "week-date";
        dateHeading.textContent = week.date;

        section.appendChild(dateHeading);
    }

    // Shared wrapper keeps the yellow banner
    // aligned with the table's actual width.

    const wrapper = document.createElement("div");
    wrapper.className = "table-wrap";

    const content = document.createElement("div");
    content.className = "breaks-content";

    const banner = document.createElement("h3");
    banner.className = "section-title";
    banner.textContent = "TOURNAMENT BREAKS";

    content.appendChild(banner);

    const table = document.createElement("table");
    table.className = "breaks-table";

    const thead = table.createTHead();
    const headerRow = thead.insertRow();

    ["PLAYER", "BREAKS"].forEach(label => {

        const th = document.createElement("th");
        th.textContent = label;

        headerRow.appendChild(th);
    });

    const tbody = table.createTBody();

    entries.forEach(entry => {

        const tr = tbody.insertRow();

        const playerCell = tr.insertCell();
        playerCell.textContent = entry.player;

        const breaksCell = tr.insertCell();
        breaksCell.textContent = entry.breaks;

    });

    content.appendChild(table);
    wrapper.appendChild(content);
    section.appendChild(wrapper);

    return section;
}

/* =====================================
   DISPLAY ALL WEEKLY TABLES
   ===================================== */

function render() {

    const query = searchEl.value
        .trim()
        .toLowerCase();

    tablesEl.replaceChildren();

    let visibleWeeks = 0;
    let visiblePlayers = 0;

    tournamentWeeks.forEach(week => {

        const section = createWeekTable(week, query);

        if (section) {

            tablesEl.appendChild(section);

            visibleWeeks++;

            visiblePlayers += week.entries.filter(entry =>
                entry.player.toLowerCase().includes(query)
            ).length;
        }

    });

    statusEl.textContent =
        `Showing ${visiblePlayers} entries across ${visibleWeeks} weeks`;

    if (!visibleWeeks) {

        statusEl.textContent =
            "No matching tournament breaks found.";

    }
}

/* =====================================
   LOAD GOOGLE SHEETS CSV
   ===================================== */

Papa.parse(CSV_URL, {

    download: true,
    skipEmptyLines: false,

    complete: result => {

        if (result.errors && result.errors.length) {

            console.error(
                "Tournament CSV parsing errors:",
                result.errors
            );

        }

        tournamentWeeks =
            parseTournamentWeeks(result.data);

        if (!tournamentWeeks.length) {

            statusEl.textContent =
                "No tournament breaks found.";

            return;
        }

        searchEl.addEventListener("input", render);

        render();

    },

    error: error => {

        console.error(
            "Tournament Breaks loading error:",
            error
        );

        statusEl.textContent =
            "Unable to load tournament breaks.";

    }

});
