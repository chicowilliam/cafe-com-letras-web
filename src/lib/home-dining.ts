import { almocoHorario, renderV2Almoco, type AlmocoState } from './almoco.ts';
import { renderV2Sugestao, sugestaoSignature, type Sugestao } from './sugestao.ts';
import { esc, featurePhoto } from './home-feature-media.ts';

const showLunch = (lunch: AlmocoState) => lunch.minutes < 14 * 60 + 30 && !!lunch.dia && !lunch.proximo;

export function homeDiningSignature(lunch: AlmocoState, chef?: Sugestao) {
  return showLunch(lunch) ? `lunch:${lunch.today}` : `chef:${sugestaoSignature(chef)}`;
}

export function renderHomeDining(lunch: AlmocoState, chef?: Sugestao) {
  const servesLunch = showLunch(lunch);
  const photo = !servesLunch && (chef?.fotos?.menu ?? chef?.fotos?.principal);
  const media = photo || {src:'/img/home/mesa-720.webp',small:'/img/home/mesa-320.webp',smallWidth:320,width:720,height:477,alt:'Mesas do Café com Letras na Savassi'};
  const menu = lunch.dia?.menuDoDia;
  const price = servesLunch ? menu?.preco : chef?.preco;
  const title = servesLunch ? menu ? 'Menu do Dia' : 'Almoço executivo' : chef?.nome ?? 'À mesa';
  const copy = servesLunch ? menu?.principal ?? lunch.dia?.executivo?.prato ?? lunch.dia?.vegano?.prato
    : chef?.descricao ?? 'Conheça o cardápio do Café.';
  const menuRows = servesLunch ? renderV2Almoco(lunch) : renderV2Sugestao(chef);
  return `${featurePhoto('Gastronomia', media, photo ? chef?.creditoFotos : '', true)}
  <p class="home-kicker">${servesLunch ? esc(almocoHorario(lunch)) : ['Sugestão do Chef', chef?.contexto].filter(Boolean).map(v=>esc(v!)).join(' · ')}</p>
  <h2>${esc(title)}</h2>
  ${copy ? `<p class="home-feature-copy">${esc(copy)}</p>` : ''}
  <div class="home-feature-links">${price ? `<strong>${new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL',minimumFractionDigits:Number.isInteger(price)?0:2}).format(price)}</strong>` : ''}
  <a href="/gastronomia/#cardapio">Cardápio <span aria-hidden="true">→</span></a></div>
  <details class="home-feature-details"><summary>${servesLunch ? 'Ver o menu completo' : 'Ver os pratos da sugestão'}</summary>
  <ul class="lista-mesa">${menuRows}</ul><a class="link" href="/gastronomia/#chef">Sugestão do Chef</a></details>`;
}
