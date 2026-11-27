/* Public, non-secret config (UMD: browser + Node). No API keys here, ever. */
(function (root, factory) {
  const c = factory();
  if (typeof module === "object" && module.exports) module.exports = c;
  else root.CAUDILLA_CONFIG = c;
})(typeof self !== "undefined" ? self : this, function () {
  return {
    siteUrl: "https://caudilla-parrilla.vercel.app",
    aiEndpoint: "/api/caudilia",
    // Backend (Supabase) not connected in this version: orders and reservations go to WhatsApp.
    supabaseUrl: "",
    supabaseKey: "",
  };
});
