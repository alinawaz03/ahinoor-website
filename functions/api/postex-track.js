export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const trackingNumber = (url.searchParams.get("trackingNumber") || "").trim();
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*"
  };
  if (!trackingNumber) {
    return new Response(JSON.stringify({ ok: false, error: "trackingNumber required" }), { status: 400, headers });
  }
  try {
    const token = context.env?.POSTEX_TOKEN || "";
    const apiUrl = `https://api.postex.pk/services/integration/api/order/v1/track-order/${encodeURIComponent(trackingNumber)}`;
    const reqHeaders = token ? { token } : {};
    const resp = await fetch(apiUrl, { headers: reqHeaders });
    const raw = await resp.json();
    const dist = raw?.dist || {};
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
      status: dist.transactionStatus || raw?.status || "In Transit",
      location: latest.city || dist.cityName || "PostEx Network",
      updatedAt: latest.time || "Live",
      history
    }), { headers });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message }), { status: 502, headers });
  }
}
