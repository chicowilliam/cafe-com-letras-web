const presentations = {
  'DJ Set': { category: 'DJ Set', cta: 'Sobre o DJ Set' },
  Show: { category: 'Show', cta: 'Sobre o show' },
  'Piano Bar': { category: 'Piano Bar', cta: 'Sobre o Piano Bar' },
} as const;

export type PresentationType = keyof typeof presentations;

export function isPresentationType(value: unknown): value is PresentationType {
  return typeof value === 'string' && Object.hasOwn(presentations, value);
}

const categories = new Map<string, PresentationType>([
  ['dj', 'DJ Set'], ['dj set', 'DJ Set'], ['show', 'Show'],
  ['jazz', 'Show'], ['bossa nova', 'Show'], ['música instrumental', 'Show'],
  ['piano bar', 'Piano Bar'], ['chorinho', 'Show'], ['choro', 'Show'],
]);

function inferType(text: string): PresentationType | undefined {
  if (/\bpiano\s+bar\b/i.test(text)) return 'Piano Bar';
  if (/\b(?:djs?|discotec(?:a|agem)|deejay)\b/i.test(text)) return 'DJ Set';
  if (/\b(?:show|jazz|bossa nova|big band|música instrumental|chorinho)\b/i.test(text)) return 'Show';
}

export function presentationCopy(eventType?: PresentationType, category?: string, ...evidence: string[]) {
  if (isPresentationType(eventType)) return presentations[eventType];

  const explicit = category?.trim();
  if (explicit) {
    const type = categories.get(explicit.toLowerCase());
    return type ? presentations[type] : { category: explicit, cta: 'Sobre o evento' };
  }

  if (/^lançamento/i.test(evidence[0] ?? '')) return { category: 'Livro', cta: 'Sobre o evento' };
  for (const text of evidence) {
    const type = inferType(text);
    if (type) return presentations[type];
  }
  return { category: 'Música', cta: 'Sobre o evento' };
}

export function agendaPresentation(name: string, eventType?: PresentationType, kind?: string, genres?: string) {
  const title = name.trim();
  const book = title.match(/^lançamento do livro\s+["“‘'«](.+?)["”’'»](?:\s*,?\s+(?:de\s+|[—–]\s*)(.+))?$/i);
  if (book) return { type: 'Lançamento de livro', title: `‘${book[1]}’${book[2] ? ` — ${book[2]}` : ''}` };

  const category = kind?.trim();
  const type = presentationCopy(eventType, category, title, genres ?? '').category;
  const without = (prefix: RegExp) => title.replace(prefix, '').trim() || title;
  if (type === 'DJ Set') {
    return { type, title: without(/^DJ Set\s*:\s*|^DJs?\.?\s+|\s+DJs?\.?$/gi) };
  }
  if (type === 'Piano Bar') {
    return { type, title: without(/^Piano Bar\s*(?::\s*|com\s+)/i) };
  }
  if (type === 'Show') {
    return { type: 'Show ao vivo', title: without(/^Show(?: ao vivo)?(?:\s*:\s*|\s+com\s+)/i) };
  }
  if (/^exposição\b/i.test(type)) {
    return { type: 'Exposição', title: without(/^Exposição\s*:\s*/i) };
  }
  return { type: type === 'Música' && !category ? 'Evento' : type, title };
}

export function agendaSupplement(type: string, genre: string) {
  const [category, ...description] = genre.split(' · ');
  const normalize = (value: string) => value.toLocaleLowerCase('pt-BR');
  const first = normalize(category ?? '');
  const redundant = first === normalize(type)
    || (type === 'DJ Set' && first === 'dj')
    || (type === 'Show ao vivo' && first === 'show')
    || (type === 'Piano Bar' && first === 'piano')
    || (type === 'Lançamento de livro' && /^livros?$/.test(first));
  if (redundant) return description.join(' · ');
  if (description[0] && (normalize(description[0]) === first || normalize(description[0]).startsWith(first + ' '))) return description.join(' · ');
  return genre === 'Música' && type === 'Evento' ? '' : genre;
}
