// The canvas stays transparent to input. Each friend has its own moving button.
const stage=document.getElementById('home')
const canvas=stage.querySelector('.village-friends')
const c=canvas.getContext('2d')
if(c)mount()

function mount(){
 const theatre=stage.querySelector('.theatre')
 const controls=stage.querySelector('.scene-controls')
 const layers=stage.querySelector('#layers')
 const actions=stage.querySelector('.choose')
 const first=actions.querySelector('a'),lastLink=actions.querySelector('a:last-child')
 let width,height,baseY,artHeight,controlTop,centers,unit,emoteTop
 const {sin,cos,PI,abs,max,min,sqrt}=Math,ink='#45253c',cream='#fff9df',brown='#4d2938'
 let night=true,map=0,t=0
 function paint(fill,stroke=ink,width=1.9){
   if(fill){c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function oval(x,y,w,h,fill,stroke,width,r=0){
   c.beginPath();c.ellipse(x,y,w,h,r,0,2*PI);paint(fill,stroke,width)
 }
 const dot=(x,y,w,h,col,r=0)=>oval(x,y,w,h,col,null,0,r)
 function path(d,fill,stroke=ink,width=1.9){
   const a=new Path2D(d)
   if(fill){c.fillStyle=fill;c.fill(a)}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(a)}
 }
 function shade(a,b,d,y=-38,z=-3){
   const g=c.createLinearGradient(0,y,0,z)
   g.addColorStop(0,a);g.addColorStop(.55,b);g.addColorStop(1,d);return g
 }
 function joint(x,y,r,fn){c.save();c.translate(x,y);c.rotate(r);fn();c.restore()}
 function star(x,y,size,col){
   joint(x,y,.16,()=>{c.scale(size,size);path('M0 -6 Q1 -1 5 0 Q1 1 0 6 Q-1 1 -5 0 Q-1 -1 0 -6',col,null)})
 }
 function face(y,blink,happy,bird,pose){
   joint(3,y,0,()=>{
     for(const sign of [-1,1]){
       const x=sign*7.7
       dot(sign*12,4,3.8,2.2,'#fa7392bb')
       dot(sign*12+1,3.6,.8,.6,'#ffdecc')
       if(pose.mood==='dizzy')joint(x,0,pose.wave,()=>{
         path('M0 0 Q2 -1 1 1 C0 4 -4 2 -3 -1 C-2 -5 4 -4 4 1',null,brown,1.6)
       })
       else if(pose.mood==='sleep')path(sign<0?'M-11 0 Q-8 3 -5 0':'M5 0 Q8 3 11 0',null,brown,2)
       else if(pose.mood==='wink'&&sign===1)path('M5 1 Q8 -3 11 1',null,brown,2.3)
       else if(pose.mood==='surprise'){
         oval(x,0,3.8,4.5,'#fff',brown,1.3)
         dot(x,0,1.6,2,brown)
       }
       else if(pose.mood==='crown')joint(x,0,0,()=>path('M0 -5 L1.6 -1.5 5 -1 2.5 1.5 3 5 0 3 -3 5 -2.5 1.5 -5 -1 -1.6 -1.5Z','#ffda44',brown,1.15))
       else if(pose.hit)joint(x,0,0,()=>{c.scale(sign,1);path('M2 -3 L-2 0 2 3',null,brown,2.2)})
       else if((happy||blink)&&pose.mood!=='wink')joint(x,0,0,()=>path(happy?'M-3 1 Q0 -4.2 3 1':'M-2.6 0 Q0 1 2.6 0',null,brown,2))
       else{
         if(pose.strike>.1)joint(x,-5,0,()=>{c.scale(sign,1);path('M-3 1 L3 -1.4',null,brown,1.9)})
         dot(x,0,2.6,3.65,'#351d37');dot(x+.35,1.55,1.65,1.25,'#a05559')
         dot(x-.75,-1.45,1,1.2,'#fff')
       }
     }
     if(pose.mood==='sleep')oval(0,4,1.5,1.5,'#ea8195',ink,1)
     else if(pose.mood==='dizzy')path('M-4 4 Q-2 1 0 4 Q2 7 4 4',null,brown,1.5)
     else if(pose.hit||pose.surprise)oval(0,4,2.2,2.8,'#ec6577',ink,1.4)
     else if(pose.laugh){
       path('M-4.5 1.4 Q0 2 4.5 1.4 C4 10 -4 10 -4.5 1.4Z','#982949',brown,1.4)
       dot(0,5.5,2.3,1.35,'#ff9f9c')
     }
     else if(bird)path('M-3 2 Q0 -1 3 2 L0 5Z','#ff8a20',brown,1.2)
     else if(happy)path('M-3 2 Q0 3 3 2 Q0 10 -3 2','#fc5e82',brown,1.3)
     else path('M-3.1 2.4 Q-1.7 5 0 2.8 Q1.7 5 3.1 2.4',null,brown,1.45)
   })
 }
 function bloom(x,y,a){
   joint(x,y,a,()=>{
     path('M1 0 Q3 -12 14 -10 Q14 -1 1 0','#a8ed68','#506638',1.6)
     for(let i=0;i<5;i++)joint(0,0,i*PI*.4,()=>oval(0,-4.3,3.5,4.5,'#fffcdf','#a24c52',1))
     oval(0,0,3.6,3.6,'#ffb220','#bd5440',1)
   })
 }
 function draw(k,step,air,wave,blink,joy,pose){
   const pink=shade('#fff1e9','#ffadc6','#e36795'),mint=shade('#daffbc','#74f5be','#28aea8'),gold=shade('#ffed9e','#ffa555','#c35736')
   const blue=shade('#fffaff','#dbceff','#9681da'),fluff=shade('#fffad6','#ffe275','#ff9d23')
   const fur=[gold,pink,mint,fluff,blue][k]
   if(k===0){
     joint(-12,-9,.17*wave-.24*air,()=>{
       path('M0 6 C-29 7 -30 -21 -19 -27 C-4 -36 3 -14 -9 -14 Q-17 -14 -14 -20 C-22 -12 -10 -4 0 -6Z',shade('#ffdb85','#f08b41','#af4334',-29,5))
       path('M-23 -21 Q-22 -25 -18 -26 L-15 -22 L-18 -18Z M-24 -16 L-18 -14 L-17 -10 L-23 -11Z','#a84230',null)
     })
     for(const i of [-1,1]){oval(12*i,-30,6.3,8,gold,ink,1.7,i*.42);dot(12*i,-31,3,4,'#914234')}
   }
   if(k===1){
     oval(-18,-11,7.2,6.8,cream)
     for(const i of [-1,1])joint(i*11,-31,i*(.36+.15*wave-.73*air),()=>{
       c.scale(i,1)
       path('M-5 1 C-5 -16 12 -15 18 -3 C23 10 11 14 7 6 Q3 -2 -5 1',pink)
       dot(12,2,3.3,5.3,'#e46d99',-.44);dot(10,-7,3,1.5,'#fff2ea',.6)
     })
   }
   if(k===2){
     joint(-12,-9,.18*wave+.4*air,()=>path('M1 5 Q-19 9 -22 -9 Q-13 -5 0 -11',mint))
     path('M-21 -12 Q-31 -23 -16 -23 Q-19 -35 -8 -31 Q-4 -44 4 -32','#ffcf49',ink,1.7)
     joint(1,-32,.17*wave-.24*air,()=>{
       path('M0 2 Q-2 -5 2 -8',null,'#48682b',2.7)
       path('M0 -6 Q-12 -3 -14 -12 Q-4 -16 0 -6 M0 -6 Q4 -18 15 -14 Q11 -3 0 -6','#a0ee53','#3d6939',1.65)
       dot(8,-11,3,1,'#ebff9a',-.45)
     })
   }
   if(k===3)path('M-7 -31 Q-12 -49 1 -37 Q11 -45 6 -30',fluff)
   if(k===4){
     oval(-18,-12,6,6,cream)
     for(const i of [-1,1])oval(19*i,-21,8,5,'#ad81ea',ink,1.7,i*.57)
   }
   for(const i of [-1,1])joint(9*i+step*i*3,-4-max(0,i*step*3)-air*2,i*(air*.65+step*.4),()=>{
     oval(0,0,6.4,4,k===3?'#ff981d':fur,ink,1.7)
   })
   path('M-20 -17 Q-19 -35 0 -35 Q18 -35 20 -18 C24 -6 13 -3 0 -3 C-13 -3 -23 -6 -20 -17Z',fur)
   dot(2,-10,12,5.7,'#fff2d9')
   if(k===0){
     path('M-13 -29 Q-10 -35 -1 -34 L-2 -26 L-5 -32 L-9 -25Z','#a54230',null)
     dot(2,-13,12,6,cream)
   }
   if(k===1){
     dot(-6,-29,6,2.6,'#ffede0',-.3)
     bloom(-12,-31,.16*wave)
   }
   if(k===2)for(let i=0;i<3;i++)dot(-12+i*5,-25-i%2*3,1.8,1.4,'#fff8a2')
   if(k===3){
     for(const i of [-1,1])joint(i*17,-14,-i*(.2+.6*air+.5*wave),()=>{
       oval(4*i,0,8.6,4.3,'#ffe189',ink,1.5)
     })
   }
   if(k===4){
     path('M-19 -22 C-28 -30 -19 -38 -13 -35 C-12 -45 0 -46 4 -39 C12 -45 21 -38 18 -32 C28 -29 22 -16 14 -23 Q8 -20 3 -26 Q-3 -21 -10 -25 Q-16 -19 -19 -22Z',blue)
     joint(-12,-30,.24*wave,()=>path('M0 -8 L3 -3 8 -2 4 2 5 7 0 5 -5 7 -4 2 -8 -2 -3 -3Z','#ffde56','#935030',1.4))
   }
   if(k!==3){
     for(const i of [-1,1])joint(i*15,-10,-i*(.32+air*1.7+step*.42),()=>oval(0,0,3.5,4.6,fur,ink,1.3))
   }
   face(k===4?-16:-17,blink,joy,k===3,pose)
   if(pose.strike>.04){
     const reach=pose.strike
     joint(15,-11,-.25*reach,()=>{
       oval(6*reach,0,3+8*reach,4.2,fur,ink,1.5)
       oval(16*reach,0,4+3*reach,4+3*reach,cream,ink,1.7)
       dot(16*reach,1,2.6,2.1,'#ff94a2')
       for(const x of [-3,0,3])dot(16*reach+x,-2.4+abs(x)*.27,1,1.1,'#ff94a2')
     })
   }
   if(k!==4)dot(8,-29,3.3,1.6,'#ffffffa6',.38)
 }
 const rnd=(a,b)=>a+Math.random()*(b-a),pick=arr=>arr[Math.floor(rnd(0,arr.length))]
 const clamp=u=>max(0,min(1,u)),mix=(a,b,u)=>a+(b-a)*u
 const smooth=u=>{u=clamp(u);return u*u*(3-2*u)}
 const arc=u=>max(0,4*u*(1-u))
 const pulse=(u,up,down)=>u<0?smooth(1+u/up):smooth(1-u/down)
 // Walk cycles, starting offsets, body scales and jump heights.
 const pets=[
   [5.3,.2,.94,36],[7.3,1,1.16,72],[7.3,1.17,.98,50],
   [4.8,2.1,.84,40],[8.4,3,1.05,57]
 ].map(([period,offset,size,h])=>({period,offset,size,h,next:rnd(1.6,4.3),giggle:rnd(2,10),dir:1}))
 const names=['다람쥐','꽃토끼','새싹 공룡','작은 새','구름양']
 const reactions=['signature','wink','surprise','sleep','dizzy','crown']
 // Each friend gets a complete random set. Avoid a repeat at the boundary too.
 function nextReaction(pet){
   if(!pet.remaining?.length)pet.remaining=reactions.slice()
   const mood=pick(pet.remaining.filter(name=>name!==pet.previousMood))
   pet.remaining.splice(pet.remaining.indexOf(mood),1)
   pet.previousMood=mood
   return mood
 }
 function greet(pet){
   clearTimeout(pet.expiry)
   pet.greeting={begin:t,side:pick([-1,1]),still:!running(),mood:nextReaction(pet)}
   if(pet.greeting.still){
     pet.expiry=setTimeout(()=>{
       pet.greeting=null
       scene()
     },900)
   }
   scene()
 }
 function createTarget(pet,i){
   const button=document.createElement('button')
   button.type='button'
   button.className='friend-hit'
   button.hidden=true
   button.setAttribute('aria-label',names[i]+'에게 인사하기')
   // Keep the original target as it walks under the pointer. Do not turn
   // a drag, a cancelled touch or a swipe to another village into a tap.
   let press=null
   button.addEventListener('pointerdown',e=>{
     if(!e.isPrimary||e.button!==0){press=null;return}
     press={id:e.pointerId,x:e.clientX,y:e.clientY}
     button.setPointerCapture(e.pointerId)
   })
   const check=e=>{
     if(press&&(e.pointerId!==press.id||Math.hypot(e.clientX-press.x,e.clientY-press.y)>10))press=null
   }
   button.addEventListener('pointermove',check)
   button.addEventListener('pointercancel',()=>{press=null})
   button.addEventListener('pointerup',e=>{
     check(e)
     if(press)greet(pet)
     press=null
   })
   // Keyboard and assistive technology activate the native button directly.
   button.addEventListener('click',e=>{if(e.detail===0)greet(pet)})
   controls.before(button)
   pet.button=button
 }
 pets.forEach(createTarget)
 function react(pet,i,p){
   const greeting=pet.greeting
   if(!greeting)return
   const z=greeting.still ? .36 : t-greeting.begin
   if(z>=1){pet.greeting=null;return}
   p.emote=z
   p.mood=greeting.mood
   p.hit=false
   p.strike=0
   p.surprise=p.mood==='surprise'
   p.laugh=p.mood==='signature'||p.mood==='crown' ? .4 : 0
   if(greeting.still)return
   const wag=sin(z*PI*6)*(1-z)
   const sway=sin(PI*z)
   let bounce=0,lift=0
   switch(p.mood){
     case 'wink':
       p.tilt+=greeting.side*.27*sway
       p.wave=sin(9*z)
       p.squash+=.55*pulse(z-.25,.24,.27)
       break
     case 'surprise':
       bounce=arc((z-.045)/.55)
       lift=44
       p.tilt+=.13*wag
       p.wave=sin(z*38)
       p.squash+=.95*pulse(z-.62,.07,.16)
       break
     case 'sleep':
       p.tilt+=greeting.side*.19*sway
       p.squash+=sway*(1.04+.17*cos(z*13))
       p.wave=-sway
       break
     case 'dizzy':
       p.wave=sin(z*23)
       p.tilt+=.31*sin(z*PI*5)*sway
       p.squash+=.48*abs(wag)
       break
     case 'crown':
       bounce=arc((z-.035)/.36)+arc((z-.46)/.39)
       lift=25
       p.squash+=.64*(pulse(z-.42,.07,.08)+pulse(z-.88,.055,.11))
       p.wave=sin(z*24)
       break
     default:
       bounce=arc((z-.065)/.47)
       lift=[19,37,19,26,16][i]
       p.squash+=.72*pulse(z-.045,.085,.06)+.52*pulse(z-.55,.045,.12)
       p.tilt+=greeting.side*wag*[.19,.11,.17,.08,.2][i]
       p.wave=sin(z*(i===3?44:26))
   }
   p.air=max(p.air,bounce)
   p.lift+=bounce*max(0,min(lift,p.floor-p.lift-emoteTop-44))
 }
 function emote(i,x,y,z,{still,mood}){
   const pop=still?1:.82+.34*pulse(z-.14,.14,.26)
   joint(x,max(y-(still?0:8*smooth(z/.6)),emoteTop),0,()=>{
     c.globalAlpha=clamp((1-z)/.23)
     c.scale(pop,pop)
     if(mood==='wink'){
       for(let n=0;n<5;n++)joint(0,0,n*.4*PI+(still?0:z*1.4),()=>{
         oval(0,-7,5.4,6.8,'#ff99cb','#8e345b',1.4)
       })
       oval(0,0,5.5,5.5,'#ffda48','#8e345b',1.4)
       dot(-1.4,-1.6,1.6,1.3,cream)
     }else if(mood==='surprise'){
       joint(0,0,.13,()=>{
         path('M-3 3 L-6 -10 Q-6 -15 0 -15 Q6 -15 6 -10 L3 3Z','#ffda39','#743323',2)
         oval(0,10,3.8,3.8,'#ffda39','#743323',2)
         dot(-2,-10,1.1,2.2,cream)
       })
     }else if(mood==='sleep'){
       for(const d of [-1,1])joint(d*7,-d*6,-.17,()=>{
         const glyph='M-4 -5 H4 L-4 5 H4'
         path(glyph,null,'#373267',5.4)
         path(glyph,null,'#c4eeff',2.8)
       })
       return
     }else if(mood==='dizzy'){
       joint(0,0,still?-.2:sin(z*8)*.35,()=>{
         oval(0,0,14,6,null,'#79429f',4)
         oval(0,0,14,6,null,'#ffcefb',2)
         for(let n=0;n<3;n++){
           const angle=n*PI*2/3+(still?0:z*7)
           star(14*cos(angle),6*sin(angle),1.25,'#ffe04c')
         }
       })
       return
     }else if(mood==='crown'){
       path('M-10 9 L-14 -8 -6 -2 0 -12 6 -2 14 -8 10 9Z','#ffce32','#843824',1.9)
       for(const d of [-1,0,1])oval(13*d,d?-8:-12,2.1,2.1,'#fff5b1','#843824',1.3)
       path('M0 -3 L3 1 0 5 -3 1Z','#fe4960','#983140',1.2)
       path('M-9 6 H9',null,'#fff4ac',1.6)
     }else if(i===0){
       joint(0,0,.38,()=>{
         path('M-9 -4 Q-11 7 0 12 Q11 7 9 -4Z','#ffc267',ink,1.7)
         path('M0 -7 Q-2 -12 2 -14',null,ink,3)
         path('M-11 -1 Q-11 -10 0 -10 Q11 -10 11 -1 Q0 3 -11 -1Z','#ae5732',ink,1.7)
         dot(-5,4,1.2,2.2,cream,-.45)
       })
     }else if(i===1){
       path('M0 11 C-26 -5 -8 -19 0 -8 C8 -19 26 -5 0 11Z','#ff477a','#fffbea',2)
       dot(-6,-6,2.8,1.6,'#fff',-.55)
     }else if(i===2){
       path('M0 10 Q-2 3 1 -2',null,'#394d22',3.5)
       path('M0 1 Q-15 4 -15 -10 Q-2 -12 0 1 Q2 -13 16 -11 Q15 2 0 1Z','#affb63','#38532d',1.8)
       dot(9,-7,3,1.4,'#fffbc1',-.5)
     }else if(i===3){
       path('M-6 4 V-9 L9 -13 V4 C9 11 -2 11 -1 5 Q0 1 5 2 V-6 L-2 -4 V7 C-3 15 -14 13 -12 7 Q-11 3 -6 4Z','#63e8ff','#472869',1.8)
     }else{
       path('M0 -14 L4 -5 14 -4 7 3 9 13 0 8 -9 13 -7 3 -14 -4 -4 -5Z','#ffdb41','#994323',1.8)
       star(-3,-3,.8,'white')
     }
     for(const d of [-1,1])star(18*d,6*d,still ? .85 : 1.1-z*.55,d===1?'#fff':'#fff497')
   })
 }
 let play=null,again=rnd(.35,.85),previous='',previousPair=''
 function start(){
   const options=[[1,2,0],[2,3,1],[2,4,2],[3,4,3]]
   const candidates=options.filter(p=>p[2]!==previousPair)
   const [left,right,point]=pick(!previous?[options[0]]:candidates.length?candidates:options)
   const kind=pick((previous?['tap','dodge','magic']:['tap','dodge']).filter(k=>k!==previous))
   previous=kind;previousPair=point
   const beats=[],n=kind==='tap'?pick([2,3,4]):2
   let actor=pick([left,right]),at=kind==='magic'?1.51:1.18
   for(let i=0;i<n;i++){
     const other=actor===left?right:left
     beats.push({actor,other,at,miss:kind==='dodge'&&i===0,spell:kind==='magic',seed:rnd(0,6)})
     actor=other
     if(i<n-1)at+=kind==='magic' ? .99 : kind==='dodge' ? .81 : rnd(.49,.66)
   }
   const laugh=at+.52,leave=laugh+rnd(1.14,1.56)
   play={left,right,point,jitter:rnd(-16,16),begin:t,beats,laugh,leave,end:leave+.96,dist:kind==='magic'?72:36}
   for(const id of [left,right]){
     const pet=pets[id]
     // Finish a jump already in flight before the first tap.
     if(pet.next>t)pet.next=t+play.end+rnd(.4,3)
     pets[id].giggle=t+play.end+rnd(3,11)
   }
   const audience=pets.filter((p,i)=>i!==left&&i!==right)
   if(audience.length)pick(audience).giggle=t+laugh+rnd(-.26,.24)
 }
 function tickPlay(){
   if(play&&t-play.begin>=play.end){
     play=null;again=t+rnd(1.7,5.1)
   }
   if(!play&&t>=again)start()
   if(play)play.center=min(width-145,centers[play.point]+play.jitter)
   for(const p of pets){
     if(t>p.giggle+1.1)p.giggle=t+rnd(6,15)
     if(t>p.next+sqrt(p.h/132)*1.45){
       const busy=play&&(p===pets[play.left]||p===pets[play.right])
       p.next=busy?play.begin+play.end+rnd(.5,3):t+rnd(2,6)
     }
   }
 }
 // Blend a patrol into a shared encounter, then return each friend to its route.
 function act(i,p,ground){
   const g=t-pets[i].giggle
   if(g>=0&&g<.94)p.laugh=g+.01
   if(!play)return
   if(i!==play.left&&i!==play.right){
     if(i===3)return
     // Spectators leave a gap for the approach and recoil.
     const room=play.dist+89
     const limit=play.center+(i<play.left?-room:room)
     const aside=i<play.left?min(p.x,limit):max(p.x,limit)
     const weight=smooth((t-play.begin)/.85)*smooth((play.begin+play.end-t)/.9)
     p.x=mix(p.x,max(34,min(width-40,aside)),weight)
     return
   }
   const {center,begin,beats,left,dist,leave,laugh}=play
   const side=i===left?1:-1,z=t-begin,join=smooth(z/.87),exit=smooth((z-leave)/.96),w=join-exit
   const travel=sin(PI*w)
   const target=center-side*dist
   const targetDir=Math.sign(target-p.x)||side
   p.x=mix(p.x,target,w)
   if(w>.015)p.dir=w>.94?side:z>leave?-targetDir:targetDir
   p.floor=mix(p.floor,ground,w)
   p.walk=mix(p.walk,0,w)+travel*sin(z*31)
   if(i===3){p.lift+=travel*43;p.wave=sin(t*25)}
   else p.lift+=travel*abs(sin(z*12))*9
   if(z>=laugh&&z<leave)p.laugh=z-laugh+.01
   for(const beat of beats){
     const dt=z-beat.at
     if(i===beat.actor){
       const k=dt+(beat.spell ? .36 : 0)
       const wind=pulse(k+.155,.15,.12),go=pulse(k,.13,.26)
       p.strike=max(p.strike,go)
       p.x+=side*(go*(beat.spell?7:15)-wind*6)
       p.tilt+=side*(go*.17-wind*.16)
       p.squash+=wind*.8
       p.lift+=6*arc((k+.11)/.27)
       if(beat.miss&&dt>.1&&dt<.44)p.surprise=true
     }else if(beat.miss){
       const leap=arc((dt+.20)/.60)
       p.lift+=65*leap;p.tilt+=side*.24*leap;p.air=max(p.air,leap)
       p.squash+=pulse(dt+.25,.09,.07)+pulse(dt-.43,.06,.12)
     }else{
       const recoil=dt>=0?pulse(dt-.1,.1,.32):0
       p.x-=side*recoil*(beat.spell?30:19)
       p.tilt-=side*recoil*.36
       p.lift+=arc(dt/.32)*(beat.spell?24:14)
       p.squash+=pulse(dt-.33,.045,.08)*.9
       if(dt>=0&&dt<.28)p.hit=true
     }
   }
 }
 function effects(ground){
   if(!play)return
   const {begin,beats,center,left,dist}=play
   for(const beat of beats){
     const dt=t-begin-beat.at,side=beat.actor===left?1:-1
     if(dt<-.37||dt>.46)continue
     const x=center+side*(dist-19),y=ground-20
     if(beat.spell&&dt<0){
       const u=clamp(1+dt/.36)
       for(let n=5;n>=0;n--){
         const b=max(0,u-n*.055)
         const px=mix(center-side*39,x,b),py=y-18*arc(b)
         if(n)dot(px,py,9-n,9-n,'#ffeab866')
         else{
           oval(px,py,13,13,'#fff4ac91','#fff',1.6)
           joint(px,py,u*PI*2,()=>path('M0 -12 L4 -5 12 -4 6 2 7 10 0 7 -7 10 -6 2 -12 -4 -4 -5Z','#ffdb4c','#be5023',1.45))
           star(px-5,py-6,.85,'#fff')
         }
       }
     }
     if(dt<0)continue
     if(beat.miss){
       joint(x,y,0,()=>{
         c.scale(side,1);c.globalAlpha=clamp(1-dt/.32)
         path('M-18 -7 Q5 -16 33 -7 M-14 0 Q23 -6 42 2 M-4 6 Q16 4 26 9',null,'#fffaca',2.6)
       })
       continue
     }
     const u=clamp(dt/.4)
     joint(x,y,beat.seed,()=>{
       c.globalAlpha=1-u*u
       if(u<.55){
         const a=.7+.5*sin(u*PI*2)-.47*u
         c.scale(a,a)
         path('M0 -23 L5 -9 18 -14 11 -2 22 6 8 8 7 20 -3 10 -19 17 -11 2 -23 -5 -8 -7 -9 -19 -1 -11Z','#ffda43','#ca542a',1.8)
         star(0,0,2.6,'#ffffef')
       }
       for(let n=0;n<8;n++){
         const a=n*PI/4,r=18+u*(n%2?20:31)
         star(cos(a)*r,sin(a)*r+12*u*u,1.5-u,n%2?'#fff9b1':'#ffb44b')
       }
     })
   }
 }
 function giggle(x,y,z){
   joint(x,y,0,()=>{
     c.globalAlpha=clamp(z*9)
     for(const d of [-1,1]){
       joint(d*23,-35,.09*sin(z*19),()=>{
         c.scale(d,1)
         const rays='M0 -4 L4 -10 M5 0 L12 -3 M5 5 L10 6'
         path(rays,null,'#873951',4.5);path(rays,null,'#ffe159',2.6)
       })
     }
     if(z<1.1){
       const a=sin(z*PI/1.1)
       joint(5*sin(7*z),-54-18*z,.15*sin(z*8),()=>{
         c.scale(a,a)
         path('M0 8 C-21 -5 -6 -16 0 -8 C6 -16 21 -5 0 8Z','#ff5787','#fff4df',1.9)
         dot(-5,-6,2,1,'#fff')
       })
     }
   })
 }
 function scene(){
   c.clearRect(0,0,width,height)
   const ground=min(controlTop-1,baseY+artHeight*[253,252,241,242][map]/300)
   tickPlay()
   for(let i=0;i<pets.length;i++){
     const pet=pets[i],{a,b,period,offset,size,h}=pet,phase=(t+offset)%period/period
     const leg=min(1,phase*2.52,2.52*(1-phase)),v=sin(PI*leg)
     if(leg<1)pet.dir=phase<.5?1:-1
     const u=(t-pet.next)/sqrt(h/132)
     const p={x:a+(b-a)*(.5-.5*cos(leg*PI)),floor:i===3?baseY+artHeight*[148,138,142,133][map]/300:ground,dir:pet.dir,
       walk:sin(leg*(i===1||i===2?12:8)*PI)*v*(1-arc(u)),wave:sin(t*5+i),tilt:0,air:arc(u),lift:h*arc(u),
       squash:max(0,1-abs(u+.095)*10)+max(0,1-abs(u-1.08)*9),strike:0,laugh:0}
     act(i,p,ground)
     react(pet,i,p)
     const {x,floor,air,wave,walk,laugh}=p
     const chuckle=pet.greeting?.still?0:laugh?sin(22*laugh+i):0
     const bob=abs(walk)*3.6+p.lift+abs(chuckle)*5,scale=size
     if(pet.button.hidden)pet.button.hidden=false
     pet.button.style.transform='translate('+x*unit+'px,'+(floor-bob-19*scale)*unit+'px) translate(-50%,-50%)'
     const width=1+.13*p.squash-.045*air,height=1-.19*p.squash+.075*air+.028*wave+chuckle*.075
     dot(x,floor,scale*(19-8*air),scale*3.7,night?'#10073688':'#301b4b55')
     if(u>1&&u<1.42)for(const sign of [-1,1]){
       const k=(u-1)/.42
       dot(x+(13+k*17)*sign,floor-3-7*k,4*(1-k),2*(1-k),'#fff2ccbf')
     }
     joint(x,floor-bob,.045*walk+p.tilt+chuckle*.09,()=>{
       c.scale(p.dir*scale*width,scale*height)
       draw(i,walk,air,wave,(t+i*.76)%3.8<.125,air>.64||laugh>0,p)
     })
     if(pet.greeting)emote(i,x,floor-bob-44*scale-14,p.emote,pet.greeting)
     else if(laugh&&air<.05)giggle(x,floor-bob-38*(scale-1),laugh)
     else if(air>.3)for(const j of [-1,1])star(x+scale*j*(24+clamp(u)*6),floor-bob-scale*(j===1?34:13)+clamp(u)*8,air*(j===1?1.05:.72),j===1?'#fff8a9':'#fff')
   }
   effects(ground)
 }

 // Keep round sprites at every aspect ratio. Anchor the bird to the actual
 // island, and reserve the copy, links and lower controls for navigation.
 function layout(){
   const w=stage.clientWidth,h=stage.clientHeight
   if(!w||!h)return
   const small=matchMedia('(max-width:740px)').matches
   unit=small?min(w/532,theatre.clientHeight/300):w/1180
   const ratio=min(2,window.devicePixelRatio||1)
   width=w/unit;height=h/unit
   canvas.width=Math.round(w*ratio)
   canvas.height=Math.round(h*ratio)
   c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
   c.lineCap=c.lineJoin='round'
   baseY=theatre.offsetTop/unit
   artHeight=theatre.clientHeight/unit
   controlTop=controls.offsetTop/unit
   const left=stage.getBoundingClientRect().left
   emoteTop=small?(stage.querySelector('h1').getBoundingClientRect().bottom-stage.getBoundingClientRect().top)/unit+30:24
   const rightEdge=(lastLink.getBoundingClientRect().right-left)/unit
   const island=max((theatre.offsetLeft+theatre.clientWidth*.48)/unit,small?0:rightEdge+65)
   const startX=small?width*.23:max(476,rightEdge+56)
   const endX=small?width*.60:startX+235
   const span=small?width*.18:137
   const gap=w<760?76:(first.getBoundingClientRect().left-left)/unit
   pets[0].size=!small&&gap<92 ? .78 : .94
   const routes=[
     small?[42,width*.135]:[34,max(34,gap-48)],
     [startX,startX+span],[endX-span,endX],
     [island-21,island+21],[width*.85,width-44]
   ]
   pets.forEach((pet,i)=>{
     [pet.a,pet.b]=routes[i]
     pet.button.style.width=(i===1?54:48)*unit*pet.size+'px'
     pet.button.style.height=44*unit*pet.size+'px'
   })
   centers=small?[width*.39,width*.52,width*.67,width*.735]:
     [startX+109,startX+255,startX+366,width-163]
   sync()
 }
 let frame=0,last=0,away=false
 const running=()=>!away&&window.MapleMotion?.enabled()&&!stage.classList.contains('rest')
 function tick(now){
   frame=0
   if(!running())return
   // Limit redraws on high-refresh displays and skip time spent in a hidden tab.
   if(now-last>=1000/30-1){
     if(last)t+=min(.067,(now-last)/1000)
     last=now
     scene()
   }
   frame=requestAnimationFrame(tick)
 }
 function sync(){
   cancelAnimationFrame(frame)
   last=0
   if(!width||!stage.hasAttribute('data-map'))return
   if(!running())for(const pet of pets)if(!pet.greeting?.still)pet.greeting=null
   map=Number(stage.dataset.map)
   night=layers.dataset.time==='night'
   scene()
   if(running())frame=requestAnimationFrame(tick)
 }
 new MutationObserver(sync).observe(stage,{attributes:true,attributeFilter:['class','data-map']})
 new MutationObserver(sync).observe(layers,{attributes:true,attributeFilter:['data-time']})
 if('ResizeObserver' in window){
   const sizes=new ResizeObserver(layout)
   for(const el of [stage,theatre,actions,controls])sizes.observe(el)
 }
 window.addEventListener('resize',layout)
 window.addEventListener('maple-motion-change',sync)
 window.addEventListener('pagehide',()=>{away=true;cancelAnimationFrame(frame)})
 window.addEventListener('pageshow',()=>{away=false;layout()})
 document.fonts?.ready.then(layout)
 layout()
}
