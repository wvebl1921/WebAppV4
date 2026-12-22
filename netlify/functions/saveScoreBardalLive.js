// ============================================
// NEIL BARDAL - LIVE SECURE SCORE SAVING
// Race to 400
// ============================================

const crypto = require("node:crypto");

// ============================================
// LIVE CONFIGURATION
// ============================================

const LIVE_SCRIPT_URL =
  process.env.BARDAL_LIVE_SCRIPT_URL || "";

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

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

function verifyBardalAdminToken(token) {

  const secret =
    process.env.BARDAL_TOKEN_SECRET;

  if (!secret) {
    throw new Error(
      "BARDAL_TOKEN_SECRET not configured"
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
    payload.purpose !== "bardal-live-admin" ||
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
// LIVE SECURE SAVE HANDLER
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

    // ========================================
    // VALIDATE MATCH ID
    // ========================================

    const matchId = String(
      data.matchId || ""
    ).trim();

    if (
      !/^[a-z][0-9]{1,2}$/.test(matchId)
    ) {
      return reply(400, {
        success: false,
        error: "Invalid matchId"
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
      verifyBardalAdminToken(
        data.adminToken
      );
    }

    // ========================================
    // VERIFY LIVE CONFIGURATION
    // ========================================

    const serverKey =
      process.env.BARDAL_SERVER_KEY;

    if (!serverKey || !LIVE_SCRIPT_URL) {
      return reply(503, {
        success: false,
        error: "BARDAL LIVE backend not configured"
      });
    }

    // ========================================
    // PREPARE TRUSTED SERVER REQUEST
    // ========================================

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
    // FORWARD TO BARDAL APPS SCRIPT
    // ========================================

    const response = await fetch(
      LIVE_SCRIPT_URL,
      {
        method: "POST",
        redirect: "follow",
        headers: {
          "Content-Type":
            "text/plain;charset=utf-8"
        },
        body: JSON.stringify(forwarded)
      }
    );

    if (!response.ok) {
      throw new Error(
        "BARDAL Apps Script HTTP " +
        response.status
      );
    }

    const result = await response.json();

    if (result.success !== true) {
      throw new Error(
        result.error ||
        "BARDAL LIVE save failed"
      );
    }

    return reply(200, result);

  } catch (error) {

    const message = String(
      error.message || "Unknown error"
    );

    console.error(
      "BARDAL LIVE Save Error:",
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
          : "BARDAL LIVE save failed"
      }
    );
  }
};
