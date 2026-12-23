# PrimeTrack 360 — Control Tower
<img width="1344" height="756" alt="image_e2f54c09" src="https://github.com/user-attachments/assets/90244b44-c48f-41de-b04f-4f0d1943f8f1" />


> **Torre de controle logística profissional** da **Soluções Digitais Dev1** — operação, frota, custos e alertas em um só lugar.

**🔗 Site ao vivo (principal):** https://prime-track-360.vercel.app
**🪞 Espelho (GitHub Pages):** https://jefersoninvest01-oss.github.io/PRIME-TRACK-360/

![Status](https://img.shields.io/badge/status-torre%20profissional-0ea5e9)
![Stack](https://img.shields.io/badge/stack-HTML%20%2B%20CSS%20%2B%20JavaScript-blue)
![Mapa](https://img.shields.io/badge/mapa-MapLibre%20GL%20%2B%20Leaflet-green)

---

## O que é

O **PrimeTrack 360** é uma torre de controle para transportadoras e operações logísticas, criada para atacar as dores do dia a dia: frota sem visibilidade, retorno vazio, custo de diesel sem controle, risco de sinistro, piso de frete, manutenção vencida e jornada do motorista.

Nesta versão é uma **torre de controle profissional**: o mapa é real (tiles ao vivo), os cálculos rodam no navegador e os dados ficam salvos localmente. A frota do mapa é **simulada**, mas o **Módulo 13 usa o GPS real do aparelho do motorista** (com permissão) e gera alertas reais de velocidade, cerca e desvio neste navegador — ainda sem envio à central (ver [Limites honestos](#limites-honestos)).

## Módulos

| # | Módulo | O que faz |
|---|--------|-----------|
| 1 | **Torre de Controle 3D** | Mapa MapLibre GL com camadas satélite com ruas/nomes, escuro tático legível, relevo e ruas (OpenStreetMap), pontos reais do OpenStreetMap sempre no mapa, com legenda compacta (pontos de apoio, oficinas, PRF/polícia, pedágios e **hospitais/clínicas ✚ buscados ao longo de toda a rota do veículo selecionado, com o mais próximo indicado na legenda**, via Overpass), marcadores de veículos, rota calculada via OSRM e fallback Leaflet |
| 2 | **Radar de carga de retorno** | Oportunidades de frete de retorno para reduzir quilômetro vazio |
| 3 | **Estoque WMS** | Controle de estoque/armazém integrado à operação |
| 4 | **Simulador fiscal CBS/IBS** | Estimativa de impacto da Reforma Tributária no frete |
| 5 | **Roteirizador + diesel S10** | Custo de rota e combustível para precificar a viagem |
| 6 | **Anti-sinistro** | Gestão de risco, cerca eletrônica e bloqueio (simulados nesta versão) |
| 7 | **Piso ANTT** | Conferência do piso mínimo de frete |
| 8 | **Manutenção** | Controle preventivo da frota |
| 9 | **Jornada Lei 13.103** | Controle de jornada e descanso do motorista |
| 10 | **Copiloto WhatsApp** | Mensagens prontas para motorista/cliente com número sanitizado |
| 11 | **Fechamento & DRE da Viagem** | Custo real por viagem (diesel, km vazio, pedágio, motorista, manutenção, pneus, seguro, imposto, estadia), margem, frete mínimo de equilíbrio, veredito aprovar/revisar/recusar, histórico salvo e exportação CSV |
| 13 | **GPS Real do Motorista & Alertas** | Posição/velocidade reais deste aparelho via Geolocation (só com permissão, link direto `?driver=1`), cerca eletrônica definida no local, desvio da rota origem→destino, alertas na tela + vibração + notificação opcional, limites configuráveis e histórico salvo. Ainda **não envia à central automaticamente** (Appwrite configurado; envio depende de login provado e permissões); tela precisa ficar aberta |
| 14 | **Planos & Ativação** | Essencial **R$ 297/mês**, Profissional **R$ 597/mês** (mais escolhido) e Enterprise **R$ 1.197/mês**, com recursos detalhados por plano, comparativo, confiança e limites honestos. Botão do plano (conta logada) abre o **checkout Mercado Pago** (`/api/checkout`, preço fixo no servidor, pagamento único de **30 dias**); webhook `/api/mercadopago-webhook` valida assinatura + pagamento aprovado/BRL/valor exato, grava a ativação no Appwrite, **libera os módulos do plano** e envia **confirmação por e-mail via Resend** (plano, ativação e vencimento) |
| 12 | **Checklist Pré-Saída & Appwrite** | CT-e, MDF-e, CIOT, RNTRC, seguros, CNH, veículo, carga, rota e jornada; liberação só com 100%. Appwrite **configurado** no site: endpoint NYC, projeto PrimeTrack 360, banco `primetrack_db`, coleções `audit_log`, `checklist_pre_saida` e `gps_readings`, plataforma Web cadastrada. Tela de testar conexão, criar conta, entrar e sair — login ainda precisa ser provado com usuário real |

**Tela de entrada com login:** ao abrir, o site pede **e-mail e senha** (abas **Entrar** / **Criar conta**, login real via Appwrite, sessão recuperada automaticamente e botão **Sair / trocar de conta** na lateral) ou **Entrar como demonstração (sem conta)** — na demo a frota é simulada e os dados ficam só neste navegador. Senha nunca é salva na página.

Além disso: **assistente IA local** (botão flutuante “IA Ajuda”, respostas programadas sobre todos os módulos, sem IA externa e sem enviar dados) com **tour guiado de 6 passos na primeira entrada** (reabrível pelo assistente), backup com **exportação/importação JSON** e interface responsiva (desktop e mobile).

## Telas

### Entrada
![PrimeTrack 360 — tela de login](docs/login.svg)

### Fechamento & DRE da Viagem
![PrimeTrack 360 — DRE da viagem](docs/dre.svg)

### GPS Real do Motorista & Alertas
![PrimeTrack 360 — GPS real e alertas](docs/gps-real.svg)

### Planos & Ativação
![PrimeTrack 360 — planos](docs/planos.svg)

## Como usar

- **Online (principal, Vercel):** abra https://prime-track-360.vercel.app
- **Online (espelho, GitHub Pages):** abra https://jefersoninvest01-oss.github.io/PRIME-TRACK-360/
- **Local:** baixe o `index.html` e abra no navegador — é um arquivo único, sem instalação e sem build.

Os dados cadastrados ficam no `localStorage` do navegador. Use exportar/importar JSON para backup e troca de máquina.

## Tecnologia

- HTML, CSS e JavaScript puros (arquivo único `index.html`)
- [MapLibre GL](https://maplibre.org/) — mapa 3D com tiles Esri / OpenStreetMap e pontos de interesse reais via Overpass (OpenStreetMap)
- [Leaflet](https://leafletjs.com/) — fallback do mapa se o CDN principal falhar
- [OSRM](https://project-osrm.org/) — cálculo de rotas rodoviárias
- `localStorage` — persistência local nesta versão demonstrativa
- Vercel — hospedagem principal (https://prime-track-360.vercel.app), com headers de segurança em `vercel.json`
- GitHub Pages — hospedagem espelho da demonstração

## Segurança

- Escape de HTML em todos os dados digitados/importados (proteção anti-XSS)
- Importação de backup JSON limitada a 2 MB
- Configuração do Appwrite oculta do visitante (só aparece com `?admin=1`)
- Número de WhatsApp sanitizado antes de montar o link
- Headers de segurança em `vercel.json` na Vercel: CSP restritiva, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy (geolocalização só do próprio site), COOP/CORP — detalhes em `SECURITY.md`
- Dependabot (`.github/dependabot.yml`) monitorando o repositório
- Nenhum segredo, chave ou senha no código

## Limites honestos

Transparência faz parte do produto. Nesta versão:

- ⚠️ **Frota/telemetria do mapa e bloqueio são simulados.** O Módulo 13 é real neste aparelho: GPS do celular do motorista (com permissão) + alertas de velocidade/cerca/desvio calculados e registrados **neste navegador**. A posição **não é enviada à central automaticamente** ainda (Appwrite configurado; falta provar login e definir atributos/permissões da coleção `gps_readings`), e o navegador pode pausar o GPS com a tela apagada — não substitui rastreador homologado.
- ⚠️ **Pontos de interesse são dados abertos da comunidade OpenStreetMap** (apoio, oficinas, polícia/PRF, hospitais, pedágios): reais, mas podem estar incompletos ou desatualizados — não são lista oficial da PRF, de concessionárias nem de hospitais. A busca depende da API pública Overpass, que pode estar ocupada em alguns momentos.
- ⚠️ **Login na entrada; sincronização ainda em validação; sem multiusuário.** A tela inicial tem Entrar/Criar conta via Appwrite (e modo demonstração sem conta), e o Módulo 12 mantém a configuração completa (endpoint NYC, projeto, banco e coleções). A gravação/sincronização dos dados da operação no banco ainda depende de atributos e permissões das coleções. Hoje ainda não é um SaaS multi-cliente.
- ⚠️ **Cálculos são estimativas de planejamento** (fiscal CBS/IBS, piso ANTT, diesel, jornada). Validar com contador e com a tabela oficial vigente antes de uso real.
- ⚠️ Dados só neste navegador (`localStorage`); limpar o navegador apaga os cadastros sem backup exportado.

## Roadmap

1. **Sincronização Appwrite** — tela de login já na entrada (Entrar/Criar conta/demonstração); falta definir atributos/permissões das coleções e multiusuário (empresa, operador, motorista), com dados persistindo fora do navegador.
2. **GPS ao vivo na central** — Módulo 13 já lê o GPS real do motorista; falta enviar a posição ao Appwrite para a torre mostrar a frota de verdade, com histórico de trajeto.
3. **Alertas na central** — velocidade/cerca/desvio já alertam no aparelho do motorista; falta a central receber e notificar o operador.
4. **Validação com transportadora piloto** — cálculos conferidos com contador e operação real antes de qualquer venda como sistema de produção.
5. **Checkout + ativação automática** — `/api/checkout` (preços fixos 297/597/1.197), webhook validado, ativação de 30 dias gravada no Appwrite (`audit_log`, idempotente), trava por plano na tela (conta logada sem plano ativo vê só Planos; Essencial sem GPS/checklist/fiscal; Profissional/Enterprise com todos os módulos; demonstração aberta como vitrine) conferida no servidor em `/api/plan-status` com JWT do Appwrite, e e-mail de confirmação via Resend. Para o e-mail sair de verdade faltam `RESEND_API_KEY` + `ALERT_EMAIL_FROM` (remetente de domínio verificado no Resend) nas variáveis da Vercel — sem isso o webhook devolve `email:"not_configured"` e **não finge envio**, mas a liberação continua registrada. Virada completa só provada no primeiro pagamento real aprovado.

## Estrutura do repositório

```
PRIME-TRACK-360/
├── index.html    # aplicação completa (arquivo único)
├── api/          # funções serverless Vercel: checkout, webhook Mercado Pago, e-mail Resend, status do plano
├── vercel.json   # headers de segurança (hospedagem Vercel)
└── README.md     # este arquivo
```

## Autor

**Soluções Digitais Dev1** — Salvador, BA
📧 solucoesdigitaisdev1@gmail.com · 📷 [@solucoesdigitaisdev1](https://instagram.com/solucoesdigitaisdev1)

---

*PrimeTrack 360 é uma torre de controle logística profissional. Não substitui rastreador veicular homologado, sistema fiscal ou orientação contábil/jurídica.*
