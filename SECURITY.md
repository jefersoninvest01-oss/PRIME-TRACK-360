# Segurança — PrimeTrack 360

Site principal: https://prime-track-360.vercel.app

## Camadas aplicadas
- Headers na Vercel (`vercel.json`): Content-Security-Policy restritiva (só CDNs e APIs usadas: unpkg, jsDelivr/Appwrite, Esri/OSM tiles, Overpass, OSRM), HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy (câmera/microfone/pagamento/USB bloqueados; geolocalização só do próprio site, com permissão do motorista), COOP/CORP same-origin.
- Anti-XSS: escape de HTML (`esc()`) nos dados digitados/importados exibidos via innerHTML; senha nunca salva e campo limpo após tentativa.
- Importação de backup JSON limitada a 2 MB; número de WhatsApp sanitizado.
- Appwrite: autenticação por e-mail/senha, coleções com RLS e Create apenas para usuários autenticados; nenhum segredo/chave no código (só IDs públicos do projeto).
- Dependabot monitorando GitHub Actions.

## Limites honestos
Torre de controle profissional: dados operacionais ainda ficam no navegador; sincronização com o banco em validação. CSP permite script/style inline porque o app é um arquivo único — migração para arquivos externos permitirá remover `unsafe-inline`.

## Reportar vulnerabilidade
E-mail: solucoesdigitaisdev1@gmail.com — não abra issue pública com dados sensíveis.
