# SEO e publicação no Cloudflare Pages

O domínio canônico é **https://cafecomletras.com.br**. A `main` publica no projeto `cafe-com-letras-pages`. O Pages precisa de `dist` e das Functions da raiz. `DEPLOY_ENV=production` pertence ao ambiente de produção.

- `npm run build` valida o HTML estático, links, metadados, JSON-LD, sitemap e redirects. `npm run build:production` reproduz o modo publicado. Prévia recebe `noindex` e bloqueio de rastreamento em robots.txt.
- As variantes históricas de Liberdade, delivery e cardápios digitais ficam acessíveis com `noindex`. O cardápio Savassi legado e o antigo PDF da raiz apontam para a gastronomia atual. PDFs datados de delivery continuam disponíveis com `noindex`.
- A agenda e as páginas de artistas usam dados reais. Eventos sem URL exclusiva para cada ocorrência ficam fora do schema Event. Páginas de festivais, artistas e exposições continuam descobríveis pela navegação e pelo sitemap.
- O GA4 mantém consentimento e seus eventos. `ai_source` usa apenas valores reconhecidos. O parâmetro pode ser cadastrado como dimensão de evento no GA4. Tráfego de IA sem origem identificável pode aparecer como direto.

## Verificações externas

- **Search Console** — envie [sitemap-index.xml](https://cafecomletras.com.br/sitemap-index.xml). Inspecione a home, gastronomia, programação e uma exposição. Acompanhe canônicos escolhidos, exclusão dos PDFs datados e Core Web Vitals de campo.
- **Google Business Profile** — confronte nome, endereço, telefone, horários regulares e especiais, cardápio e reserva com o cadastro oficial do Café. Confira a ficha do Clube de Jazz separadamente.
- **Bing Webmaster Tools** — confirme a propriedade e o sitemap. Consulte [AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) quando a propriedade tiver dados.
- **Cloudflare** — confira tráfego verificado em AI Crawl Control e Security Events. Respostas a pedidos com User-Agent nominal não comprovam acesso dos IPs oficiais. A política existente de treinamento continua em vigor.

[Canonicals e redirects](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) · [Dados de eventos](https://developers.google.com/search/docs/appearance/structured-data/event) · [Rastreadores da OpenAI](https://developers.openai.com/api/docs/bots)
