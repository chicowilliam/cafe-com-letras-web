import {renderGallerySection} from '../lib/home-culture';
import { watchAgendaDay } from '../lib/agenda-date';
// Atualiza "No palco" e "Esta semana" da home pela data de Belo Horizonte,
// para a virada da meia-noite não depender de um novo deploy.
import {addDays,bhNow,homeSignature,pickHome,renderMobileStage,renderMobileWeek,renderTodayAtCafe,renderV2Stage,renderV2Week,renderStage,renderWeek,type HomeState,type StageArtist,type StageEvent} from '../lib/home-stage';
import monthIndex from '../data/calendar-months.json';

interface Chunk {events:StageEvent[];artists:StageArtist[]}
const cache=new Map<string,Promise<Chunk|null>>();
function month(key:string){
 if(!monthIndex.savassi.includes(key))return Promise.resolve(null);
 let request=cache.get(key);
 if(!request){
  request=fetch(`/data/calendar/savassi/${key}.json`).then(r=>r.ok?r.json() as Promise<Chunk>:null).catch(()=>null);
  cache.set(key,request);
  void request.then(chunk=>{if(!chunk)cache.delete(key);});
 }
 return request;
}
const renderers:Record<string,(state:HomeState,artists:Map<number,StageArtist>, element:HTMLElement)=>string>={openingToday:renderTodayAtCafe,stage:renderStage,week:renderWeek,mstage:renderMobileStage,mweek:renderMobileWeek,v2stage:renderV2Stage,v2week:renderV2Week,gallerysection:(state, _artists, element)=>renderGallerySection(state.today, element.dataset.artistBio)};

async function refresh(){
 const now=bhNow();
 const current=now.day.slice(0,6);
 const editorial=!!document.querySelector('[data-home="v2stage"]');
 const keys=[...new Set([current,addDays(now.day,6).slice(0,6),...(editorial?[]:[addDays(now.day,40).slice(0,6)])])];
 const chunks=await Promise.all(keys.map(month));
 if(bhNow().day!==now.day || (!chunks[0]&&monthIndex.savassi.includes(current)))return;
 const events=chunks.flatMap(c=>c?.events??[]);
 const artists=new Map(chunks.flatMap(c=>c?.artists??[]).map(a=>[a.artist_id,a]));
 let state=pickHome(events,now,artists);
 if(editorial&&!state.musicHighlights.length){
  // O próximo show pode estar além dos meses usados pela agenda resumida.
  for(const key of monthIndex.savassi.filter(key=>key>current&&!keys.includes(key))){
   const chunk=await month(key);
   if(!chunk)break;
   events.push(...chunk.events);
   for(const artist of chunk.artists)artists.set(artist.artist_id,artist);
   state=pickHome(events,now,artists);
   if(state.musicHighlights.length)break;
  }
 }
 if(bhNow().day!==now.day||bhNow().minutes!==now.minutes)return;
 const sig=homeSignature(state);
 for(const element of document.querySelectorAll<HTMLElement>('[data-home]')){
  const render=renderers[element.dataset.home??''];
  const key=element.dataset.home;
  const stamp=key==='openingToday'?state.today+':'+state.openingEvents.map(event=>event.calendar_id).join(','):key==='gallerysection'?state.today:sig;
  if(!render||element.dataset.homeSig===stamp)continue;
  if(key==='openingToday'&&element.contains(document.activeElement))continue;
  const next=render(state,artists,element);
  const active=document.activeElement;
  const href=active instanceof HTMLAnchorElement&&element.contains(active)?active.getAttribute('href'):null;
  if(element.innerHTML!==next)element.innerHTML=next;
  if(href){
   const target=[...element.querySelectorAll('a')].find(a=>a.getAttribute('href')===href)??element.querySelector('a');
   target?.focus({preventScroll:true});
  }
  element.dataset.homeSig=stamp;
 }
}

export function initHome(){
 watchAgendaDay(() => void refresh());
}
