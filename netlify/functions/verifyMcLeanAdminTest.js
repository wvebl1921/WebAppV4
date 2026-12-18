// ============================================
// MCLEAN ADMIN PASSWORD VERIFICATION
// TEST ENVIRONMENT ONLY
// ============================================
// McLean TEST - Add server-side admin password verification

const crypto = require("node:crypto");

exports.handler = async (event) => {

  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  };

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        success: false,
        error: "POST required"
      })
    };
  }

  try {

    const ADMIN_PASSWORD =
      process.env.MCLEAN_TEST_ADMIN_PASSWORD;

    if (!ADMIN_PASSWORD) {
      return {
        statusCode: 503,
        headers,
        body: JSON.stringify({
          success: false,
          error: "Admin verification not configured"
        })
      };
    }

    const data = JSON.parse(event.body || "{}");

    const password = data.password;

    if (
      typeof password !== "string" ||
      password.length === 0 ||
      password.length > 256
    ) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: "Invalid password request"
        })
      };
    }

    const supplied = crypto.createHash("sha256")
      .update(password)
      .digest();

    const expected = crypto.createHash("sha256")
      .update(ADMIN_PASSWORD)
      .digest();

    const valid = crypto.timingSafeEqual(
      supplied,
      expected
    );

    return {
      statusCode: valid ? 200 : 401,
      headers,
      body: JSON.stringify({
        success: valid,
        authorized: valid
      })
    };

  } catch (error) {

    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        success: false,
        error: "Invalid request"
      })
    };

  }

};
