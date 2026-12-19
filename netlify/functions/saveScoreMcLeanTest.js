// Add McLean TEST save function to staging
// ============================================
// MCLEAN ADMIN LOCK - TEST ENVIRONMENT
//
// Normal score saving remains unchanged.
// Admin corrections require a valid token.
//
// TEST ENVIRONMENT ONLY
// ============================================

const crypto = require("node:crypto");

const TEST_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbyiNotauQ6EvTHjMeg5DtEd0g9OpNnbJq__1HdYYJQAM5_tqouHSc8g9LtGW4dznLY2/exec";

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

function reply(statusCode, data) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(data)
  };
}

// ============================================
// VERIFY ADMIN AUTHORIZATION TOKEN
// ============================================

function verifyAdminToken(token) {

  const secret =
    process.env.MCLEAN_TEST_TOKEN_SECRET;

  if (!secret) {
    throw new Error(
      "Admin token security not configured"
    );
  }

  if (
    typeof token !== "string" ||
    token.length > 2048
  ) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

  const parts = token.split(".");

  if (parts.length !== 2) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

  const [encoded, signature] = parts;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest();

  const supplied = Buffer.from(
    signature,
    "base64url"
  );

  if (
    expected.length !== supplied.length ||
    !crypto.timingSafeEqual(expected, supplied)
  ) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

  const payload = JSON.parse(
    Buffer.from(encoded, "base64url")
      .toString("utf8")
  );

  const now = Math.floor(Date.now() / 1000);

  if (
    payload.purpose !== "mclean-test-admin" ||
    !Number.isInteger(payload.iat) ||
    !Number.isInteger(payload.exp) ||
    payload.iat > now ||
    payload.exp <= now ||
    payload.exp - payload.iat > 600
  ) {
    throw new Error(
      "ADMIN_UNAUTHORIZED: Token expired or invalid"
    );
  }

  return true;
}

// ============================================
// MAIN SAVE HANDLER
// ============================================

exports.handler = async (event) => {

  if (event.httpMethod !== "POST") {
    return reply(405, {
      success: false,
      error: "POST required"
    });
  }

  try {

    const data = JSON.parse(
      event.body || "{}"
    );

    if (!data.matchId) {
      return reply(400, {
        success: false,
        error: "Missing matchId"
      });
    }

    const action = data.action || "save";

if (
  action !== "save" &&
  action !== "finalize" &&
  action !== "adminCorrect" &&
  action !== "checkAdmin"
) {
  return reply(400, {
    success: false,
    error: "Invalid action"
  });
}

// ========================================
// READ-ONLY ADMIN AUTHORIZATION CHECK
// ========================================

if (action === "checkAdmin") {

  verifyAdminToken(data.adminToken);

  return reply(200, {
    success: true,
    authorized: true,
    message: "Admin token valid"
  });

}

    // ========================================
    // ADMIN CORRECTION AUTHORIZATION
    // ========================================

    if (action === "adminCorrect") {

      verifyAdminToken(data.adminToken);

      const serverKey =
        process.env.MCLEAN_TEST_SERVER_KEY;

      if (!serverKey) {
        return reply(503, {
          success: false,
          error: "TEST server key not configured"
        });
      }

      // The browser must never supply the key.
      delete data.serverKey;

      // Only Netlify inserts the trusted key.
      data.serverKey = serverKey;

      // Do not forward the browser token.
      delete data.adminToken;
    }

    // ========================================
    // FORWARD TO TEST APPS SCRIPT
    // ========================================

    const response = await fetch(
      TEST_SCRIPT_URL,
      {
        method: "POST",
        redirect: "follow",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      }
    );

    if (!response.ok) {
      throw new Error(
        "TEST Apps Script returned HTTP " +
        response.status
      );
    }

    const result = await response.json();

    if (result.success !== true) {
      throw new Error(
        result.error || "TEST save failed"
      );
    }

    return reply(200, result);

  } catch (error) {

    console.error(
      "McLean TEST Save Error:",
      error.message
    );

    const unauthorized =
      error.message.includes(
        "ADMIN_UNAUTHORIZED"
      );

    return reply(
      unauthorized ? 401 : 500,
      {
        success: false,
        error: error.message
      }
    );
  }
};
