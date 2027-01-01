// =============================================
// WVEBL SCHEDULE API
// Google Sheets CSV Data Source
// =============================================

// Published WebsiteSchedule worksheet
const SOURCE_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQk9677VvLZIhhAXbEuVavAIipCXjdZGs-SpC591kHrCO6Q_UbrZFLgRqDfurXi_G2gutd995wAvPmE/pub?gid=1596550750&single=true&output=csv";

// Schedule title
const SCHEDULE_TITLE = "WVEBL 2026-2027 League Schedule";

// Original WVEBL schedule page
const SCHEDULE_PAGE = "https://www.wvebl.com/schedule";

// =============================================
// CSV PARSER
// Handles commas, quotes and line breaks
// =============================================

function parseCSV(csv: string): string[][] {

  const rows: string[][] = [];

  let row: string[] = [];
  let field = "";
  let insideQuotes = false;

  csv = csv.replace(/^\uFEFF/, "");

  for (let i = 0; i < csv.length; i++) {

    const char = csv[i];

    if (char === '"') {

      if (insideQuotes && csv[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }

    } else if (char === "," && !insideQuotes) {

      row.push(field.trim());
      field = "";

    } else if (
      (char === "\n" || char === "\r") &&
      !insideQuotes
    ) {

      if (char === "\r" && csv[i + 1] === "\n") {
        i++;
      }

      row.push(field.trim());

      if (row.some(value => value !== "")) {
        rows.push(row);
      }

      row = [];
      field = "";

    } else {

      field += char;

    }
  }

  row.push(field.trim());

  if (row.some(value => value !== "")) {
    rows.push(row);
  }

  return rows;
}

// =============================================
// NETLIFY API
// =============================================

export default async () => {

  try {

    const response = await fetch(SOURCE_URL);

    if (!response.ok) {

      return Response.json(
        {
          error: "Google Sheets schedule unavailable"
        },
        {
          status: 502
        }
      );

    }

    const csv = await response.text();

    const rows = parseCSV(csv);

    if (rows.length < 2) {

      return Response.json(
        {
          error: "No schedule data found"
        },
        {
          status: 502
        }
      );

    }

    // Confirm expected worksheet headings
    const headers = rows[0].map(value =>
      value.trim().toLowerCase()
    );

    const expected = [
      "week",
      "date",
      "day",
      "home",
      "visitor",
      "venue"
    ];

    if (
      !expected.every(
        (value, index) => headers[index] === value
      )
    ) {

      return Response.json(
        {
          error: "Unexpected schedule column headings"
        },
        {
          status: 502
        }
      );

    }

    // =========================================
    // CONVERT CSV ROWS TO MATCH OBJECTS
    // =========================================

    const games = rows
      .slice(1)

      .filter(row => {

        return (
          row.length >= 6 &&
          row[0]?.trim() !== "" &&
          row[1]?.trim() !== "" &&
          row[3]?.trim() !== "" &&
          row[4]?.trim() !== ""
        );

      })

      .map(row => ({

        week: row[0].trim(),

        date: row[1].trim(),

        day: row[2].trim(),

        home: row[3].trim(),

        visitor: row[4].trim(),

        venue: row[5].trim()

      }));

    if (games.length === 0) {

      return Response.json(
        {
          error: "No valid schedule matches found"
        },
        {
          status: 502
        }
      );

    }

    // =========================================
    // RETURN SCHEDULE
    // =========================================

    return Response.json(
      {
        title: SCHEDULE_TITLE,
        games: games,
        pdf: null,
        source: SOURCE_URL,
        schedulePage: SCHEDULE_PAGE
      },
      {
        headers: {

          "Netlify-CDN-Cache-Control":
            "public, s-maxage=900, stale-while-revalidate=86400",

          "Cache-Control":
            "public, max-age=300"

        }
      }
    );

  } catch (error) {

    console.error(
      "WVEBL schedule API error:",
      error
    );

    return Response.json(
      {
        error: "Unable to load WVEBL schedule"
      },
      {
        status: 502
      }
    );

  }

};

// =============================================
// NETLIFY FUNCTION ROUTE
// =============================================

export const config = {
  path: "/api/schedule"
};
