// POST /api/pt-driver-code  (Authorization: Bearer <JWT do Appwrite>)
// Alternativa SEM CUSTO ao convite por e-mail/telefone do Appwrite:
//  - action "create" (operador da empresa): gera codigo assinado
//    (HMAC com a API key, so no servidor) ligado ao Team da empresa,
//    valido por 7 dias. Empresa manda codigo/link ao motorista.
//  - action "redeem" (motorista logado com e-mail/senha): valida o
//    codigo no servidor e cria a membership papel "driver" pelo
//    userId (Server SDK/API key adiciona direto, sem e-mail nem SMS).
// Sem APPWRITE_API_KEY responde 503 honesto. Codigo nao e de uso unico
// (sem colecao nova); vale ate expirar e so vincula como motorista
// daquela empresa — empresa gera outro se vazar.
const crypto = require("crypto");
const { sendJson, readJsonBody } = require("./_plans");

const TTL_MS = 7 * 24 * 60 * 60 * 1000;

function cfg() {
  return {
    key: process.env.APPWRITE_API_KEY,
    endpoint: (process.env.APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1").replace(/\/+$/, ""),
    project: process.env.APPWRITE_PROJECT_ID || "6b2556850003dd736c2b",
  };
}

function b64u(buf) {
  return Buffer.from(buf).toString("base64url");
}

function sign(payload) {
  const body = b64u(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", cfg().key).update(body).digest();
  return body + "." + b64u(sig.subarray(0, 18));
}

function verify(code) {
  const parts = String(code || "").trim().split(".");
  if (parts.length !== 2) return null;
  const expected = b64u(
    crypto.createHmac("sha256", cfg().key).update(parts[0]).digest().subarray(0, 18));
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let payload;
  try { payload = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")); }
  catch { return null; }
  if (!payload || payload.k !== "driver" || !payload.t) return null;
  if (!payload.exp || Date.now() > payload.exp) return null;
  return payload;
}

async function userFromJwt(jwt) {
  const c = cfg();
  const r = await fetch(`${c.endpoint}/account`, {
    headers: { "X-Appwrite-Project": c.project, "X-Appwrite-JWT": jwt },
  });
  if (!r.ok) return null;
  const user = await r.json().catch(() => null);
  return user && user.$id ? user : null;
}

async function membershipsOf(userId) {
  const c = cfg();
  const r = await fetch(`${c.endpoint}/users/${encodeURIComponent(userId)}/memberships`, {
    headers: { "X-Appwrite-Project": c.project, "X-Appwrite-Key": c.key },
  });
  if (!r.ok) throw new Error("memberships_lookup_failed");
  const data = await r.json().catch(() => ({}));
  return (Array.isArray(data.memberships) ? data.memberships : [])
    .filter((m) => m && m.teamId && m.confirm !== false)
    .map((m) => ({ teamId: m.teamId, teamName: m.teamName || null,
      roles: (m.roles || []).map((x) => String(x).toLowerCase()) }));
}

async function addDriverMembership(teamId, userId, name) {
  const c = cfg();
  // So userId + roles: sem email, sem phone -> sem convite, sem SMS.
  const r = await fetch(`${c.endpoint}/teams/${encodeURIComponent(teamId)}/memberships`, {
    method: "POST",
    headers: {
      "X-Appwrite-Project": c.project,
      "X-Appwrite-Key": c.key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ userId, roles: ["driver"], name: name || undefined }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(data.message || "membership_create_failed");
    err.status = r.status;
    err.type = data.type || null;
    throw err;
  }
  return data;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return sendJson(res, 405, { error: "method_not_allowed" });
  if (!process.env.APPWRITE_API_KEY) {
    return sendJson(res, 503, { error: "driver_code_not_configured" });
  }
  let body = {};
  try { body = await readJsonBody(req); } catch { body = {}; }
  const auth = String(req.headers.authorization || "");
  const jwt = auth.startsWith("Bearer ") ? auth.slice(7).trim()
    : (typeof body.jwt === "string" ? body.jwt.trim() : "");
  if (!jwt) return sendJson(res, 401, { error: "login_required" });

  let user;
  try { user = await userFromJwt(jwt); } catch { user = null; }
  if (!user) return sendJson(res, 401, { error: "invalid_session" });

  const action = String(body.action || "");

  if (action === "create") {
    let memberships;
    try { memberships = await membershipsOf(user.$id); }
    catch { return sendJson(res, 502, { error: "memberships_lookup_failed" }); }
    const op = memberships.find((m) =>
      m.roles.some((r) => ["operator", "admin", "owner"].includes(r)));
    if (!op) return sendJson(res, 403, { error: "operator_only" });
    const exp = Date.now() + TTL_MS;
    const code = sign({ k: "driver", t: op.teamId, exp,
      n: crypto.randomBytes(6).toString("hex") });
    return sendJson(res, 200, {
      ok: true, code, company_id: op.teamId, expires_at: new Date(exp).toISOString(),
    });
  }

  if (action === "redeem") {
    const payload = verify(body.code);
    if (!payload) return sendJson(res, 400, { error: "invalid_or_expired_code" });
    let memberships;
    try { memberships = await membershipsOf(user.$id); }
    catch { return sendJson(res, 502, { error: "memberships_lookup_failed" }); }
    const already = memberships.find((m) => m.teamId === payload.t);
    if (already) {
      return sendJson(res, 200, { ok: true, already: true,
        company_id: payload.t, roles: already.roles });
    }
    try {
      const membership = await addDriverMembership(payload.t, user.$id, user.name);
      return sendJson(res, 200, { ok: true, company_id: payload.t,
        role: "driver", membership_id: membership.$id || null });
    } catch (err) {
      return sendJson(res, 502, { error: "membership_create_failed",
        detail: String(err.message || err).slice(0, 160) });
    }
  }

  return sendJson(res, 400, { error: "unknown_action" });
};
module.exports.sign = sign;
module.exports.verify = verify;
