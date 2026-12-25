# PrimeTrack 360 — Control Tower

> **Torre de controle logística profissional** da **Soluções Digitais Dev1**, para a transportadora pequena/média que hoje vive de planilha e WhatsApp.
>
> **GPS pelo celular do motorista + DRE da viagem + piso ANTT**, com **preço público**, sem comprar rastreador e sem contrato escondido.

**Planos (preço na página):** Essencial **R$ 297**, Profissional **R$ 597**, Enterprise **R$ 1.197** — pagamento único de 30 dias via Mercado Pago, sem recorrência automática.

> **Status em 25/12/2026:** site no ar após correções da auditoria, com **30 dias grátis** do plano Profissional para conta nova, sem cartão, e feedback dentro do sistema. **GPS real provado no celular do fundador:** botão grande vermelho→verde, cerca ligada junto e torre recebendo a posição às 17:16. **Checkout simulado sem pagar:** Essencial R$ 297 para Soluções Digitais Dev1 no Mercado Pago. Pendente: virada de plano no primeiro pagamento real aprovado.

**🔗 Site principal:** https://prime-track-360.vercel.app
**🪞 Espelho (GitHub Pages):** https://jefersoninvest01-oss.github.io/PRIME-TRACK-360/

---

## Por que PrimeTrack

Grandes plataformas cobram por contrato, exigem hardware ou focam no embarcador/agro. O PrimeTrack foca na **decisão de frete da transportadora pequena**:

- **GPS pelo celular** do motorista (com consentimento LGPD) aparece na torre como pino verde **GPS REAL**, separado da frota simulada de demonstração.
- **DRE da viagem**: custo completo, margem, frete mínimo de equilíbrio e veredito aprovar/revisar/recusar antes de aceitar a carga.
- **Piso ANTT** conferido na mesma tela da decisão.
- **Checklist pré-saída, jornada Lei 13.103, manutenção, radar de retorno e copiloto WhatsApp** no mesmo lugar.
- **Dados por empresa** no Appwrite (frota, viagens, checklist, cargas), com cache offline no navegador.
- **PWA motorista:** instala na tela inicial sem loja, tela acesa (Wake Lock), alerta de sinal perdido na torre.
- **Rota inteligente:** IA no mapa com posto, apoio, polícia, oficina, hospital, pedágio, altura de viaduto na coleta/rota/entrega e trechos PRF de acidentes.

## Módulos

| # | Módulo | O que faz |
|---|--------|-----------|
| 1 | Torre de Controle 3D | Mapa com camadas (satélite/ruas/escuro/relevo), pontos reais OpenStreetMap da base local `pois-brasil.json` (Brasil inteiro, mesmo domínio, sem Overpass ao vivo) e atribuição © OpenStreetMap contributors, GPS real recebido na central |
| 2 | Radar de carga de retorno | Rede real de cargas: empresa publica, motorista aceita/recusa, selo de disponibilidade confirmada, WhatsApp do anunciante |
| 3 | Estoque WMS | Estoque/armazém da operação |
| 4 | Simulador fiscal CBS/IBS | Estimativa da Reforma Tributária, com aviso de planejamento |
| 5 | Roteirizador + diesel S10 | Custo de rota e combustível |
| 6 | Anti-sinistro | Risco e cerca eletrônica (bloqueio simulado) |
| 7 | Piso ANTT | Piso mínimo de frete, com aviso para conferir na calculadora oficial |
| 8 | Manutenção | Preventiva da frota |
| 9 | Jornada Lei 13.103 | Direção contínua, pausa e descanso, com aviso jurídico |
| 10 | Copiloto WhatsApp | Resumo pronto para motorista/cliente |
| 11 | Fechamento & DRE da Viagem | Lucro por viagem, histórico e CSV |
| 12 | Checklist Pré-Saída & Appwrite | Documentos e liberação só com 100% |
| 13 | GPS Real do Motorista & Alertas | Consentimento LGPD, envio à central logado, fila offline, excluir meus dados |
| 14 | Planos & Ativação | Preços públicos, checkout Mercado Pago, ativação automática |

## Como funciona de verdade

- **Login real** (Appwrite): criar conta, entrar, sessão recuperada ao recarregar, sair/trocar de conta. Demonstração sem conta é vitrine, com dados só no navegador e rotulada como tal.
- **Empresa isolada:** cada conta tem `company_id` e papel (operador/motorista). Operador vê a empresa; motorista vê só o dele. Trocar de conta no mesmo navegador não mistura cache.
- **Sincronização:** logado, frota/viagens/checklist vão para as coleções Appwrite `fleet`/`trips`/`checklists`; o navegador guarda cache offline e reenvia ao voltar a internet. Conflito: vale a gravação mais recente (timestamp).
- **GPS:** só após consentimento explícito e permissão do aparelho; envia a cada ~12s/100m para `gps_readings`; sem login/internet fica na fila local e a tela diz isso. Retenção declarada: 90 dias. Botão **Excluir meus dados de localização** apaga aparelho + Appwrite.
- **Pagamento:** preço fixo no servidor (297/597/1.197), `init_point` do Mercado Pago, webhook com assinatura HMAC-SHA256, ativação idempotente de 30 dias e e-mail de confirmação via Resend quando o domínio estiver verificado — sem configuração, o sistema diz `not_configured`, não finge envio.

## Limites honestos

- Frota ▲ do mapa e bloqueio são **simulados** (demonstração); GPS real é o pino verde 📍 do celular, com a tela aberta — **não substitui rastreador homologado**.
- Cálculos fiscais/ANTT/jornada/DRE são **estimativas de planejamento**, não base fiscal/jurídica; valide com contador, calculadora oficial ANTT e RH/jurídico.
- Checklist **não emite** CT-e/MDF-e/CIOT.
- Pontos do mapa são dados da comunidade OpenStreetMap em base local `pois-brasil.json` (75.958 pontos, baixada uma vez do Overpass em 25/12/2026; atualizar com `tools/build-pois-brasil.py`); podem estar incompletos/desatualizados. O app não chama Overpass ao vivo — só 1 consulta de contingência se a base local falhar.
- Correções de 25/12/2026 foram provadas localmente com mocks (mapa 35/35, cargas 23/23, teste 30 dias 17/17, PWA 14/14), no ar (mapa limpo/pontos, empresa×motorista, convite/código do motorista, cards da rota) e no celular real do fundador (GPS ativo recebido na torre). Falta a prova da virada de plano no primeiro pagamento real aprovado.
- Tutorial detalhado clique a clique com voz genérica (versão devagar, 15min36) e roteiro passo a passo ficam em `tutorial-video/` no workspace do projeto; abertura com a voz real do fundador na versão preview. Clone de voz não foi concluído (download dos pesos bloqueado) e não é prometido.

## Tecnologia e segurança

HTML/CSS/JavaScript em arquivo único, MapLibre GL + Leaflet (fallback), OSRM, Appwrite (login/banco), funções serverless Vercel em `api/`, headers de segurança em `vercel.json`, escape anti-XSS, nenhum segredo no código. Esquema das coleções e passos de console: `APPWRITE-SCHEMA.md`. Relatório das correções: `provas-correcoes/RELATORIO-ITENS-2-9.md`.

## Autor

**Soluções Digitais Dev1** — Salvador, BA · solucoesdigitaisdev1@gmail.com · [@solucoesdigitaisdev1](https://instagram.com/solucoesdigitaisdev1)
