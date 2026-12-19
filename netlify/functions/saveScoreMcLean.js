// ============================================
// JACK MCLEAN LIVE - SAVE SCORE
// Admin authorization and match corrections
// ============================================

const crypto = require("node:crypto");

const LIVE_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwjcqNlKuHY6J2-ZotOhpz38Bg_FbD2oGhCgBFPCtStyZ_tEGbyIlHZnJ_mzd1voOSZ/exec";

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

const VALID_MATCHES = new Set([
  "m1", "m2", "m3", "m4",
  "m5", "m6", "m7", "m8",
  "q1", "q2", "q3", "q4",
  "s1", "s2", "f1"
]);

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
    process.env.MCLEAN_TOKEN_SECRET;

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
    payload.purpose !== "mclean-live-admin" ||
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
      typeof data !== "object" ||
      data === null ||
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
    // LIVE SERVER SECURITY
    // ========================================

    // Administrator corrections require
    // a valid administrator token.

    if (action === "adminCorrect") {
      verifyAdminToken(data.adminToken);
    }

    // Every score-writing request requires
    // the trusted Netlify server key.

    const serverKey =
      process.env.MCLEAN_SERVER_KEY;

    if (!serverKey) {
      return reply(503, {
        success: false,
        error: "LIVE server key not configured"
      });
    }

    // Remove any key supplied by the browser.
    delete data.serverKey;

    // Insert the trusted Netlify server key.
    data.serverKey = serverKey;

    // Do not forward browser authorization token.

    delete data.adminToken;

    data.matchId = matchId;
    data.action = action;

    // ========================================
    // FORWARD TO LIVE APPS SCRIPT
    // ========================================

    const response = await fetch(
      LIVE_SCRIPT_URL,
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
        "LIVE Apps Script returned HTTP " +
        response.status
      );
    }

    const result = await response.json();

    if (result.success !== true) {
      throw new Error(
        result.error || "LIVE save failed"
      );
    }

    return reply(200, result);

  } catch (error) {

    console.error(
      "McLean LIVE Save Error:",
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
