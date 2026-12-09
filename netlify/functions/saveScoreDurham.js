exports.handler = async (event) => {

    try {

        const data =
            JSON.parse(event.body);

        const response =
            await fetch(
                "https://script.google.com/macros/s/AKfycbzmkaU1CmgsCUCSppNsHumh30VUO_6DiF1eEMHremdry0YuC1f6m8KDN3zkJF2gy8kH/exec",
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
