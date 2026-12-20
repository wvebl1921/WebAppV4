// ============================================
// FRASER DURHAM - LIVE SECURE SCORE SAVING
// PREPARATION ONLY - WRITES DISABLED
// ============================================

const crypto = require("node:crypto");

// ============================================
// LIVE CONFIGURATION
// ============================================

const LIVE_SCRIPT_URL =
  process.env.DURHAM_LIVE_SCRIPT_URL || "";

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

const VALID_ACTIONS = new Set([
  "save",
  "finalize",
  "adminCorrect"
]);

// ============================================
// JSON RESPONSE
// ============================================

function reply(statusCode, data) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(data)
  };
}

// ============================================
// VERIFY LIVE ADMIN TOKEN
// ============================================

function verifyLiveAdminToken(token) {

  const secret =
    process.env.DURHAM_TOKEN_SECRET;

  if (!secret) {
    throw new Error(
      "LIVE admin token security not configured"
    );
  }

  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048
  ) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

  const parts = token.split(".");

  if (parts.length !== 2) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

  const [encoded, signature] = parts;

  if (
    !encoded ||
    !/^[A-Za-z0-9_-]+$/.test(encoded) ||
    !/^[A-Za-z0-9_-]+$/.test(signature)
  ) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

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
    !payload ||
    payload.purpose !== "durham-live-admin" ||
    !Number.isInteger(payload.iat) ||
    !Number.isInteger(payload.exp) ||
    payload.iat > now ||
    payload.exp <= now ||
    payload.exp - payload.iat > 600
  ) {
    throw new Error("ADMIN_UNAUTHORIZED");
  }

  return true;
}

// ============================================
// LIVE SAVE HANDLER
// ============================================

exports.handler = async (event) => {

  // ==========================================
  // CRITICAL SAFETY LOCK
  // LIVE WRITES DISABLED
  // ==========================================

  // Do not remove until the LIVE rollout
  // has passed all remaining verification.

  return reply(503, {
    success: false,
    enabled: false,
    error: "Durham LIVE secure saving is not activated"
  });

  // ==========================================
  // FUTURE LIVE SAVE HANDLER
  // CURRENTLY UNREACHABLE
  // ==========================================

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

    // ========================================
    // VALIDATE MATCH ID
    // ========================================

    const matchId = String(
      data.matchId || ""
    ).trim();

    if (!VALID_MATCHES.has(matchId)) {
      return reply(400, {
        success: false,
        error: "Invalid or missing matchId"
      });
    }

    // ========================================
    // VALIDATE ACTION
    // ========================================

    const action = data.action || "save";

    if (!VALID_ACTIONS.has(action)) {
      return reply(400, {
        success: false,
        error: "Invalid action"
      });
    }

    // ========================================
    // VERIFY ADMIN CORRECTION
    // ========================================

    if (action === "adminCorrect") {
      verifyLiveAdminToken(data.adminToken);
    }

    // ========================================
    // VERIFY LIVE CONFIGURATION
    // ========================================

    const serverKey =
      process.env.DURHAM_SERVER_KEY;

    if (!serverKey || !LIVE_SCRIPT_URL) {
      return reply(503, {
        success: false,
        error: "LIVE backend not configured"
      });
    }

    // ========================================
    // PREPARE TRUSTED SERVER REQUEST
    // ========================================

    // Never trust browser-supplied credentials.

    const forwarded = {
      matchId,
      action,
      serverKey
    };

    // Only forward approved match fields.

    const allowedFields = [
      "player1",
      "player2",
      "score1",
      "score2",
      "breaks1",
      "breaks2"
    ];

    for (const field of allowedFields) {
      if (
        Object.prototype.hasOwnProperty.call(
          data,
          field
        )
      ) {
        forwarded[field] = data[field];
      }
    }

    // ========================================
    // FORWARD TO LIVE APPS SCRIPT
    // DISABLED BY EARLY RETURN ABOVE
    // ========================================

    const response = await fetch(
      LIVE_SCRIPT_URL,
      {
        method: "POST",
        redirect: "follow",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(forwarded)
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

    const message = String(
      error.message || "Unknown error"
    );

    console.error(
      "Durham LIVE Save Error:",
      message
    );

    const unauthorized =
      message.includes("ADMIN_UNAUTHORIZED");

    return reply(
      unauthorized ? 401 : 500,
      {
        success: false,
        error: unauthorized
          ? "ADMIN_UNAUTHORIZED"
          : "LIVE save failed"
      }
    );
  }
};
