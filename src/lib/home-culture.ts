import { coverCredit, exhibitionSchedule } from './home-exhibitions.ts';
import { esc } from './home-feature-media.ts';

export function renderGallerySection(day: string) {
  const {current, upcoming} = exhibitionSchedule(day);
  if (!current && !upcoming) return '';
  return `<div class="wrap"><header class="exposicoes-titulo">
    <p class="meta">Exposições</p><h2 class="h2" id="t-cartaz">Para ver devagar</h2>
    </header>${[current, upcoming].map((ex, index) => {
    if (!ex) return '';
    const solo = 'credit' in ex;
    const item = solo ? undefined : coverCredit(ex);
    const credit = solo ? esc(ex.credit) : item ? `<cite>${esc(item.title)}</cite>, de ${esc(item.artist)}` : '';
    const {cover} = ex;
    const id = index ? 'proxima-exposicao' : 'exposicao-atual';
    return `<article class="exposicao-home${index ? ' exposicao-proxima' : ''}" aria-labelledby="${id}">
      <h3 class="rotulo" id="${id}">${index ? 'Próxima exposição' : 'Em exposição'}</h3>
      <div class="exposicao-conteudo">
        <figure>${solo?'<div class="foto r32">':''}<img${solo?'':' class="exposicao-obra"'} alt="${esc(cover.alt)}" decoding="async" loading="lazy" width="${cover.width}" height="${cover.height}"
          src="${esc(cover.src)}" srcset="${esc(cover.small)} ${solo ? 640 : 440}w, ${esc(cover.src)} ${cover.width}w" sizes="(max-width: 900px) calc(100vw - 40px), ${solo?720:400}px">${solo?'</div>':''}
          ${credit ? `<figcaption class="credito">${credit}</figcaption>` : ''}</figure>
        <div class="exposicao-texto"><h4 class="h3"><a href="${ex.href}">${esc(ex.title)}${solo?`, de ${esc(ex.artistsLine)}`:''}</a></h4>
          <p class="meta">${esc(ex.period)}</p>${solo?'':`<p>${esc(ex.artistsLine)}</p>`}<p>${esc(ex.intro)}</p>
          ${solo ? '' : `<p class="meta">Por ${esc(ex.gallery)} · Curadoria de ${esc(ex.curator)}.</p>`}</div>
      </div></article>`;
    }).join('')}</div>`;
}
