import {animateReveal} from './motion';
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
 if(compactMenu&&summary){
  const panel=compactMenu.querySelector<HTMLElement>('.painel')!;
  let closing:Animation|undefined;
  const setExpanded=(open:boolean)=>{
   summary.setAttribute('aria-expanded',String(open));
   summary.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  };
  const finish=()=>{
   closing=undefined;
   compactMenu.open=false;
   compactMenu.removeAttribute('data-motion-drawer');
   compactMenu.removeAttribute('data-motion-visible');
   panel.inert=false;
   setExpanded(false);
  };
  const close=(instant=false)=>{
   if(!compactMenu.open)return;
   if(instant||reducedMotion.matches){finish();return;}
   if(closing)return;
   compactMenu.setAttribute('data-motion-drawer','');
   compactMenu.setAttribute('data-motion-visible','');
   getComputedStyle(panel).transform;
   panel.inert=true;
   setExpanded(false);
   compactMenu.removeAttribute('data-motion-visible');
   getComputedStyle(panel).transform;
   const slide=panel.getAnimations?.().find(animation=>
    'transitionProperty' in animation&&animation.transitionProperty==='transform',
   );
   if(!slide){finish();return;}
   closing=slide;
   const complete=()=>{if(closing===slide)finish();};
   void slide.finished.then(complete,complete);
  };
  summary.addEventListener('click',event=>{
   event.preventDefault();
   reveal();
   const animate=event.detail>0&&!reducedMotion.matches;
   if(compactMenu.open&&!closing){close(!animate);return;}
   const wasClosing=Boolean(closing);
   closing=undefined;
   panel.inert=false;
   if(animate){
    compactMenu.setAttribute('data-motion-drawer','');
    compactMenu.open=true;
    if(!wasClosing)getComputedStyle(panel).transform;
    compactMenu.setAttribute('data-motion-visible','');
   }else{
    compactMenu.open=true;
    compactMenu.removeAttribute('data-motion-drawer');
    compactMenu.removeAttribute('data-motion-visible');
   }
   setExpanded(true);
  });
  compactMenu.addEventListener('toggle',()=>{
   if(!compactMenu.open)finish();
   else if(!closing)setExpanded(true);
   if(!desktop.matches)reveal();
  });
  compactMenu.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&compactMenu.open){
    event.preventDefault();
    close(true);
    summary.focus({preventScroll:true});
   }
  });
  panel.addEventListener('click',event=>{
   const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null;
   if(link&&link.target!=='_blank'&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)close(true);
  });
  addEventListener('pagehide',()=>close(true));
 }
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
  const slide=menuPanel.getAnimations?.().find(animation=>
   'transitionProperty' in animation&&animation.transitionProperty==='transform',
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

// O conteúdo já está visível; somente títulos que chegam à viewport ganham movimento.
if('IntersectionObserver' in window&&!reducedMotion.matches&&!location.hash){
 const headings=new Set<Element>();
 for(const section of document.querySelectorAll('main .secao, main section[aria-labelledby]')){
  const title=section.querySelector('h2');
  if(title)headings.add(title);
 }
 const visitTitle=document.querySelector('#visit-title');
 if(visitTitle)headings.add(visitTitle);
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   if(!location.hash&&document.body.dataset.input!=='keyboard'&&!reducedMotion.matches)
    entry.target.setAttribute('data-section-enter','');
   observer.unobserve(entry.target);
  }
 });
 for(const title of headings){
  if(title.getBoundingClientRect().top>innerHeight)observer.observe(title);
 }
}
const menuItems=document.querySelector<HTMLElement>('#menu-items');
const menuNavigation=document.querySelector<HTMLElement>('[data-menu-navigation]');
if(menuItems&&menuNavigation){
 const navigation=menuNavigation;
 const items=menuItems;
 const tablist=navigation.querySelector<HTMLElement>('[role="tablist"]')!;
 const tabs=Array.from(tablist.querySelectorAll<HTMLButtonElement>('[data-menu-tab]'));
 const panels=Array.from(menuItems.querySelectorAll<HTMLElement>('[data-menu-panel]'));
 const indices=Array.from(navigation.querySelectorAll<HTMLElement>('[data-menu-index]'));
 const menuFilters=document.querySelector<HTMLElement>('[data-menu-filters]')!;
 const filters=Array.from(menuFilters.querySelectorAll<HTMLButtonElement>('[data-menu-filter]'));
 const status=document.querySelector<HTMLElement>('#menu-filter-status')!;
 const search=document.querySelector<HTMLElement>('[data-menu-search]')!;
 const input=search.querySelector('input')!;
 const clear=search.querySelector('button')!;
 const normalize=(value:string)=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 const groups=indices.flatMap(index=>Array.from(index.querySelectorAll<HTMLAnchorElement>('a'),link=>{
  const element=document.getElementById(link.hash.slice(1))!;
  return {
   element,link,key:index.dataset.menuIndex!,
   rows:Array.from(element.querySelectorAll<HTMLElement>('.row'),row=>({
    row,vegan:!!row.querySelector('[data-vegan]'),
    text:normalize(Array.from(row.querySelectorAll('.n,.d,[data-ingredients]'),field=>
     field.getAttribute('data-ingredients')??field.textContent??'').join(' ')),
   })),
  };
 }));
 let activeTab='cozinha';
 let activeFilter='all';
 let beforeSearch:string|undefined;
 let current:HTMLAnchorElement|undefined;
 let frame=0;

 function highlight(){
  frame=0;
  const line=navigation.getBoundingClientRect().bottom+16;
  const visible=groups.filter(group=>group.key===activeTab&&!group.element.hidden);
  let active=visible[0]?.link;
  for(const {element,link} of visible){
   if(element.getBoundingClientRect().top<=line)active=link;
  }
  if(active===current)return;
  current?.removeAttribute('aria-current');
  current=active;
  if(!active)return;
  active.setAttribute('aria-current','location');
  const index=active.parentElement!;
  const bounds=index.getBoundingClientRect();
  const item=active.getBoundingClientRect();
  const offset=item.left<bounds.left?item.left-bounds.left:item.right>bounds.right?item.right-bounds.right:0;
  if(offset)index.scrollTo({left:index.scrollLeft+offset,behavior:reducedMotion.matches||document.body.dataset.input==='keyboard'?'instant':'smooth'});
 }
 function scheduleHighlight(){
  if(!frame)frame=requestAnimationFrame(highlight);
 }
 function measureNavigation(){
  items.style.setProperty('--menu-navigation-height',`${navigation.offsetHeight}px`);
  scheduleHighlight();
 }
 function apply(chooseMatchingTab=false){
  const terms=normalize(input.value.trim()).split(/\s+/).filter(Boolean);
  const counts:Record<string,number>={};
  for(const {element,link,key,rows} of groups){
   for(const {row,vegan,text} of rows){
    row.hidden=(activeFilter==='vegan'&&!vegan)||
     (activeFilter==='share'&&element.dataset.menuGroup!=='share')||
     !terms.every(term=>text.includes(term));
    if(!row.hidden)counts[key]=(counts[key]??0)+1;
   }
   element.hidden=rows.length?rows.every(({row})=>row.hidden):!!terms.length||activeFilter!=='all';
   link.hidden=element.hidden;
  }
  if(chooseMatchingTab&&terms.length&&!counts[activeTab]){
   activeTab=panels.find(panel=>counts[panel.id])?.id??activeTab;
  }
  for(const tab of tabs){
   const selected=tab.dataset.menuTab===activeTab;
   tab.setAttribute('aria-selected',String(selected));
   tab.tabIndex=selected?0:-1;
  }
  for(const panel of panels)panel.hidden=panel.id!==activeTab;
  for(const index of indices)index.hidden=index.dataset.menuIndex!==activeTab||!index.querySelector('a:not([hidden])');
  for(const filter of filters){
   const selected=filter.dataset.menuFilter===activeFilter;
   filter.classList.toggle('on',selected);
   filter.setAttribute('aria-pressed',String(selected));
  }
  clear.hidden=!input.value;
  const count=counts[activeTab]??0;
  status.textContent=!count?'Nenhum item encontrado':count===1?'1 item encontrado.':`${count} itens encontrados.`;
  status.classList.toggle('sr-only',count!==0);
  measureNavigation();
 }
 function searchMenu(){
  if(input.value.trim())beforeSearch??=activeTab;
  else if(beforeSearch){
   activeTab=beforeSearch;
   beforeSearch=undefined;
  }
  apply(true);
 }
 function selectTab(tab:HTMLButtonElement){
  const key=tab.dataset.menuTab!;
  if(activeTab===key)return;
  const stuck=navigation.getBoundingClientRect().top<=parseFloat(getComputedStyle(navigation).top)+1;
  activeTab=key;
  if(beforeSearch)beforeSearch=key;
  apply();
  animateReveal(panels.find(panel=>panel.id===activeTab));
  history.replaceState(history.state,'','#'+key);
  if(stuck)document.getElementById(key)?.scrollIntoView({behavior:'instant'});
 }
 function selectFromHash(initial=false){
  const target=document.getElementById(location.hash.slice(1));
  const panel=target?.closest<HTMLElement>('[data-menu-panel]');
  if(!target||!panel){if(initial)apply();return;}
  const changed=activeTab!==panel.id;
  activeTab=panel.id;
  apply();
  if(target.closest<HTMLElement>('[data-menu-group]')?.hidden){
   input.value='';
   beforeSearch=undefined;
   activeFilter='all';
   apply();
  }
  if(changed||initial)target.scrollIntoView({behavior:'instant'});
 }

 tablist.hidden=false;
 menuFilters.hidden=false;
 search.hidden=false;
 for(const panel of panels){
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby','aba-'+panel.id);
  panel.tabIndex=0;
 }
 new ResizeObserver(measureNavigation).observe(navigation);
 navigation.dataset.ready='';
 input.addEventListener('input',searchMenu);
 clear.addEventListener('click',()=>{
  input.value='';
  searchMenu();
  input.focus();
 });
 for(const button of filters)button.addEventListener('click',()=>{
  const next=button.dataset.menuFilter!;
  if(activeFilter===next)return;
  activeFilter=next;
  apply();
  animateReveal(panels.find(panel=>panel.id===activeTab));
 });
 for(const [index,tab] of tabs.entries()){
  tab.addEventListener('click',()=>selectTab(tab));
  tab.addEventListener('keydown',event=>{
   const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:
    event.key==='ArrowRight'||event.key==='ArrowLeft'?(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length:-1;
   const nextTab=tabs[next];
   if(!nextTab)return;
   event.preventDefault();
   selectTab(nextTab);
   nextTab.focus({preventScroll:true});
  });
 }
 addEventListener('scroll',scheduleHighlight,{passive:true});
 addEventListener('resize',scheduleHighlight);
 navigation.addEventListener('transitionend',scheduleHighlight);
 addEventListener('hashchange',()=>selectFromHash());
 selectFromHash(true);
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
      if (response.ok && result.ok) {
        form.reset();
        if (result.created === true) document.dispatchEvent(new Event('cafe-newsletter-created'));
      }
    } catch {
      status.textContent = 'Não foi possível concluir a inscrição agora. Tente novamente mais tarde.';
    } finally {
      button.disabled = false;
    }
  });
});
