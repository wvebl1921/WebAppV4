exports.handler = async () => {

    try {

        const response =
            await fetch(
                "https://script.google.com/macros/s/AKfycbyJ_q7DYNGaI8BdxSPDsPD-wWiXHhaELwvOLdRhnl830sh9F84OyuOTNSIxcdJLGa3WGw/exec"
                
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
