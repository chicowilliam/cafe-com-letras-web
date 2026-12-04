const saoPaulo = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function bhNow(value = new Date()) {
  const parts = Object.fromEntries(saoPaulo.formatToParts(value).map(part => [part.type, part.value]));
  return { day: `${parts.year}${parts.month}${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

export const isUpcoming = (day: string, today: string) => day >= today;

// São Paulo's calendar day changes at a minute boundary.
export function watchAgendaDay(refresh: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function update() {
    clearTimeout(timer);
    refresh();
    timer = setTimeout(update, 60_000 - Date.now() % 60_000);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') update();
  });
  window.addEventListener('pageshow', update);
  update();
}
