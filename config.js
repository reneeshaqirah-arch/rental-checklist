// Rental Checklist settings. These two values are safe to publish (they are the public key).
// Leave SUPABASE_URL empty to run the app in demo mode with sample data.
window.RC_CONFIG = {
  SUPABASE_URL: "https://kfedoxvrqkajrjowaplb.supabase.co",
  SUPABASE_KEY: "sb_publishable_qTCaqJYnISJy9BLNm2tN1g_yn7ImF9T",
};
// Open any page with ?demo=1 to try the app with sample data instead.
if (new URLSearchParams(location.search).has("demo")) window.RC_CONFIG.SUPABASE_URL = "";
