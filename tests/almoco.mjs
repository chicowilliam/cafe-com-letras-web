// Almoço executivo: dados válidos e escolha do dia pela hora de Belo Horizonte.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sugestoesVigentes,renderSugestaoSecao,renderSugestaoHome,renderV2Sugestao,ORDEM} from '../src/lib/sugestao.ts';
import {agoraBH,pickAlmoco,almocoStatus,almocoHorario,renderAlmocoSemana,renderAlmocoHome,renderAlmocoMobile,renderV2Almoco} from '../src/lib/almoco.ts';

const data=JSON.parse(await readFile(new URL('../src/data/almoco-executivo.json',import.meta.url),'utf8'));
const seen=new Set();
for(const d of data.dias){
 assert.match(d.data,/^\d{4}-\d{2}-\d{2}$/,`data inválida: ${d.data}`);
 assert.ok(!seen.has(d.data),`dia repetido: ${d.data}`);
 seen.add(d.data);
 const wd=new Date(`${d.data}T12:00:00Z`).getUTCDay();
 assert.ok(wd>=1&&wd<=5,`${d.data} não é dia útil (o almoço executivo é de segunda a sexta)`);
 if(d.feriado){assert.equal(typeof d.feriado,'string');continue;}
 for(const key of ['menuDoDia','executivo','vegano']) assert.ok(d[key],`${d.data}: falta ${key}`);
 for(const key of ['entrada','principal','sobremesa']) assert.ok(d.menuDoDia[key]?.trim(),`${d.data}: Menu do Dia sem ${key}`);
 for(const p of [d.menuDoDia,d.executivo,d.vegano]) assert.ok(typeof p.preco==='number'&&p.preco>0,`${d.data}: preço inválido`);
 assert.ok(d.executivo.prato.trim()&&d.vegano.prato.trim(),`${d.data}: prato vazio`);
}

const fixture={dias:[
 ...['2026-11-23','2026-11-24','2026-11-25','2026-11-26','2026-11-27'].map((data,i)=>({data,menuDoDia:{preco:60+i,entrada:'E'+i,principal:'P'+i,sobremesa:'S'+i},executivo:{prato:'X'+i,preco:44},vegano:{prato:'V'+i,preco:49}})),
 {data:'2026-12-07',menuDoDia:{preco:70,entrada:'e',principal:'p',sobremesa:'s'},executivo:{prato:'x',preco:44},vegano:{prato:'v',preco:49}},
 {data:'2026-12-08',feriado:'Imaculada Conceição'},
 {data:'2026-12-09',menuDoDia:{preco:70,entrada:'e',principal:'p9',sobremesa:'s'},executivo:{prato:'x',preco:44},vegano:{prato:'v',preco:49}},
]};
const at=(day,h,m=0)=>pickAlmoco(fixture,{day,minutes:h*60+m});

assert.equal(at('20261123',12).dia?.data,'2026-11-23');
assert.equal(almocoStatus(at('20261123',0)),'Hoje, a partir das 12h');
assert.equal(almocoStatus(at('20261123',12)),'Servido agora, até as 15h');
assert.equal(at('20261127',14,59).dia?.data,'2026-11-27');
assert.equal(at('20261127',14,59).proximo,false);
// A partir das 15h: o próximo dia de almoço, sinalizado (pula fim de semana e feriado).
const next=at('20261123',15);
assert.equal(next.dia?.data,'2026-11-24'); assert.equal(next.proximo,true);
assert.equal(almocoStatus(next),'Almoço de amanhã, das 12h às 15h');
assert.equal(almocoHorario(next),'Almoço de amanhã, 12h às 15h');
assert.match(renderAlmocoSemana(next),/aria-selected="true"[^>]*data-almoco-tab="2026-11-24"/);
assert.match(renderAlmocoMobile(next),/Almoço de amanhã/);
// Fim de semana (sexta a partir das 15h, sábado e domingo): Sugestão do Chef, sem próximo almoço.
for(const [day,h] of [['20261204',15],['20261204',22],['20261205',10],['20261206',20]]) assert.equal(at(day,h).dia,undefined,day);
assert.equal(at('20261207',0).dia?.data,'2026-12-07');
assert.equal(at('20261207',15).dia?.data,'2026-12-09','feriado cadastrado deve ser pulado');
assert.equal(at('20261207',15).week.length,3);
assert.equal(almocoStatus(at('20261207',15)),'Almoço de quarta (09/12), das 12h às 15h');
// Sem cardápio cadastrado para o próximo dia: volta à sugestão do chef.
for(const [day,h,m] of [['20261127',15,0],['20261128',12,0],['20261129',12,0],['20261130',12,0],['20261209',15,0]]){
 const state=at(day,h,m);
 assert.equal(state.dia,undefined,day);
 assert.equal(renderAlmocoHome(state),'');
 assert.equal(renderAlmocoSemana(state),'');
}

const option={executivo:{prato:'Opção do dia',preco:44}};
const calendar={dias:['2026-04-03','2026-04-21','2026-06-04','2026-02-17','2026-11-28','2026-11-29','2026-12-08','2026-12-31','2027-01-01','2027-01-04','2027-03-26'].map(data=>({data,...option}))};
for(const day of ['20260403','20260421','20261128','20261129','20270101','20270326']){
 assert.notEqual(pickAlmoco(calendar,{day,minutes:720}).dia?.data,`${day.slice(0,4)}-${day.slice(4,6)}-${day.slice(6)}`,day);
}
for(const day of ['20260217','20260604','20261208','20261231','20270104']){
 assert.ok(pickAlmoco(calendar,{day,minutes:720}).dia,day);
}
assert.equal(pickAlmoco({dias:[{data:'2026-11-23',executivo:{prato:' ',preco:0}}]},{day:'20261123',minutes:720}).dia,undefined);

const local=(instant)=>pickAlmoco(fixture,agoraBH(new Date(instant)));
assert.equal(local('2026-11-23T11:59:59+09:00').dia,undefined); // domingo à noite em BH
assert.equal(local('2026-11-23T12:00:00+09:00').dia?.data,'2026-11-23');
assert.equal(local('2026-11-28T02:59:00+09:00').dia?.data,'2026-11-27');
assert.equal(local('2026-11-28T03:00:00+09:00').dia,undefined);

// Abas: só o dia de serviço visível.
const html=renderAlmocoSemana(at('20261125',9));
assert.equal((html.match(/role="tabpanel"/g)??[]).length,5);
assert.equal((html.match(/role="tabpanel"[^>]*hidden/g)??[]).length,4);
assert.match(html,/aria-selected="true"[^>]*data-almoco-tab="2026-11-25"/);
const homeV2=renderV2Almoco(at('20261125',12));
for(const [anchor,label] of [['executivo-menu-do-dia','Menu do Dia'],['executivo-tradicional','Executivo'],['executivo-vegano','Executivo vegano']]){
 assert.ok(homeV2.includes(`href="/gastronomia/#${anchor}">${label}</a>`));
 assert.equal(html.split(`id="${anchor}"`).length,2,`âncora duplicada ou ausente: ${anchor}`);
}
assert.match(homeV2,/Executivo vegano<\/a><span class="vegan-badge" data-vegan>Vegano<\/span>/);
assert.match(homeV2,/<span class="preco">R\$ 62<\/span><dl[^>]+>[\s\S]*?<dt>Entrada<\/dt><dd>E2<\/dd>[\s\S]*?<dt>Prato principal<\/dt><dd>P2<\/dd>[\s\S]*?<dt>Sobremesa<\/dt><dd>S2<\/dd>/);
const partial=pickAlmoco({dias:[{data:'2026-11-25',menuDoDia:{preco:62,entrada:' E2 ',sobremesa:'  '}}]},{day:'20261125',minutes:720});
assert.match(renderV2Almoco(partial),/<dt>Entrada<\/dt><dd>E2<\/dd>/);
assert.doesNotMatch(renderV2Almoco(partial),/<dt>(Prato principal|Sobremesa)<\/dt>/);
// Destaque da home traz as três opções com preço.
const mobile=renderAlmocoMobile(at('20261123',12));
for(const text of ['Menu do Dia','P0','R$ 60','X0','R$ 44','V0','R$ 49']) assert.ok(mobile.includes(text),`home no celular sem "${text}"`);

console.log(`almoco: ${data.dias.length} dia(s) de cardápio válidos; regras de horário, fim de semana e feriado ok`);

// Sugestões do chef: um ou mais conjuntos, dados válidos, etapas na ordem e validade por período.
const sugData=JSON.parse(await readFile(new URL('../src/data/sugestao-do-chef.json',import.meta.url),'utf8'));
assert.ok(Array.isArray(sugData.conjuntos)&&sugData.conjuntos.length,'sem conjuntos de sugestão do chef');
const day=d=>d.replaceAll('-','');
for(const sug of sugData.conjuntos){
 assert.ok(sug.nome?.trim(),'sugestão sem nome');
 assert.match(sug.inicio,/^\d{4}-\d{2}-\d{2}$/);
 if(sug.fim!==undefined){assert.match(sug.fim,/^\d{4}-\d{2}-\d{2}$/); assert.ok(sug.inicio<=sug.fim);}
 for(const key of Object.keys(sug.etapas)) assert.ok(ORDEM.some(([k])=>k===key),`etapa desconhecida: ${key}`);
 for(const extra of [sug.avulso,sug.petisco].filter(Boolean)){
  assert.ok(extra.nome?.trim(),`${sug.nome}: avulso/petisco sem nome`);
  assert.ok(typeof extra.preco==='number'&&extra.preco>0,`${sug.nome}: avulso/petisco sem preço`);
 }
 if(sug.avulso&&sug.preco) assert.ok(sug.avulso.preco<sug.preco,`${sug.nome}: prato avulso deve custar menos que o menu`);
 const fotos=[...Object.entries(sug.fotos??{}),...[['avulso',sug.avulso?.foto],['petisco',sug.petisco?.foto]].filter(([,f])=>f)];
 for(const [key,f] of fotos){
  assert.ok(['menu','avulso','petisco'].includes(key)||ORDEM.some(([k])=>k===key),`foto de etapa desconhecida: ${key}`);
  assert.ok(f.alt?.trim(),`foto ${key} sem texto alternativo`);
  await readFile(new URL(`../public${f.src}`,import.meta.url));
 }
 const solo={conjuntos:[sug]};
 assert.equal(sugestoesVigentes(solo,day(sug.inicio))[0]?.nome,sug.nome);
 if(sug.fim){
  assert.equal(sugestoesVigentes(solo,day(sug.fim))[0]?.nome,sug.nome);
  const after=new Date(`${sug.fim}T12:00:00Z`); after.setUTCDate(after.getUTCDate()+1);
  assert.equal(sugestoesVigentes(solo,day(after.toISOString().slice(0,10))).length,0,'sugestão vencida continua no ar');
 }
 const vig=sugestoesVigentes(solo,day(sug.inicio));
 assert.match(renderV2Sugestao(vig),/Sugestão do chef/);
 // Sem almoço do dia, a home mostra os pratos da sugestão (entrada, prato principal e sobremesa).
 for(const [k,label] of ORDEM.filter(([k])=>sug.etapas[k])){
  assert.ok(renderV2Sugestao(vig).includes(`<dt>${label}</dt>`),`home sem ${label} da sugestão`);
  assert.ok(renderSugestaoHome(vig,true).includes(label)&&renderSugestaoHome(vig).includes(label),`destaque sem ${label}`);
 }
 if(sug.avulso) assert.ok(renderSugestaoSecao(vig).includes('Só o prato principal')&&renderSugestaoHome(vig).includes('Só o prato principal'),'avulso fora da seção ou da home');
 if(sug.petisco) assert.ok(renderSugestaoSecao(vig).includes('Para petiscar')&&renderSugestaoHome(vig,true).includes('Para petiscar'),'petisco fora da seção ou da home');
}
assert.match(renderV2Sugestao([]),/em breve/); assert.match(renderSugestaoSecao([]),/em breve/); assert.equal(renderSugestaoHome([]),'');
// Sem "fim", o conjunto fica no ar indefinidamente; dois conjuntos aparecem juntos, na ordem do arquivo.
const dois={conjuntos:[{nome:'A',inicio:'2026-01-01',etapas:{principal:'P'},preco:100,avulso:{nome:'P',preco:80},petisco:{nome:'X',preco:40}},{nome:'B',vegano:true,inicio:'2026-01-01',fim:'2026-06-30',etapas:{principal:'Q'},preco:70}]};
assert.deepEqual(sugestoesVigentes(dois,'20300101').map(s=>s.nome),['A']);
assert.deepEqual(sugestoesVigentes(dois,'20260601').map(s=>s.nome),['A','B']);
const secaoDois=renderSugestaoSecao(sugestoesVigentes(dois,'20260601'));
assert.match(secaoDois,/Sugestões do chef/); assert.equal((secaoDois.match(/data-chef-conjunto/g)??[]).length,2);
assert.ok(secaoDois.indexOf('>A<')<secaoDois.indexOf('>B<'),'conjuntos fora de ordem');
assert.ok(secaoDois.includes('R$ 80')&&secaoDois.includes('R$ 40')&&secaoDois.includes('o menu completo'),'preços de menu, avulso e petisco');
assert.equal((renderV2Sugestao(sugestoesVigentes(dois,'20260601')).match(/<li /g)??[]).length,2);
const secao=renderSugestaoSecao(sugestoesVigentes({conjuntos:[{nome:'T',inicio:'2026-01-01',fim:'2026-12-31',etapas:{sobremesa:'S',compartilhar:'C',principal:'P',entrada:'E'}}]},'20260601'));
assert.ok(secao.indexOf('Para compartilhar')<secao.indexOf('>Entrada<')&&secao.indexOf('>Entrada<')<secao.indexOf('Prato principal')&&secao.indexOf('Prato principal')<secao.indexOf('>Sobremesa<'),'etapas fora de ordem');
assert.match(secao,/class="grid4"/);
const comFotos=renderSugestaoSecao(sugestoesVigentes({conjuntos:[{nome:'T',inicio:'2026-01-01',fim:'2026-12-31',etapas:{entrada:'E',principal:'P',sobremesa:'S'},fotos:{menu:{src:'/m.jpg',alt:'M'},entrada:{src:'/e.jpg',alt:'E'}},creditoFotos:'Fotos: X'}]},'20260601'));
assert.ok(comFotos.indexOf('O menu completo')<comFotos.indexOf('>Entrada<'),'foto do menu deve vir antes das etapas');
assert.match(comFotos,/class="grid4"/); assert.match(comFotos,/src="\/e\.jpg" alt="E"/); assert.match(comFotos,/Fotos: X/);
console.log(`sugestao: ${sugData.conjuntos.map(s=>`"${s.nome}" de ${s.inicio}${s.fim?` a ${s.fim}`:' (sem fim)'}`).join('; ')}; validade, ordem, avulso e petisco ok`);
