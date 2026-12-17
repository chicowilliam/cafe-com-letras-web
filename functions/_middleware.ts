// Pages Functions: URL compatibility and newsletter.
import {legalReview} from '../src/config/institutional.ts';
import {contentSecurityPolicy} from '../shared/security-policy.ts';
import { isIndexablePath, legacyRedirect, currentMenu } from '../shared/indexing.mjs';
import { robotsResponse } from '../shared/robots.ts';
import { handleNewsletter } from './_newsletter.mjs';
interface Context { request:Request;env?:{DEPLOY_ENV?:string;EGOI_API_KEY?:string;GA4_MEASUREMENT_ID?:string;CF_WEB_ANALYTICS_TOKEN?:string};next:()=>Promise<Response> }
const excludedRumCountries = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH GB'.split(' '));
const CANONICAL='https://cafecomletras.com.br';
const units=['Savassi','Liberdade'];
export async function onRequest(context:Context):Promise<Response>{
 const url=new URL(context.request.url);
 const official=url.hostname==='cafecomletras.com.br'&&url.protocol==='https:';
 const response=url.pathname==='/robots.txt'&&['GET','HEAD'].includes(context.request.method)
  ? robotsResponse(official)
  : await handle(context);const headers=new Headers(response.headers);
 if(['/','/liberdade/','/index.asp'].includes(new URL(context.request.url).pathname))headers.append('Vary','User-Agent');
 const candidate=context.env?.GA4_MEASUREMENT_ID?.trim()??'';
 const analyticsId=official&&/^G-[A-Z0-9]+$/.test(candidate)?candidate:'';
 const token=context.env?.CF_WEB_ANALYTICS_TOKEN?.trim()??'';
 const rumEnabled=official&&/^[a-f0-9]{32}$/i.test(token);
 if(url.pathname==='/api/web-analytics'){
  const country=(context.request as Request & {cf?:{country?:string}}).cf?.country;
  const allowed=rumEnabled&&country&&/^[A-Z]{2}$/.test(country)&&country!=='XX'&&!excludedRumCountries.has(country)&&context.request.headers.get('Sec-GPC')!=='1';
  const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
  return context.request.method==='GET'&&allowed ? Response.json({token},{headers}) : new Response(null,{status:204,headers});
 }
 let policy=analyticsId?contentSecurityPolicy
  .replace("script-src 'self'","script-src 'self' https://www.googletagmanager.com")
  .replace("connect-src 'self'","connect-src 'self' https://*.google-analytics.com https://www.googletagmanager.com")
  .replace("img-src 'self'","img-src 'self' https://*.google-analytics.com"):contentSecurityPolicy;
 if(rumEnabled)policy=policy
  .replace("script-src 'self'","script-src 'self' https://static.cloudflareinsights.com/beacon.min.js")
  .replace("connect-src 'self'","connect-src 'self' https://cloudflareinsights.com/cdn-cgi/rum");
 headers.set('Content-Security-Policy',policy);headers.set('X-Content-Type-Options','nosniff');headers.set('X-Frame-Options','DENY');headers.set('Referrer-Policy','strict-origin-when-cross-origin');
 headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
 const indexable=official&&response.status===200&&isIndexablePath(url.pathname);
 if(indexable)headers.delete('X-Robots-Tag');else headers.set('X-Robots-Tag','noindex, nofollow');
 let body:BodyInit|null=response.body;
 const isHtml = headers.get('Content-Type')?.includes('text/html');
 if (isHtml && rumEnabled) headers.append('Cache-Control','no-transform');
 if (isHtml) headers.set('Content-Security-Policy-Report-Only', policy.replace("object-src 'self'", "object-src 'none'"));
 if(isHtml&&context.request.method!=='HEAD'){
  body=(await response.text()).replace(/(<meta\s+name="robots"\s+content=")[^"]*(")/i,`$1${indexable?'index, follow, max-image-preview:large':'noindex, nofollow'}$2`)
   .replace('data-web-analytics=""',`data-web-analytics="${rumEnabled?'enabled':''}"`)
   .replace('data-ga4=""',`data-ga4="${analyticsId}"`)
   .replace(/data-production="(?:true|false)"/,`data-production="${official?'true':'false'}"`);
  headers.delete('Content-Length');headers.delete('ETag');
 }
 return new Response(context.request.method==='HEAD'?null:body,{status:response.status,statusText:response.statusText,headers});
}
async function handle(context:Context):Promise<Response>{
 const {request}=context;const url=new URL(request.url);const p=url.pathname;
 const headers=new Headers({'Cache-Control':'no-store'});
 if(url.hostname!=='cafecomletras.com.br')headers.set('X-Robots-Tag','noindex, nofollow');
 const response=(text:string,status:number)=>new Response(text,{status,headers:new Headers([...headers,['Content-Type','text/plain; charset=utf-8']])});
 const redirect=(target:string,status=301,unit?:string)=>{const h=new Headers(headers);h.set('Location',target);if(unit&&url.searchParams.has('unity'))h.append('Set-Cookie',`unity=${unit}; Path=/; Max-Age=604800; SameSite=Lax${url.protocol==='https:'?'; Secure':''}`);return new Response(null,{status,headers:h});};
 if(url.hostname==='cafecomletras.com.br'&&url.protocol==='http:')return redirect(CANONICAL+p+url.search);
 if(url.hostname==='cafe-com-letras-pages.pages.dev')return redirect(CANONICAL+p+url.search);
 if(url.hostname==='www.cafecomletras.com.br')return redirect(CANONICAL+p+url.search);
 if(url.hostname==='m.cafecomletras.com.br')return redirect(CANONICAL+(p.startsWith('/m/')?p:'/m'+p)+url.search);
 if(url.hostname==='linktree.cafecomletras.com.br')return redirect(CANONICAL+(p.startsWith('/linktree/')?p:'/linktree'+p)+url.search);
 let decoded:string;try{decoded=decodeURIComponent(p);}catch{return response('Endereço inválido.',400);}
 if(/[\u0000-\u001f\\]/.test(decoded)||decoded.split('/').some(x=>x==='..'))return response('Endereço inválido.',400);
 if(/^\/(admin|system|novostalentos|concurso-[^/]+)(\/|$)/i.test(decoded)||/\.(sql|ini|config|bak|ps1)$/i.test(decoded)){headers.set('X-Robots-Tag','noindex');return response('Não encontrado.',404);}
 if(url.hostname==='cafecomletras.com.br'&&!legalReview.approved&&/^\/(politica-de-privacidade|politica-de-cookies|termos-de-uso)(?:\/|\.html|$)/i.test(decoded))return response('Documento em revisão; publicação ainda não autorizada.',404);
 if(['GET','HEAD'].includes(request.method)){
  const target=legacyRedirect(p);
  if(target){
   const destination=new URL(target,CANONICAL);
   destination.search=url.search;
   return redirect(destination.pathname+destination.search+destination.hash);
  }
  if(/^\/evento\/?$/.test(p))return response('Evento não encontrado. Consulte /programacao/.',404);
 }
 if(p==='/api/newsletter')return handleNewsletter(request,context.env?.EGOI_API_KEY);
 if(!['GET','HEAD'].includes(request.method))return response('Este envio depende de um serviço ainda não habilitado.',503);
 const cookie=/(?:^|;\s*)unity=(Savassi|Liberdade)(?:;|$)/.exec(request.headers.get('cookie')||'')?.[1];
 const requested=url.searchParams.get('unity');if(requested&&!units.includes(requested))return response('Unidade inválida.',400);
 const unit=requested||(p.includes('/liberdade/')?'Liberdade':(p.endsWith('.asp')||url.searchParams.has('section'))?cookie||'Savassi':'Savassi');
 const base=unit==='Liberdade'?'/liberdade/':'/';const mobileBase=unit==='Liberdade'?'/m/liberdade/':'/m/';
 const designAlias=/^\/(index|gastronomia|programacao|evento|livraria|casa|celular)\.html$/.exec(p);
 if(designAlias)return redirect(designAlias[1]==='index'?'/':'/'+designAlias[1]+'/',301);
 const aliases:Record<string,string>={'/liberdade/index.asp':'/liberdade/','/m/liberdade/index.asp':'/m/liberdade/','/linktree/index.asp':'/linktree/','/delivery/index.asp':'/delivery/'};
 if(aliases[p])return redirect(aliases[p]);
 const section=url.searchParams.get('section'),subsection=url.searchParams.get('subsection')||'all';
 if(section&&section!=='menu')return response('Seção inválida.',400);
 if(section==='menu'&&!['all','wine','dessert'].includes(subsection))return response('Cardápio inválido.',400);
 if(/^\/ajax\/(calendar|menu|menu-card)\.asp$/i.test(p)){
  const retained=new URLSearchParams();for(const key of ['date','calendar']){const v=url.searchParams.get(key);if(v&&/^\d{8}$/.test(v))retained.set(key,v);}
  return redirect(base+(retained.size?'?'+retained:'')+(p.includes('calendar')?'#part2':'#part1'),301,unit);
 }
 if(p.startsWith('/ajax/')||p==='/talk-to-us.asp'){headers.set('X-Robots-Tag','noindex');return response('Funcionalidade indisponível neste ambiente estático.',p.startsWith('/ajax/')?404:503);}
 if(p==='/index-cardapios.asp')return redirect(base+'cardapiodigital/',301,unit);
 if(p.endsWith('/cardapiodigital/index.asp'))return redirect(base+'cardapiodigital/',301,unit);
 const legacy=['/','/index.asp','/m','/m/','/m/index.asp','/m/liberdade/','/liberdade/'].includes(p);
 if(legacy){
  if(section==='menu'&&unit==='Savassi'&&subsection!=='wine')return redirect(subsection==='dessert'?'/gastronomia/#sobremesas':currentMenu,301,unit);
  if(section==='menu')return redirect((unit==='Liberdade'?'/liberdade':'')+({all:'/cardapio/',wine:'/carta-de-vinhos/',dessert:'/sobremesas/'}[subsection]||'/cardapio/'),301,unit);
  if(unit==='Savassi'&&p.startsWith('/m')&&!section)return redirect('/'+url.hash,301,unit);
  const isMobile=p.startsWith('/m');const target=isMobile?mobileBase:base;
  if(requested||p.endsWith('.asp')||p==='/m'||p!==target)return redirect(target,301,unit);
  if(unit==='Liberdade'&&!isMobile&&/Android|iPhone|iPod|Windows Phone|Mobile/i.test(request.headers.get('user-agent')||''))return redirect(mobileBase,302,unit);
 }
 return context.next();
}
