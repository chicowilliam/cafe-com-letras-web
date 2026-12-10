import {galleryVisitCopy,renderGallerySection} from '../src/lib/home-culture.ts';
// Destaques "Em cartaz" da home: cada card leva a uma página sobre o próprio conteúdo do destaque,
// nunca à Programação geral. Show único → página do artista (mesmo link da agenda); festival → /festivais/<slug>/.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {agendaPresentation,agendaSupplement,presentationCopy} from '../src/lib/event-presentation.ts';
import {bhNow,homeSignature,pickHome,renderTodayAtCafe,renderV2Stage} from '../src/lib/home-stage.ts';

const strip=s=>s.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const home=await readFile(new URL('../src/design/claude/index.html',import.meta.url),'utf8');
const agenda=await readFile(new URL('../src/design/claude/programacao.html',import.meta.url),'utf8');

const events=new Map();
for(const m of agenda.matchAll(/<a href="([^"]+)"[^>]*data-event-row[^>]*>([\s\S]*?)<\/a>/g)){
 const title=m[2].match(/font-weight:700;font-size:19px;line-height:1\.3">([\s\S]*?)<\/span><span style="font-size:14px/);
 if(title) events.set(strip(title[1]).replace(/ · \d{2}\/\d{2}\/\d{4}$/,''),m[1]);
}
const festivals=JSON.parse(await readFile(new URL('../src/data/festivals.json',import.meta.url),'utf8'));
const section=home.match(/<section id="em-cartaz"[\s\S]*?<\/section>/)?.[0];
assert.ok(section,'seção Em cartaz não encontrada');
let checked=0;
for(const m of section.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)){
 const title=m[2].match(/<div class="h3"[^>]*>([\s\S]*?)<\/div>/);
 if(!title) continue;
 assert.notEqual(m[1].split('#')[0],'/programacao/',`Destaque "${strip(title[1])}" aponta para a Programação geral; deve levar à página do próprio conteúdo`);
 const festival=festivals.find(f=>f.title===strip(title[1]));
 if(festival){assert.equal(m[1],`/festivais/${festival.slug}/`);checked++;continue;}
 const target=events.get(strip(title[1]));
 if(!target||target==='/programacao/#agenda') continue;
 assert.equal(m[1],target,`Destaque "${strip(title[1])}" deve levar a ${target}, não a ${m[1]}`);
 checked++;
}
console.log(`home-destaques: ${checked} destaque(s) ligados à página do evento`);

// Tipo do evento prevalece sobre categoria do artista e indícios no texto.
for(const [type,cta] of [['DJ Set','Sobre o DJ Set'],['Show','Sobre o show'],['Piano Bar','Sobre o Piano Bar']]){
 assert.deepEqual(presentationCopy(type,'Jazz','DJ convidado'),{category:type,cta});
}
assert.equal(presentationCopy(undefined,'DJ','Rafa Jazz').category,'DJ Set');
assert.equal(presentationCopy(undefined,'Jazz','DJ convidado').category,'Show');
assert.equal(presentationCopy(undefined,'Piano Bar','Jazz ao vivo').category,'Piano Bar');
assert.equal(presentationCopy(undefined,'Livro','DJ convidado').cta,'Sobre o evento');
assert.equal(presentationCopy(undefined,undefined,'Happy Fitz Big Band').category,'Show');
assert.equal(presentationCopy(undefined,undefined,'Quarteto','bossa nova').category,'Show');
assert.equal(presentationCopy(undefined,undefined,'Artista convidado','','Especial de discotecagem').category,'DJ Set');
assert.equal(presentationCopy(undefined,undefined,'Piano Bar com Gabruga').category,'Piano Bar');

const source=JSON.parse(await readFile(new URL('../src/data/public-source.json',import.meta.url),'utf8'));
const stageArtists=new Map(source.artists.map(artist=>[artist.artist_id,artist]));
const music=source.events.find(event=>event.calendar_unity===1&&event.calendar_date==='20261202');
const book=source.events.find(event=>event.calendar_unity===1&&event.calendar_date==='20261201');
assert.ok(music&&book);
const stateAt=(instant,events=[music,book])=>pickHome(events,bhNow(new Date(instant)),stageArtists);
const highlight=state=>renderV2Stage(state,stageArtists);
const musicToday=stateAt('2026-12-03T01:00:00Z');
assert.match(highlight(musicToday),/No palco/);
assert.match(highlight(musicToday),/\/artistas\/michael-eckroth-quarteto\//);
const afterMidnight=stateAt('2026-12-03T03:00:00Z');
assert.notEqual(homeSignature(musicToday),homeSignature(afterMidnight));
for(const day of [afterMidnight,stateAt('2026-12-02T00:00:00Z')]){
 const html=highlight(day);
 assert.match(html,/Exposições[\s\S]+sopro-creme\.png[\s\S]+>a galeria do café</);
 assert.match(html,/Re\(parar\)/);
 assert.match(html,/Foto: Vini Souza, série Peso/);
 assert.match(html,/\/artistas\/vini-souza\//);
}
const gap=highlight(stateAt('2027-01-19T16:00:00Z',[]));
assert.match(gap,/Próximas atrações[\s\S]+href="\/programacao\/">Programação completa/);
assert.doesNotMatch(gap,/palco-sopro|Programação do Café/);
const nextExhibition=highlight(stateAt('2027-01-21T16:00:00Z',[]));
assert.match(nextExhibition,/Para eu Não Me Doer[\s\S]+Petchó Silveira e Luiza Azam/);
assert.match(nextExhibition,/<cite>Abraço<\/cite>, de Luiza Azam/);

// Destaque independente: duas atrações no dia, retiradas quando termina a janela da casa.
const weekend=source.events.filter(event=>event.calendar_unity===1&&['20261205','20261206'].includes(event.calendar_date));
const saturday=stateAt('2026-12-05T15:00:00Z',weekend);
assert.equal(saturday.musicHighlights.length,2);
assert.match(highlight(saturday),/Marilton Borges[\s\S]+Pied/);
const endOfShow=stateAt('2026-12-05T19:00:00Z',weekend);
assert.equal(endOfShow.musicHighlights.length,1);
assert.match(highlight(endOfShow),/Pied/);
const afterLast=stateAt('2026-12-06T01:30:00Z',weekend);
assert.equal(afterLast.musicHighlights[0]?.calendar_date,'20261206');
const nextShow=highlight(stateAt('2027-01-20T01:30:00Z',weekend.map(event=>({...event,calendar_date:event.calendar_date==='20261205'?'20270119':'20270120'}))));
assert.match(nextShow,/20\/01\/2027/);
assert.doesNotMatch(nextShow,/Hoje|Marilton|Pied/);

// A abertura mostra a atração ativa ou a próxima do mesmo dia, e depois os horários da casa.
const todayAtCafe = (instant, events = [music, book]) =>
  renderTodayAtCafe(stateAt(instant, events), stageArtists);
assert.match(todayAtCafe('2026-12-02T16:00:00Z'), /<time datetime="20:00">20h<\/time>/);
assert.match(todayAtCafe('2026-12-03T01:00:00Z'), /href="\/artistas\/michael-eckroth-quarteto\//);
assert.match(todayAtCafe('2026-12-03T01:00:00Z', [music, {...music, calendar_id: -1, calendar_time: '2100'}]), /<time datetime="20:00">20h<\/time>/);
assert.match(todayAtCafe('2026-12-03T01:00:00Z', [{...music, calendar_artist: -1}]), /<div class="opening-today-entry"[^>]*><strong>Programação do Café/);
assert.match(todayAtCafe('2026-12-03T01:00:00Z', []), /das 12h às 23h/);
assert.match(todayAtCafe('2026-12-03T02:30:00Z'), /Casa aberta das 12h às 23h/);
assert.match(todayAtCafe('2026-12-06T03:00:00Z', weekend), /<time datetime="18:30">18h30<\/time>/);
assert.match(todayAtCafe('2026-12-07T02:30:00Z', weekend), /das 12h às 22h/);

const firstSaturday = todayAtCafe('2026-12-05T17:00:00Z', weekend);
assert.match(firstSaturday, /data-opening-event="\d+" href="[^"]+">[\s\S]*?13h30[\s\S]*?data-opening-event="\d+" inert[\s\S]*?20h/);
assert.equal((todayAtCafe('2026-12-05T21:00:00Z', weekend).match(/data-opening-event=/g) ?? []).length, 1);

for (const [name, eventType, kind, type, title] of [
 ['Daydreaming', undefined, 'Jazz', 'Show ao vivo', 'Daydreaming'],
 ['Choro Amoroso', undefined, 'Show', 'Show ao vivo', 'Choro Amoroso'],
 ['Palomita DJ', undefined, 'DJ', 'DJ Set', 'Palomita'],
 ['DJ Leo Oliveira', undefined, 'DJ', 'DJ Set', 'Leo Oliveira'],
 ['DJ Set: Palomita', 'DJ Set', undefined, 'DJ Set', 'Palomita'],
 ['Piano Bar com Emílio Castilho', 'Piano Bar', undefined, 'Piano Bar', 'Emílio Castilho'],
 ['Lançamento do Livro "O Livro" de Ana', undefined, 'Livro', 'Lançamento de livro', '‘O Livro’ — Ana'],
 ['Lançamento do Livro "O Livro"', undefined, 'Livro', 'Lançamento de livro', '‘O Livro’'],
 ['Bossa Nova na Savassi', 'Show', undefined, 'Show ao vivo', 'Bossa Nova na Savassi'],
 ['Re(parar)', undefined, 'Exposição', 'Exposição', 'Re(parar)'],
 ['Atividade sem categoria', undefined, undefined, 'Evento', 'Atividade sem categoria'],
]) assert.deepEqual(agendaPresentation(name, eventType, kind), {type, title});
assert.equal(agendaSupplement('Show ao vivo', 'Bossa Nova · repertório de Marcos Valle'), 'Bossa Nova · repertório de Marcos Valle');
assert.equal(agendaSupplement('DJ Set', 'DJ · jazz e música eletrônica'), 'jazz e música eletrônica');
assert.equal(agendaSupplement('Piano Bar', 'Piano Bar'), '');

const galleryInDecember = renderGallerySection('20261208');
assert.match(galleryInDecember, /Galeria Sopro/);
assert.match(galleryInDecember, /\/artistas\/vini-souza\/[\s\S]+\/exposicoes\/para-eu-nao-me-doer\//);
assert.ok(galleryInDecember.includes(galleryVisitCopy));
assert.match(galleryInDecember, /\/programacao\/#em-cartaz/);
assert.doesNotMatch(renderGallerySection('20270119'), /id="exposicao-atual"/);
assert.match(renderGallerySection('20270121'), /id="exposicao-atual">Em exposição[\s\S]+Para eu Não Me Doer/);
assert.equal(renderGallerySection('20270322'), '');
