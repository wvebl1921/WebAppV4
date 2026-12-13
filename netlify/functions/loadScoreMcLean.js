exports.handler = async () => {

    try {

        const response =
            await fetch(
                "https://script.google.com/macros/s/AKfycbwjcqNlKuHY6J2-ZotOhpz38Bg_FbD2oGhCgBFPCtStyZ_tEGbyIlHZnJ_mzd1voOSZ/exec"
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
