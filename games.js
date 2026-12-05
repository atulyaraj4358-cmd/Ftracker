'use strict';
(()=>{
const $=s=>document.querySelector(s),G={};let mute=localStorage.vmute==='1',stop=null,cur=null,prevFocus=null;
const best=k=>+localStorage['vb_'+k]||0;
function beep(f=440,d=.08){if(mute)return;try{const a=beep.c||(beep.c=new(window.AudioContext||window.webkitAudioContext)()),o=a.createOscillator(),g=a.createGain();o.frequency.value=f;o.type='sine';g.gain.value=.05;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+d)}catch(e){}}
function fx(){const P=[];return{add(x,y,n=12,e=['✨']){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=60+Math.random()*180;P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:1,e:e[i%e.length]})}},
 txt(x,y,s,c='#fff'){P.push({x,y,vx:0,vy:-60,l:1,s,c,t:1})},
 step(dt){for(const p of P){p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.t)p.vy+=300*dt;p.l-=dt*(p.t?.9:1.4)}for(let i=P.length;i--;)if(P[i].l<=0)P.splice(i,1)},
 draw(c){c.textAlign='center';for(const p of P){c.globalAlpha=Math.max(0,p.l);if(p.t){c.fillStyle=p.c;c.font='bold 20px system-ui';c.fillText(p.s,p.x,p.y)}else{c.font='16px serif';c.fillText(p.e,p.x,p.y)}}c.globalAlpha=1}}}
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)};
const pos=(cv,e)=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}};
function loop(step,draw){let last=performance.now(),raf,on=true;const fr=t=>{if(!on)return;const dt=Math.min(.033,(t-last)/1000);last=t;step(dt);draw();raf=requestAnimationFrame(fr)};raf=requestAnimationFrame(fr);return()=>{on=false;cancelAnimationFrame(raf)}}

/* ===== Brainrot Merge ===== */
G.merge=(cv,h)=>{const c=cv.getContext('2d'),W=cv.width,H=cv.height,E=['🐸','🐹','🐱','🐶','🦊','🐼','🦁','🐘','🐉'],R=[16,21,27,34,42,51,61,72,84],LINE=80,f=fx();
let B=[],x=W/2,rnd=()=>Math.random()*4|0,cu=rnd(),nx=rnd(),cd=0,ot=0,sc=0,done=false;
const drop=()=>{if(cd>0||done)return;B.push({x,y:30,vx:0,vy:0,r:R[cu],t:cu,age:0});beep(300);cu=nx;nx=rnd();cd=.55};
const mv=e=>{x=Math.max(R[cu],Math.min(W-R[cu],pos(cv,e).x))};
cv.onpointermove=mv;cv.onpointerdown=mv;cv.onpointerup=e=>{mv(e);drop()};
function phys(dt){const add=[];
 for(const b of B){b.vy+=900*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.age+=dt;b.vx*=.998;
  if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.3}if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*.3}
  if(b.y>H-b.r){b.y=H-b.r;b.vy=-Math.abs(b.vy)*.2;b.vx*=.98}}
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j];if(a.dead||b.dead)continue;
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=a.r+b.r;if(d>=m||!d)continue;
  if(a.t==b.t&&a.t<8){a.dead=b.dead=1;const t=a.t+1,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;add.push({x:mx,y:my,vx:0,vy:0,t,r:R[t],age:0});
   sc+=t*10;h.score(sc);f.add(mx,my,14,[E[t],'✨','💥']);f.txt(mx,my-20,'+'+t*10,'#ffe14d');beep(260+t*70,.12);if(t>=5)h.shake();continue}
  const nx=dx/d,ny=dy/d,ma=a.r*a.r,mb=b.r*b.r,ov=m-d;
  a.x-=nx*ov*mb/(ma+mb);a.y-=ny*ov*mb/(ma+mb);b.x+=nx*ov*ma/(ma+mb);b.y+=ny*ov*ma/(ma+mb);
  const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vn<0){const J=-1.2*vn/(1/ma+1/mb);a.vx-=J*nx/ma;a.vy-=J*ny/ma;b.vx+=J*nx/mb;b.vy+=J*ny/mb}}
 B=B.filter(b=>!b.dead).concat(add)}
function step(dt){if(done)return;cd-=dt;phys(dt/2);phys(dt/2);f.step(dt);
 const hit=B.some(b=>b.y-b.r<LINE&&b.age>1.2&&Math.abs(b.vy)<40);ot=hit?ot+dt:0;if(ot>1.5){done=true;h.over(sc)}}
function ball(e,px,py,r,t){const g=c.createRadialGradient(px-r/3,py-r/3,r/8,px,py,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'hsla('+(t*40+200)+',90%,60%,.35)');
 c.fillStyle=g;c.beginPath();c.arc(px,py,r,0,6.29);c.fill();c.strokeStyle='rgba(255,255,255,.5)';c.stroke();c.font=r*1.35+'px serif';c.textAlign='center';c.textBaseline='middle';c.fillText(e,px,py+r*.05)}
function draw(){c.clearRect(0,0,W,H);c.setLineDash([8,8]);c.strokeStyle=ot>0?'#ff453a':'rgba(255,255,255,.4)';c.beginPath();c.moveTo(0,LINE);c.lineTo(W,LINE);c.stroke();c.setLineDash([]);
 if(!done){c.globalAlpha=.25;c.fillStyle='#fff';c.fillRect(x-1,36,2,H);c.globalAlpha=1;ball(E[cu],x,30,R[cu],cu)}
 B.forEach(b=>ball(E[b.t],b.x,b.y,b.r,b.t));c.font='12px system-ui';c.fillStyle='#fff';c.textAlign='right';c.fillText('Next',W-44,14);ball(E[nx],W-18,22,12,nx);f.draw(c);c.textBaseline='alphabetic'}
const s=loop(step,draw);return()=>{s();cv.onpointermove=cv.onpointerdown=cv.onpointerup=null}};

/* ===== Emoji Snake ===== */
G.snake=(cv,h)=>{const c=cv.getContext('2d'),N=18,S=cv.width/N,FD=['🍎','🍕','🍔','🍩','🍓','🍉','🍪','🍇'],f=fx();
let sn=[{x:9,y:9},{x:8,y:9},{x:7,y:9}],dir={x:1,y:0},q=[],food,sc=0,acc=0,sp=.15,done=false,tm=0,sx,sy;
const place=()=>{do{food={x:Math.random()*N|0,y:Math.random()*N|0,e:FD[Math.random()*8|0]}}while(sn.some(s=>s.x==food.x&&s.y==food.y))};place();
const turn=(x,y)=>{const l=q.length?q[q.length-1]:dir;if((l.x==-x&&l.y==-y)||(l.x==x&&l.y==y))return;if(q.length<3)q.push({x,y})};
const K={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
const kd=e=>{const k=K[e.key]||K[e.key.toLowerCase()];if(k){e.preventDefault();turn(...k)}};document.addEventListener('keydown',kd);
cv.onpointerdown=e=>{sx=e.clientX;sy=e.clientY};cv.onpointerup=e=>{const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;Math.abs(dx)>Math.abs(dy)?turn(Math.sign(dx),0):turn(0,Math.sign(dy))};
function tick(){if(q.length)dir=q.shift();const hd={x:sn[0].x+dir.x,y:sn[0].y+dir.y},eat=hd.x==food.x&&hd.y==food.y;
 if(hd.x<0||hd.y<0||hd.x>=N||hd.y>=N||(eat?sn:sn.slice(0,-1)).some(s=>s.x==hd.x&&s.y==hd.y)){done=true;beep(120,.3);h.shake();return h.over(sc)}
 sn.unshift(hd);if(eat){sc+=10;h.score(sc);sp=Math.max(.065,sp-.004);f.add((hd.x+.5)*S,(hd.y+.5)*S,10,[food.e,'✨']);f.txt((hd.x+.5)*S,hd.y*S,'+10','#7dff9a');beep(600+sn.length*8);place()}else sn.pop()}
function step(dt){tm+=dt;f.step(dt);if(done)return;acc+=dt;while(acc>=sp&&!done){acc-=sp;tick()}}
function draw(){c.clearRect(0,0,cv.width,cv.height);for(let i=0;i<N;i++)for(let j=0;j<N;j++)if((i+j)%2){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(i*S,j*S,S,S)}
 c.textAlign='center';c.textBaseline='middle';c.font=S*.8+'px serif';c.fillText(food.e,(food.x+.5)*S,(food.y+.5)*S+Math.sin(tm*6)*2);
 for(let i=sn.length-1;i>0;i--){c.shadowColor=c.fillStyle='hsl('+((tm*80+i*14)%360)+',90%,60%)';c.shadowBlur=14;c.beginPath();c.arc((sn[i].x+.5)*S,(sn[i].y+.5)*S,S*.42*(1-i/sn.length*.35),0,6.29);c.fill()}
 c.shadowBlur=0;c.font=S*.95+'px serif';c.fillText('🐍',(sn[0].x+.5)*S,(sn[0].y+.5)*S);f.draw(c);c.textBaseline='alphabetic'}
const s=loop(step,draw);return()=>{s();document.removeEventListener('keydown',kd);cv.onpointerdown=cv.onpointerup=null}};

/* ===== Emoji Memory Match ===== */
G.memory=(cv,h)=>{const c=cv.getContext('2d'),W=cv.width,H=cv.height,EM=['🍎','🐸','🚀','🎸','🍕','🦄','🌈','🎮','👾','🍩','⚽','🐙'],f=fx();
let lv=1,sc=0,cards=[],sel=[],lock=false,tl=0,tmax=1,combo=0,done=false,tasks=[];
const after=(ms,fn)=>tasks.push({t:ms/1000,fn});
function setup(){const pairs=Math.min(3+lv,12),n=pairs*2,cols=4,rows=Math.ceil(n/cols),cw=(W-20-(cols-1)*10)/cols,ch=Math.min(cw*1.2,(H-100-(rows-1)*10)/rows);
 const e=EM.slice(0,pairs).flatMap(x=>[x,x]).sort(()=>Math.random()-.5);tl=tmax=15+pairs*7;sel=[];lock=false;
 cards=e.map((em,i)=>({e:em,x:10+(i%cols)*(cw+10),y:70+(i/cols|0)*(ch+10),w:cw,h:ch,f:0,tf:0,m:false}))}
setup();
cv.onpointerdown=ev=>{if(lock||done)return;const p=pos(cv,ev),k=cards.find(k=>p.x>=k.x&&p.x<=k.x+k.w&&p.y>=k.y&&p.y<=k.y+k.h);if(!k||k.m||k.tf)return;
 k.tf=1;sel.push(k);beep(500,.06);if(sel.length<2)return;lock=true;const[a,b]=sel;
 after(650,()=>{if(a.e==b.e){a.m=b.m=true;combo++;sc+=100*combo;h.score(sc);beep(800+combo*60,.15);f.add(a.x+a.w/2,a.y+a.h/2,10,['✨',a.e]);f.add(b.x+b.w/2,b.y+b.h/2,10,['✨',b.e]);
   if(combo>1)f.txt(W/2,H/2,'🔥 Combo x'+combo+'!','#ffe14d');
   if(cards.every(k=>k.m)){const bonus=Math.ceil(tl)*5;sc+=bonus;h.score(sc);f.txt(W/2,H/2-40,'🎉 Level '+lv+' clear! +'+bonus,'#7dff9a');lv++;beep(1000,.3);after(1300,setup);sel=[];return}}
  else{combo=0;a.tf=b.tf=0;beep(180,.12)}sel=[];lock=false})};
function step(dt){f.step(dt);for(let i=tasks.length;i--;){tasks[i].t-=dt;if(tasks[i].t<=0){const t=tasks.splice(i,1)[0];t.fn()}}
 for(const k of cards)k.f+=Math.sign(k.tf-k.f)*Math.min(Math.abs(k.tf-k.f),dt*5);
 if(!done&&!cards.every(k=>k.m)){tl-=dt;if(tl<=0){done=true;beep(120,.4);h.shake();h.over(sc)}}}
function draw(){c.clearRect(0,0,W,H);c.fillStyle='rgba(255,255,255,.15)';rr(c,10,14,W-20,12,6);c.fill();c.fillStyle=tl/tmax<.25?'#ff453a':'#7dff9a';rr(c,10,14,Math.max(0,(W-20)*tl/tmax),12,6);c.fill();
 c.fillStyle='#fff';c.font='bold 15px system-ui';c.textAlign='left';c.fillText('Level '+lv,12,52);c.textAlign='right';c.fillText('⏱️ '+Math.max(0,Math.ceil(tl))+'s'+(combo>1?'  🔥x'+combo:''),W-12,52);
 for(const k of cards){const sx=Math.abs(Math.cos(k.f*Math.PI));c.save();c.translate(k.x+k.w/2,k.y+k.h/2);c.scale(Math.max(.02,sx),1);
  if(k.f>.5){c.fillStyle='rgba(255,255,255,.9)';c.strokeStyle=k.m?'#3dff7a':'#fff';c.lineWidth=k.m?4:1;rr(c,-k.w/2,-k.h/2,k.w,k.h,14);c.fill();c.stroke();c.font=k.w*.55+'px serif';c.textAlign='center';c.textBaseline='middle';c.fillText(k.e,0,0)}
  else{const g=c.createLinearGradient(-k.w/2,-k.h/2,k.w/2,k.h/2);g.addColorStop(0,'#7c5cff');g.addColorStop(1,'#ff6bd6');c.fillStyle=g;rr(c,-k.w/2,-k.h/2,k.w,k.h,14);c.fill();c.font=k.w*.4+'px serif';c.textAlign='center';c.textBaseline='middle';c.fillText('❓',0,0)}
  c.restore()}f.draw(c);c.textBaseline='alphabetic'}
const s=loop(step,draw);return()=>{s();cv.onpointerdown=null}};

/* ===== Hub + overlay ===== */
const DEF={merge:{n:'🐸 Brainrot Merge',w:360,h:540,d:'Drop & merge animals up to the 🐉'},snake:{n:'🐍 Emoji Snake',w:360,h:360,d:'Eat emojis, swipe or WASD'},memory:{n:'🧠 Memory Match',w:360,h:520,d:'Find pairs before time runs out'}};
function tiles(){$('#tiles').innerHTML=Object.entries(DEF).map(([k,d])=>`<button class="tile glass" data-g="${k}"><b>${d.n}</b><small>${d.d}</small><em>🏆 ${best(k)}</em></button>`).join('')}
function close(){if(!cur)return;stop&&stop();stop=null;cur.remove();cur=null;tiles();prevFocus&&prevFocus.focus&&prevFocus.focus()}
function open(k){close();prevFocus=document.activeElement;const d=DEF[k],o=document.createElement('div');o.id='gov';o.className='glass';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',d.n);
 o.innerHTML=`<div class="gh"><b>${d.n}</b><span>⭐ <i id="gs">0</i></span><span>🏆 <i id="gb">${best(k)}</i></span><button id="gm" aria-label="Toggle sound">${mute?'🔇':'🔊'}</button><button id="gr" aria-label="Restart">🔄</button><button id="gx" aria-label="Close">✖️</button></div><canvas width="${d.w}" height="${d.h}"></canvas><div class="go" hidden><h2></h2><button class="btn">Play again 🔁</button></div>`;
 document.body.append(o);cur=o;const cv=o.querySelector('canvas'),go=o.querySelector('.go');
 const start=()=>{stop&&stop();go.hidden=true;$('#gs').textContent=0;
  stop=G[k](cv,{score:n=>{$('#gs').textContent=n},shake:()=>{cv.classList.remove('shake');void cv.offsetWidth;cv.classList.add('shake')},
   over:n=>{const nb=n>best(k);if(nb){localStorage['vb_'+k]=n;$('#gb').textContent=n;if(typeof confetti=='function')confetti()}
    go.querySelector('h2').textContent=(nb?'🎉 New best! ':'💥 Game over — ')+n;go.hidden=false;go.querySelector('button').focus();
    if(typeof api=='function')api('submit_score',{game:k,name:(typeof user!=='undefined'&&user)||'Guest',score:n})}})};
 o.querySelector('#gx').onclick=close;o.querySelector('#gr').onclick=start;go.querySelector('button').onclick=start;
 o.querySelector('#gm').onclick=e=>{mute=!mute;localStorage.vmute=mute?'1':'0';e.target.textContent=mute?'🔇':'🔊'};
 o.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const b=[...o.querySelectorAll('button:not([hidden])')].filter(x=>x.offsetParent);if(!b.length)return;const i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus()});
 start();o.querySelector('#gx').focus()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur){e.preventDefault();close()}});
document.addEventListener('click',e=>{const t=e.target.closest('[data-g]');if(t)open(t.dataset.g)});
tiles();
})();
