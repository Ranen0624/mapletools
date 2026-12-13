const demo=document.querySelector('.inline-demo');
demo.ontoggle=()=>{
 const frame=demo.querySelector('iframe');
 if(demo.open&&!frame)demo.append(demo.querySelector('template').content.cloneNode(true));
};
