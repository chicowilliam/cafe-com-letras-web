// Sugestões do chef: um ou mais conjuntos ao mesmo tempo (ex.: o da casa e o vegano).
// Formato fixo de cada conjunto: o menu completo (até quatro etapas, sempre nesta ordem:
// Para compartilhar → Entrada → Prato principal → Sobremesa) por preço fechado; opcionalmente
// o prato principal vendido sozinho ("avulso") e um petisco do chef.
// Dados: src/data/sugestao-do-chef.json. Cada conjunto só aparece entre "inicio" e "fim"
// (datas de Belo Horizonte); sem "fim", fica no ar até ser retirado.

export type Etapa = 'compartilhar' | 'entrada' | 'principal' | 'sobremesa';
export interface Foto { src: string; alt: string; width?: number; height?: number }
export interface Extra { nome: string; descricao?: string; preco: number; foto?: Foto }
export interface Sugestao { nome: string; contexto?: string; descricao?: string; vegano?: boolean; preco?: number; inicio: string; fim?: string; etapas: Partial<Record<Etapa, string>>; fotos?: Partial<Record<Etapa | 'menu', Foto>>; creditoFotos?: string; avulso?: Extra; petisco?: Extra }
export interface SugestoesData { conjuntos: Sugestao[] }

export const ORDEM: [Etapa, string][] = [['compartilhar', 'Para compartilhar'], ['entrada', 'Entrada'], ['principal', 'Prato principal'], ['sobremesa', 'Sobremesa']];
const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const brl = (value: number) => `R$ ${Number.isInteger(value) ? value : value.toFixed(2).replace('.', ',')}`;
const dm = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
const vegan = '<span class="vegan-badge" data-vegan>Vegano</span>';

/** Os conjuntos vigentes no dia (AAAAMMDD), na ordem do arquivo; lista vazia fora de qualquer período. */
export function sugestoesVigentes(data: SugestoesData, day: string): Sugestao[] {
  const today = `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}`;
  return (data.conjuntos ?? []).filter((s) => today >= s.inicio && (!s.fim || today <= s.fim) && ORDEM.some(([k]) => s.etapas[k]));
}

export const sugestaoSignature = (list: Sugestao[]) => list.length ? list.map((s) => `${s.nome}:${s.fim ?? ''}`).join('|') : 'nenhuma';

/** Foto de uma etapa (ou do menu completo), em retrato 4:5. */
function foto(f?: Foto, margin = 16) {
  if (!f) return '';
  const size = f.width && f.height ? ` width="${f.width}" height="${f.height}"` : '';
  return `<img src="${esc(f.src)}" alt="${esc(f.alt)}"${size} loading="lazy" decoding="async" style="display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;margin-bottom:${margin}px;background:var(--color-mesa-soft)">`;
}

/** Lista curta das etapas presentes: "entrada, prato principal e sobremesa". */
function etapasTexto(s: Sugestao) {
  const names = ORDEM.filter(([k]) => s.etapas[k]).map(([, label]) => label.toLowerCase());
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0] ?? '';
}

/** Os pratos do menu (entrada, prato principal, sobremesa…), um por linha, para os destaques da home. */
function pratosHome(s: Sugestao, size: number) {
  return ORDEM.filter(([k]) => s.etapas[k]?.trim()).map(([k, label]) => `<div style="padding:6px 0 0;font-size:${size}px;line-height:1.35"><span class="tag" style="display:block;opacity:.8;font-size:${Math.max(11, size - 4)}px">${label}</span><span style="font-weight:600">${esc(s.etapas[k]!.trim())}</span></div>`).join('');
}

/** Avulso e petisco em linhas curtas (nome e preço), para os destaques da home. */
function extrasHome(s: Sugestao, size: number) {
  const linhas: [string, Extra][] = [];
  if (s.avulso) linhas.push(['Só o prato principal', s.avulso]);
  if (s.petisco) linhas.push(['Para petiscar', s.petisco]);
  if (!linhas.length) return '';
  // Separador sutil: avulso e petisco não fazem parte da sequência do menu.
  return `<div class="chef-extras-home" style="margin-top:12px;padding-top:6px;border-top:1px dashed color-mix(in srgb, currentColor 45%, transparent)">` + linhas.map(([label, e]) => `<div class="flex justify-between gap-[12px]" style="padding:6px 0 0;font-size:${size}px;line-height:1.35"><span><span class="tag" style="display:block;opacity:.8;font-size:${Math.max(11, size - 4)}px">${label}</span><span style="font-weight:600">${esc(e.nome)}${e.descricao ? ` <span style="font-weight:400">(${esc(e.descricao)})</span>` : ''}</span></span><span class="mono" style="white-space:nowrap;align-self:end">${brl(e.preco)}</span></div>`).join('') + '</div>';
}

const corDe = (s: Sugestao) => s.vegano ? 'var(--color-vegan)' : 'var(--color-mesa)';

/** Caixa de "Só o prato principal" ou "Para petiscar". */
function extraBox(label: string, e: Extra, cor: string) {
  const img = e.foto ? `<div class="chef-extra-foto">${foto(e.foto, 0)}</div>` : '';
  return `<div class="chef-extra">${img}<div><div class="tag" style="color:${cor}">${label}</div><p class="h3" style="margin-top:6px;font-size:22px">${esc(e.nome)}</p>${e.descricao ? `<p class="p" style="margin-top:2px;color:var(--color-text-muted)">${esc(e.descricao)}</p>` : ''}<p class="mono" style="margin-top:8px;font-size:22px">${brl(e.preco)}</p></div></div>`;
}

/** Um conjunto: nome e preço do menu, as etapas com foto, e avulso/petisco logo abaixo. */
function renderConjunto(s: Sugestao) {
  const cor = corDe(s);
  const tag = [s.contexto ?? 'Sugestão do chef', s.fim ? `até ${dm(s.fim)}` : ''].filter(Boolean).join(' · ');
  const head = `<div class="chef-intro"><div style="max-width:640px"><div class="tag" style="color:${cor}">${esc(tag)}</div><h3 class="h3" style="font-size:30px;margin-top:10px">${esc(s.nome)}${s.vegano ? vegan : ''}</h3>${s.descricao ? `<p class="p" style="margin-top:8px;color:var(--color-text-muted)">${esc(s.descricao)}</p>` : ''}</div>${s.preco ? `<div class="chef-preco"><span class="mono" style="font-size:30px">${brl(s.preco)}</span><span class="p" style="font-size:14px;color:var(--color-text-muted)">o menu completo</span></div>` : ''}</div>`;
  const items = ORDEM.filter(([k]) => s.etapas[k]).map(([k, label]) => `<div style="border-top:3px solid var(--color-ink);padding-top:16px">${foto(s.fotos?.[k])}<div class="tag" style="color:${cor}">${label}</div><p class="h3 chef-dish">${esc(s.etapas[k] ?? '')}</p></div>`);
  const menu = s.fotos?.menu;
  if (menu) {
    const texto = etapasTexto(s);
    items.unshift(`<div style="border-top:3px solid ${cor};padding-top:16px">${foto(menu)}<div class="tag" style="color:${cor}">O menu completo</div><p class="h3 chef-dish">${esc(texto.charAt(0).toUpperCase() + texto.slice(1))}</p></div>`);
  }
  const cols = items.length >= 4 ? 'grid4' : 'grid3';
  const extras = [s.avulso ? extraBox('Só o prato principal', s.avulso, cor) : '', s.petisco ? extraBox('Para petiscar', s.petisco, cor) : ''].filter(Boolean);
  const extrasHtml = extras.length ? `<div class="chef-extras">${extras.join('')}</div>` : '';
  const credito = s.creditoFotos ? `<p class="p" style="margin-top:20px;font-size:13px;color:var(--color-text-muted)">${esc(s.creditoFotos)}</p>` : '';
  return `<article class="chef-conjunto" style="border-top:4px solid ${cor}" data-chef-conjunto>${head}<div class="${cols}" data-chef-grid>${items.join('')}</div>${extrasHtml}${credito}</article>`;
}

/** Seção da página de Gastronomia: como pedir (uma vez só) e cada conjunto vigente. */
export function renderSugestaoSecao(list: Sugestao[]) {
  if (!list.length) return `<div><div class="tag" style="color:var(--color-mesa)">Sugestão do chef</div><h2 class="h2" id="t-chef" style="margin-top:12px">Sugestão do chef</h2><p class="p" style="margin-top:16px;color:var(--color-text-muted)">Nova sugestão do chef em breve.</p></div>`;
  const titulo = list.length > 1 ? 'Sugestões do chef' : 'Sugestão do chef';
  const como: [string, string][] = [['O menu completo', 'Entrada, prato principal e sobremesa, por um preço fechado. Pratos sem substituição.']];
  if (list.some((s) => s.avulso)) como.push(['Só o prato principal', 'Quer só o prato do menu? Ele também sai sozinho.']);
  if (list.some((s) => s.petisco)) como.push(['Para petiscar', 'Um petisco do chef para dividir na mesa.']);
  const intro = `<div class="chef-head"><div class="tag" style="color:var(--color-mesa)">Criações da temporada, por tempo limitado</div><h2 class="h2" id="t-chef" style="margin-top:12px">${titulo}</h2>${como.length > 1 ? `<ol class="chef-como">${como.map(([t, d]) => `<li><strong>${t}</strong><span>${d}</span></li>`).join('')}</ol>` : ''}</div>`;
  return `${intro}${list.map(renderConjunto).join('')}`;
}

/** Linhas "Sugestão do chef" do destaque "À mesa" da home (computador ou celular). */
export function renderSugestaoHome(list: Sugestao[], mobile = false) {
  if (!list.length) return mobile ? '<h2 class="disp dining-mobile-title">Sugestão do chef</h2><p>Nova sugestão em breve.</p>' : '';
  return list.map((s) => {
    const label = `Sugestão do chef${s.contexto ? ` · ${esc(s.contexto)}` : ''}`;
    const price = s.preco ? `<span class="mono" style="font-weight:500;white-space:nowrap">${brl(s.preco)}</span>` : '';
    if (mobile) return `<div class="dining-chef-note"><span class="tag" style="font-size:11px;opacity:.85">${label}</span><div class="dining-price-row flex justify-between gap-[12px] mt-[4px]"><strong>${esc(s.nome)}${s.vegano ? vegan : ''}</strong>${price}</div><div style="margin-top:4px">${pratosHome(s, 14)}${extrasHome(s, 14)}</div></div>`;
    return `<div style="border-top:1.5px solid rgba(255,255,255,.7);padding:16px 0"><div class="tag" style="opacity:.85">${label}</div><div class="flex justify-between gap-[16px] mt-[8px]" style="font-size:20px;font-weight:600;line-height:1.3"><span>${esc(s.nome)}${s.vegano ? vegan : ''}</span>${price}</div><div style="margin-top:6px">${pratosHome(s, 16)}${extrasHome(s, 16)}</div></div>`;
  }).join('');
}

export function renderV2Sugestao(list: Sugestao[]) {
  if (!list.length) return '<li><span class="tipo">Sugestão do chef</span><span class="prato">Nova sugestão em breve.</span></li>';
  // Mesmo desenho do Menu do Dia: nome, preço e os pratos (entrada, prato principal, sobremesa), mais avulso e petisco.
  return list.map((s) => {
    const pratos = ORDEM.filter(([k]) => s.etapas[k]?.trim()).map(([k, label]) => `<div><dt>${label}</dt><dd>${esc(s.etapas[k]!.trim())}</dd></div>`).join('');
    const extras = [s.avulso ? `<div class="chef-extra-sep"><dt>Só o prato principal</dt><dd>${esc(s.avulso.nome)} · ${brl(s.avulso.preco)}</dd></div>` : '', s.petisco ? `<div${s.avulso ? '' : ' class="chef-extra-sep"'}><dt>Para petiscar</dt><dd>${esc(s.petisco.nome)}${s.petisco.descricao ? ` (${esc(s.petisco.descricao)})` : ''} · ${brl(s.petisco.preco)}</dd></div>` : ''].join('');
    return `<li class="opcao-almoco menu-do-dia sugestao-chef"><span class="tipo"><a href="/gastronomia/#chef">Sugestão do chef · ${esc(s.nome)}</a>${s.vegano ? vegan : ''}</span>${s.preco ? `<span class="preco">${brl(s.preco)}</span>` : ''}<dl class="prato menu-cursos">${pratos}${extras}</dl></li>`;
  }).join('');
}
