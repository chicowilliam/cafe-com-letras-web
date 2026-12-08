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

export function agendaTitle(name: string, eventType?: PresentationType, kind?: string, genres?: string) {
  const title = name.trim();
  const book = title.match(/^lançamento do livro\s+["“‘'«](.+?)["”’'»](?:\s+(?:de\s+|[—–]\s*)(.+))?$/i);
  if (book) return `Lançamento do livro ‘${book[1]}’${book[2] ? ` — ${book[2]}` : ''}`;

  const category = kind?.trim();
  if (!eventType && /^exposição\b/i.test(category ?? '')) {
    return /^exposição\b/i.test(title) ? title : `${category}: ${title}`;
  }
  if ((!eventType || eventType === 'Show') && /^bossa nova$/i.test(category ?? '')) {
    return /\bbossa nova\b/i.test(title) ? title : `Bossa Nova: ${title}`;
  }

  const type = presentationCopy(eventType, category, title, genres ?? '').category;
  if (type === 'DJ Set') {
    if (/^DJ Set\s*:/i.test(title)) return title;
    const artist = title.replace(/^DJs?\.?\s+|\s+DJs?\.?$/gi, '');
    return `DJ Set: ${artist}`;
  }
  if (type === 'Piano Bar') {
    return /^Piano Bar\b/i.test(title) ? title : `Piano Bar com ${title}`;
  }
  if (type === 'Show') {
    return /^(?:Show\b|Bossa Nova\b)/i.test(title) ? title : `Show ao vivo: ${title}`;
  }
  return title;
}
