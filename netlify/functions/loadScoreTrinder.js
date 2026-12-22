// Ray Trinder Tournament
// Load scores and breaks from Google Sheets

exports.handler = async () => {

    try {

        const APPS_SCRIPT_URL =
            process.env.TRINDER_LIVE_SCRIPT_URL || "";

        if (!APPS_SCRIPT_URL) {
    throw new Error("TRINDER_LIVE_SCRIPT_URL not configured");
}

        const response = await fetch(APPS_SCRIPT_URL, {
            method: "GET",
            redirect: "follow",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                "Apps Script returned HTTP " + response.status
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error(
                "Apps Script did not return a match array"
            );
        }

        return {
            statusCode: 200,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json",
                "Cache-Control": "no-store"
            },
            body: JSON.stringify(data)
        };

    } catch (error) {

        console.error("Trinder Load Error:", error);

        return {
            statusCode: 500,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json",
                "Cache-Control": "no-store"
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };

    }

};
