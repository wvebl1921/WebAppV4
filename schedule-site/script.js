/* ===================================
   WVEBL GOOGLE SITES SCHEDULE
   =================================== */

const statusEl = document.getElementById("status");
const scheduleEl = document.getElementById("schedule");
const teamEl = document.getElementById("team");
const upcomingEl = document.getElementById("upcoming");

const MONTHS = {
    Jan:0,
    Feb:1,
    Mar:2,
    Apr:3,
    May:4,
    Jun:5,
    Jul:6,
    Aug:7,
    Sep:8,
    Oct:9,
    Nov:10,
    Dec:11
};

let games = [];

/* ===================================
   DATE CONVERSION
   =================================== */

function toDate(s){

    if (!s || typeof s !== "string") {
        return null;
    }

    const [d,m] = s.split("-");
    const mi = MONTHS[m];

    if(mi === undefined) return null;

    const now = new Date();

    const start =
        now.getMonth() >= 8
        ? now.getFullYear()
        : now.getFullYear() - 1;

    const year =
        mi >= 8
        ? start
        : start + 1;

    const day = parseInt(d,10);

    if (!Number.isInteger(day)) return null;

    const result = new Date(year,mi,day);

    if (
        result.getFullYear() !== year ||
        result.getMonth() !== mi ||
        result.getDate() !== day
    ) {
        return null;
    }

    return result;
}

/* ===================================
   RENDER SCHEDULE
   =================================== */

function render(){

    const team = teamEl.value;

    const today = new Date();
    today.setHours(0,0,0,0);

    const list = games.filter(g => {

        const teamMatch =
            !team ||
            g.home === team ||
            g.visitor === team;

        const dateMatch =
            !upcomingEl.checked ||
            !g.when ||
            g.when >= today;

        return teamMatch && dateMatch;

    });

    const weeks = new Map();

    list.forEach(g => {

        if(!weeks.has(g.week)){
            weeks.set(g.week,[]);
        }

        weeks.get(g.week).push(g);

    });

    scheduleEl.replaceChildren();

    let previousRound = null;

weeks.forEach((rows,week) => {

    const weekNumber = Number(week);

    let round = null;

    if (weekNumber >= 1 && weekNumber <= 9) {
        round = 1;
    } else if (weekNumber >= 10 && weekNumber <= 18) {
        round = 2;
    } else if (weekNumber >= 19 && weekNumber <= 27) {
        round = 3;
    }

    // Add a round heading when entering a new round
    if (round !== null && round !== previousRound) {

        const roundHeading = document.createElement("h2");
        roundHeading.className = "round-heading";
        roundHeading.textContent = `ROUND ${round}`;

        scheduleEl.appendChild(roundHeading);

        previousRound = round;
    }

    // Create the section for this week's matches
    const section = document.createElement("section");

    const heading = document.createElement("h2");
    heading.textContent = `Week ${week}`;

        const table = document.createElement("table");

        const thead = table.createTHead();
        const headerRow = thead.insertRow();

        [
            "Date",
            "Home",
            "Visitor",
            "Venue"
        ].forEach(text => {

            const th = document.createElement("th");
            th.textContent = text;

            headerRow.appendChild(th);

        });

        const tbody = table.createTBody();

        rows.forEach(g => {

            const tr = tbody.insertRow();

            const values = [
                `${g.day || ""} ${g.date || ""}`.trim(),
                g.home || "",
                g.visitor || "",
                g.venue || ""
            ];

            values.forEach((value,index) => {

                const td = tr.insertCell();

                td.textContent = value;

                if(index === 1){
                    td.classList.add("home");
                }

                if(
                    team &&
                    (index === 1 || index === 2) &&
                    value === team
                ){
                    td.classList.add("mine");
                }

            });

        });

        const wrapper = document.createElement("div");
        wrapper.className = "table-wrap";

        wrapper.appendChild(table);

        section.appendChild(heading);
        section.appendChild(wrapper);

        scheduleEl.appendChild(section);

    });

    if(list.length){

        statusEl.textContent =
            `Showing ${list.length} of ${games.length} matches`;

    }else{

        statusEl.textContent =
            "No matches to show.";

    }

}

/* ===================================
   LOAD SCHEDULE DATA
   =================================== */

fetch("/api/schedule")

    .then(response => {

        if(!response.ok){
            throw new Error("Schedule request failed");
        }

        return response.json();

    })

    .then(data => {

        if(!Array.isArray(data.games)){
            throw new Error("Invalid schedule data");
        }

        games = data.games.map(g => ({
            ...g,
            when:toDate(g.date)
        }));

        if(!games.length){

            statusEl.textContent =
                "No schedule found.";

            return;
        }

        if(data.title){

            document.getElementById("scheduleTitle")
                .textContent =
                `Schedule – ${data.title}`;

        }

        if(data.pdf){

            const pdfLink =
                document.getElementById("pdf");

            pdfLink.href = data.pdf;
            pdfLink.hidden = false;

        }

        const teams = [
            ...new Set(
                games.flatMap(g => [
                    g.home,
                    g.visitor
                ]).filter(Boolean)
            )
        ].sort();

        teams.forEach(team => {

            teamEl.add(
                new Option(team,team)
            );

        });

        teamEl.addEventListener("change",render);

        upcomingEl.addEventListener("change",render);

        render();

    })

    .catch(error => {

        console.error("Schedule loading error:",error);

        statusEl.textContent =
            "Unable to load the schedule. Please try again later.";

    });
