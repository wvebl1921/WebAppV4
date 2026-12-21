// ============================================
// FRASER DURHAM - LEGACY SAVE DISABLED
// Secure LIVE saving uses saveScoreDurhamLive
// ============================================

exports.handler = async () => {

  return {
    statusCode: 410,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify({
      success: false,
      error: "LEGACY_DURHAM_SAVE_DISABLED",
      message:
        "Durham saving has moved to the secure LIVE endpoint."
    })
  };

};
