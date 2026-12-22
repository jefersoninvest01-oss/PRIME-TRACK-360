# PrimeTrack 360 — Control Tower (protótipo demonstrativo)

Versão publicável preparada em 22/12/2026 a partir dos arquivos enviados por Jeffer.
É um **arquivo único** (`index.html`, sem build): abrir no navegador ou hospedar
como site estático (Vercel/Netlify/GitHub Pages) quando Jeffer aprovar publicar.

## O que é
Torre de controle logística demonstrativa com 10 módulos: mapa 3D (MapLibre +
tiles Esri/Carto/OSM, rota OSRM), radar de carga de retorno, estoque WMS,
simulador fiscal Reforma Tributária (CBS/IBS), roteirizador/diesel S10,
anti-sinistro, piso ANTT, manutenção, jornada Lei 13.103 e copiloto WhatsApp.
Dados ficam no `localStorage` do navegador; exporta/importa backup JSON.

## Limites honestos
- Frota/telemetria/bloqueio/cerca/alertas são **simulados**; sem rastreador real.
- Sem login/multiusuário nesta versão; adaptador Appwrite existe no código, mas
  **não está conectado** (sem endpoint/projeto configurado; barra de config só
  aparece com `?admin=1`). Não vender como SaaS multi-cliente ainda.
- Cálculos fiscais/ANTT/diesel/jornada são estimativas; validar com contador e
  tabela oficial vigente.
- O README original descrevia arquitetura React/Vite (`src/...`) que **não foi
  enviada**; o que chegou e foi corrigido é o monolito `index.html`.
  `package.json`/`vite.config.js` originais não são necessários nesta versão.

## Correções 22/12/2026
- Mapa: `maxZoom 17` + `maxzoom` por camada (era a causa de ficar "fora do ar"
  ao aproximar além dos tiles), `minZoom`, `maxPitch`, troca de camada via
  `style.load`, fallback Leaflet com marcadores e mensagem se CDN falhar.
- Lateral: fixa (sticky) com rolagem própria no desktop; painéis Fase 2/3
  dentro do conteúdo (antes quebravam o grid); mobile em 1 coluna.
- Cor: gradiente ciano→violeta→rosa nos botões de ação, contraste de texto
  secundário elevado, foco visível, `prefers-reduced-motion`.
- Segurança: escape de HTML nos dados digitados/importados (anti-XSS),
  import JSON limitado a 2 MB, barra de config Appwrite só com `?admin=1`.
- Honestidade: selo "Protótipo demonstrativo", rodapé de limites,
  "SIMULAÇÃO AO VIVO" no lugar de telemetria ao vivo.
- Bug: `formatDateTime` com data inválida quebrava painel (RangeError).

## Prova
Servidor local HTTP 200; `node --check` nos 5 scripts inline OK; screenshots
desktop 1440px e mobile 390px (`preview-desktop.png`, `preview-mobile.png`).
Mapa em si não renderizou no teste headless (CDN bloqueado no ambiente de
teste) — conferir visual do mapa no navegador real antes de publicar.
