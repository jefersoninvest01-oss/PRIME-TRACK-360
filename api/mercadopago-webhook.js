// POST /api/mercadopago-webhook — notificações de pagamento do Mercado Pago.
// Valida assinatura (MP_WEBHOOK_SECRET), consulta o pagamento na API e só
// reconhece como válido se: aprovado + BRL + valor exato do plano +
// external_reference do PrimeTrack. Retorno do navegador sozinho não libera.
// Com APPWRITE_API_KEY configurada, grava a ativação (idempotente, ID =
// pagamento) em audit_log; sem ela, registra e devolve activation:"pending".
const crypto = require("crypto");
const { SITE_URL, sendJson, readJsonBody, parseExternalReference } = require("./_plans");

function signatureValid(req, dataId) {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return null; // não configurado
  const header = String(req.headers["x-signature"] || "");
  const parts = Object.fromEntries(header.split(",").map((p) => {
    const i = p.indexOf("=");
    return i > 0 ? [p.slice(0, i).trim(), p.slice(i + 1).trim()] : [p.trim(), ""];
  }));
  if (!parts.ts || !parts.v1) return false;
  const requestId = String(req.headers["x-request-id"] || "");
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(parts.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function recordActivation(payment, parsed) {
  const key = process.env.APPWRITE_API_KEY;
  if (!key) return "pending";
  const endpoint = (process.env.APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1").replace(/\/+$/, "");
  const project = process.env.APPWRITE_PROJECT_ID || "6b2556850003dd736c2b";
  const database = process.env.APPWRITE_DATABASE_ID || "6b25583c001323f34209";
  const now = new Date();
  const payload = JSON.stringify({
    type: "plan_activation", product: "primetrack360", plan: parsed.plan.code,
    payment_id: String(payment.id), amount: payment.transaction_amount,
    currency: payment.currency_id, status: payment.status,
    identity: parsed.identity, days: 30,
    activated_at: now.toISOString(),
    expires_at: new Date(now.getTime() + 30 * 864e5).toISOString(),
  });
  try {
    const r = await fetch(`${endpoint}/databases/${database}/collections/audit_log/documents`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Appwrite-Project": project,
        "X-Appwrite-Key": key,
      },
      body: JSON.stringify({
        documentId: `mp${String(payment.id).replace(/[^a-zA-Z0-9]/g, "").slice(0, 34)}`,
        data: {
          tenant_id: parsed.identity, user_id: parsed.identity,
          role: "billing", entity: "plan_activation",
          payload, queued_at: now.toISOString(),
        },
      }),
    });
    if (r.status === 409) return "already_recorded"; // aviso repetido não libera em dobro
    return r.ok ? "recorded" : "pending";
  } catch { return "pending"; }
}

module.exports = async (req, res) => {
  if (req.method === "GET") {
    return sendJson(res, 200, {
      ok: true, service: "primetrack-mercadopago-webhook",
      configured: Boolean(process.env.MP_ACCESS_TOKEN && process.env.MP_WEBHOOK_SECRET),
      site: SITE_URL,
    });
  }
  if (req.method !== "POST") return sendJson(res, 405, { error: "method_not_allowed" });
  if (!process.env.MP_ACCESS_TOKEN || !process.env.MP_WEBHOOK_SECRET) {
    return sendJson(res, 503, { error: "webhook_not_configured" });
  }

  const url = new URL(req.url, SITE_URL);
  let body = {};
  try { body = await readJsonBody(req); } catch { body = {}; }
  const type = body.type || url.searchParams.get("type") || url.searchParams.get("topic");
  const dataId = (body.data && body.data.id) || url.searchParams.get("data.id") || url.searchParams.get("id");
  if (type !== "payment" || !dataId) return sendJson(res, 200, { received: true, ignored: true });

  const valid = signatureValid(req, dataId);
  if (valid !== true) return sendJson(res, 401, { error: "invalid_signature" });

  let payment;
  try {
    const r = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`, {
      headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` },
    });
    if (!r.ok) return sendJson(res, 502, { error: "payment_lookup_failed" });
    payment = await r.json();
  } catch { return sendJson(res, 502, { error: "payment_provider_unreachable" }); }

  const parsed = parseExternalReference(payment.external_reference);
  const amountOk = parsed && Math.abs(Number(payment.transaction_amount) - parsed.plan.price) < 0.005;
  const approved = payment.status === "approved" && payment.currency_id === "BRL" && amountOk;

  let activation = "none";
  if (approved) activation = await recordActivation(payment, parsed);
  console.log(JSON.stringify({
    event: "mp_webhook", payment_id: String(payment.id), status: payment.status,
    plan: parsed ? parsed.plan.code : null, approved, activation,
  }));
  return sendJson(res, 200, {
    received: true, approved, activation,
    plan: parsed ? parsed.plan.code : null,
    payment_id: String(payment.id),
  });
};
