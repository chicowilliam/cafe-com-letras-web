import { coverCredit, exhibitionSchedule } from './home-exhibitions.ts';
import { esc } from './home-feature-media.ts';

export const galleryVisitCopy = 'Na Galeria Sopro, nas paredes do Café, aberta todos os dias no horário da casa.';

export function renderSoproMark() {
  return `<span class="sr">Galeria Sopro, a galeria do Café</span>
      <img src="/brand/sopro-creme.png" alt="" width="664" height="236" loading="lazy" decoding="async">
      <span class="sopro-assinatura" aria-hidden="true">a galeria do café</span>`;
}

export function renderGalleryHeading() {
  return `<header class="exposicoes-titulo">
    <p class="meta sopro-rotulo">Exposições · Artes visuais</p>
    <h2 class="sopro-marca" id="t-cartaz">
      ${renderSoproMark()}
    </h2>
    <p class="sopro-apoio">Para ver devagar.</p>
    <div class="sopro-estrelas" aria-hidden="true"><span></span><span></span></div>
    </header>`;
}

export function renderGallerySection(day: string, soloArtistBio = '') {
  const {current, upcoming} = exhibitionSchedule(day);
  if (!current && !upcoming) return '';
  return `<div class="wrap">${renderGalleryHeading()}${[current, upcoming].map((ex, index) => {
    if (!ex) return '';
    const solo = 'credit' in ex;
    const item = solo ? undefined : coverCredit(ex);
    const credit = solo ? esc(ex.credit) : item ? `<cite>${esc(item.title)}</cite>, de ${esc(item.artist)}` : '';
    const {cover} = ex;
    const id = index ? 'proxima-exposicao' : 'exposicao-atual';
    const intro = !index && solo
      ? ex.intro.replace('Nas paredes do Café, aberta todos os dias no horário da casa.', galleryVisitCopy)
      : ex.intro;
    const artistBio = index ? '' : solo
      ? soloArtistBio
      : ex.artists.map(artist => artist.bio[0]).filter(Boolean).join(' ');
    return `<article class="exposicao-home${index ? ' exposicao-proxima' : ''}" aria-labelledby="${id}">
      <div class="exposicao-conteudo">
        <figure>${solo?'<div class="foto r32">':''}<img${solo?'':' class="exposicao-obra"'} alt="${esc(cover.alt)}" decoding="async" loading="lazy" width="${cover.width}" height="${cover.height}"
          src="${esc(cover.src)}" srcset="${esc(cover.small)} ${solo ? 640 : 440}w, ${esc(cover.src)} ${cover.width}w" sizes="(max-width: 900px) calc(100vw - 40px), ${index?288:720}px">${solo?'</div>':''}
          ${credit ? `<figcaption class="credito">${credit}</figcaption>` : ''}</figure>
        <div class="exposicao-texto">
          <h3 class="rotulo" id="${id}">${index ? 'Próxima exposição' : 'Em exposição'}</h3>
          <h4 class="h3"><a href="${ex.href}">${esc(ex.title)}${solo?`, de ${esc(ex.artistsLine)}`:''}</a></h4>
          <p class="meta">${esc(ex.period)}</p>${index && !solo ? `<p>${esc(ex.artistsLine)}</p>` : ''}
          <p>${esc(intro)}${!index && !solo ? ` ${galleryVisitCopy}` : ''}</p>
          ${artistBio ? `<p>${esc(artistBio)}</p>` : ''}
          ${solo ? '' : `<p class="meta">Por ${esc(ex.gallery)} · Curadoria de ${esc(ex.curator)}.</p>`}</div>
      </div></article>`;
    }).join('')}<footer class="sopro-rodape" hidden><a class="link" href="/programacao/#em-cartaz">Todas as exposições da Galeria Sopro</a></footer></div>`;
}
