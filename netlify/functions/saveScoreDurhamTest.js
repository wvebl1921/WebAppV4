// Create Durham TEST save function
// FRASER DURHAM ADMIN TEST
// TEST Google Sheet only
// Do not use for LIVE tournament

exports.handler = async (event) => {

    if (event.httpMethod !== "POST") {
        return {
            statusCode: 405,
            body: JSON.stringify({
                error: "Method not allowed"
            })
        };
    }

    try {

        const data = JSON.parse(event.body || "{}");

        if (!data.matchId) {
            return {
                statusCode: 400,
                body: JSON.stringify({
                    error: "Missing match ID"
                })
            };
        }

        const TEST_API_URL =
            "https://script.google.com/macros/s/AKfycbyKWnRdJo7bq7rhmoix7WRWTXnGIiVLxaXX2LICeovUlAUpTfo8ovnjVgV2qII7NPt1/exec";

        const response = await fetch(TEST_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.text();

        return {
            statusCode: response.ok ? 200 : 502,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: result
        };

    } catch (error) {

        console.error("Durham TEST Save Error:", error);

        return {
            statusCode: 500,
            body: JSON.stringify({
                error: "TEST score save failed"
            })
        };

    }
};
