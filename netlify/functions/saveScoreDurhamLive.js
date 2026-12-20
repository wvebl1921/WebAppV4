// ============================================
// FRASER DURHAM - LIVE SECURE SAVE
// PREPARATION ONLY - DISABLED
// ============================================
//
// LIVE tournament data must remain protected.
//
// Do not activate until:
// 1. LIVE Apps Script deployment is verified.
// 2. LIVE security credentials are verified.
// 3. Authorization checks are completed.
// 4. Staging verification is complete.

// ============================================

// ============================================
// FRASER DURHAM - LIVE ENDPOINT CONFIGURATION
// PREPARATION ONLY - WRITES REMAIN DISABLED
// ============================================

// LIVE Apps Script URL is stored securely
// in Netlify environment variables.

const LIVE_SCRIPT_URL =
  process.env.DURHAM_LIVE_SCRIPT_URL || "";

// Do not activate LIVE saving until
// the backend and credentials are verified.
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

exports.handler = async () => {

  // ==========================================
  // LIVE WRITES DISABLED
  // ==========================================

  return {
    statusCode: 503,
    headers,
    body: JSON.stringify({
      success: false,
      enabled: false,
      error: "Durham LIVE secure saving is not activated"
    })
  };

};
