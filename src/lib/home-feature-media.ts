export const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface Photo { src: string; alt: string; width?: number; height?: number; small?: string; smallWidth?: number; position?: string }

export function featurePhoto(label: string, photo: Photo, credit = '', priority = false) {
  const sourceSet = photo.small && photo.width && photo.width > (photo.smallWidth ?? 440)
    ? ` srcset="${esc(photo.small)} ${photo.smallWidth ?? 440}w, ${esc(photo.src)} ${photo.width}w" sizes="(min-width: 1440px) 340px, (min-width: 1024px) 24vw, calc(100vw - 40px)"` : '';
  const dimensions = photo.width && photo.height ? ` width="${photo.width}" height="${photo.height}"` : '';
  const position = photo.position ? ` style="object-position:${esc(photo.position)}"` : '';
  return `<figure class="home-feature-photo"><div class="home-feature-art">
  <img src="${esc(photo.src)}"${sourceSet}${dimensions} alt="${esc(photo.alt)}" data-feature-thumb="${esc(photo.small ?? photo.src)}"${position} decoding="async" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>
  <span class="home-feature-label">${esc(label)}</span></div>${credit ? `<figcaption>${esc(credit)}</figcaption>` : ''}</figure>`;
}
