import recommendation from '../data/sugestao-do-livreiro.json' with { type: 'json' };
import { coverCredit, exhibitionSchedule } from './home-exhibitions.ts';
import { esc, featurePhoto } from './home-feature-media.ts';

export function renderHomeBook() {
  const {title, author, publisher, pages, image} = recommendation;
  const small = image.variants[0];
  return `${featurePhoto('Livraria', {...image, small:small?.src, smallWidth:small?.width})}
  <p class="home-kicker">Sugestão do Livreiro</p>
  <h2><a href="/livraria/#sugestao-do-livreiro"><cite>${esc(title)}</cite></a></h2>
  <p class="home-feature-copy">De ${esc(author)} · ${esc(publisher)} · ${pages} páginas.</p>
  <div class="home-feature-links"><a href="/livraria/#proximos-lancamentos">Lançamentos</a><a href="/livraria/#clubes-de-leitura">Clubes de leitura</a></div>`;
}

export function renderHomeGallery(day: string) {
  const {current, upcoming} = exhibitionSchedule(day);
  const exhibition = current ?? upcoming;
  if (!exhibition) return `${featurePhoto('Exposições', {src:'/img/home/interior-720.webp',small:'/img/home/interior-320.webp',smallWidth:320,width:720,height:476,alt:'Salão do Café com Letras na Savassi'})}
  <p class="home-kicker">Arte no Café</p><h2>Exposições</h2>
  <p class="home-feature-copy">Acompanhe as exposições na programação da casa.</p>
  <div class="home-feature-links"><a href="/programacao/#em-cartaz">Ver programação <span aria-hidden="true">→</span></a></div>`;
  const credit = 'credit' in exhibition ? exhibition.credit : (() => {
    const item = coverCredit(exhibition);
    return item ? `${item.title}, de ${item.artist}` : '';
  })();
  const date = exhibition.period.replace(/^Exposição de fotografia · /, '');
  const lead = exhibition.intro.split(/(?<=[.!?])\s/,1)[0] ?? exhibition.intro;
  return `${featurePhoto('Exposições', {...exhibition.cover, smallWidth:'credit' in exhibition ? 640 : 440}, credit)}
  <p class="home-kicker">${current ? 'Em cartaz' : 'Próxima exposição'} · ${esc(date)}</p>
  <h2><a href="${exhibition.href}">${esc(exhibition.title)}</a></h2>
  <p class="home-feature-copy">${esc(exhibition.artistsLine)} · ${esc(lead)}</p>
  <div class="home-feature-links">${current && upcoming ? '<a href="#proxima-exposicao">Próxima exposição</a>' : ''}<a href="${exhibition.href}">Ver exposição <span aria-hidden="true">→</span></a></div>`;
}

export function renderGallerySection(day: string) {
  const {current, upcoming} = exhibitionSchedule(day);
  if (!current && !upcoming) return '';
  return `<div class="wrap"><header class="exposicoes-titulo">
    <p class="home-kicker">Exposições</p><h2 class="h2" id="t-cartaz">Para ver <em>devagar</em></h2>
    </header>${[current, upcoming].map((ex, index) => {
    if (!ex) return '';
    const solo = 'credit' in ex;
    const item = solo ? undefined : coverCredit(ex);
    const credit = solo ? ex.credit : item ? `${item.title}, de ${item.artist}` : '';
    const {cover} = ex;
    const id = index ? 'proxima-exposicao' : 'exposicao-atual';
    return `<article class="exposicao-home${index ? ' exposicao-proxima' : ''}" aria-labelledby="${id}">
      <h3 class="rotulo" id="${id}">${index ? 'Próxima exposição' : 'Em exposição'}</h3>
      <div class="exposicao-conteudo">
        <figure><img class="exposicao-obra" alt="${esc(cover.alt)}" decoding="async" loading="lazy" width="${cover.width}" height="${cover.height}"
          src="${esc(cover.src)}" srcset="${esc(cover.small)} ${solo ? 640 : 440}w, ${esc(cover.src)} ${cover.width}w" sizes="(max-width: 900px) calc(100vw - 40px), 400px">
          ${credit ? `<figcaption class="credito">${esc(credit)}</figcaption>` : ''}</figure>
        <div class="exposicao-texto"><h4 class="h3"><a href="${ex.href}">${esc(ex.title)}</a></h4>
          <p class="meta">${esc(ex.period)}</p><p>${esc(ex.artistsLine)}</p><p>${esc(ex.intro)}</p>
          ${solo ? '' : `<p class="meta">Por ${esc(ex.gallery)} · Curadoria de ${esc(ex.curator)}.</p>`}</div>
      </div></article>`;
    }).join('')}</div>`;
}
