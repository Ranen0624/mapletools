const $=s=>document.querySelector(s);
const stage=$('.map'),layers=$('#layers'),door=$('#door'),action=$('#go');
const choices=[...document.querySelectorAll('.map-switch button')];
const copy=[
 ['스타포스부터 잠재능력까지','원하는 장비를 착용한 캐릭터를 찾아보세요.'],
 ['최대 여섯 명의 직업과 레벨로','원하는 유니온 챔피언 조합을 찾아보세요.'],
 ['아이템과 헤어, 성형을 조합해','같은 코디를 입은 캐릭터를 찾아보세요.'],
 ['월드와 직업을 골라','전투력 상위 10명을 확인하세요.']
];
const interval=10000;
let active=-1, requested=0, version=0, start=null, timer, dx=0,frame=0;
const enabled=()=>window.MapleMotion?.enabled()&&!stage.classList.contains('rest')&&!document.hidden;
function schedule(){
 clearTimeout(timer);
 if(!enabled()||stage.querySelector('a:hover,a:focus-visible')||start)return;
 timer=setTimeout(()=>switchTo((active+1)%choices.length),interval);
}
function switchTo(idx,redraw=false){
 clearTimeout(timer);
 requested=idx;
 const token=++version;
 const dark=document.documentElement.dataset.time==='night';
 if(idx===active&&!redraw&&layers.dataset.time===(dark?'night':'day')){schedule();return}
 const image=new Image();image.alt='';image.fetchPriority='high';
 const sheet=document.createElement('div');sheet.className='sheet';sheet.append(image);
 image.onload=()=>{
  if(token!==version)return;
  const old=active;active=idx;
  const b=choices[idx],title=b.dataset.action;
  choices.forEach((el,n)=>el.setAttribute('aria-pressed',String(n===idx)));
  sheet.style.setProperty("--panorama", `url("${image.src}")`);
  layers.replaceChildren(sheet);stage.dataset.map=idx;
  layers.dataset.time=dark?'night':'day';
  action.href=door.href=b.dataset.href;door.setAttribute('aria-label',title+' 포털');door.querySelector('span').textContent=title;
  action.querySelector('span').textContent=title+(idx===3?' 보기':' 체험');
  $('#mission').replaceChildren(copy[idx][0],document.createElement('br'),copy[idx][1]);
  if(old!==-1&&enabled()){
   sheet.animate?.([{opacity:.6,transform:'scale(1.014)'},{opacity:1,transform:'scale(1)'}],{duration:480,easing:'ease-out'});
   if(!redraw)window.MapleMotion.enter($('#mission'));
  }
  schedule();
 };
 image.onerror=()=>{if(token===version){requested=Math.max(0,active);schedule()}};
 image.src='sky/v'+idx+'-'+(dark?'night':'day')+'.webp';
}
choices.forEach((button,i)=>{
 button.onclick=()=>switchTo(i);
 button.onkeydown=e=>{
  const n={ArrowRight:(i+1)%4,ArrowLeft:(i+3)%4,Home:0,End:3}[e.key];
  if(n===undefined)return;
  e.preventDefault();choices[n].focus();switchTo(n);
 };
});
for(const link of stage.querySelectorAll('a')){
 for(const event of ['pointerenter','focus','pointerdown'])link.addEventListener(event,()=>clearTimeout(timer));
 for(const event of ['pointerleave','blur','pointerup'])link.addEventListener(event,()=>requestAnimationFrame(schedule));
}
stage.addEventListener('touchstart',e=>{
 start=e.target.closest('button,.scene-controls,a')?null:e.touches[0];
 if(start)clearTimeout(timer)
},{passive:true});
stage.addEventListener('touchend',e=>{
 if(!start)return;
 const t=e.changedTouches[0],d=t.clientX-start.clientX,dy=t.clientY-start.clientY;start=null;
 if(Math.abs(d)>50&&Math.abs(d)>Math.abs(dy)*1.6)switchTo((requested+(d>0?3:1))%4);
 else schedule();
},{passive:true});
stage.addEventListener('touchcancel',()=>{start=null;schedule()},{passive:true});
function drift(n){dx=n;if(!frame)frame=requestAnimationFrame(()=>{frame=0;$('.theatre').style.setProperty('--dx',enabled()?dx+'px':'0px')})}
stage.onpointermove=e=>{if(e.pointerType==='mouse'&&enabled())drift(10*(e.clientX/innerWidth-.5))};
stage.onpointerleave=()=>drift(0);
function motion(){stage.classList.toggle('rest-page',document.hidden);if(!enabled())drift(0);schedule()}
window.addEventListener('maple-motion-change',motion);
document.addEventListener('visibilitychange',motion);
window.addEventListener('pageshow',motion);
window.addEventListener('pagehide',()=>clearTimeout(timer));
if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{stage.classList.toggle('rest',!e.isIntersecting);schedule()}).observe(stage);
for(let i=0;i<11;i++){
 const l=document.createElement('i');l.style.cssText='--x:'+((37*i+10)%100)+'%;--delay:-'+i*2.84+'s;--period:'+(9+i%4*2)+'s;--size:'+(9+i%3*5)+'px';$('.weather').append(l)
}
window.addEventListener('mt-time',()=>switchTo(requested,true));
switchTo(0);
