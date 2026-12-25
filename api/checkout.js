// POST /api/checkout { plan: "essencial"|"profissional"|"enterprise", email? }
// Cria preferência Mercado Pago (Checkout Pro) com preço fixo do servidor.
// Pagamento único de 30 dias (mesmo sistema Aegis/Certum), sem recorrência.
// Sem MP_ACCESS_TOKEN na Vercel, responde 503 de forma graciosa.
const { PLANS, SITE_URL, getPlan, sendJson, readJsonBody, makeExternalReference } = require("./_plans");

module.exports = async (req, res) => {
  if (req.method === "GET") {
    return sendJson(res, 200, {
      ok: true,
      service: "primetrack-checkout",
      configured: Boolean(process.env.MP_ACCESS_TOKEN),
      plans: Object.values(PLANS).map((p) => ({ code: p.code, name: p.name, price: p.price, currency: "BRL", days: p.days, modules: p.modules })),
    });
  }
  if (req.method !== "POST") return sendJson(res, 405, { error: "method_not_allowed" });

  // Mesma origem quando o navegador informa Origin (anti-abuso básico).
  const origin = req.headers.origin;
  if (origin) {
    try {
      const host = new URL(origin).host;
      if (host !== req.headers.host && host !== new URL(SITE_URL).host) {
        return sendJson(res, 403, { error: "origin_not_allowed" });
      }
    } catch { return sendJson(res, 403, { error: "origin_not_allowed" }); }
  }

  let body;
  try { body = await readJsonBody(req); }
  catch { return sendJson(res, 413, { error: "body_too_large" }); }

  const plan = getPlan(body.plan);
  if (!plan) return sendJson(res, 400, { error: "invalid_plan", message: "Plano inválido." });

  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) {
    return sendJson(res, 503, {
      error: "checkout_not_configured",
      message: "Checkout em configuração. Fale com a Soluções Digitais Dev1 para ativar.",
      plan: plan.code,
    });
  }

  const email = typeof body.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
    ? body.email.trim().toLowerCase() : null;
  const externalReference = makeExternalReference(plan, email || body.userId);

  const preference = {
    items: [{
      id: `primetrack-${plan.code}`,
      title: `PrimeTrack 360 — Plano ${plan.name} (30 dias)`,
      description: `Assinatura mensal PrimeTrack 360, plano ${plan.name}, pagamento único de 30 dias.`,
      quantity: 1,
      currency_id: "BRL",
      unit_price: plan.price,
    }],
    external_reference: externalReference,
    metadata: { product: "primetrack360", plan: plan.code, payer_email: email || "" },
    statement_descriptor: "PRIMETRACK360",
    back_urls: {
      success: `${SITE_URL}/?module=14&payment=success`,
      failure: `${SITE_URL}/?module=14&payment=failure`,
      pending: `${SITE_URL}/?module=14&payment=pending`,
    },
    auto_return: "approved",
    notification_url: process.env.MP_NOTIFICATION_URL || `${SITE_URL}/api/mercadopago-webhook`,
  };
  if (email) preference.payer = { email };

  let mpRes, data;
  try {
    mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Idempotency-Key": externalReference },
      body: JSON.stringify(preference),
    });
    data = await mpRes.json().catch(() => ({}));
  } catch {
    return sendJson(res, 502, { error: "payment_provider_unreachable", message: "Não consegui falar com o Mercado Pago agora. Tente de novo." });
  }
  if (!mpRes.ok || !data.init_point) {
    return sendJson(res, 502, { error: "preference_failed", message: "Não foi possível abrir o checkout agora. Tente de novo ou fale com o suporte." });
  }
  return sendJson(res, 200, {
    ok: true,
    plan: plan.code,
    price: plan.price,
    currency: "BRL",
    checkout_url: data.init_point,
    external_reference: externalReference,
  });
};
