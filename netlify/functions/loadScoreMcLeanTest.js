// Add McLean TEST score loader to staging
// =======================================
// MCLEAN ADMIN LOCK - TEST ENVIRONMENT
// Load scores from TEST Google Sheet only
// =======================================

exports.handler = async () => {

    try {

        const TEST_SCRIPT_URL =
            "https://script.google.com/macros/s/AKfycbyiNotauQ6EvTHjMeg5DtEd0g9OpNnbJq__1HdYYJQAM5_tqouHSc8g9LtGW4dznLY2/exec";

        const response = await fetch(
            TEST_SCRIPT_URL,
            {
                method: "GET",
                redirect: "follow",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error(
                "TEST Apps Script returned HTTP " +
                response.status
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error(
                "TEST Apps Script did not return match data"
            );
        }

        return {
            statusCode: 200,
            headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
                "Access-Control-Allow-Origin": "*"
            },
            body: JSON.stringify(data)
        };

    } catch (error) {

        console.error(
            "McLean TEST Load Error:",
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
