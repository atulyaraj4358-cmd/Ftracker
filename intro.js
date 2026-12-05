(()=>{
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
const o=document.createElement('div');o.id='intro';o.setAttribute('role','presentation');
o.innerHTML='<div class="ix"><i></i><i></i></div><canvas class="idots"></canvas><div class="iy"><h2 class="it" aria-label="A Vault">'+'A Vault'.split('').map((c,i)=>'<span style="--i:'+i+'">'+(c===' '?'&nbsp;':c)+'</span>').join('')+'</h2><svg class="ink" viewBox="0 0 800 300" preserveAspectRatio="none"><path d="M30 230 C170 40 300 290 450 150 S690 40 775 210"/><path class="b" d="M120 262 C170 200 270 275 340 232"/></svg><div class="icard">🔒<small>Vault</small></div></div><div class="ib"></div><button class="isk" type="button">Skip ⏭</button>';
document.body.prepend(o);document.documentElement.style.overflow='hidden';
const cv=o.querySelector('canvas'),c=cv.getContext('2d');let W,H,run=true;const t0=performance.now();
const rs=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight};rs();addEventListener('resize',rs);
function dots(now){if(!run)return;const t=(now-t0)/1000;c.clearRect(0,0,W,H);
 const g=Math.max(26,Math.min(W,H)/15),cx=W/2,cy=H/2,R=Math.min(1,Math.max(0,(t-1)/1.3))*Math.max(W,H)*.5;
 if(t>1)for(let x=cx%g-g;x<W+g;x+=g)for(let y=cy%g-g;y<H+g;y+=g){const d=Math.abs(x-cx)+Math.abs(y-cy);if(d>R)continue;
  const w=Math.sin(d/40-t*5),r=g*(.1+.2*(w+1)/2);c.fillStyle='hsl('+((d*.7+t*110)%360)+',90%,'+(w>.4?'86%':'62%')+')';c.beginPath();c.arc(x,y,r,0,6.29);c.fill()}
 requestAnimationFrame(dots)}
requestAnimationFrame(dots);
let done=false;function end(){if(done)return;done=true;run=false;removeEventListener('resize',rs);o.remove();document.documentElement.style.overflow=''}
const tm=setTimeout(end,7200);
function skip(){if(done)return;clearTimeout(tm);o.classList.add('quit');setTimeout(end,460)}
o.querySelector('.isk').onclick=skip;o.addEventListener('pointerdown',e=>{if(e.target===o||e.target.closest('.iy'))skip()});
})();
