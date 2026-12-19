// Secure Durham TEST score saving and admin corrections
// ============================================
// FRASER DURHAM - ADMIN TEST SAVE FUNCTION
// TEST ENVIRONMENT ONLY
// ============================================

const crypto = require("node:crypto");

const TEST_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbyKWnRdJo7bq7rhmoix7WRWTXnGIiVLxaXX2LICeovUlAUpTfo8ovnjVgV2qII7NPt1/exec";

const VALID_MATCHES = new Set([
  "m1", "m2", "m3", "m4",
  "m5", "m6", "m7", "m8",
  "q1", "q2", "q3", "q4",
  "s1", "s2", "f1"
]);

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
// VERIFY ADMIN TOKEN
// ============================================

function verifyAdminToken(token) {

  const secret =
    process.env.DURHAM_TEST_TOKEN_SECRET;

  if (!secret) {
    throw new Error(
      "TEST admin token security not configured"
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

  let payload;

  try {
    payload = JSON.parse(
      Buffer.from(encoded, "base64url")
        .toString("utf8")
    );
  } catch (_) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

  const now = Math.floor(Date.now() / 1000);

  if (
    payload.purpose !== "durham-test-admin" ||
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

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return reply(400, {
        success: false,
        error: "Invalid request"
      });
    }

    const matchId = String(
      data.matchId || ""
    ).trim();

    if (!VALID_MATCHES.has(matchId)) {
      return reply(400, {
        success: false,
        error: "Invalid or missing matchId"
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
    // READ-ONLY ADMIN CHECK
    // ========================================

    if (action === "checkAdmin") {

      verifyAdminToken(data.adminToken);

      return reply(200, {
        success: true,
        authorized: true,
        message: "TEST admin token valid"
      });
    }

    // ========================================
    // VERIFY ADMIN CORRECTIONS
    // ========================================

    if (action === "adminCorrect") {
      verifyAdminToken(data.adminToken);
    }

    // ========================================
    // SERVER SECURITY KEY
    // ========================================

    const serverKey =
      process.env.DURHAM_TEST_SERVER_KEY;

    if (!serverKey) {
      return reply(503, {
        success: false,
        error: "Durham TEST server key not configured"
      });
    }

    // Never trust a server key sent by the browser.
    delete data.serverKey;

    // Insert the trusted Netlify server key.
    data.serverKey = serverKey;

    // Never forward the admin token to Apps Script.
    delete data.adminToken;

    data.matchId = matchId;
    data.action = action;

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
        "Durham TEST Apps Script returned HTTP " +
        response.status
      );
    }

    const result = await response.json();

    if (result.success !== true) {
      throw new Error(
        result.error || "Durham TEST save failed"
      );
    }

    return reply(200, result);

  } catch (error) {

    console.error(
      "Durham TEST Save Error:",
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
