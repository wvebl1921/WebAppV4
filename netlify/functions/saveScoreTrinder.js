exports.handler = async (event) => {

    try {

        const data =
            JSON.parse(event.body);

        const response =
            await fetch(
		"exports.handler = async (event) => {

    try {

        const data =
            JSON.parse(event.body);

        const response =
            await fetch(
		"https://script.google.com/macros/s/AKfycby-7Xh67P13byx2ULxOy8KDtulnHnMrOiqf_cIHV2dG66ATCaqfqCaPqIJlxSHnDb1ONw/exec",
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

};",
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
