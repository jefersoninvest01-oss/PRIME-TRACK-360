# PrimeTrack 360 — Control Tower

> **Protótipo demonstrativo** da **Soluções Digitais Dev1** — torre de controle logística em arquivo único, sem build.

**🔗 Demonstração ao vivo:** https://jefersoninvest01-oss.github.io/PRIME-TRACK-360/

![Status](https://img.shields.io/badge/status-prot%C3%B3tipo%20demonstrativo-orange)
![Stack](https://img.shields.io/badge/stack-HTML%20%2B%20CSS%20%2B%20JavaScript-blue)
![Mapa](https://img.shields.io/badge/mapa-MapLibre%20GL%20%2B%20Leaflet-green)

---

## O que é

O **PrimeTrack 360** é uma torre de controle para transportadoras e operações logísticas, criada para atacar as dores do dia a dia: frota sem visibilidade, retorno vazio, custo de diesel sem controle, risco de sinistro, piso de frete, manutenção vencida e jornada do motorista.

Nesta versão é um **protótipo demonstrativo**: o mapa é real (tiles ao vivo), os cálculos rodam no navegador e os dados ficam salvos localmente. Frota, telemetria e alertas são **simulados** — ainda não há rastreador/GPS real conectado (ver [Limites honestos](#limites-honestos)).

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
| 12 | **Checklist Pré-Saída & Appwrite** | CT-e, MDF-e, CIOT, RNTRC, seguros, CNH, veículo, carga, rota e jornada; liberação só com 100%. Integração Appwrite pronta (empresa, endpoint, Project ID, banco e login) — conexão real depende de configurar o projeto/plataforma Web e entrar com usuário real |

Além disso: **assistente IA local** (botão flutuante “IA Ajuda”, respostas programadas sobre todos os módulos, sem IA externa e sem enviar dados) com **tour guiado de 6 passos na primeira entrada** (reabrível pelo assistente), backup com **exportação/importação JSON** e interface responsiva (desktop e mobile).

## Como usar

- **Online:** abra https://jefersoninvest01-oss.github.io/PRIME-TRACK-360/
- **Local:** baixe o `index.html` e abra no navegador — é um arquivo único, sem instalação e sem build.

Os dados cadastrados ficam no `localStorage` do navegador. Use exportar/importar JSON para backup e troca de máquina.

## Tecnologia

- HTML, CSS e JavaScript puros (arquivo único `index.html`)
- [MapLibre GL](https://maplibre.org/) — mapa 3D com tiles Esri / OpenStreetMap e pontos de interesse reais via Overpass (OpenStreetMap)
- [Leaflet](https://leafletjs.com/) — fallback do mapa se o CDN principal falhar
- [OSRM](https://project-osrm.org/) — cálculo de rotas rodoviárias
- `localStorage` — persistência local nesta versão demonstrativa
- GitHub Pages — hospedagem da demonstração

## Segurança

- Escape de HTML em todos os dados digitados/importados (proteção anti-XSS)
- Importação de backup JSON limitada a 2 MB
- Configuração do Appwrite oculta do visitante (só aparece com `?admin=1`)
- Número de WhatsApp sanitizado antes de montar o link
- Headers de segurança preparados em `vercel.json` para hospedagem na Vercel
- Nenhum segredo, chave ou senha no código

## Limites honestos

Transparência faz parte do produto. Nesta versão:

- ⚠️ **Frota, telemetria, bloqueio, cerca eletrônica e alertas são simulados.** O mapa e as rotas são reais; a posição dos caminhões, não — ainda não há GPS/rastreador conectado.
- ⚠️ **Pontos de interesse são dados abertos da comunidade OpenStreetMap** (apoio, oficinas, polícia/PRF, hospitais, pedágios): reais, mas podem estar incompletos ou desatualizados — não são lista oficial da PRF, de concessionárias nem de hospitais. A busca depende da API pública Overpass, que pode estar ocupada em alguns momentos.
- ⚠️ **Sem login e sem multiusuário.** O Módulo 12 traz a integração Appwrite pronta (configuração + login), mas ela **não está conectada** até preencher endpoint/Project ID, cadastrar a plataforma Web no Appwrite e provar o login. Hoje não é um SaaS multi-cliente.
- ⚠️ **Cálculos são estimativas de planejamento** (fiscal CBS/IBS, piso ANTT, diesel, jornada). Validar com contador e com a tabela oficial vigente antes de uso real.
- ⚠️ Dados só neste navegador (`localStorage`); limpar o navegador apaga os cadastros sem backup exportado.

## Roadmap

1. **Appwrite conectado** — login, banco de dados e multiusuário (empresa, operador, motorista), com dados persistindo fora do navegador.
2. **GPS ao vivo** — aplicativo do motorista enviando posição real para o Appwrite; o mapa passa a mostrar a frota de verdade, com histórico de trajeto.
3. **Alertas reais** — cerca eletrônica, excesso de velocidade e manutenção vencida com notificação.
4. **Validação com transportadora piloto** — cálculos conferidos com contador e operação real antes de qualquer venda como sistema de produção.
5. **Planos e checkout** — somente depois da validação acima.

## Estrutura do repositório

```
PRIME-TRACK-360/
├── index.html    # aplicação completa (arquivo único)
├── vercel.json   # headers de segurança (hospedagem Vercel)
└── README.md     # este arquivo
```

## Autor

**Soluções Digitais Dev1** — Salvador, BA
📧 solucoesdigitaisdev1@gmail.com · 📷 [@solucoesdigitaisdev1](https://instagram.com/solucoesdigitaisdev1)

---

*PrimeTrack 360 é um protótipo demonstrativo. Não substitui rastreador veicular homologado, sistema fiscal ou orientação contábil/jurídica.*
