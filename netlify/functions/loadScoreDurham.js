exports.handler = async () => {

    try {

        const response =
            await fetch(
                "https://script.google.com/macros/s/AKfycbyf4uaFS3tuB94ElW_kS_p5PLsQ0Pp6o8hIoCVpSD30C9V3BXIvmefZV8XSrP3zjw3X/exec"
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

    } catch(error) {

        return {
            statusCode: 500,
            body: JSON.stringify({
                error: error.message
            })
        };

    }

};
