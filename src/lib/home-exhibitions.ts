import exhibitions from '../data/exhibitions.json' with { type: 'json' };
import profiles from '../data/artist-profiles.json' with { type: 'json' };

const profile = profiles.find(artist => artist.slug === 'vini-souza');
export const reparar = profile?.exhibition && {
  ...profile.exhibition,
  href: '/artistas/vini-souza/',
  artistsLine: 'Vini Souza',
  period: 'Exposição de fotografia · 6 de outubro de 2026 a 18 de janeiro de 2027',
  intro: 'Cinco fotografias de rua de Belo Horizonte, três delas da série Peso. Nas paredes do Café, aberta todos os dias no horário da casa. Entrada livre.',
  cover: {
    src: '/img/destaques/vini-souza-reparar-1067.webp',
    small: '/img/destaques/vini-souza-reparar-640.webp',
    width: 1067,
    height: 800,
    alt: 'Fotografia de Vini Souza: à noite, um homem de casaco azul segura um cacho de balões coloridos diante de um ônibus, em Belo Horizonte',
  },
  credit: 'Foto: Vini Souza, série Peso',
};

export const currentExhibition = (day: string) => exhibitions.find(ex => ex.start <= day && day <= ex.end);
export const currentReparar = (day: string) => reparar && reparar.start <= day && day <= reparar.end ? reparar : undefined;

export function coverCredit(ex: (typeof exhibitions)[number]) {
  const artist = ex.artists.find(artist => artist.works.some(work => work.image.src === ex.cover.src));
  const work = artist?.works.find(work => work.image.src === ex.cover.src);
  return artist && work ? { title: work.title, artist: artist.name } : undefined;
}

export function exhibitionSchedule(day: string) {
  const active = currentExhibition(day);
  const current = active ? {...active, href:`/exposicoes/${active.slug}/`} : currentReparar(day);
  const next = exhibitions.filter(ex => ex.start > day).sort((a,b)=>a.start.localeCompare(b.start))[0];
  const upcoming = next ? {...next, href:`/exposicoes/${next.slug}/`} : undefined;
  return {current, upcoming};
}
