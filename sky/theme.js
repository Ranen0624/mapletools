(()=>{
 const root=document.documentElement,key="mt-town-theme-v1";
 let mode='night';
 try{if(localStorage.getItem(key)==='day')mode='day'}catch{}
 root.dataset.time=mode;
 function apply(value){
  const button=document.getElementById('lighting');
  const dark=value==='night';
  root.dataset.time=value;
  document.body.classList.toggle('daylight',!dark);
  button.title=dark?'낮으로 전환':'밤으로 전환';
  button.setAttribute('aria-label',button.title);
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=dark?'#10192f':'#ffffff';
  window.dispatchEvent(new Event('mt-time'));
 }
 document.addEventListener('DOMContentLoaded',()=>{
  apply(mode);
  document.getElementById('lighting').onclick=()=>{
   const value=root.dataset.time==='day'?'night':'day';
   try{localStorage.setItem(key,value)}catch{}
   apply(value);
  };
  window.addEventListener('storage',e=>{if(e.key===key)apply(e.newValue==='day'?'day':'night')});
 });
})();
