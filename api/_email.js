// PrimeTrack 360 — e-mail de confirmação de ativação via Resend.
// Segredos só nas variáveis da Vercel: RESEND_API_KEY e ALERT_EMAIL_FROM
// (remetente verificado no Resend, ex.: "PrimeTrack 360 <ativacao@seudominio>").
// Sem as duas variáveis, NÃO finge envio: devolve email:"not_configured" e a
// ativação continua registrada no Appwrite (liberação não depende do e-mail).
const { SITE_URL } = require("./_plans");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEmail(v) {
  return typeof v === "string" && EMAIL_RE.test(v.trim());
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function fmtDate(iso) {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Bahia", day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch { return iso; }
}

function fmtBRL(v) {
  return Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Destinatário: identidade do checkout (e-mail da conta) ou e-mail do pagador
// informado pelo Mercado Pago. Nunca inventa destinatário.
function resolveRecipient(payment, parsed) {
  const candidates = [
    parsed && parsed.identity,
    payment && payment.payer && payment.payer.email,
    payment && payment.metadata && payment.metadata.payer_email,
  ];
  for (const c of candidates) if (isEmail(c)) return c.trim().toLowerCase();
  return null;
}

function buildConfirmation({ plan, payment, activatedAt, expiresAt }) {
  const subject = `PrimeTrack 360 — plano ${plan.name} ativado por 30 dias ✅`;
  const lines = [
    `Olá! Seu pagamento foi aprovado e o plano ${plan.name} do PrimeTrack 360 já está ativado.`,
    "",
    `Plano: ${plan.name} — ${fmtBRL(plan.price)} (pagamento único, sem recorrência automática)`,
    `Duração: 30 dias`,
    `Ativado em: ${fmtDate(activatedAt)} (horário de Salvador/BA)`,
    `Válido até: ${fmtDate(expiresAt)} (horário de Salvador/BA)`,
    `Pagamento Mercado Pago: ${payment.id}`,
    "",
    `Para usar, entre em ${SITE_URL} com o MESMO e-mail desta compra. Os módulos do seu plano são liberados automaticamente após o login.`,
    "",
    "Quando os 30 dias terminarem, o acesso aos módulos do plano é pausado até uma nova ativação — nenhum valor é cobrado automaticamente.",
    "",
    "Suporte: solucoesdigitaisdev1@gmail.com",
    "Soluções Digitais Dev1 — Salvador, BA",
  ];
  const text = lines.join("\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#111827">
  <h2 style="margin:0 0 12px">✅ PrimeTrack 360 — plano ${esc(plan.name)} ativado</h2>
  <p>Olá! Seu pagamento foi aprovado e o plano <b>${esc(plan.name)}</b> já está ativado por <b>30 dias</b>.</p>
  <table style="border-collapse:collapse;margin:16px 0">
    <tr><td style="padding:6px 14px 6px 0;color:#6b7280">Plano</td><td><b>${esc(plan.name)} — ${esc(fmtBRL(plan.price))}</b> (pagamento único, sem recorrência automática)</td></tr>
    <tr><td style="padding:6px 14px 6px 0;color:#6b7280">Ativado em</td><td>${esc(fmtDate(activatedAt))} (Salvador/BA)</td></tr>
    <tr><td style="padding:6px 14px 6px 0;color:#6b7280">Válido até</td><td><b>${esc(fmtDate(expiresAt))}</b> (Salvador/BA)</td></tr>
    <tr><td style="padding:6px 14px 6px 0;color:#6b7280">Pagamento</td><td>Mercado Pago ${esc(payment.id)}</td></tr>
  </table>
  <p>Entre em <a href="${esc(SITE_URL)}">${esc(SITE_URL)}</a> com o <b>mesmo e-mail desta compra</b> — os módulos do seu plano são liberados automaticamente após o login.</p>
  <p style="color:#6b7280">Ao fim dos 30 dias, o acesso aos módulos do plano é pausado até uma nova ativação. Nenhum valor é cobrado automaticamente.</p>
  <p>Suporte: <a href="mailto:solucoesdigitaisdev1@gmail.com">solucoesdigitaisdev1@gmail.com</a><br>Soluções Digitais Dev1 — Salvador, BA</p>
</div>`;
  return { subject, text, html };
}

async function sendConfirmationEmail({ to, plan, payment, activatedAt, expiresAt }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ALERT_EMAIL_FROM;
  if (!apiKey || !from) return { email: "not_configured" };
  if (!isEmail(to)) return { email: "no_recipient" };
  const { subject, text, html } = buildConfirmation({ plan, payment, activatedAt, expiresAt });
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `primetrack-activation-${payment.id}` },
      body: JSON.stringify({
        from, to: [to], subject, text, html,
        reply_to: "solucoesdigitaisdev1@gmail.com",
        headers: { "X-Entity-Ref-ID": `primetrack-activation-${payment.id}` },
      }),
    });
    if (!r.ok) return { email: "failed", status: r.status };
    const data = await r.json().catch(() => ({}));
    return { email: "sent", id: data.id || null };
  } catch {
    return { email: "failed" };
  }
}

module.exports = { isEmail, resolveRecipient, buildConfirmation, sendConfirmationEmail };
