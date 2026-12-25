// POST /api/pt-identity  (Authorization: Bearer <JWT do Appwrite>)
// Confirma NO SERVIDOR quem esta logado e qual o papel dele:
// JWT validado no Appwrite + memberships lidas com a API key.
// Papel/empresa nunca vem do navegador nem de prefs (editaveis pelo
// usuario): vem da membership do Team (operator = empresa,
// driver = motorista). Sem APPWRITE_API_KEY responde 503 — o cliente
// cai para a leitura direta de Teams, tambem no servidor do Appwrite.
const { sendJson, readJsonBody } = require("./_plans");

function cfg() {
  return {
    key: process.env.APPWRITE_API_KEY,
    endpoint: (process.env.APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1").replace(/\/+$/, ""),
    project: process.env.APPWRITE_PROJECT_ID || "6b2556850003dd736c2b",
    database: process.env.APPWRITE_DATABASE_ID || "6b25583c001323f34209",
  };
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

async function assignedVehicle(companyId, userId, email) {
  const c = cfg();
  const queries = [
    `equal("company_id",["${String(companyId).replace(/"/g, "")}"])`,
    `limit(100)`,
  ];
  const qs = queries.map((q) => `queries[]=${encodeURIComponent(q)}`).join("&");
  const r = await fetch(
    `${c.endpoint}/databases/${c.database}/collections/fleet/documents?${qs}`,
    { headers: { "X-Appwrite-Project": c.project, "X-Appwrite-Key": c.key } });
  if (!r.ok) return null;
  const data = await r.json().catch(() => ({}));
  for (const doc of data.documents || []) {
    let p = {};
    try { p = JSON.parse(doc.payload || "{}"); } catch { continue; }
    if (p.driver_user_id === userId
        || (email && String(p.driver_email || "").toLowerCase() === email)) {
      return { id: p.id || doc.entity_id || null, plate: p.plate || null };
    }
  }
  return null;
}

function pickIdentity(user, memberships) {
  if (!memberships.length) {
    return { company_id: user.$id, role: "operator", team: false, roles: ["owner"] };
  }
  const wanted = String(user.prefs?.company_id || user.prefs?.tenant_id || "");
  const picked = memberships.find((m) => m.teamId === wanted)
    || memberships.find((m) => m.roles.some((r) => ["operator", "admin", "owner"].includes(r)))
    || memberships[0];
  const role = picked.roles.some((r) => ["operator", "admin", "owner"].includes(r))
    ? "operator" : "driver";
  return { company_id: picked.teamId, role, team: true, roles: picked.roles };
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return sendJson(res, 405, { error: "method_not_allowed" });
  if (!process.env.APPWRITE_API_KEY) {
    return sendJson(res, 503, { error: "identity_not_configured" });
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

  let memberships;
  try { memberships = await membershipsOf(user.$id); }
  catch { return sendJson(res, 502, { error: "memberships_lookup_failed" }); }

  const idn = pickIdentity(user, memberships);
  let vehicle = null;
  if (idn.role === "driver") {
    try {
      vehicle = await assignedVehicle(
        idn.company_id, user.$id, String(user.email || "").toLowerCase());
    } catch { vehicle = null; }
  }
  return sendJson(res, 200, {
    ok: true, user_id: user.$id, email: user.email || null,
    company_id: idn.company_id, role: idn.role, team: idn.team,
    roles: idn.roles, vehicle,
  });
};
module.exports.pickIdentity = pickIdentity;
