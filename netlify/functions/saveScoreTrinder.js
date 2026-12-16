// Ray Trinder Tournament
// Netlify Function: Save Scores and Breaks to Google Sheets

exports.handler = async (event) => {

    try {

        const data = JSON.parse(event.body);

        const APPS_SCRIPT_URL =
            "https://script.google.com/macros/s/AKfycby-7Xh67P13byx2ULxOy8KDtulnHnMrOiqf_cIHV2dG66ATCaqfqCaPqIJlxSHnDb1ONw/exec";

        const response = await fetch(APPS_SCRIPT_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.text();

        if (!response.ok) {
            throw new Error(
                "Apps Script returned HTTP " + response.status
            );
        }

        let parsedResult;

        try {
            parsedResult = JSON.parse(result);
        } catch (error) {
            throw new Error(
                "Apps Script did not return valid JSON"
            );
        }

        if (parsedResult.success !== true) {
            throw new Error(
                parsedResult.error || "Apps Script save failed"
            );
        }

        return {
            statusCode: 200,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify(parsedResult)
        };

    } catch (error) {

        console.error("Trinder Save Error:", error);

        return {
            statusCode: 500,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };

    }

};
