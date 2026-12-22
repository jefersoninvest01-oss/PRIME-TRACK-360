// POST /api/plan-status  (Authorization: Bearer <JWT do Appwrite>)
// Confirma no servidor quem está logado (JWT validado no Appwrite) e lê as
// ativações de plano desse e-mail em audit_log. Devolve o plano vigente
// (30 dias a partir da ativação), vencimento e módulos liberados.
// Sem APPWRITE_API_KEY responde 503 — a tela mantém só Planos liberado e
// avisa, sem fingir plano ativo.
const { PLANS, PLAN_MODULES, sendJson, readJsonBody } = require("./_plans");

function appwriteCfg() {
  return {
    key: process.env.APPWRITE_API_KEY,
    endpoint: (process.env.APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1").replace(/\/+$/, ""),
    project: process.env.APPWRITE_PROJECT_ID || "6b2556850003dd736c2b",
    database: process.env.APPWRITE_DATABASE_ID || "6b25583c001323f34209",
  };
}

async function userFromJwt(jwt) {
  const cfg = appwriteCfg();
  const r = await fetch(`${cfg.endpoint}/account`, {
    headers: { "X-Appwrite-Project": cfg.project, "X-Appwrite-JWT": jwt },
  });
  if (!r.ok) return null;
  const user = await r.json().catch(() => null);
  return user && user.email ? user : null;
}

async function activationsFor(email) {
  const cfg = appwriteCfg();
  const queries = [
    `equal("tenant_id",["${email.replace(/"/g, "")}"])`,
    `equal("entity",["plan_activation"])`,
    `orderDesc("$createdAt")`,
    `limit(25)`,
  ];
  const qs = queries.map((q) => `queries[]=${encodeURIComponent(q)}`).join("&");
  const r = await fetch(`${cfg.endpoint}/databases/${cfg.database}/collections/audit_log/documents?${qs}`, {
    headers: { "X-Appwrite-Project": cfg.project, "X-Appwrite-Key": cfg.key },
  });
  if (!r.ok) throw new Error("activations_lookup_failed");
  const data = await r.json().catch(() => ({}));
  return Array.isArray(data.documents) ? data.documents : [];
}

module.exports = async (req, res) => {
  if (req.method === "GET") {
    return sendJson(res, 200, {
      ok: true, service: "primetrack-plan-status",
      configured: Boolean(process.env.APPWRITE_API_KEY),
      plans: Object.values(PLANS).map((p) => ({ code: p.code, name: p.name, price: p.price, days: p.days, modules: p.modules })),
    });
  }
  if (req.method !== "POST") return sendJson(res, 405, { error: "method_not_allowed" });
  if (!process.env.APPWRITE_API_KEY) {
    return sendJson(res, 503, { error: "plan_status_not_configured", active: false, modules: [14] });
  }

  let body = {};
  try { body = await readJsonBody(req); } catch { body = {}; }
  const auth = String(req.headers.authorization || "");
  const jwt = auth.startsWith("Bearer ") ? auth.slice(7).trim() : (typeof body.jwt === "string" ? body.jwt.trim() : "");
  if (!jwt) return sendJson(res, 401, { error: "login_required", active: false, modules: [14] });

  let user;
  try { user = await userFromJwt(jwt); } catch { user = null; }
  if (!user) return sendJson(res, 401, { error: "invalid_session", active: false, modules: [14] });

  const email = String(user.email).trim().toLowerCase();
  let docs;
  try { docs = await activationsFor(email); }
  catch { return sendJson(res, 502, { error: "activations_lookup_failed", active: false, modules: [14] }); }

  const now = Date.now();
  let best = null;
  for (const doc of docs) {
    let p = {};
    try { p = JSON.parse(doc.payload || "{}"); } catch { continue; }
    const plan = PLANS[p.plan];
    if (!plan || p.type !== "plan_activation") continue;
    const expires = Date.parse(p.expires_at || "");
    if (!Number.isFinite(expires) || expires <= now) continue;
    if (!best || expires > best.expires) best = { plan, expires, activatedAt: p.activated_at || null };
  }

  if (!best) {
    return sendJson(res, 200, { ok: true, active: false, plan: null, modules: [14], email });
  }
  return sendJson(res, 200, {
    ok: true, active: true,
    plan: best.plan.code, plan_name: best.plan.name,
    days: best.plan.days,
    activated_at: best.activatedAt,
    expires_at: new Date(best.expires).toISOString(),
    days_remaining: Math.max(0, Math.ceil((best.expires - now) / 864e5)),
    modules: PLAN_MODULES[best.plan.code],
    email,
  });
};
