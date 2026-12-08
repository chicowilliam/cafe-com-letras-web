import records from '../data/cafe-sets.json' with { type: 'json' };

export interface CafeSetRecord {
  id: string;
  slug: string;
  dj: string;
  title: string;
  series?: '30-anos' | 'jazz-remixed';
  edition?: string;
  format?: 'Vinil' | 'Digital';
  released: string;
  duration: string;
  platform: 'Spotify' | 'Mixcloud' | 'SoundCloud' | 'YouTube';
  url: string;
  description: string;
  photo?: string;
  featured?: boolean;
}

export function setEmbed(platform: CafeSetRecord['platform'], value: string) {
  let url: URL;
  try { url = new URL(value); } catch { return undefined; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return undefined;
  const host = url.hostname;
  const path = url.pathname.replace(/\/$/, '');
  if (platform === 'Spotify' && host === 'open.spotify.com' && /^\/(episode|track|playlist|album)\/[\da-z]+$/i.test(path)) {
    return `https://open.spotify.com/embed${path}`;
  }
  if (platform === 'Mixcloud' && ['www.mixcloud.com','mixcloud.com'].includes(host) && /^\/[\w-]+\/[\w-]+$/.test(path)) {
    return `https://www.mixcloud.com/widget/iframe/?${new URLSearchParams({feed:path+'/',hide_cover:'1'})}`;
  }
  if (platform === 'SoundCloud' && ['soundcloud.com','www.soundcloud.com'].includes(host) && /^\/[\w%-]+\/(?:sets\/)?[\w%-]+$/.test(path)) {
    return `https://w.soundcloud.com/player/?${new URLSearchParams({url:'https://soundcloud.com'+path,auto_play:'false'})}`;
  }
  if (platform === 'YouTube' && ['youtube.com','www.youtube.com','youtu.be'].includes(host)) {
    const video = host === 'youtu.be' ? path.slice(1) : path === '/watch' ? url.searchParams.get('v') : path.match(/^\/live\/([^/]+)$/)?.[1];
    if (video && /^[\w-]{11}$/.test(video)) return `https://www.youtube-nocookie.com/embed/${video}`;
    const playlist = url.searchParams.get('list');
    if (path === '/playlist' && playlist && /^[\w-]+$/.test(playlist)) {
      return `https://www.youtube-nocookie.com/embed/videoseries?${new URLSearchParams({list:playlist})}`;
    }
  }
}

const ids = new Set<string>();
const slugs = new Set<string>();
export const cafeSets = (records as CafeSetRecord[]).map(record => {
  const embed = setEmbed(record.platform, record.url);
  if (!embed || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(record.slug)
    || !/^\d{4}-\d\d-\d\d$/.test(record.released)
    || ![record.id, record.dj, record.title, record.duration, record.description].every(value => value?.trim())
    || ids.has(record.id) || slugs.has(record.slug)
    || (record.photo && !/^\/(?!\/)[\w./%-]+$/.test(record.photo))) {
    throw new Error(`Cadastro inválido em cafe-sets.json: ${record.slug}`);
  }
  ids.add(record.id);
  slugs.add(record.slug);
  return { ...record, embed };
}).sort((a, b) => b.released.localeCompare(a.released) || a.slug.localeCompare(b.slug));

export type CafeSet = typeof cafeSets[number];
export const setFrameOrigins = [...new Set(cafeSets.map(set => new URL(set.embed).origin))];
