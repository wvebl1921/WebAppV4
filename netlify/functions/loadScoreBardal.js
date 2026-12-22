// ============================================
// NEIL BARDAL - LOAD SCORES
// Uses branch-specific Apps Script URL
// ============================================

exports.handler = async () => {

    try {

        const APPS_SCRIPT_URL =
            process.env.BARDAL_LIVE_SCRIPT_URL || "";

        if (!APPS_SCRIPT_URL) {
            throw new Error(
                "BARDAL_LIVE_SCRIPT_URL not configured"
            );
        }

        const response = await fetch(
            APPS_SCRIPT_URL,
            {
                method: "GET",
                headers: {
                    "Cache-Control": "no-store"
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                "Apps Script HTTP " + response.status
            );
        }

        const result = await response.text();

        return {
            statusCode: 200,
            headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store"
            },
            body: result
        };

    } catch (error) {

        console.error(
            "Bardal Load Error:",
            error.message
        );

        return {
            statusCode: 500,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                success: false,
                error: "Bardal score loading failed"
            })
        };

    }

};
