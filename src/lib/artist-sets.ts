// Liga uma atração da programação aos sets dela na seção Sets do site (/sets/<slug>/).
// A regra é automática e conservadora: o nome da atração tem de ser o mesmo nome de DJ
// cadastrado em cafe-sets.json, ignorando acentos, maiúsculas, pontuação e a palavra "DJ"
// ("Palomita DJ" = "DJ Palomita"). Nomes compostos ("Curadoria Palomita DJ - Little Sil",
// "Happy Hour Blue Moon: DJ Robinho") e duplas ("DJs SaFa") não casam, para não ligar a
// atração ao set de outra pessoa. Só vale para atrações de DJ.
// Usado no build e no navegador (home), por isso só importa o JSON.
import records from '../data/cafe-sets.json' with { type: 'json' };

export interface ArtistSet { slug: string; dj: string; title: string; href: string }

interface SetRecord { slug: string; dj: string; title: string; released: string }

export function djKey(name: string) {
  return name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    .replace(/\bdjs?\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}

const isDj = (name: string, kind?: string) => /\bDJs?\b/i.test(name) || kind?.trim().toUpperCase() === 'DJ';

const byDj = new Map<string, ArtistSet[]>();
for (const record of [...(records as SetRecord[])].sort((a, b) => b.released.localeCompare(a.released))) {
  const key = djKey(record.dj);
  if (!key) continue;
  if (!byDj.has(key)) byDj.set(key, []);
  byDj.get(key)!.push({ slug: record.slug, dj: record.dj, title: record.title, href: `/sets/${record.slug}/` });
}

/** Sets do site gravados pela atração (mais novo primeiro). Vazio quando não há casamento exato. */
export function setsForArtist(name: string | undefined, kind?: string): ArtistSet[] {
  if (!name || !isDj(name, kind)) return [];
  const key = djKey(name);
  return key ? byDj.get(key) ?? [] : [];
}
