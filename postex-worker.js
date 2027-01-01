export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

    const url = new URL(request.url);
    const trackingNumber = (url.searchParams.get("trackingNumber") || "").trim();
    if (!trackingNumber) {
      return new Response(JSON.stringify({ ok: false, error: "trackingNumber required" }), { status: 400, headers: corsHeaders });
    }

    try {
      // Replace with PostEx Merchant Tracking API endpoint & token if available
      const apiUrl = `https://api.postex.pk/services/integration/api/order/v1/track-order/${encodeURIComponent(trackingNumber)}`;
      const headers = {};
      if (env.POSTEX_TOKEN) headers["token"] = env.POSTEX_TOKEN;

      const resp = await fetch(apiUrl, { headers });
      const raw = await resp.json();
      const dist = raw?.dist || {};
      const status = dist.transactionStatus || raw?.status || "In Transit";
      const history = Array.isArray(dist.trackingHistory)
        ? dist.trackingHistory.map(h => ({
            status: h.transactionStatus || "",
            city: h.cityName || "",
            time: h.updatedAt || ""
          }))
        : [];
      const latest = history[0] || {};

      return new Response(JSON.stringify({
        ok: true,
        trackingNumber,
        status,
        location: latest.city || dist.cityName || "PostEx Network",
        updatedAt: latest.time || "Live",
        history
      }), { headers: corsHeaders });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, error: err.message }), { status: 502, headers: corsHeaders });
    }
  }
};
