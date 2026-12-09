exports.handler = async () => {

    try {

        const response =
            await fetch(
                "https://script.google.com/macros/s/AKfycbzrXe-rse5dHZd8AmN5TXxF1LWmuHNzO6Qup40HeCYOsyoXYNbzQ0J13toPnLIsPQABZw/exec"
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