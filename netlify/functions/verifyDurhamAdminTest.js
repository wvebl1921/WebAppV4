// Fix Durham TEST admin login syntax
// Trigger Durham ADMIN-TEST branch deployment
// Create Durham TEST admin login function

// ============================================
// FRASER DURHAM - ADMIN TEST LOGIN
// TEST ENVIRONMENT ONLY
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
// MAIN LOGIN HANDLER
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

    const password =
      process.env.DURHAM_TEST_ADMIN_PASSWORD;

    const secret =
      process.env.DURHAM_TEST_TOKEN_SECRET;

    if (!password || !secret) {
      return reply(503, {
        success: false,
        error: "Durham TEST admin security not configured"
      });
    }

    if (!secureCompare(data.password, password)) {
      return reply(401, {
        success: false,
        error: "Invalid administrator password"
      });
    }

    // ========================================
    // CREATE 10-MINUTE TOKEN
    // ========================================

    const now = Math.floor(Date.now() / 1000);

    const payload = {
      purpose: "durham-test-admin",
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

    const token = encoded + "." + signature;

    return reply(200, {
      success: true,
      authorized: true,
      token: token,
      expiresIn: 600
    });

  } catch (error) {

    console.error(
      "Durham TEST Admin Login Error:",
      error.message
    );

    return reply(500, {
      success: false,
      error: "Administrator verification failed"
    });
  }
};

    console.error(
      "Durham TEST Admin Login Error:",
      error.message
    );

    return reply(500, {
      success: false,
      error: "Administrator verification failed"
    });
  }
};
