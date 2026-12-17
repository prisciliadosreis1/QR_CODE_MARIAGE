exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok: false, message: "Méthode non autorisée." }) };
  }

  try {
    const { token, code } = JSON.parse(event.body || "{}");
    if (!token || !code) {
      return { statusCode: 400, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok: false, message: "QR Code ou code organisateur manquant." }) };
    }

    const scriptUrl = process.env.APPS_SCRIPT_URL;
    const apiKey = process.env.NETLIFY_API_KEY;
    if (!scriptUrl || !apiKey) {
      return { statusCode: 500, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok: false, message: "Configuration serveur incomplète." }) };
    }

    const upstream = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "validate", token, code, apiKey }),
      redirect: "follow"
    });

    const text = await upstream.text();
    let data;
    try { data = JSON.parse(text); }
    catch (_) { throw new Error("Réponse Google Apps Script non reconnue. Vérifie le déploiement Web et ses autorisations."); }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      body: JSON.stringify(data)
    };
  } catch (error) {
    return {
      statusCode: 502,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: false, message: error.message || "Erreur de communication avec Google." })
    };
  }
};
