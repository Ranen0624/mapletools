// Small screens use the same forms, downloads, dates and rankings as desktop.
const $=s=>document.querySelector(s)
const small=matchMedia('(max-width:740px)')
const expander=(label,ids,open=false)=>{
 const b=document.createElement('button')
 b.type='button'
 b.className='fold-key'
 b.setAttribute('aria-controls',ids)
 b.setAttribute('aria-expanded',String(open))
 b.append(label)
 b.onclick=()=>b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true'))
 return b
}
const folds=new Map()
const icon=path=>'<svg aria-hidden="true" width="23" height="23" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
function fold(box,label,path){
 const b=expander(label,box.id)
 if(path)b.insertAdjacentHTML('afterbegin',icon(path))
 box.before(b)
 box.classList.add('pocket-body')
 folds.set(box,b)
}
function home(){
 const nav=document.createElement('nav')
 nav.className='pocket-launch'
 nav.setAttribute('aria-label','웹 체험과 순위')
 document.querySelectorAll('.map-switch button').forEach((btn,i)=>{
   const a=document.createElement('a')
   a.href=btn.dataset.href
   a.innerHTML='<i aria-hidden="true" class="item i'+i+'"></i>'
   a.append(['장비','유니온','코디','명예의 전당'][i])
   a.setAttribute('aria-label',btn.dataset.action+(i===3?'':' 체험'))
   nav.append(a)
 })
 $('#home').after(nav)
 const note=document.createElement('p')
 note.className='pocket-note'
 note.textContent='웹 체험에서는 예시 데이터를 사용합니다.'
 nav.after(note)
 fold($('#features'),'기능별 사용법 · 웹 체험','M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zM12 6v15')
 fold($('#data-playground'),'내 검색 결과 분석 · CSV','M3 4v16h18M8 16v-5m5 5V5m5 11V9')
 fold($('#android'),'안드로이드 앱 소개','M7 2h10v20H7zM11 19h2')
 fold($('#guide'),'처음 시작하기 · 자주 묻는 질문','M5 4h14v16H5zM9 9h6m-6 5h4')
 fold($('#about-mapletools'),'메이플툴즈 소개','M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 11v5m0-9v.1')
 const platforms=document.createElement('div')
 platforms.className='pocket-os'
 platforms.setAttribute('role','group')
 platforms.setAttribute('aria-label','다운로드 기기')
 const cards=[...document.querySelectorAll('.download-card')]
 for(const card of cards){
   const btn=document.createElement('button')
   btn.type='button'
   const android=card.classList.contains('android-download')
   btn.textContent=android?'Android':'Windows PC'
   card.id ||= android?'app-android':'app-windows'
   btn.setAttribute('aria-controls',card.id)
   btn.onclick=()=>{
     for(const el of platforms.children)el.setAttribute('aria-pressed',String(el===btn))
     for(const el of cards)el.classList.toggle('current-os',el===card)
   }
   if(android)platforms.prepend(btn)
   else platforms.append(btn)
 }
 $('.download-grid').before(platforms)
 platforms.firstElementChild.click()
}
function hall(){
 const box=$('#filters'), sub=$('#result-subtitle')
 const label=document.createElement('span')
 label.textContent='검색 조건'
 label.className='filter-label'
 const b=expander(label,'mystery-form')
 b.classList.add('filter-key')
 b.prepend($('#filter-title svg').cloneNode(true))
 const info=document.createElement('span')
 info.className='filter-values'
 b.append(info)
 box.prepend(b)
 folds.set(box,b)
 const explain=expander('집계 기준','snapshot-progress result-subtitle coverage-note')
 explain.classList.add('basis-key')
 const line=document.createElement('div'),date=document.createElement('span')
 line.className='pocket-date'
 line.append(date,explain)
 $('.collection-strip').before(line)
 const sync=()=>{
   const parts=sub.textContent.split(' · ')
   if(parts.length>=3)info.textContent=[parts[2].replace(' / 분류 전체','').split(' / ').pop(),parts[1],parts[0].replace('레벨','')].join(' · ')
   else if(!info.textContent)info.textContent='월드 · 직업 · 레벨'
   const progress=$('#snapshot-progress').textContent
   const flags=progress.split(' · ').filter(v=>/오류|보류|수집 중|계산 중/.test(v))
   date.textContent=$('#snapshot-date').textContent.split(' · ')[0]+(flags.length?' · '+flags.join(' · '):' 기준')
   if(!$('#local-notice').hidden)date.textContent='내 파일 · '+date.textContent
 }
 const obs=new MutationObserver(sync)
 for(const el of [sub,$('#snapshot-date'),$('#snapshot-progress')])obs.observe(el,{childList:true,subtree:true,characterData:true})
 sync()
 new MutationObserver(()=>{
   const msg=$('#feedback').textContent
   const applied=/조건을 적용했습니다|기본 조건으로 초기화했습니다/.test(msg)
   $('#feedback').classList.toggle('applied',applied)
   if(small.matches && applied){
     const focused=$('#mystery-form').contains(document.activeElement)
     b.setAttribute('aria-expanded','false')
     if(focused)b.focus({preventScroll:true})
     box.scrollIntoView({block:'start'})
   }
 }).observe($('#feedback'),{childList:true})
 // Character details already expose the full preset breakdown.
 for(const card of document.querySelectorAll('.ceremony-spot')){
   card.addEventListener('click',e=>{
     if(small.matches && !e.target.closest('button,a') && !getSelection()?.toString())card.querySelector('button.name-button')?.click()
   })
 }
}
if($('#home.map'))home()
if($('#mystery-form'))hall()
document.querySelectorAll('.document-main>section,.changelog .versions>section>article').forEach((box,i)=>{
 const h=box.querySelector('h2,h3')
 if(!h)return
 box.id ||= 'topic-'+i
 const b=expander(h.textContent,box.id,box.matches('article:first-of-type'))
 const label=document.createElement('span')
 label.className='topic-desktop'
 label.append(...h.childNodes)
 h.append(label,b)
 box.classList.add('pocket-topic')
 folds.set(box,b)
})
function reveal(id){
 if(!small.matches || !id)return
 const target=document.getElementById(id)
 if(!target)return
 for(const [box,b] of folds)if(box.contains(target)){
   b.setAttribute('aria-expanded','true')
   if(box.classList.contains('pocket-body'))b.scrollIntoView({block:'start'})
   else target.scrollIntoView({block:'start'})
 }
}
window.addEventListener('hashchange',()=>reveal(location.hash.slice(1)))
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]')
 if(link && link.hash && link.pathname===location.pathname && link.origin===location.origin && small.matches){
   const id=link.hash.slice(1)
   if(folds.has(document.getElementById(id))){
     event.preventDefault()
     if(location.hash!==link.hash)history.pushState(null,'',link.hash)
     reveal(id)
   }
 }
})
document.body.classList.add('pocket-ready')
reveal(location.hash.slice(1))
small.addEventListener('change',()=>reveal(location.hash.slice(1)))

// Follow the section under the sticky header, even on direct links to a topic.
const chapterLinks=[...document.querySelectorAll('.book-index a')]
if(chapterLinks.length){
 const chapters=chapterLinks.map(a=>document.getElementById(a.hash.slice(1)))
 let active=-1,scheduled=false
 function markChapter(){
   scheduled=false
   const edge=$('#site-header').getBoundingClientRect().bottom+32
   const last=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2
   const index=last?chapters.length-1:Math.max(0,chapters.findLastIndex(el=>el.getBoundingClientRect().top<=edge))
   if(index===active)return
   if(active>=0)chapterLinks[active].removeAttribute('aria-current')
   active=index
   chapterLinks[active].setAttribute('aria-current','location')
 }
 function queueChapter(){
   if(!scheduled){scheduled=true;requestAnimationFrame(markChapter)}
 }
 window.addEventListener('scroll',queueChapter,{passive:true})
 window.addEventListener('resize',queueChapter)
 window.addEventListener('pageshow',queueChapter)
 markChapter()
}
