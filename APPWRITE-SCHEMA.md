# PrimeTrack 360 — Appwrite: esquema e passos de console

Projeto `6b2556850003dd736c2b` · endpoint `https://nyc.cloud.appwrite.io/v1` · banco `primetrack_db` (`6b25583c001323f34209`).
Nenhuma chave aqui. IDs são identificadores públicos, não segredos.

## Coleções existentes (22/12/2026)
`gps_readings`, `checklist_pre_saida`, `audit_log`, `alerts_sla`, `geofences`.
Plataforma Web `prime-track-360.vercel.app` já registrada; login real provado em 23/12/2026.

## Coleções novas a criar no console (item 2) — IDs exatamente estes
Criar em Databases → primetrack_db → Create collection, com **Document security (RLS) ligado** e permissão de coleção: **Create para Users (autenticados)**. Sem Read/Update/Delete de coleção — leitura/escrita vêm das permissões de cada documento (dono + Team da empresa).

### `fleet`, `trips`, `checklists` (mesmo esquema nas três)
| Atributo | Tipo | Tamanho | Obrigatório |
|---|---|---|---|
| company_id | string | 64 | sim |
| tenant_id | string | 64 | sim |
| user_id | string | 64 | sim |
| entity_id | string | 64 | sim |
| role | string | 32 | sim |
| payload | string | 100000 | sim |
| updated_at | datetime | — | sim |
| queued_at | datetime | — | sim |

Índices (key): `company_id`, `user_id`, `updated_at`.
- `fleet.payload`: veículo (placa, motorista, origem/destino, status, odômetro…).
- `trips.payload`: `kind` = sharedTrip (viagem atual), closure (fechamento DRE) ou returnLoad (carga de retorno).
- `checklists.payload`: estado do checklist pré-saída.

### Conferir nas existentes
- `gps_readings`: tenant_id, user_id, vehicle_id (string 64), latitude/longitude/accuracy/speed (double), recorded_at (datetime), payload (string 4000). Índices: tenant_id, user_id, recorded_at. Create para autenticados + RLS.
- `audit_log`: tenant_id, user_id, role, entity, payload, queued_at (consentimento LGPD grava entity=`gps_consent`; ativação de plano grava entity=`plan_activation`).

## Multiusuário / Teams (item 3)
1. Auth → Teams: criar um Team por transportadora; o **ID do Team é o company_id**.
2. Convidar operadores e motoristas para o Team.
3. Em cada usuário (Auth → user → Preferences), gravar: `company_id` = ID do Team, `role` = `operator` ou `driver`.
4. Conta nova sem Team: o app grava company_id = próprio user ID e role=operator (empresa de uma pessoa).
5. Documentos nascem com permissão do dono + leitura/atualização do Team; motorista, no app, só lê viagens/GPS dele e não sobrescreve frota/viagens da empresa.

## Login (item 4)
- Settings → Platforms → Web: `prime-track-360.vercel.app` (já feito), `jefersoninvest01-oss.github.io` e, para preview, o domínio `*.vercel.app` do preview usado no teste.
- Auth: e-mail/senha ligado. Verificação de e-mail: opcional; se ligar, testar o link antes de vender.

## Mercado Pago (item 7) — variáveis na Vercel
`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `APPWRITE_API_KEY`, `APP_URL=https://prime-track-360.vercel.app` (auto_return/back_urls), opcional `MP_NOTIFICATION_URL`.
Webhook no painel Mercado Pago apontando para `/api/mercadopago-webhook`. Teste: pagamento de teste → webhook valida HMAC → ativação em audit_log → plano libera → repetir o aviso não duplica.

## Resend (item 8) — quando comprar o domínio
1. Resend → Domains → Add domain; criar no DNS os registros **DKIM** e **SPF** (e DMARC) que o Resend mostrar; aguardar Verified.
2. Vercel: `RESEND_API_KEY` e `ALERT_EMAIL_FROM=PrimeTrack 360 <ativacao@seudominio>`.
3. Até lá, remetente de teste só entrega para o dono da conta; o webhook responde `email:"not_configured"`/falha sem fingir envio. Idempotency-Key já vai no código.

## Relatos dos motoristas (25/12/2026)
Sem coleção nova: relato grava em `audit_log` com `entity="route_report"`
(payload JSON: tipo perigo/roubo/acidente/buraco/fiscalizacao/outro,
descrição, lat/lon do GPS com consentimento no ato, placa, status
pendente/confirmado). Moderação do operador atualiza/apaga o documento.
Relato é de usuário, não oficial — rotulado na tela. Leitura da lista da
empresa em produção: listar audit_log por tenant_id+entity (índice
recomendado se a coleção crescer).

## Rede real de cargas — coleção `loads` (preparada 25/12/2026, NÃO criada)
Jeffer segurou a publicação: criar no console só com aprovação dele.
Databases → primetrack_db → Create collection, ID exatamente `loads`,
**Document security (RLS) ligado**. Permissões de coleção: **Create +
Read para Users (autenticados)** — leitura de cargas abertas é da rede;
sem Update/Delete de coleção. Cada documento nasce com permissões:
Read para Users, Update/Delete só do dono (`Role.user`) — dono fecha a
própria carga, terceiro não altera carga alheia.

| Atributo | Tipo | Tamanho | Obrigatório |
|---|---|---|---|
| company_id | string | 64 | sim |
| user_id | string | 64 | sim |
| payload | string | 100000 | sim |
| status | string | 32 | sim |
| updated_at | datetime | — | sim |

Índices (key): `status`, `company_id`, `updated_at`.
- `payload`: carga completa (empresa, origem/destino + coordenadas quando
  cidade conhecida, tipo/peso, veículo/eixos, frete, data/validade,
  WhatsApp do anunciante, observação, dono). WhatsApp é dado comercial
  publicado pelo próprio anunciante para contato — avisar no formulário.
- Status: `aberta` / `fechada`; vencida some da lista pelo app (data).
- Interesse e relato de golpe de terceiro gravam em `audit_log`
  (`entity=load_interest` / `load_report`), documento do próprio autor.
- Aceitar/recusar (25/12): `entity=load_accept` / `load_refuse` no
  `audit_log`, com leitura concedida ao anunciante (`ownerUserId` no
  payload da carga, carimbado pelo adaptador) para ele ver os aceites;
  sem internet, evento fica em fila local e sincroniza ao atualizar.
  Disponibilidade: `createdAt` + `lastConfirmedAt` no payload; dono
  confirma com 1 toque (update do próprio documento); sem confirmação
  há +24h a carga sai do topo e ganha selo "verifique antes".
- Anti-fraude no app: aviso não pagar adiantado, conferir CNPJ/documentos,
  piso ANTT estimado sinalizado, relato visível. Moderação: dono fecha a
  carga; relatos repetidos devem ser revisados pelo suporte antes de
  qualquer bloqueio manual no console.
- Carga de terceiros (Fretebras etc.): sem API gratuita/parceria — não
  raspar nem inventar. Futuro: parceria/API oficial com custo no plano.
