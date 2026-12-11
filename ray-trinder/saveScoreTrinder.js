exports.handler = async (event) => {

    try {

        const data =
            JSON.parse(event.body);

        const response =
            await fetch(
                "https://script.google.com/macros/s/AKfycbzlO1nsdoe1CAhYuRGTPRNIU-9vv15pDTfc5NRrXX-M5R_FCEEv96TlJbLA8lmBeIjXHg/exec",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(data)
                }
            );

        const result =
            await response.text();

        return {
            statusCode: 200,
            headers: {
                "Access-Control-Allow-Origin": "*"
            },
            body: result
        };

    } catch (error) {

        return {
            statusCode: 500,
            body: JSON.stringify({
                error: error.message
            })
        };

    }

};
