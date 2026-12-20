// ============================================
// FRASER DURHAM - LIVE ADMIN AUTHENTICATION
// PREPARATION ONLY - DISABLED
// ============================================

const crypto = require("node:crypto");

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
// CONSTANT-TIME PASSWORD COMPARISON
// ============================================

function secureCompare(a, b) {

  if (
    typeof a !== "string" ||
    typeof b !== "string"
  ) {
    return false;
  }

  const hashA = crypto
    .createHash("sha256")
    .update(a)
    .digest();

  const hashB = crypto
    .createHash("sha256")
    .update(b)
    .digest();

  return crypto.timingSafeEqual(hashA, hashB);
}

// ============================================
// LIVE ADMIN LOGIN
// ============================================

exports.handler = async (event) => {
  
    // ==========================================
  // LIVE AUTHENTICATION DISABLED
  // ==========================================

  // LIVE authentication testing completed.
  // Keep disabled until production rollout.

  return reply(503, {
    success: false,
    enabled: false,
    error: "Durham LIVE administrator login is not activated"
  });

  // ==========================================
  // LIVE AUTHENTICATION TEST
  // STAGING BRANCH ONLY
  // ==========================================

  if (event.httpMethod !== "POST") {
    return reply(405, {
      success: false,
      error: "POST required"
    });
  }

  try {

    const data = JSON.parse(event.body || "{}");

    const password =
      process.env.DURHAM_ADMIN_PASSWORD;

    const secret =
      process.env.DURHAM_TOKEN_SECRET;

    if (!password || !secret) {
      return reply(503, {
        success: false,
        error: "LIVE admin security not configured"
      });
    }

    if (!secureCompare(data.password, password)) {
      return reply(401, {
        success: false,
        error: "Invalid administrator password"
      });
    }

    const now = Math.floor(Date.now() / 1000);

    const payload = {
      purpose: "durham-live-admin",
      iat: now,
      exp: now + 600
    };

    const encoded = Buffer
      .from(JSON.stringify(payload))
      .toString("base64url");

    const signature = crypto
      .createHmac("sha256", secret)
      .update(encoded)
      .digest("base64url");

    return reply(200, {
      success: true,
      authorized: true,
      token: encoded + "." + signature,
      expiresIn: 600
    });

  } catch (error) {

    console.error(
      "Durham LIVE Admin Error:",
      error.message
    );

    return reply(500, {
      success: false,
      error: "Administrator verification failed"
    });
  }
};
