// ============================================
// FRASER DURHAM - LIVE ADMIN STAGING
// SECURE SCORE FUNCTION
//
// SAFETY LOCK: ACTIVE
// NO LIVE SCORE WRITES PERMITTED
// ============================================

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

exports.handler = async (event) => {

  // ==========================================
  // STAGING SAFETY LOCK
  // ==========================================

  // This function intentionally rejects all
  // requests until the secure LIVE backend
  // and migration have been verified.

  return reply(503, {
    success: false,
    staging: true,
    locked: true,
    error:
      "Durham LIVE staging score saving is disabled."
  });

};
