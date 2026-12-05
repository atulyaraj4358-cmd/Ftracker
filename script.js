'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TABS=['All','APK','PDF','ZIP','Apps','Games'],THEMES={aurora:'#7c5cff',sunset:'#ff7a45',ocean:'#1e90ff',candy:'#ff7ac8',neon:'#00ffa3',forest:'#2ecc71'};
let S={files:[],apps:[],version:0},tab='All',q='',tok=sessionStorage.vt||'',user=localStorage.vu||'',fresh={},known=null,delay=5000,mine=new Set();
const isAdmin=()=>!!tok;
function toast(msg,type='info',act){const t=document.createElement('div');t.className='toast glass '+type;t.innerHTML=(type=='error'?'⚠️':type=='success'?'✅':'ℹ️')+' <span>'+esc(msg)+'</span>';
 if(act){const b=document.createElement('button');b.textContent=act[0];b.onclick=()=>{act[1]();t.remove()};t.append(b)}
 $('#toasts').append(t);setTimeout(()=>t.remove(),act?7000:3500)}
function confetti(){for(let i=0;i<40;i++){const s=document.createElement('span');s.className='cf';s.textContent=['🎉','✨','🎊','⭐'][i%4];s.style.left=Math.random()*100+'vw';s.style.setProperty('--x',(Math.random()*200-100)+'px');s.style.animationDelay=Math.random()*.5+'s';document.body.append(s);setTimeout(()=>s.remove(),2800)}}
async function api(act,body,qs='',retry=1){
 try{const r=await fetch('api.php?action='+act+qs,{method:body?'POST':'GET',credentials:'include',headers:{'Content-Type':'application/json','X-Token':tok},body:body?JSON.stringify(body):undefined});
  const t=await r.text();let j;try{j=JSON.parse(t)}catch(e){if(retry)return api(act,body,qs,0);toast('Server returned HTML. Open the site once in a normal browser tab and try again.','error');return null}
  j._s=r.status;return j}catch(e){return null}}
function dot(c){$('#sync').className='sd '+c;$('#pill').hidden=c!=='off'}
async function sync(first){dot('sync');const v=await api('version');if(!v||v.version==null){dot('off');delay=Math.min(delay*2,60000);return}
 delay=document.hidden?30000:5000;
 if(v.version!==S.version){const d=await api('list');if(d&&d.files){const all=[...d.files,...d.apps];
  if(known){all.filter(i=>!known.has(i.id)&&!mine.has(i.id)).forEach(i=>{fresh[i.id]=Date.now();toast('🆕 New '+(i.type=='APP'?'app':'file')+' added: '+i.title,'info',['View',()=>{tab='All';q=i.title;$('#q').value=q;render();scrollTo({top:300,behavior:'smooth'})}])})}
  known=new Set(all.map(i=>i.id));S=d;render()}}
 dot('ok')}
function loop(){setTimeout(async()=>{await sync();loop()},delay)}
const typeOK=i=>tab=='All'||(tab=='Apps'?i.type=='APP':tab=='Games'?(i.tags||[]).some(t=>/game/i.test(t)):i.type==tab);
const hl=s=>{s=esc(s);if(!q)return s;const e=esc(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return s.replace(new RegExp(e,'gi'),m=>'<mark>'+m+'</mark>')};
function render(){const ql=q.toLowerCase();const items=[...S.files,...S.apps].filter(typeOK).filter(i=>!ql||[i.title,i.desc,i.type,(i.tags||[]).join(' ')].join(' ').toLowerCase().includes(ql)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 $('#grid').innerHTML=items.map((i,n)=>`<article class="card glass" data-id="${esc(i.id)}" style="--i:${Math.min(n,12)}">${fresh[i.id]&&Date.now()-fresh[i.id]<6e4?'<span class="new">NEW</span>':''}
 <span class="ic">${esc(i.icon)}</span><h3>${hl(i.title)}</h3><p>${hl(i.desc)}</p><div class="meta"><span>${esc(i.type)}</span><span>📦 ${esc(i.size||'—')}</span><span>📅 ${esc(i.date)}</span><span>⬇️ ${+i.downloads||0}</span></div>
 <div class="acts"><button data-a="view">👁️</button><button data-a="share">🔗</button><button class="dl" data-a="dl">⬇️ Download</button>${isAdmin()?'<button data-a="edit">✏️</button><button data-a="del">🗑️</button>':''}</div></article>`).join('');
 $('#empty').hidden=items.length>0;$('#admin').hidden=!isAdmin();$('#who').textContent=(isAdmin()?'👑 ':'')+user;$('#login').textContent=user?'Logout':'Login'}
const find=id=>[...S.files,...S.apps].find(i=>i.id===id);
function openM(html){const m=$('#m');m.innerHTML=html;m.showModal();return m}
function form(kind,it={}){const m=openM(`<h2>${it.id?'✏️ Edit':'➕ Add'} ${kind=='apps'?'App':'File'}</h2><form id="f"><label>Title</label><input name="title" required maxlength="80" value="${esc(it.title)}">
 <label>Description</label><textarea name="desc" maxlength="400">${esc(it.desc)}</textarea>${kind=='apps'?'':`<label>Type</label><select name="type">${['APK','PDF','ZIP'].map(t=>`<option ${it.type==t?'selected':''}>${t}</option>`).join('')}</select>`}
 <label>Size</label><input name="size" placeholder="12 MB" value="${esc(it.size)}"><label>Download Link</label><input name="link" type="url" required placeholder="https://..." value="${esc(it.link)}">
 <label>Emoji icon (optional)</label><input name="icon" maxlength="4" value="${esc(it.icon)}"><label>Tags (comma separated)</label><input name="tags" value="${esc((it.tags||[]).join(', '))}">
 <div class="row"><button class="btn" type="submit">${it.id?'Save':'Publish'}</button><button class="btn" type="button" onclick="$('#m').close()">Cancel</button></div></form>`);
 $('#f').onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.target));b.kind=kind;if(it.id)b.id=it.id;
  if(!/^https?:\/\//i.test(b.link))return toast('Link must start with http:// or https://','error');
  if(!it.id&&!confirm('Publish "'+b.title+'" for everyone?'))return;
  const r=await api(it.id?'edit':'add',b);if(!r)return toast('Server unreachable','error');if(r._s==403){logout();return toast('Admin session expired. Please login again.','error')}
  if(r.error)return toast(r.error,'error');if(r.item)mine.add(r.item.id);m.close();toast(it.id?'Saved':'Published!','success');confetti();sync()}}
document.addEventListener('click',async e=>{const ad=e.target.closest('[data-add]');if(ad)return form(ad.dataset.add);
 const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('.card').dataset.id,i=find(id);if(!i)return;const a=b.dataset.a;
 if(a=='view'){const m=openM(`<h2>${esc(i.icon)} ${esc(i.title)}</h2><p>${esc(i.desc)}</p><p>${esc(i.type)} · ${esc(i.size)} · ${esc(i.date)} · ⬇️ ${+i.downloads||0}<br>Tags: ${esc((i.tags||[]).join(', '))}</p><button class="btn" onclick="$('#m').close()">Close</button>`)}
 if(a=='share'){try{await navigator.clipboard.writeText(i.link);toast('Link copied 🔗','success')}catch(_){prompt('Copy link:',i.link)}}
 if(a=='dl'){window.open(i.link,'_blank','noopener');toast('Download started ⬇️','success');confetti();api('increment_download',{id})}
 if(a=='edit')form(S.apps.includes(i)?'apps':'files',i);
 if(a=='del'){const c=b.closest('.card'),copy={...i,kind:S.apps.includes(i)?'apps':'files'};c.classList.add('out');const r=await api('delete',{id});
  if(r&&r.ok){toast('Deleted','info',['Undo',async()=>{await api('add',copy);sync()}]);setTimeout(sync,350)}else{c.classList.remove('out');toast('Delete failed','error')}}});
document.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.card');if(!c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 c.style.transform=`rotateY(${(x-.5)*12}deg) rotateX(${(.5-y)*12}deg)`;c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%')});
document.addEventListener('pointerout',e=>{const c=e.target.closest&&e.target.closest('.card');if(c)c.style.transform=''});
function logout(){tok='';user='';sessionStorage.removeItem('vt');localStorage.removeItem('vu');render()}
$('#login').onclick=()=>{if(user)return logout();openM(`<h2>🔒 Login</h2><form id="lf"><label>Username</label><input name="username" required autocomplete="username"><label>Password</label><input name="password" type="password" required autocomplete="current-password">
 <div class="row"><button class="btn">Login</button><button class="btn" type="button" onclick="$('#m').close()">Cancel</button></div></form>`);
 $('#lf').onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(e.target));
  try{const r=await(await fetch('admin.php',{method:'POST',credentials:'include',body:JSON.stringify(b)})).json();
   user=b.username;localStorage.vu=user;if(r.admin){tok=r.token;sessionStorage.vt=tok;toast('Welcome, admin 👑','success');confetti()}else{tok='';sessionStorage.removeItem('vt');toast('Welcome, '+user+' 👋','success')}
   $('#m').close();render()}catch(_){toast('Server returned HTML. Open the site once in a normal browser tab and try again.','error')}}};
$('#q').oninput=e=>{q=e.target.value.trim();render()};
$('#tabs').innerHTML='<i class="ind"></i>'+TABS.map(t=>`<button role="tab">${t}</button>`).join('');
function ind(){const b=[...$('#tabs').children].filter(x=>x.tagName=='BUTTON')[TABS.indexOf(tab)],i=$('.ind');i.style.left=b.offsetLeft+'px';i.style.width=b.offsetWidth+'px'}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.textContent;ind();render()};
$('#dots').innerHTML=Object.entries(THEMES).map(([k,c])=>`<i data-t="${k}" style="background:${c};box-shadow:0 0 12px ${c}" role="button" aria-label="${k} theme" tabindex="0"></i>`).join('');
const setTheme=t=>{document.documentElement.dataset.theme=t;localStorage.vth=t};$('#dots').onclick=e=>e.target.dataset.t&&setTheme(e.target.dataset.t);setTheme(localStorage.vth||'aurora');
$('#title').innerHTML='Everything you love. One Vault.'.split('').map((c,i)=>`<span style="--i:${i}">${c==' '?'&nbsp;':esc(c)}</span>`).join('');
const W=['APK','PDF','ZIP','GAME','APP'];let wi=0;setInterval(()=>{const w=$('#word');w.style.opacity=0;w.style.filter='blur(6px)';setTimeout(()=>{w.textContent=W[++wi%5];w.style.opacity=1;w.style.filter=''},300)},2200);
$('#grid').innerHTML='<div class="skel"></div>'.repeat(3);
document.addEventListener('visibilitychange',()=>{delay=document.hidden?30000:5000;if(!document.hidden)sync()});addEventListener('focus',()=>sync());addEventListener('online',()=>sync());
render();ind();sync(true).then(loop);
