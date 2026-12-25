// PrimeTrack 360 — planos com preço FIXO no servidor.
// O navegador só informa o código do plano; nunca o valor.
// Segredos ficam apenas nas variáveis de ambiente da Vercel:
//   MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET (e, opcional, APPWRITE_API_KEY).

// Módulos liberados por plano (mesma regra da tela de planos).
// 14 (Planos) é sempre acessível; demonstração sem conta mostra tudo como vitrine.
const PLAN_MODULES = {
  essencial: [1, 2, 3, 5, 7, 11, 14],
  profissional: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  enterprise: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
};
const PLAN_DAYS = 30;

const PLANS = {
  essencial: { code: "essencial", name: "Essencial", price: 297, days: PLAN_DAYS, modules: PLAN_MODULES.essencial },
  profissional: { code: "profissional", name: "Profissional", price: 597, days: PLAN_DAYS, modules: PLAN_MODULES.profissional },
  enterprise: { code: "enterprise", name: "Enterprise", price: 1197, days: PLAN_DAYS, modules: PLAN_MODULES.enterprise },
};

const SITE_URL = (process.env.APP_URL || process.env.SITE_URL || "https://prime-track-360.vercel.app").replace(/\/+$/, "");

function getPlan(code) {
  if (typeof code !== "string") return null;
  return PLANS[code.trim().toLowerCase()] || null;
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) throw new Error("body_too_large");
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

// external_reference: primetrack:<plano>:<identidade>:<aleatório>
function makeExternalReference(plan, identity) {
  const who = String(identity || "anon").replace(/[^a-zA-Z0-9@._-]/g, "").slice(0, 80) || "anon";
  const rand = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return `primetrack:${plan.code}:${who}:${rand}`;
}

function parseExternalReference(ref) {
  if (typeof ref !== "string") return null;
  const parts = ref.split(":");
  if (parts.length < 4 || parts[0] !== "primetrack") return null;
  const plan = getPlan(parts[1]);
  if (!plan) return null;
  return { plan, identity: parts.slice(2, -1).join(":") || "anon" };
}

module.exports = { PLANS, PLAN_MODULES, PLAN_DAYS, SITE_URL, getPlan, sendJson, readJsonBody, makeExternalReference, parseExternalReference };
