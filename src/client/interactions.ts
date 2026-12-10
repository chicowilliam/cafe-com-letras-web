const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const legacySections:Record<string,string>={'#part1':'/gastronomia/#cardapio','#part2':'/programacao/#agenda','#part3':'/casa/#visite','#part4':'/livraria/','#part5':'/casa/#visite'};
function routeLegacySection(){const target=legacySections[location.hash];if(location.pathname==='/'&&target)location.replace(target);}
routeLegacySection();
const sectionLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('nav [data-section-link]'));
if (sectionLinks.length) {
 const syncSection = () => {
  const hash = location.hash.startsWith('#executivo-') ? '#executivo' : location.hash;
  const target = sectionLinks.find(link => !link.hidden && link.hash === hash);
  const current = target ?? sectionLinks.find(link => !link.hidden);
  for (const link of sectionLinks) {
   link.classList.toggle('on', link === target);
   if (link === current) link.setAttribute('aria-current', 'location');
   else link.removeAttribute('aria-current');
  }
 };
 syncSection();
 addEventListener('hashchange', syncSection);
 document.addEventListener('almocochange',syncSection);
}
addEventListener('hashchange',routeLegacySection);
document.addEventListener('keydown',event=>{if(!['Shift','Control','Alt','Meta'].includes(event.key))document.body.dataset.input='keyboard';});
document.addEventListener('pointerdown',()=>{delete document.body.dataset.input;},{passive:true});

const header=document.querySelector<HTMLElement>('[data-site-header]');
const desktopHeader=document.querySelector<HTMLElement>('[data-desktop-header]')??header;
const desktop=matchMedia(header?'(width > 900px)':'(min-width:1024px)');
const menuButton=document.querySelector<HTMLButtonElement>('[data-mobile-menu]');
const menu=document.querySelector<HTMLDialogElement>('#page-navigation');
const menuPanel=menu?.querySelector<HTMLElement>('.mobile-panel');
const root=document.documentElement;
const scrollPosition=()=>Math.max(0,Math.min(window.scrollY,root.scrollHeight-root.clientHeight));
let revealHeader=()=>{};

if(desktopHeader){
 const navbar=desktopHeader;
 const compactMenu=navbar.querySelector<HTMLDetailsElement>('.menu-m');
 const summary=compactMenu?.querySelector('summary');
 const opening=document.querySelector<HTMLElement>('[data-cafe-opening]');
 let reference=scrollPosition();
 let frame=0;
 let idle:ReturnType<typeof setTimeout>|undefined;
 let hovered=false;
 const reveal=()=>{
  clearTimeout(idle);
  navbar.removeAttribute('data-hidden');
  if(opening){
   if(opening.getBoundingClientRect().bottom<=0)navbar.dataset.pastOpening='';
   else delete navbar.dataset.pastOpening;
  }
  reference=scrollPosition();
 };
 revealHeader=reveal;
 const update=()=>{
  frame=0;
  const position=scrollPosition();
  if(opening&&opening.getBoundingClientRect().bottom>0){reveal();return;}
  const entering=opening&&!navbar.hasAttribute('data-past-opening');
  const distance=position-reference;
  if(position<=8||hovered||navbar.matches(desktop.matches?':focus-within':':has(:focus-visible)')||menu?.open||navbar.querySelector('details[open], [aria-expanded="true"]')){
   reveal();
  }else if(distance<=-8){
   reveal();
  }else if(distance>=8||(entering&&distance>0)){
   if(entering)navbar.dataset.pastOpening='entering';
   navbar.setAttribute('data-hidden','');
   reference=position;
  }
  if(entering&&!navbar.hasAttribute('data-past-opening'))reveal();
  if(navbar.hasAttribute('data-hidden')){
   clearTimeout(idle);
   idle=setTimeout(reveal,3500);
  }
 };
 {
  const updateOffset=()=>root.style.setProperty('--site-header-height',`${navbar.offsetHeight}px`);
  updateOffset();
  new ResizeObserver(updateOffset).observe(navbar);
 }
 addEventListener('scroll',()=>{
  if(!frame)frame=requestAnimationFrame(update);
 },{passive:true});
 desktop.addEventListener('change',()=>{
  hovered=false;
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  reveal();
  if(desktop.matches&&compactMenu)compactMenu.open=false;
 });
 addEventListener('hashchange',reveal);
 addEventListener('pageshow',event=>{if(event.persisted||location.hash)reveal();});
 if(opening){
  const observer=new ResizeObserver(()=>{
   if(!frame)frame=requestAnimationFrame(update);
  });
  observer.observe(opening);
 }
 navbar.addEventListener('pointerenter',event=>{
  if(!desktop.matches||event.pointerType!=='mouse')return;
  hovered=true;
  reveal();
 },{passive:true});
 navbar.addEventListener('pointerleave',()=>{
  hovered=false;
  if(desktop.matches)reference=scrollPosition();
 },{passive:true});
 navbar.addEventListener('focusin',()=>{if(desktop.matches||navbar.querySelector(':focus-visible'))reveal();});
 compactMenu?.addEventListener('toggle',()=>{
  summary?.setAttribute('aria-expanded',String(compactMenu.open));
  summary?.setAttribute('aria-label',compactMenu.open?'Fechar menu':'Abrir menu');
  if(!desktop.matches)reveal();
 });
}

if(menuButton&&menu&&menuPanel){
 const mobile=matchMedia('(max-width:900px)');
 const controls=Array.from(menu.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'));
 let scrollTop=0;
 let closing:Animation|undefined;
 let pressedOutside=false;

 const unlock=()=>{
  closing=undefined;
  menu.removeAttribute('data-visible');
  pressedOutside=false;
  root.classList.remove('mobile-menu-open');
  root.style.removeProperty('--menu-scroll-top');
  root.style.removeProperty('--menu-scrollbar-width');
  window.scrollTo({top:scrollTop,behavior:'instant'});
  revealHeader();
  menuButton.setAttribute('aria-expanded','false');
 };

 const closeMenu=(instant=false,restoreFocus=true)=>{
  if(!menu.open||(closing&&!instant))return;
  const finish=()=>{
   menu.close();
   unlock();
   if(restoreFocus&&mobile.matches)menuButton.focus({preventScroll:true});
  };
  if(instant||reducedMotion.matches||document.body.dataset.input==='keyboard'){finish();return;}
  menu.removeAttribute('data-visible');
  const slide=menuPanel.getAnimations().find(animation=>
   animation instanceof CSSTransition&&animation.transitionProperty==='transform',
  );
  if(!slide){finish();return;}
  closing=slide;
  const finishClosing=()=>{if(closing===slide)finish();};
  void slide.finished.then(finishClosing,finishClosing);
 };

 menuButton.addEventListener('click',()=>{
  if(menu.open||!mobile.matches)return;
  revealHeader();
  scrollTop=scrollPosition();
  root.style.setProperty('--menu-scrollbar-width',`${window.innerWidth-root.clientWidth}px`);
  root.style.setProperty('--menu-scroll-top',`${scrollTop}px`);
  root.classList.add('mobile-menu-open');
  const animate=!reducedMotion.matches&&document.body.dataset.input!=='keyboard';
  menu.toggleAttribute('data-instant',!animate);
  menu.showModal();
  menuButton.setAttribute('aria-expanded','true');
  if(animate){
   // Resolve the off-screen position while the dialog is already in the top layer.
   getComputedStyle(menuPanel).transform;
  }
  menu.setAttribute('data-visible','');
 });
 menu.addEventListener('close',()=>{
  if(!menu.open&&root.classList.contains('mobile-menu-open'))unlock();
 });
 menu.addEventListener('cancel',event=>{event.preventDefault();closeMenu(true);});
 menu.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||event.altKey||event.ctrlKey||event.metaKey)return;
  const current=controls.findIndex(control=>control===document.activeElement);
  const next=event.shiftKey?(current>0?current-1:controls.length-1):(current+1)%controls.length;
  event.preventDefault();
  controls[next]?.focus();
 });
 menu.addEventListener('pointerdown',event=>{pressedOutside=event.target===menu;});
 menu.addEventListener('pointerup',event=>{
  pressedOutside=pressedOutside&&document.elementFromPoint(event.clientX,event.clientY)===menu;
 });
 menu.addEventListener('pointercancel',()=>{pressedOutside=false;});
 menu.addEventListener('click',event=>{
  const outside=pressedOutside&&event.target===menu;
  pressedOutside=false;
  const target=event.target instanceof Element?event.target:null;
  if(outside||target?.closest('[data-close-mobile-menu]'))closeMenu();
  else if(target?.closest('a[href]'))closeMenu(true);
 });
 mobile.addEventListener('change',()=>closeMenu(true,false));
 addEventListener('pagehide',()=>closeMenu(true,false));
}

// Um feedback local e não modal substitui alerts bloqueantes para recursos indisponíveis.
let feedback:HTMLDivElement|undefined;
function showFeedback(trigger:HTMLElement,message:string){
 if(!feedback){
  feedback=document.createElement('div');
  feedback.dataset.interactionFeedback='';
  feedback.setAttribute('role','status');
  feedback.setAttribute('aria-live','polite');
  feedback.setAttribute('popover','auto');
  feedback.hidden=true;
  document.body.append(feedback);
 }
 feedback.textContent=message;
 feedback.hidden=false;
 const rect=trigger.getBoundingClientRect();
 feedback.style.left=Math.max(16,Math.min(rect.left,innerWidth-392))+'px';
 feedback.style.top=Math.max(16,Math.min(rect.bottom+8,innerHeight-160))+'px';
 if('showPopover' in feedback){if(!feedback.matches(':popover-open'))feedback.showPopover();}
 else{
  const close=(event:Event)=>{if(event.target instanceof Node&&!feedback?.contains(event.target)){feedback!.hidden=true;document.removeEventListener('pointerdown',close);}};
  document.addEventListener('pointerdown',close,{passive:true});
 }
}
document.addEventListener('click',event=>{
 const target=event.target instanceof Element?event.target:null;
 const skip=target?.closest<HTMLAnchorElement>('[data-skip-content]');
 if(skip){
  const content=document.getElementById(skip.hash.slice(1));
  if(content){event.preventDefault();content.tabIndex=-1;content.focus({preventScroll:true});content.scrollIntoView({block:'start',behavior:'instant'});}
 }
 const intent=target?.closest<HTMLElement>('[data-agenda-intent]')?.dataset.agendaIntent;
 if(intent){try{sessionStorage.setItem('cafe-agenda-filter',intent);}catch{/* Navigation remains available. */}}
 const demo=target?.closest<HTMLElement>('[data-demo]');
 if(demo){event.preventDefault();const status=demo.closest('form')?.querySelector<HTMLElement>('.form-status');if(status){status.textContent='Inscrições por e-mail indisponíveis no momento. Nenhum dado é enviado.';}else showFeedback(demo,demo.dataset.demo||'Recurso indisponível nesta prévia.');}
});
document.querySelectorAll<HTMLFormElement>('form[data-demo-form]').forEach(form=>form.addEventListener('submit',event=>{
 if(form.method==='dialog')return;
 event.preventDefault();const status=form.querySelector<HTMLElement>('.form-status');if(status)status.textContent='Inscrições por e-mail indisponíveis no momento. Nenhum dado é enviado.';else showFeedback(form.querySelector<HTMLElement>('button')||form,'Formulário demonstrativo: nenhum dado é enviado.');
}));

// A entrada do título acompanha a chegada à seção de visita durante a rolagem.
const visitTitle=document.querySelector('#visit-title');
if(visitTitle&&'IntersectionObserver' in window&&!reducedMotion.matches&&!location.hash&&visitTitle.getBoundingClientRect().top>innerHeight){
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(entry=>entry.isIntersecting))return;
  if(!location.hash&&document.body.dataset.input!=='keyboard'&&!reducedMotion.matches){
   visitTitle.setAttribute('data-visit-enter','');
  }
  observer.disconnect();
 });
 observer.observe(visitTitle);
}
const menuItems=document.querySelector('#menu-items');
const menuFilters=document.querySelector<HTMLElement>('[data-menu-filters]');
if(menuItems&&menuFilters){
 const filters=menuFilters.querySelectorAll<HTMLButtonElement>('[data-menu-filter]');
 const groups=Array.from(menuItems.querySelectorAll<HTMLDetailsElement>('[data-menu-group]'),element=>({
  element,
  count:element.querySelector('[data-menu-count]'),
  rows:Array.from(element.querySelectorAll<HTMLElement>('.row')),
 }));
 const status=document.querySelector('#menu-filter-status');
 const search=document.querySelector<HTMLElement>('[data-menu-search]');
 const input=search?.querySelector('input');
 const clear=search?.querySelector('button');
 const normalize=(value:string)=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 const index=new Map(groups.flatMap(({rows})=>rows.map(row=>[row,normalize(
  Array.from(row.querySelectorAll('.n,.d,[data-ingredients]'),field=>
   field.getAttribute('data-ingredients')??field.textContent??'').join(' ')
 )] as const)));
 let activeFilter='all';
 let expanded=new Set(groups.filter(group=>group.element.open).map(group=>group.element));
 let beforeSearch:Set<HTMLDetailsElement>|undefined;

 function apply(){
  const terms=normalize(input?.value.trim()??'').split(/\s+/).filter(Boolean);
  if(terms.length&&!beforeSearch)beforeSearch=new Set(groups.filter(group=>group.element.open).map(group=>group.element));
  let count=0;
  for(const {element,count:label,rows} of groups){
   let visible=0;
   for(const row of rows){
    const category=activeFilter==='vegan'?!row.querySelector('[data-vegan]'):activeFilter==='share'&&element.dataset.menuGroup!=='share';
    row.hidden=category||!terms.every(term=>index.get(row)?.includes(term));
    if(!row.hidden)visible++;
   }
   element.hidden=visible===0;
   element.open=terms.length?visible>0:beforeSearch?beforeSearch.has(element):activeFilter==='all'?expanded.has(element):visible>0;
   if(label)label.textContent=visible===1?'1 item':`${visible} itens`;
   count+=visible;
  }
  if(!terms.length)beforeSearch=undefined;
  if(clear)clear.hidden=!input?.value;
  if(status){
   status.textContent=!count?'Nenhum item encontrado':count===1?'1 item encontrado.':`${count} itens encontrados.`;
   status.classList.toggle('sr-only',count!==0);
  }
 }

 menuFilters.hidden=false;
 if(search)search.hidden=false;
 input?.addEventListener('input',apply);
 clear?.addEventListener('click',()=>{
  if(!input)return;
  input.value='';
  apply();
  input.focus();
 });
 for(const button of filters){
  button.addEventListener('click',()=>{
   const filter=button.dataset.menuFilter;
   if(!filter||filter===activeFilter)return;
   if(activeFilter==='all')expanded=beforeSearch??new Set(groups.filter(group=>group.element.open).map(group=>group.element));
   if(beforeSearch)beforeSearch=filter==='all'?expanded:new Set(groups.filter(({element,rows})=>
    filter==='share'?element.dataset.menuGroup==='share':rows.some(row=>row.querySelector('[data-vegan]'))
   ).map(group=>group.element));
   for(const control of filters){
    control.classList.toggle('on',control===button);
    control.setAttribute('aria-pressed',String(control===button));
   }
   activeFilter=filter;
   apply();
  });
 }
}
if(document.querySelector('[data-home]'))void import('./home').then(module=>module.initHome());
if(document.querySelector('[data-agenda]'))import('./agenda').then(module=>module.initAgenda());

document.querySelectorAll<HTMLFormElement>('[data-newsletter-form]').forEach(form => {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const status = form.querySelector<HTMLElement>('[role="status"]')!;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const data = new FormData(form);
    button.disabled = true;
    status.textContent = 'Enviando…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'error',
        body: JSON.stringify({
          email: data.get('email'),
          consent: data.has('consent'),
          website: data.get('website'),
        }),
      });
      const result = await response.json();
      status.textContent = result.message;
      if (response.ok && result.ok) form.reset();
    } catch {
      status.textContent = 'Não foi possível concluir a inscrição agora. Tente novamente mais tarde.';
    } finally {
      button.disabled = false;
    }
  });
});
