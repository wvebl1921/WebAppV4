const csvUrl =
"https://docs.google.com/spreadsheets/d/e/2PACX-1vSwibsyzkhpLmlR4UGLhsaD1yBpgvG8VJJmNFbt0dlDwIJpw1Hxn5judLgNx-2J6A/pub?gid=1052209030&single=true&output=csv";

fetch(csvUrl)
  .then(response => response.text())
  .then(csv => {

    const rows = csv
      .trim()
      .split("\n")
      .map(row =>
        row.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g)
      );

    const tbody =
      document.querySelector("#standingsTable tbody");

    let totalGames = 0;

    rows.slice(1).forEach(row => {

    const team = clean(row[0]);

    // Skip duplicate header row
    if(team === "TEAM") return;

    // Skip footer row from sheet
    if(team === "520") return;

      if (!row || !row[0]) return;

      const games =
        parseInt(clean(row[3])) || 0;

      totalGames += games;

      const tr =
        document.createElement("tr");

      tr.innerHTML = `
        <td>${team}</td>
        <td>${clean(row[1])}</td>
        <td>${clean(row[2])}</td>
        <td>${clean(row[3])}</td>
        <td>${clean(row[4])}</td>
      `;

      tbody.appendChild(tr);

    });

    // Footer Row

    const footer =
      document.createElement("tfoot");

    footer.innerHTML = `
      <tr>
        <td></td>
        <td></td>
        <td></td>
        <td>${totalGames}</td>
        <td></td>
      </tr>
    `;

    document
      .querySelector("#standingsTable")
      .appendChild(footer);

  });

function clean(value){

  if(!value) return "";

  return value.replace(/^"|"$/g,"");
}