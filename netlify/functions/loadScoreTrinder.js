exports.handler = async () => {

    try {

        const response =
            await fetch(
                "https://script.google.com/macros/s/AKfycbyVLhxVF0BufFEjRXVaSZW6DlCG3GXi_1mhnilV1obotDWsr2R4xAptjS8MD6ZUdIAsFg/exec"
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
