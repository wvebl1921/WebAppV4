// =======================================
// MCLEAN ADMIN LOCK - TEST ENVIRONMENT
// Save scores to TEST Google Sheet only
// =======================================

exports.handler = async (event) => {

    if (event.httpMethod !== "POST") {
        return {
            statusCode: 405,
            body: JSON.stringify({
                success: false,
                error: "POST required"
            })
        };
    }

    try {

        const TEST_SCRIPT_URL =
            "https://script.google.com/macros/s/AKfycbyiNotauQ6EvTHjMeg5DtEd0g9OpNnbJq__1HdYYJQAM5_tqouHSc8g9LtGW4dznLY2/exec";

        const data = JSON.parse(event.body || "{}");

        if (!data.matchId) {
            throw new Error("Missing matchId");
        }

        const response = await fetch(
            TEST_SCRIPT_URL,
            {
                method: "POST",
                redirect: "follow",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            }
        );

        if (!response.ok) {
            throw new Error(
                "TEST Apps Script returned HTTP " +
                response.status
            );
        }

        const result = await response.json();

        if (result.success !== true) {
            throw new Error(
                result.error || "TEST save failed"
            );
        }

        return {
            statusCode: 200,
            headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },
            body: JSON.stringify(result)
        };

    } catch (error) {

        console.error(
            "McLean TEST Save Error:",
            error
        );

        return {
            statusCode: 500,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };

    }

};
