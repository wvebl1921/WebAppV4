// ============================================
// RAY TRINDER - LIVE ADMIN AUTHENTICATION
// Race to 400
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
// TRINDER LIVE ADMIN LOGIN
// ============================================

exports.handler = async (event) => {

  if (event.httpMethod !== "POST") {
    return reply(405, {
      success: false,
      error: "POST required"
    });
  }

  try {

    const data = JSON.parse(event.body || "{}");

    const password =
      process.env.TRINDER_ADMIN_PASSWORD;

    const secret =
      process.env.TRINDER_TOKEN_SECRET;

    if (!password || !secret) {
      return reply(503, {
        success: false,
        error: "TRINDER admin security not configured"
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
      purpose: "trinder-live-admin",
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
      "TRINDER LIVE Admin Error:",
      error.message
    );

    return reply(500, {
      success: false,
      error: "Administrator verification failed"
    });
  }
};
