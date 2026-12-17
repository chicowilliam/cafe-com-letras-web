import type { PageSnapshot } from './types';
import {publicData,getUnitId} from './data';
import {origin,pagePath,unitPath} from './routes';
import {mapsUrl,reservationUrl} from '../config/visit';
import {whatsapp} from '../config/whatsapp';
import {sanitizeRichText} from './sanitize';
import {legacyRedirect} from '../../shared/indexing.mjs';

export function plain(text:string){return sanitizeRichText(text).replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();}

export const shareImage = origin+'/img/share/cafe-com-letras.jpg';
const organization = {'@type':'Organization','@id':origin+'/#organization',name:'Café com Letras',url:origin+'/',
 logo:origin+'/design-v2/logo-white.png',
 sameAs:['https://www.instagram.com/cafe_com_letras/','https://www.youtube.com/@cafecomletrastv']};
const website = {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Café com Letras',
 publisher:{'@id':organization['@id']},inLanguage:'pt-BR'};
const openingHoursSpecification=[
 {'@type':'OpeningHoursSpecification',dayOfWeek:['Sunday','Monday','Tuesday'],opens:'12:00',closes:'22:00'},
 {'@type':'OpeningHoursSpecification',dayOfWeek:['Wednesday','Thursday','Friday','Saturday'],opens:'12:00',closes:'23:00'},
];
export function pageGraph(canonical:string,title:string,description:string,parent?:{name:string;path:string}){
 const webpage:Record<string,unknown>={'@type':'WebPage','@id':canonical+'#webpage',url:canonical,name:title,description,
  isPartOf:{'@id':website['@id']},inLanguage:'pt-BR'};
 if(canonical===origin+'/')return [webpage];
 const trail=[{name:'Café com Letras',item:origin+'/'},...(parent?[{name:parent.name,item:origin+parent.path}]:[]),{name:title,item:canonical}];
 const breadcrumb={'@type':'BreadcrumbList','@id':canonical+'#breadcrumb',
  itemListElement:trail.map((item,index)=>({'@type':'ListItem',position:index+1,...item}))};
 webpage.breadcrumb={'@id':breadcrumb['@id']};
 return [webpage,breadcrumb];
}

export function seoFor(page:PageSnapshot){
 const unitId=getUnitId(page.unit),config=publicData.configs.find(c=>c.config_unity===unitId);
 const savassi=page.unit==='Savassi';
 const kindTitle:Record<string,string>={all:'Cardápio Completo',wine:'Carta de Vinhos',dessert:'Sobremesas',linktree:'Links oficiais',delivery:'Delivery',digital:'Arquivo de cardápios digitais'};
 const title=`${kindTitle[page.kind]?kindTitle[page.kind]+' · ':''}Café com Letras${['linktree','delivery'].includes(page.kind)?'':' '+page.unit}`;
 const route=pagePath(page.key);
 const canonical=origin+(page.kind==='mobile'?unitPath(page.unit):(legacyRedirect(route)?.split('#')[0]??route));
 const description=!savassi?'Arquivo da unidade Liberdade do Café com Letras em Belo Horizonte. A unidade está sem atendimento segundo o cadastro da casa.':
  ({all:'Cardápio do Café com Letras Savassi, em Belo Horizonte.',wine:'Consulte a carta de vinhos do Café com Letras Savassi, em Belo Horizonte.',dessert:'Sobremesas do Café com Letras Savassi, em Belo Horizonte.',delivery:'Arquivo de opções de delivery do Café com Letras Savassi, em Belo Horizonte. Consulte o iFood para o cardápio vigente.',digital:'Acervo de cardápios digitais do Café com Letras Savassi.',linktree:'Links oficiais do Café com Letras Savassi para reservas, cardápio, programação e redes sociais.'} as Record<string,string>)[page.kind]??
  'Restaurante, livraria, música ao vivo e exposições na Savassi, em Belo Horizonte.';
 const graph:Record<string,unknown>[]=[organization,website,...pageGraph(canonical,title,description)];
 if(config){
  const addresses=[config.config_address_1,config.config_address_2,config.config_address_3].map(plain);
  const street=addresses.find(a=>/^(rua|praça|avenida|av\.)/i.test(a));
  const restaurant:Record<string,unknown>={'@type':['Restaurant','LocalBusiness'],'@id':origin+unitPath(page.unit)+'#restaurant',
   name:'Café com Letras '+page.unit,url:origin+unitPath(page.unit),image:shareImage,parentOrganization:{'@id':organization['@id']},
   address:{'@type':'PostalAddress',streetAddress:street,addressLocality:'Belo Horizonte',addressRegion:'MG',addressCountry:'BR'}};
  if(savassi)Object.assign(restaurant,{
   telephone:'+'+whatsapp.number, openingHoursSpecification, hasMap:mapsUrl, hasMenu:origin+'/gastronomia/#cardapio',
   acceptsReservations:reservationUrl.split('?')[0], sameAs:organization.sameAs,
  });
  else restaurant.additionalProperty={'@type':'PropertyValue',name:'Situação da unidade',value:plain(config.config_time_1)};
  graph.push(restaurant);
  const webpage=graph.find(node=>node['@type']==='WebPage');
  if(webpage)webpage.about={'@id':restaurant['@id']};
 }
 return {title,description,canonical,schema:{'@context':'https://schema.org','@graph':graph}};
}
