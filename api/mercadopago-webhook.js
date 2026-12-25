// POST /api/mercadopago-webhook — notificações de pagamento do Mercado Pago.
// Valida assinatura (MP_WEBHOOK_SECRET), consulta o pagamento na API e só
// reconhece como válido se: aprovado + BRL + valor exato do plano +
// external_reference do PrimeTrack. Retorno do navegador sozinho não libera.
// Com APPWRITE_API_KEY, grava a ativação de 30 dias (idempotente, ID =
// pagamento) em audit_log e envia o e-mail de confirmação via Resend
// (RESEND_API_KEY + ALERT_EMAIL_FROM). Sem Resend configurado, o e-mail fica
// "not_configured" — a ativação registrada NÃO depende do e-mail.
// Aviso repetido do Mercado Pago não libera em dobro nem reenvia e-mail já
// enviado; se o e-mail falhou/não estava configurado, um aviso repetido tenta
// de novo (status guardado no payload da ativação).
const crypto = require("crypto");
const { SITE_URL, PLAN_DAYS, sendJson, readJsonBody, parseExternalReference } = require("./_plans");
const { resolveRecipient, sendConfirmationEmail } = require("./_email");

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

function appwriteCfg() {
  return {
    key: process.env.APPWRITE_API_KEY,
    endpoint: (process.env.APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1").replace(/\/+$/, ""),
    project: process.env.APPWRITE_PROJECT_ID || "6b2556850003dd736c2b",
    database: process.env.APPWRITE_DATABASE_ID || "6b25583c001323f34209",
  };
}

function activationDocId(payment) {
  return `mp${String(payment.id).replace(/[^a-zA-Z0-9]/g, "").slice(0, 34)}`;
}

async function appwriteFetch(path, options = {}) {
  const cfg = appwriteCfg();
  return fetch(`${cfg.endpoint}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Appwrite-Project": cfg.project,
      "X-Appwrite-Key": cfg.key,
      ...(options.headers || {}),
    },
  });
}

// Registra (ou lê, se já existia) a ativação. Devolve status + datas + payload.
async function recordActivation(payment, parsed) {
  const cfg = appwriteCfg();
  if (!cfg.key) return { status: "pending" };
  const now = new Date();
  const activatedAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + PLAN_DAYS * 864e5).toISOString();
  const recipient = resolveRecipient(payment, parsed);
  const payloadObj = {
    type: "plan_activation", product: "primetrack360", plan: parsed.plan.code,
    payment_id: String(payment.id), amount: payment.transaction_amount,
    currency: payment.currency_id, status: payment.status,
    identity: parsed.identity, email: recipient, days: PLAN_DAYS,
    activated_at: activatedAt, expires_at: expiresAt,
    email_status: "pending",
  };
  const docId = activationDocId(payment);
  try {
    const r = await appwriteFetch(`/databases/${cfg.database}/collections/audit_log/documents`, {
      method: "POST",
      body: JSON.stringify({
        documentId: docId,
        data: {
          tenant_id: parsed.identity, user_id: parsed.identity,
          role: "billing", entity: "plan_activation",
          payload: JSON.stringify(payloadObj), queued_at: activatedAt,
        },
      }),
    });
    if (r.ok) return { status: "recorded", docId, payloadObj, activatedAt, expiresAt, recipient };
    if (r.status === 409) {
      // Aviso repetido: lê a ativação existente (datas/e-mail originais).
      const g = await appwriteFetch(`/databases/${cfg.database}/collections/audit_log/documents/${docId}`);
      if (g.ok) {
        const doc = await g.json().catch(() => ({}));
        let old = {};
        try { old = JSON.parse(doc.payload || "{}"); } catch { old = {}; }
        return {
          status: "already_recorded", docId, payloadObj: old,
          activatedAt: old.activated_at || activatedAt,
          expiresAt: old.expires_at || expiresAt,
          recipient: old.email || recipient,
        };
      }
      return { status: "already_recorded", docId, payloadObj, activatedAt, expiresAt, recipient };
    }
    return { status: "pending" };
  } catch { return { status: "pending" }; }
}

async function saveEmailStatus(docId, payloadObj, emailStatus) {
  try {
    const cfg = appwriteCfg();
    await appwriteFetch(`/databases/${cfg.database}/collections/audit_log/documents/${docId}`, {
      method: "PATCH",
      body: JSON.stringify({
        data: { payload: JSON.stringify({ ...payloadObj, email_status: emailStatus, email_at: new Date().toISOString() }) },
      }),
    });
  } catch { /* status do e-mail é registro; falha aqui não desfaz a ativação */ }
}

module.exports = async (req, res) => {
  if (req.method === "GET") {
    return sendJson(res, 200, {
      ok: true, service: "primetrack-mercadopago-webhook",
      configured: Boolean(process.env.MP_ACCESS_TOKEN && process.env.MP_WEBHOOK_SECRET),
      activation_configured: Boolean(process.env.APPWRITE_API_KEY),
      email_configured: Boolean(process.env.RESEND_API_KEY && process.env.ALERT_EMAIL_FROM),
      plan_days: PLAN_DAYS,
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

  let activation = "none", email = "skipped", expiresAt = null;
  if (approved) {
    const rec = await recordActivation(payment, parsed);
    activation = rec.status;
    expiresAt = rec.expiresAt || null;
    if (rec.status === "recorded" || rec.status === "already_recorded") {
      if (rec.payloadObj && rec.payloadObj.email_status === "sent") {
        email = "already_sent";
      } else {
        const sent = await sendConfirmationEmail({
          to: rec.recipient, plan: parsed.plan, payment,
          activatedAt: rec.activatedAt, expiresAt: rec.expiresAt,
        });
        email = sent.email;
        await saveEmailStatus(rec.docId, rec.payloadObj, email);
      }
    } else {
      // Ativação não registrada (sem APPWRITE_API_KEY): não promete por e-mail.
      email = "skipped_activation_pending";
    }
  }
  console.log(JSON.stringify({
    event: "mp_webhook", payment_id: String(payment.id), status: payment.status,
    plan: parsed ? parsed.plan.code : null, approved, activation, email,
  }));
  return sendJson(res, 200, {
    received: true, approved, activation, email,
    plan: parsed ? parsed.plan.code : null,
    days: approved ? PLAN_DAYS : null,
    expires_at: expiresAt,
    payment_id: String(payment.id),
  });
};

module.exports._test = { signatureValid, activationDocId };
