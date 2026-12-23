/* Screens, dialogue, quests, menus. Battle lives in battle.js, the final exam in trial.js. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const wait=ms=>new Promise(r=>setTimeout(r,Store.pref.motion?ms:Math.min(ms,350)));
const rnd=a=>a[Math.random()*a.length|0],shuffle=a=>{a=[...a];for(let i=a.length;i-->1;){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let S=Store.s,TOK=0,screen='title';
const clsOf=()=>CLASSES[S.cls]||CLASSES.paladin,lvl=()=>levelOf(S.xp),title=()=>clsOf().titles[lvl()-1];
const heroArt=(c=S.cls)=>(c||'paladin')+'_'+(c==S.cls?S.form:TRAV[c].form);
/* whose sheet or gear is open: the leader unless another traveller was chosen */
let VIEW='';const who=()=>VIEW&&party().includes(VIEW)?VIEW:S.cls;
const qDone=l=>LANDS[l].quests.filter(q=>S.quests[q.id]).length,landOpen=l=>l==0||!!S.bosses[l-1],trialOpen=()=>LANDS.every((_,i)=>S.bosses[i]);
const img=(n,c='',alt='')=>`<img class="${c}" src="${esc(Art.url(n))}" alt="${esc(alt)}" draggable="false">`;
const ICON={map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',hammer:'<path d="M13 7l4 4M4.500 19.500l9-9M10 6l3-3 8 8-3 3z"/>',gold:'<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h5M9.5 14h5"/>',back:'<path d="M15 5l-7 7 7 7"/>',heart:'<path d="M12 20S4 14.5 4 9a4 4 0 0 1 8-1.4A4 4 0 0 1 20 9c0 5.500-8 11-8 11z"/>',shield:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',lock:'<rect x="6" y="11" width="12" height="9" rx="1"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>',tick:'<path d="M5 13l4 4L19 7"/>',flask:'<path d="M10 3h4M11 3v6l-5 9a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-9V3"/>',book:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',sword:'<path d="M20 4l-11 11M20 4l-5 1-8 8 4 4 8-8zM6 14l4 4M5 19l3-3"/>',person:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',bag:'<path d="M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M5.600 18.400l2-2M16.400 7.600l2-2"/>',echo:'<path d="M5 12a7 7 0 1 1 2 5M5 12l-2-2M5 12l3-1M12 8v4l3 2"/>'};
const ico=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- stats ---------- */
function stats(cl=S.cls){const k={hearts:3,pow:0,crit:0,bp:1,shields:0,dodge:0,last:0,breakHeal:0,xp:0,gold:0,hint:0,hintXp:0,guardFull:0,breakShield:0,brokenMul:2,brkTurns:0,heal:0,banish:0,fire:0,skip:0,eye:0,smite:0,weak:0,streak:0,backstab:0};
 const add=o=>{for(const x in o)k[x]+=o[x]},c=CLASSES[cl]||CLASSES.paladin,L=lvl();
 c.abil.forEach(a=>L>=a[0]&&add(a[3]));const t=S.talents[cl]||{};c.trees.forEach((b,i)=>b[1].forEach((n,j)=>t[i+''+j]&&add(n[2])));
 if(cl=='paladin'&&L>=4&&S.oath)add(OATHS[S.oath][2]);
 for(const slot of['weapon','armour','charm']){const g=GEAR[gearOn(slot,cl)];if(g)add(g.k)}
 k.hearts+=Object.keys(S.bosses).length;k.dodge=Math.min(60,k.dodge);k.pow+=12+L;return k}
const gearKey=(s,c=who())=>s=='weapon'||c!=S.cls?s+':'+c:s,gearOn=(s,c=who())=>{const g=S.gear[gearKey(s,c)];return g&&GEAR[g]&&(!GEAR[g].cls||GEAR[g].cls==c)?g:''};
const points=()=>lvl()-1+Object.keys(S.bosses).length,spent=()=>Object.keys(S.talents[who()]||{}).reduce((a,k)=>a+ +k[1]+1,0);

/* ---------- learning record ---------- */
const DAY=864e5,GAP=[0,1,3,7,14,30];
function record(k,ok){const f=S.facts[k]||(S.facts[k]={r:0,w:0,s:0,t:0,m:0}),first=!f.r;f.t=now();if(ok){f.r++;f.s++;f.m=Math.max(0,f.m-1)}else{f.w++;f.s=0;f.m=2}Store.save();return ok&&first}
const need=k=>{const f=S.facts[k];if(!f)return 40+Math.random()*10;const late=(now()-f.t)/DAY-GAP[Math.min(5,f.s)];return(f.m?100:0)+(late>0?30+Math.min(30,late):0)+Math.random()*20-f.s*2};
const mastery=q=>{const n=QUEST[q].facts.length;let t=0;for(let i=0;i<n;i++){const f=S.facts[q+'.'+i];t+=f?Math.min(1,f.s/3):0}return t/n};
const landMastery=l=>LANDS[l].quests.reduce((a,q)=>a+mastery(q.id),0)/LANDS[l].quests.length;
const keysOf=q=>[...QUEST[q].facts.map((_,i)=>q+'.'+i),...QUEST[q].fix.map((_,i)=>q+'.f'+i),...(QUEST[q].hard||[]).map((_,i)=>q+'.h'+i)];
const learned=()=>Object.keys(S.quests).flatMap(keysOf),mistakes=()=>Object.keys(S.facts).filter(k=>S.facts[k].m&&ITEM[k]);
function gain(xp,raw){const a=lvl();xp=raw?xp:Math.round(xp*(1+stats().xp/100));S.xp+=xp;Store.save();const b=lvl();if(b>a)setTimeout(()=>levelUp(b),500);return xp}
const gold=n=>{n=Math.round(n*(1+stats().gold/100));S.gold+=n;Store.save();return n};

/* ---------- stage ---------- */
let bgNow='';
function bg(n,dim=0){if(bgNow!=n){bgNow=n;const a=$('#bg'),d=document.createElement('div');d.style.backgroundImage=`url("art/${n}.webp")`;a.append(d);setTimeout(()=>{while(a.children.length>1)a.firstChild.remove()},900)}$('#shade').style.opacity=dim}
function show(name,html,cls=''){TOK++;screen=name;W3.show(W3.ok&&W3.land>=0&&(name=='walk'||name=='battle'&&cls=='pb'||name=='scene'&&W3.mode!='off'));if(name!='walk'&&name!='battle')W3.inset=0;const a=$('#app');a.className=name+' '+cls;a.innerHTML=html;a.scrollTop=0;window.scrollTo(0,0);focusGo();if(name!='battle'&&name!='exam')ups.splice(0).forEach(n=>setTimeout(levelUp,600,n));return TOK}
let byKey=false;const focusGo=()=>{if(byKey)$('#app .go, #over .go')?.focus({preventScroll:true})};
function toast(t){const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='',2600)}
const topbar=(t,back='map',extra='')=>`<header class="top"><button class="ib" data-a="${back}" aria-label="Back">${ico('back')}</button><h1>${esc(t)}</h1>${extra||`<span class="coin">${ico('gold')}${S.gold}</span>`}</header>`;
let mq=Promise.resolve();
/* one at a time: a second dialog waits for the first */
function modal(html,cls=''){const r=mq.then(()=>openModal(html,cls));mq=r.catch(()=>{});return r}
function openModal(html,cls){const o=$('#over');o.className='on '+cls;o.innerHTML=`<div class="box" role="dialog" aria-modal="true">${html}</div>`;$('.go',o)?.focus({preventScroll:true});return new Promise(r=>o.onclick=e=>{const b=e.target.closest('[data-r]');if(b){Sound.fx('tap');o.className='';o.innerHTML='';o.onclick=null;r(b.dataset.r)}})}
const btn=(t,a,c='')=>`<button class="btn ${c}" data-a="${a}">${t}</button>`;
let ups=[];
/* level-ups earned mid-fight or mid-exam wait until it is over */
function levelUp(n){if(screen=='battle'||screen=='exam')return ups.push(n);mq=mq.then(async()=>{Sound.fx('level');burst(90);const c=clsOf(),a=c.abil.find(x=>x[0]==n);
 await openModal(`<p class="over-t">Level ${n}</p><h2 class="big">${esc(c.titles[n-1])}</h2><p>One talent point earned.</p>${a?`<p class="learn"><b>${esc(a[1])}</b> ${esc(a[2])}</p>`:''}<button class="btn go" data-r="1">Onward</button>`,'level')})}

/* ---------- particles ---------- */
const FX={p:[],c:null,on:false};
function fxInit(){const c=FX.c=$('#fx'),g=c.getContext('2d');const size=()=>{c.width=innerWidth;c.height=innerHeight};size();addEventListener('resize',size);
 let last=0;const tick=t=>{requestAnimationFrame(tick);if(document.hidden||t-last<30)return;const dt=Math.min(60,t-last)/33;last=t;const w=c.width,h=c.height;g.clearRect(0,0,w,h);if(!Store.pref.motion){FX.p=[];return}
  const amb=FX.p.filter(p=>p.a).length;if(amb<Math.min(46,w/16))FX.p.push({a:1,x:Math.random()*w,y:h+8,vx:(Math.random()-.4)*.5,vy:-.35-Math.random()*.8,r:.7+Math.random()*1.9,l:1,d:.0022+Math.random()*.003,c:rnd(FX.col||['#ffb45e','#ff8f4a','#ffd9a0'])});
  FX.p=FX.p.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.g)p.vy+=p.g*dt;if(p.a)p.vx+=(Math.random()-.5)*.05;p.l-=p.d*dt;if(p.l<=0)return 0;g.globalAlpha=Math.min(1,p.l*(p.a?.8:1.6));g.fillStyle=p.c;if(p.s){g.save();g.translate(p.x,p.y);g.rotate(p.l*p.s);g.fillRect(-p.r,-p.r*.6,p.r*2,p.r*1.2);g.restore()}else{g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()}return 1});g.globalAlpha=1};requestAnimationFrame(tick)}
function burst(n,x=innerWidth/2,y=innerHeight*.4,col=['#f2cf7a','#fff1c9','#a98bff','#6fd8ee','#ff9a4a'],pw=9){if(!Store.pref.motion)return;for(let i=0;i<n;i++){const a=Math.random()*6.3,v=Math.random()*pw+2;FX.p.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-3,g:.22,r:2+Math.random()*4,s:12,l:1,d:.012+Math.random()*.012,c:rnd(col)})}}

/* ---------- title and beginning ---------- */
function titleScreen(){bg('bg_title');FX.col=null;Sound.play('title');show('title',`<div class="logo"><p class="sub">A chronicle of broken machines</p><h1>A+ Quest</h1><p class="sub">CompTIA A+ Core 1 &middot; 220-1201</p></div><button class="press go" data-a="menu">Press any button</button>`)}
function menu(){Sound.start();const has=S.cls&&S.name;show('title',`<div class="logo small"><h1>A+ Quest</h1></div><nav class="tmenu">${has?`<button class="btn go" data-a="resume">Continue <small>${esc(S.name)}, level ${lvl()} ${esc(clsOf().name)}</small></button>`:''}${btn('New game','newgame',has?'':'go')}${btn('Restore a save','settings')}</nav>`)}
async function newgame(){closeSettings();if(S.cls&&await modal(`<h2>Begin again?</h2><p>This erases ${esc(S.name)}'s progress on every device. Export a save first if you may want it back.</p><button class="btn go" data-r="n">Keep playing</button><button class="btn danger" data-r="y">Erase and begin again</button>`)!='y')return;
 const f=fresh();if(S.at)f.resetAt=now();S=Store.s=f;const t=scene('bg_sanctum','rosalind','Rosalind');Sound.play('study');
 for(const l of['You are awake. Good. I had begun to think I had summoned a corpse.','I am Rosalind. This realm runs on ancient machines: slates, towers, forges, vessels in the sky. For an age, they simply worked, and people forgot how.','Now they fail. And in each broken machine, something has moved in. Such things feed on not knowing.','No sword can harm them. Understanding can. Each machine you truly learn to mend is a wound to them.','So tell me, technician. When you walk out of that door, who will you be?']){await say('Rosalind',l);if(t!=TOK)return}
 pickClass('new')}
let pick={};
function pickClass(mode){pick={mode,cls:S.cls||'paladin',form:S.form};drawPick()}
function drawPick(){bg('bg_sanctum',.5);const c=CLASSES[pick.cls];show('pick',`<header class="top">${pick.mode=='new'?'':`<button class="ib" data-a="sheet" aria-label="Back">${ico('back')}</button>`}<h1>Choose your calling</h1></header>
 <div class="tabs">${Object.keys(CLASSES).map(k=>`<button class="tab ${k==pick.cls?'on':''}" data-a="pc:${k}" aria-pressed="${k==pick.cls}">${CLASSES[k].name}</button>`).join('')}</div>
 <div class="pickrow"><div class="figure">${img(pick.cls+'_'+pick.form,'breathe',c.name)}<div class="tabs mini"><button class="tab ${pick.form=='m'?'on':''}" data-a="pf:m">Look I</button><button class="tab ${pick.form=='f'?'on':''}" data-a="pf:f">Look II</button></div></div>
 <div class="panel"><h2>${c.name}</h2><p>${c.blurb}</p><ul class="abil">${c.abil.map(a=>`<li><span class="lv">Lv ${a[0]}</span><div><b>${a[1]}</b><br>${a[2]}</div></li>`).join('')}</ul><p class="dim">Talents: ${c.trees.map(t=>t[0]).join(', ')}. You can change calling later and keep everything you have learned.</p>
 ${pick.mode=='new'?`<label class="field">Your name<input id="nm" maxlength="20" autocomplete="off" value="${esc(pick.name||S.name)}" placeholder="Technician"></label>`:''}<button class="btn go" data-a="chosen">Become a ${c.name}</button></div></div>`)}
async function chosen(){const isNew=pick.mode=='new';S.cls=pick.cls;S.form=pick.form;if(isNew)S.name=($('#nm').value.trim()||'Technician').slice(0,20);Store.save();Sound.fx('level');if(!isNew)return sheet();
 const t=scene('bg_sanctum','rosalind','Rosalind');for(const l of[`${S.name} the ${clsOf().name}. It suits you.`,'Five lands have fallen, each to its own master. Beyond them waits the Examiner, a dragon who has judged every technician who ever lived. It asks ninety questions. It does not repeat itself.','I will teach you one thing at a time, and I will not ask until you have had time to forget a little. That is how memory is forged.','Now, Glasshaven. The slates have gone dark there. Go and mend something.']){await say('Rosalind',l);if(t!=TOK)return}
 map()}

/* ---------- dialogue scene ---------- */
function scene(b,actor,name,cls=''){W3.mode=W3.ok&&W3.land>=0&&!Review.on&&LANDS[W3.land].bg==b?'talk':'off';if(W3.mode=='talk')stageFor(actor);bg(b,.15);return show('scene',`<div class="actor ${actor=='rosalind'?'tall':'half'}" id="actor">${actorImg(actor,name)}</div><button class="ib leave" data-a="leave" aria-label="Leave">${ico('back')}</button><div class="prog" id="prog"><i></i></div><section class="talk" id="talk"></section>`,cls)}
/* in the world a villager is simply there: the camera goes to them */
function stageFor(n){if(W3.mode!='talk')return;const v=n.startsWith('v_')&&W3.npcs.find(x=>x.face==n.slice(2));if(v){v.row=0;W3.frame(v);W3.k=0;W3.aim(v.x,.2,v.z,.5);W3.inset=innerHeight*.12}else W3.k=.85}
const actorImg=(n,name)=>W3.mode=='talk'&&n.startsWith('v_')?'':n=='rosalind'&&!Art.own.rosalind?(queueMicrotask(()=>Ros.attach()),`<div class="body rosbody">${img(n,'',name)}</div>`):img(n,'breathe',name);
function actor(n,name){const a=$('#actor');if(!a||a.dataset.n==n)return;a.dataset.n=n;a.className='actor '+(n=='rosalind'?'tall':'half')+' enter';a.innerHTML=actorImg(n,name);stageFor(n);setTimeout(()=>a.classList.remove('enter'),500)}
function say(name,text,tag=''){return new Promise(res=>{const T=$('#talk'),tok=TOK;if(!T)return;$('#actor').classList.remove('back');T.className='talk dlg';T.innerHTML=`<p class="plate">${esc(name)}</p>${tag?`<p class="tag">${esc(tag)}</p>`:''}<p class="line" aria-live="polite"></p><button class="next go" data-next>Continue</button>`;
 const L=$('.line',T),sp={slow:42,normal:24,fast:10,instant:0}[Store.pref.speed]??24;let i=0,done=false,tm;L.innerHTML=`<span></span><span class="ghost">${esc(text)}</span>`;const [a,g]=L.children;
 const end=()=>{done=true;clearInterval(tm);L.textContent=text;T.classList.add('ready')};
 if(!sp||!Store.pref.motion)end();else tm=setInterval(()=>{if(tok!=TOK||!L.isConnected)return clearInterval(tm);i++;a.textContent=text.slice(0,i);g.textContent=text.slice(i);if(i>=text.length)end()},sp);
 focusGo();T.onclick=()=>{if(!done)return end();T.onclick=null;Sound.fx('page');if(tok==TOK)res()}})}
/* one question. o:{tag,hint,noHint} -> {ok,hinted} */
function ask(k,o={}){return new Promise(res=>{const I=ITEM[k],T=$('#talk'),tok=TOK;if(!T)return;const opts=shuffle([I.a,...I.w]);let hinted=false,over=false;$('#actor')?.classList.add('back');T.className='talk quiz';T.onclick=null;
 T.innerHTML=`<p class="tag">${esc(o.tag||'')}</p><h2 class="qtext">${esc(I.q)}</h2><div class="opts">${opts.map((t,i)=>`<button class="opt" data-n="${i+1}"><span>${i+1}</span>${esc(t)}</button>`).join('')}</div><div class="after" aria-live="polite">${I.fix?'':`<button class="btn quiet" data-hint>Ask Rosalind for a hint ${stats().hintXp?'':'<small>half XP</small>'}</button>`}</div>`;
 T.onclick=async e=>{if(tok!=TOK)return;if(e.target.closest('[data-hint]')){hinted=true;Sound.fx('page');$('.after',T).innerHTML=`<p class="why">${esc(I.teach)}</p>`;return}
  if(over&&e.target.closest('[data-next]')){T.onclick=null;Sound.fx('page');return res(over)}
  const b=e.target.closest('.opt');if(!b||over)return;const ok=opts[b.dataset.n-1]==I.a;over={ok,hinted};$$('.opt',T).forEach(x=>{x.disabled=true;if(opts[x.dataset.n-1]==I.a)x.classList.add('right');else if(x==b)x.classList.add('wrong')});Sound.fx(ok?'right':'wrong');Ros.kick(ok?420:-300);
  if(ok){const r=b.getBoundingClientRect();burst(16,r.left+r.width/2,r.top+10,undefined,5)}
  const xp=o.score?.(ok,hinted);$('.after',T).innerHTML=`<p class="why"><b>${ok?rnd(['Yes.','Just so.','Well remembered.','Correct.','Good. Keep that one.']):rnd(['Not quite.','No. Look again.','A useful mistake.','No, but now you will remember.'])}</b> ${ok&&!I.fix?'':esc(I.why)}${xp?` <span class="xp">+${xp} XP</span>`:''}</p><button class="btn go" data-next>Continue</button>`;focusGo();$('.after .go',T).scrollIntoView({block:'nearest'})};})}
function puzzle(kind,d){return new Promise(res=>{const T=$('#talk'),tok=TOK;if(!T)return;$('#actor')?.classList.add('back');T.className='talk quiz';let tries=0,end=false;
 if(kind=='order'){const right=d[1],pool=shuffle(right);if(pool.every((x,i)=>x==right[i]))pool.reverse();let seq=[];
  const draw=m=>{T.innerHTML=`<p class="tag">Put it in order</p><h2 class="qtext">${esc(d[0])}</h2><div class="opts">${pool.map((t,i)=>{const p=seq.indexOf(i);return`<button class="opt ${p>=0?'chosen':''} ${m&&p>=0?(pool[i]==right[p]?'right':'wrong'):''}" data-p="${i}"><span>${p>=0?p+1:''}</span>${esc(t)}</button>`}).join('')}</div><div class="after" aria-live="polite">${end?`<p class="why"><b>That is the way of it.</b></p><button class="btn go" data-next>Continue</button>`:m?`<p class="why">Some are out of place. Tap a step to take it back${tries>1?', or let Rosalind show you':''}.</p>${tries>1?'<button class="btn quiet" data-show>Show me</button>':''}`:`<p class="dim">Tap the steps from first to last.</p>`}${!end&&seq.length==right.length&&!m?'<button class="btn go" data-check>Try this order</button>':''}</div>`;focusGo()};draw();
  T.onclick=e=>{if(tok!=TOK)return;if(e.target.closest('[data-next]')){T.onclick=null;return res(tries<=1)}if(end)return;if(e.target.closest('[data-show]')){seq=right.map(t=>pool.indexOf(t));end=true;return draw(1)}
   if(e.target.closest('[data-check]')){tries++;end=seq.every((p,i)=>pool[p]==right[i]);Sound.fx(end?'right':'wrong');return draw(1)}
   const b=e.target.closest('[data-p]');if(!b)return;Sound.fx('tap');const p=+b.dataset.p,i=seq.indexOf(p);i>=0?seq.splice(i,1):seq.push(p);draw()}}
 else{const L=d[1],R=shuffle(L.map(x=>x[1])),got={};let sel=0,m=false;
  const draw=()=>{T.innerHTML=`<p class="tag">Match them</p><h2 class="qtext">${esc(d[0])}</h2><div class="match"><div>${L.map((x,i)=>`<button class="opt ${sel==i&&!end?'sel':''} ${m&&got[i]!=null?(R[got[i]]==x[1]?'right':'wrong'):''}" data-l="${i}"><b>${esc(x[0])}</b><em>${got[i]!=null?esc(R[got[i]]):'&hellip;'}</em></button>`).join('')}</div>${end?'':`<div class="pool">${R.map((t,i)=>`<button class="chip" data-c="${i}" ${Object.values(got).includes(i)?'disabled':''}>${esc(t)}</button>`).join('')}</div>`}</div><div class="after" aria-live="polite">${end?`<p class="why"><b>Every one in its place.</b></p><button class="btn go" data-next>Continue</button>`:m?`<p class="why">The red ones do not belong together. Tap one to change it.</p>${tries>1?'<button class="btn quiet" data-show>Show me</button>':''}`:Object.keys(got).length==L.length?'<button class="btn go" data-check>Check the pairs</button>':'<p class="dim">Tap a row, then the answer that belongs to it.</p>'}</div>`;focusGo()};draw();
  T.onclick=e=>{if(tok!=TOK)return;if(e.target.closest('[data-next]')){T.onclick=null;return res(tries<=1)}if(end)return;if(e.target.closest('[data-show]')){L.forEach((x,i)=>got[i]=R.indexOf(x[1]));m=end=true;return draw()}
   if(e.target.closest('[data-check]')){tries++;m=true;end=L.every((x,i)=>R[got[i]]==x[1]);Sound.fx(end?'right':'wrong');return draw()}
   const l=e.target.closest('[data-l]'),c=e.target.closest('[data-c]');if(l){sel=+l.dataset.l;delete got[sel];m=false}else if(c){got[sel]=+c.dataset.c;m=false;const n=L.findIndex((_,i)=>got[i]==null);if(n>=0)sel=n}else return;Sound.fx('tap');draw()}}})}

/* ---------- quests ---------- */
function plan(q){const st=[['v',q.hook]],n=q.facts.length,prev=Object.keys(S.quests).filter(k=>k!=q.id).flatMap(keysOf).sort((a,b)=>need(b)-need(a)).slice(0,3);
 if(prev.length){st.push(['s',rnd(['Before we begin, show me you have kept what I gave you.','First, old lessons. Memory rusts if it is not used.','Warm your mind. A few things you have met before.'])]);shuffle(prev).forEach(k=>st.push(['a',k,'Warm-up']))}
 st.push(['s',rnd(['I will tell you what I see. You will need it before the hour is out.','Watch, and listen. We will mend this together.','Do not rush. The fault is patient, so we shall be too.','Come closer. Here is what matters.'])]);
 for(let i=0;i<n;i++){st.push(['t',i]);if(i>=2)st.push(['a',q.id+'.'+(i-2),'Recall'])}
 const pz=[q.order&&'order',q.match&&'match'].filter(Boolean);pz.forEach(p=>st.push(['p',p]));
 st.push(['a',q.id+'.'+(n-2),'Recall'],['a',q.id+'.'+(n-1),'Recall'],['x']);
 if(LABS[q.id])st.push(['l',q.id]);q.fix.forEach((f,i)=>st.push(['a',q.id+'.f'+i,'The repair']));q.hard?.forEach((f,i)=>st.push(['a',q.id+'.h'+i,'Harder']));st.push(['m'],['v',q.done]);return st}
async function startQuest(id){const q=QUEST[id];if(!q||!landOpen(q.land))return;if(S.run?.q!=id)S.run={q:id,i:0,st:plan(q),xp:0,miss:0};Store.save();playRun()}
async function playRun(){const R=S.run,q=QUEST[R.q],L=LANDS[q.land],first=!S.quests[q.id];Sound.play('study');const tok=scene(L.bg,'v_'+q.face,q.name);$('#actor').dataset.n='v_'+q.face;
 while(R.i<R.st.length){const [t,a,b]=R.st[R.i];const fx=R.st.findIndex(x=>x[0]=='x');Sound.heat(t=='m'||t=='v'?0:R.i>=fx?1:t=='p'?.45:0);$('#prog i').style.width=100*R.i/R.st.length+'%';
  if(t=='v'){bg(L.bg,.1);actor('v_'+q.face,q.name);await say(q.name,a)}
  else if(t=='s'){bg('bg_sanctum',.1);actor('rosalind','Rosalind');await say('Rosalind',a)}
  else if(t=='t'&&q.facts[a]){bg('bg_sanctum',.1);actor('rosalind','Rosalind');await say('Rosalind',q.facts[a][1],q.facts[a][0])}
  else if(t=='x'){bg(L.bg,.2);actor('rosalind','Rosalind');await say('Rosalind','You have all you need. '+rnd(['Now put your hands on it.','Go on. Mend it.','I will only watch.']),'The repair')}
  else if(t=='a'&&ITEM[a]){const r=await ask(a,{tag:b,score:(ok,h)=>{const f=record(a,ok);if(!ok){R.miss++;return 0}const g=gain(f?(h&&!stats().hintXp?5:10):3);R.xp+=g;return g}});if(tok!=TOK)return;
   if(!r.ok)R.st.splice(Math.min(R.st.length-2,R.i+4),0,['a',a,'Once more'])}
  else if(t=='l'&&LABS[a]){bg(L.bg,.4);$('#actor').classList.add('back');const T=$('#talk');T.className='talk quiz lab';const r=await Lab.run(T,a);if(tok!=TOK)return;T.className='talk';R.xp+=labDone(a,r)}
  else if(t=='p'&&q[a]){const ok=await puzzle(a,q[a]);if(tok!=TOK)return;R.xp+=gain(ok?15:5)}
  else if(t=='m'){bg('bg_sanctum',.1);actor('rosalind','Rosalind');await say('Rosalind','\u201c'+q.tip[0]+'\u201d \u2014 '+q.tip[1],'Keep this')}
  if(tok!=TOK)return;R.i++;Store.save()}
 S.quests[q.id]=now();S.run=null;const xp=R.xp+gain(first?50:20),g=gold(first?40:15);Sound.fx('level');burst(70);
 const all=first&&qDone(q.land)==L.quests.length;
 const r=await modal(`<p class="over-t">${first?'Restored':'Practised'}</p><h2 class="big">${esc(q.title)}</h2><p class="row"><span class="xp">+${xp} XP</span><span class="coin">${ico('gold')}+${g}</span><span>${R.miss?R.miss+' to revisit':'No mistakes'}</span></p>${first?`<p>${esc(q.name)} offers thanks. Choose one:</p><div class="three"><button class="btn go" data-r="g">A purse<small>+60 gold</small></button><button class="btn" data-r="p">A draught<small>Heals or revives a friend</small></button><button class="btn" data-r="x">A lesson<small>+40 XP</small></button></div>`:'<button class="btn go" data-r="n">Return</button>'}`);
 if(r=='g')gold(60);if(r=='p')S.potions=Math.min(9,S.potions+1);if(r=='x')gain(40);Store.save();
 if(all)toast('The way to '+L.bossName.split(',')[0]+' stands open.');Walk.go(q.land)}
function leave(){const r=S.run;if(screen=='scene'&&r&&!Review.on)return land_(QUEST[r.q].land);Review.on=false;S.cls&&S.name?map():menu()}

/* ---------- map and lands ---------- */
const NODE=[[330,1300],[770,1080],[330,840],[780,600],[350,370]];
function nextUp(){if(S.run)return['Return to: '+QUEST[S.run.q].title,'quest:'+S.run.q];for(let l=0;l<5;l++){if(S.bosses[l])continue;const q=LANDS[l].quests.find(q=>!S.quests[q.id]);return q?[q.title,'land:'+l]:['Face '+LANDS[l].bossName.split(',')[0],'land:'+l]}return['The Examiner\'s Trial','trial']}
function nav(){const m=mistakes().length,p=points()-spent()>0;return`<nav class="dock"><button data-a="sheet">${ico('person')}<span>Party</span>${p?'<i class="dot"></i>':''}</button><button data-a="shop">${ico('bag')}<span>Shop</span></button><button data-a="workshop">${ico('hammer')}<span>Workshop</span></button><button data-a="echoes">${ico('echo')}<span>Echoes</span>${m?`<i class="num">${m}</i>`:''}</button><button data-a="book">${ico('book')}<span>Grimoire</span></button></nav>`}
function map(){if(!S.cls)return menu();bg('bg_title',.78);FX.col=null;Sound.play('map');const L=lvl(),a=LEVELS[L-1],b=LEVELS[L]??a,n=nextUp();
 show('map',`<aside class="side"><div class="who">${`<div class="face">${img(heroArt(),'','')}</div>`}<div><b>${esc(S.name)}</b><span>${esc(title())}</span><div class="bar" title="XP"><i style="width:${b>a?100*(S.xp-a)/(b-a):100}%"></i></div><small>Level ${L} &middot; ${S.xp}${b>a?' / '+b:''} XP</small></div><span class="coin">${ico('gold')}${S.gold}</span></div>
 <button class="btn go nextup" data-a="${n[1]}"><small>Your road</small>${esc(n[0])}</button></aside>
 <div class="mapwrap"><div class="mapimg"><img src="art/bg_map.webp" alt="Map of the realm">${LANDS.map((l,i)=>{const o=landOpen(i);return`<button class="node ${o?'':'shut'} ${S.bosses[i]?'won':''}" style="left:${NODE[i][0]/11}%;top:${NODE[i][1]/15}%;--lc:${l.color}" data-a="land:${i}" ${o?'':'aria-disabled="true"'}><b>${esc(l.name)}</b><span>${o?S.bosses[i]?'Freed':`${qDone(i)} of ${l.quests.length} mended`:'Sealed'}</span></button>`}).join('')}<button class="node trialn ${trialOpen()?'':'shut'}" style="left:70%;top:11.3%;--lc:#f2cf7a" data-a="trial"><b>The Examiner</b><span>${trialOpen()?'The Trial awaits':'Sealed'}</span></button></div></div>${nav()}`)}
const land_=i=>Walk.go(i);
/* the plain list of a land: used without 3D, and as a journal */
async function landList(i){i=+i;const l=LANDS[i];if(!landOpen(i))return toast(`Sealed until ${LANDS[i-1].bossName.split(',')[0]} falls.`);Review.on=false;
 if(!S.seen['l'+i]){S.seen['l'+i]=1;Store.save();Sound.play('study');const t=scene(l.bg,'rosalind','Rosalind');for(const x of l.intro){await say('Rosalind',x,l.name);if(t!=TOK)return}}
 const d=qDone(i),n=l.quests.length,won=S.bosses[i];bg(l.bg,.35);FX.col=[l.color,'#ffffff',l.color];Sound.play('map');const nx=l.quests.findIndex(q=>!S.quests[q.id]);
 show('land',topbar(l.name,homeAct())+`<div class="cols" style="--lc:${l.color}"><section class="panel intro"><p class="dom">${esc(l.domain)} &middot; ${l.weight}% of the exam</p><p>${esc(won?l.lit:l.dark)}</p><div class="bar lc"><i style="width:${100*d/n}%"></i></div><small>${d} of ${n} mended &middot; ${Math.round(landMastery(i)*100)}% mastered</small></section>
 <section class="list">${l.quests.map((q,j)=>{const done=S.quests[q.id],open=done||j==nx,run=S.run?.q==q.id;return`<button class="quest ${done?'done':open?'open':'shut'} ${j==nx?'go':''}" ${open?`data-a="quest:${q.id}"`:'disabled'}><span class="mk">${done?ico('tick'):open?`<span>${j+1}</span>`:ico('lock')}</span><span><b>${esc(q.title)}</b><small>${run?'In progress, tap to return':done?Math.round(mastery(q.id)*100)+'% mastered, tap to practise':open?esc(q.name)+' needs you':'Objective '+q.obj}</small></span></button>`}).join('')}</section>
 <section class="fight"><button class="quest boss ${d==n?'open':'shut'} ${nx<0&&!won?'go':''}" ${d==n?`data-a="boss:${i}"`:'disabled'}><span class="mug">${img('m_'+l.boss)}</span><span><b>${esc(l.bossName)}</b><small>${won?'Defeated. Fight again for practice':d==n?'It is waiting':'Mend all of '+esc(l.name)+' to reach it'}</small></span></button>
 <button class="quest ${d?'open':'shut'}" ${d?`data-a="wraith:${i}"`:'disabled'}><span class="mug">${img('m_wraith')}</span><span><b>Hunt a wraith</b><small>${d?'A short fight over what you have learned here. Gold and XP':'Mend something first'}</small></span></button></section></div>`)}

/* ---------- hero ---------- */
function sheet(tab='hero'){bg('bg_sanctum',.6);const w=who(),c=CLASSES[w],L=lvl(),k=stats(w),t=S.talents[w]||{},free=points()-spent();
 const body=tab=='talents'?`<section class="panel"><p><b>${free}</b> point${free==1?'':'s'} to spend. Deeper talents cost more, so you cannot have them all. Changing your mind is free.</p><div class="trees">${c.trees.map((b,i)=>`<div class="tree"><h3>${b[0]}</h3>${b[1].map((n,j)=>{const has=t[i+''+j],can=!has&&free>j&&(j==0||t[i+''+(j-1)]);return`<button class="node2 ${has?'has':can?'can':''}" data-a="tal:${i}${j}" ${can?'':'aria-disabled="true"'}><b>${n[0]}</b><span>${n[1]}</span><small>${has?'Learned':j+1+' point'+(j?'s':'')}</small></button>`}).join('')}</div>`).join('')}</div>${spent()?btn('Unlearn all','untal','quiet'):''}</section>`
 :`<div class="pickrow"><div class="figure">${img(heroArt(w),'breathe',c.name)}</div><div class="panel"><h2>${esc(nameOfT(w))}</h2><p class="dim">${esc(c.titles[L-1])}, level ${L} ${c.name}</p><dl class="st"><div><dt>Health</dt><dd>${maxHp(w,k)}</dd></div><div><dt>Power</dt><dd>${k.pow}</dd></div><div><dt>Critical</dt><dd>${k.crit}%</dd></div><div><dt>Evasion</dt><dd>${k.dodge}%</dd></div><div><dt>Boost</dt><dd>${k.bp}</dd></div><div><dt>Draughts</dt><dd>${S.potions}</dd></div></dl>
 <h3>Abilities</h3><ul class="abil">${c.abil.map(a=>`<li class="${L>=a[0]?'':'off'}"><span class="lv">${L>=a[0]?ico('tick'):'Lv '+a[0]}</span><div><b>${a[1]}</b><br>${a[2]}</div></li>`).join('')}</ul>
 <h3>Battle skills</h3><ul class="abil">${SKILL[w].map(s=>`<li class="${L>=s[0]?'':'off'}"><span class="lv">${L>=s[0]?s[2]+' SP':'Lv '+s[0]}</span><div><b>${s[1]}</b><br>${s[4]}</div></li>`).join('')}</ul><p class="dim">Gifted with ${GIFT[w].map(k=>KIND[k][0]).join(', ')}. With people: ${TRAV[w].act}.</p>${w=='paladin'?`<h3>Oath</h3>${L<4?'<p class="dim">At level 4 you may swear a Sacred Oath.</p>':`<div class="three">${Object.keys(OATHS).map(o=>`<button class="btn ${S.oath==o?'sel':''}" data-a="oath:${o}" aria-pressed="${S.oath==o}">${OATHS[o][0]}<small>${OATHS[o][1]}</small></button>`).join('')}</div>`}`:''}
 <h3>Relics</h3>${Object.keys(S.bosses).length?`<ul class="abil">${LANDS.map((l,i)=>S.bosses[i]?`<li><span class="lv">${ico('heart')}</span><div><b>${esc(l.relic[0])}</b><br>${esc(l.relic[1])}</div></li>`:'').join('')}</ul>`:'<p class="dim">Each master you defeat leaves a relic behind, and a relic makes everyone hardier.</p>'}
 ${w==S.cls?btn('Change calling','recls','quiet'):''}</div></div>`;
 show('sheet',topbar('Party',homeAct())+whoTabs('sheet')+`<div class="tabs"><button class="tab ${tab=='hero'?'on':''}" data-a="sheet:hero">Character</button><button class="tab ${tab=='talents'?'on':''}" data-a="sheet:talents">Talents${free>0?` (${free})`:''}</button></div>`+body)}
function tal(k){const t=S.talents[who()]||(S.talents[who()]={}),[i,j]=[+k[0],+k[1]];if(t[k])return;if(j&&!t[i+''+(j-1)])return toast('Learn the talent above it first.');if(points()-spent()<=j)return toast('Not enough points.');t[k]=1;Store.save();Sound.fx('boost');sheet('talents')}
const whoTabs=a=>party().length>1?`<div class="tabs wt">${party().map(c=>`<button class="tab ${c==who()?'on':''}" data-a="view:${a}:${c}">${esc(nameOfT(c))}</button>`).join('')}</div>`:'';
const homeAct=()=>W3.ok&&W3.land>=0?'home':'map';
function shop(){bg('bg_l2',.7);const b=Object.keys(S.bosses).length;show('shop',topbar('Quartermaster',homeAct())+whoTabs('shop')+`<div class="panel"><p>\u201cStronger goods come up the road each time you free a land.\u201d</p><div class="wares"><div class="ware"><span>${ico('flask')}</span><div><b>Healing draught</b><small>Restores nearly half a traveller's health, and revives the fallen. You carry ${S.potions}.</small></div><button class="btn" data-a="buy:potion" ${S.gold<30||S.potions>8?'disabled':''}>30 gold</button></div></div>${['weapon','armour','charm'].map(s=>`<h3>${{weapon:'Weapons',armour:'Armour',charm:'Charms'}[s]}</h3><div class="wares">${Object.values(GEAR).filter(g=>g.slot==s&&(!g.cls||g.cls==who())).map(g=>{const own=S.owned[g.id],on=gearOn(s)==g.id,open=b>=g.tier;return`<div class="ware ${open||own?'':'shut'}"><span>${ico({weapon:'sword',armour:'shield',charm:'gear'}[s])}</span><div><b>${g.name}</b><small>${g.desc}</small></div>${on?'<span class="worn">Equipped</span>':own?btn('Equip','equip:'+g.id):open?`<button class="btn" data-a="buy:${g.id}" ${S.gold<g.cost?'disabled':''}>${g.cost} gold</button>`:`<span class="worn">After ${g.tier} boss${g.tier>1?'es':''}</span>`}</div>`}).join('')}</div>`).join('')}</div>`)}
function buy(id){if(id=='potion'){if(S.gold<30||S.potions>8)return;S.gold-=30;S.potions++}else{const g=GEAR[id];if(!g||S.owned[id]||S.gold<g.cost)return;S.gold-=g.cost;S.owned[id]=1;S.gear[gearKey(g.slot)]=id}Sound.fx('coin');Store.save();const y=$('#app').scrollTop;shop();$('#app').scrollTop=y}
function equip(id){S.gear[gearKey(GEAR[id].slot)]=id;Store.save();Sound.fx('block');const y=$('#app').scrollTop;shop();$('#app').scrollTop=y}

/* ---------- review and grimoire ---------- */
const Review={on:false};
function echoes(){bg('bg_sanctum',.6);const m=mistakes(),due=learned().filter(k=>{const f=S.facts[k];return!f||(now()-f.t)/DAY>GAP[Math.min(5,f.s)]});
 show('echoes',topbar('Hall of Echoes',homeAct())+`<div class="panel narrow"><p>Every mistake leaves an echo here. Answer one correctly twice and it falls silent.</p>
 <button class="quest ${m.length?'open':'shut'}" ${m.length?'data-a="review:m"':'disabled'}><span class="mk"><span>${m.length}</span></span><span><b>Your mistakes</b><small>${m.length?'Face them again, worst first':'Silence. Nothing haunts you today'}</small></span></button>
 <button class="quest ${learned().length?'open':'shut'}" ${learned().length?'data-a="review:d"':'disabled'}><span class="mk"><span>${due.length}</span></span><span><b>Fading memories</b><small>${learned().length?due.length?'Due for a refresh, spaced so that they last':'Nothing is due, but you may practise anyway':'Finish a quest first'}</small></span></button></div>`)}
async function review(w){const ks=(w=='m'?mistakes():learned()).sort((a,b)=>need(b)-need(a)).slice(0,10);if(!ks.length)return;Review.on=true;Sound.play('study');const t=scene('bg_sanctum','rosalind','Rosalind');let r=0,xp=0,i=0;
 for(const k of shuffle(ks)){$('#prog i').style.width=100*(i++)/ks.length+'%';const a=await ask(k,{tag:LANDS[ITEM[k].land].name,score:(ok,h)=>{const f=record(k,ok);if(!ok)return 0;const g=gain(f?10:h&&!stats().hintXp?2:4);xp+=g;return g}});if(t!=TOK)return;if(a.ok)r++}
 await say('Rosalind',r==ks.length?'Every one. You are beginning to frighten me.':r>ks.length/2?`${r} of ${ks.length}. The rest will come. They always do, if you do.`:`${r} of ${ks.length}. Good. Now we know where to look.`);if(t!=TOK)return;Review.on=false;echoes()}
let bookL=0;
function book(l=bookL,q=''){bookL=l=+l;bg('bg_sanctum',.7);show('book',topbar('Grimoire')+`<div class="tabs scroll">${LANDS.map((x,i)=>`<button class="tab ${i==l?'on':''}" data-a="book:${i}">${esc(x.name)}</button>`).join('')}</div><label class="field search">Search every page<input id="find" type="search" value="${esc(q)}" autocomplete="off"></label><div id="pages"></div>`);pages(q)}
function pages(q){const f=q.trim().toLowerCase(),L=f?LANDS:[LANDS[bookL]];let h='';L.forEach(l=>l.quests.forEach(x=>{const known=S.quests[x.id],seen=i=>known||S.facts[x.id+'.'+i]||(S.run?.q==x.id&&S.run.st.findIndex(s=>s[0]=='t'&&s[1]==i)<S.run.i);
 const rows=x.facts.map((a,i)=>[a,i]).filter(([a])=>!f||(a[0]+' '+a[1]).toLowerCase().includes(f));if(f&&!rows.length)return;
 h+=`<section class="page"><h2>${esc(x.title)} <small>Objective ${x.obj}</small></h2>${rows.map(([a,i])=>seen(i)||f?`<p class="${S.facts[x.id+'.'+i]?.m?'miss':''}"><b>${esc(a[0])}</b> ${esc(a[1])}</p>`:'').join('')||'<p class="dim">Still sealed. Finish this quest, or use the search to look ahead.</p>'}${known&&!f?`<p class="mn">${esc(x.tip[0])}<small>${esc(x.tip[1])}</small></p>`:''}</section>`}));$('#pages').innerHTML=h||'<p class="panel">No page speaks of that.</p>'}

/* ---------- settings ---------- */
const CAST=[['rosalind','Rosalind'],...Object.keys(CLASSES).flatMap(c=>[[c+'_m',CLASSES[c].name+' I'],[c+'_f',CLASSES[c].name+' II']]),['v_merchant','Tamsin'],['v_smith','Orrun'],['v_scholar','Hollin'],['v_guard','Edda'],['v_healer','Maelis'],['v_captain','Corvane'],...LANDS.map(l=>['m_'+l.boss,l.bossName.split(',')[0]]),['m_wraith','Wraith'],['m_examiner','The Examiner']];
/* an overlay, so it opens over anything (a lesson, a fight, the exam) and leaves it as it was */
const sett=()=>$('#sett');
function closeSettings(){const s=sett();if(!s.classList.contains('on'))return;s.className='';s.innerHTML='';$('#app').inert=false;$('#cog').hidden=false;if(byKey)$('#cog').focus()}
function settings(){const box=sett(),was=box.classList.contains('on'),y=box.scrollTop,p=Store.pref,tg=(k,t,d)=>`<button class="tog ${p[k]?'on':''}" role="switch" aria-checked="${!!p[k]}" data-a="tog:${k}"><span>${t}<small>${d}</small></span><i></i></button>`;
 box.className='on';$('#app').inert=true;$('#cog').hidden=true;box.innerHTML=(`<header class="top"><h1>Settings</h1><button class="btn sm" data-a="unsettings">Close</button></header><div class="panel narrow">${tg('music','Music','Orchestral themes')}${tg('sfx','Sound effects','Blades, bells and pages')}<label class="field">Volume<input type="range" id="vol" min="0" max="1" step="0.05" value="${p.vol}"></label>${tg('motion','Movement','Embers, lunges and shaking')}${tg('timing','Timed strikes','Tap in time to hit harder and to parry')}
 <p class="lab">Text speed</p><div class="tabs mini">${['slow','normal','fast','instant'].map(x=>`<button class="tab ${p.speed==x?'on':''}" data-a="speed:${x}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('')}</div>
 <h3>Your save</h3><p class="dim">${Store.cloud=='synced'?'Saved to your account. Open this page signed in on your phone or computer and carry on.':Store.cloud=='waiting'?'Saved on this device. Still trying to reach your account.':'Saved on this device. To move to another, export here and restore there.'}</p>
 <div class="three">${S.cls?btn('Copy save code','copy')+btn('Save to a file','file'):''}</div><label class="field">Restore: paste a save code<textarea id="code" rows="3" spellcheck="false"></textarea></label><div class="three">${btn('Restore from code','restore')}<label class="btn filebtn">Restore from file<input type="file" id="sf" accept=".txt,.json,text/plain"></label></div>
 <h3>Your own artwork</h3><p class="dim">Replace anyone with a picture of your choosing. Images with a transparent background look best. They stay on this device.</p><div class="cast">${CAST.map(([n,t])=>`<div class="who2"><label>${img(n)}<span>${esc(t)}</span><input type="file" accept="image/*" data-art="${n}"></label>${Art.own[n]?`<button class="link" data-a="unart:${n}">Use original</button>`:''}</div>`).join('')}</div>
 ${S.cls?`<h3>Danger</h3>${btn('Begin again','newgame','danger')}`:''}<p class="dim">An unofficial study game, not affiliated with or endorsed by CompTIA.</p></div>`);box.scrollTop=was?y:0;if(!was&&byKey)$('[data-a]',box).focus()}
async function restore(t){let s;try{s=Store.parse(t)}catch(e){return toast('That is not a save this game can read.')}
 if(await modal(`<h2>Restore this save?</h2><p>${esc(s.name||'A technician')}, level ${levelOf(s.xp)} ${esc(CLASSES[s.cls]?.name||'')}, with ${Object.keys(s.quests).length} quests done. It replaces the current progress.</p><button class="btn go" data-r="y">Restore</button><button class="btn quiet" data-r="n">Cancel</button>`)!='y')return;s.resetAt=now();S=Store.s=s;Store.save();closeSettings();toast('Restored.');S.cls?map():menu()}

/* ---------- input ---------- */
const ACT={resume:()=>S.quests.m1||S.run?Walk.go(Math.min(4,S.land||0)):map(),home:()=>W3.land>=0?Walk.go(W3.land):map(),wact:()=>Walk.act(),journal:()=>landList(W3.land),view:v=>{const [a,c]=v.split(':');VIEW=c;a=='shop'?shop():sheet()},menu,newgame,map,land:land_,quest:startQuest,leave,sheet:t=>sheet(t||'hero'),shop,buy,equip,echoes,workshop:()=>workshop(),lab:q=>practise(q),review,book:l=>book(l||bookL),settings,unsettings:closeSettings,tal,chosen,trial:()=>Trial.gate(),
 pc:k=>{pick.name=$('#nm')?.value;pick.cls=k;drawPick()},pf:k=>{pick.name=$('#nm')?.value;pick.form=k;drawPick()},recls:()=>pickClass('change'),untal:()=>{S.talents[who()]={};Store.save();sheet('talents')},oath:o=>{S.oath=o;Store.save();Sound.fx('block');sheet()},
 boss:i=>Battle.start('boss',+i),wraith:i=>Battle.start('wraith',+i),
 tog:k=>{Store.pref[k]=!Store.pref[k];if(k=='motion')Store.pref.motionSet=1;Store.savePref();applyPref();settings()},speed:k=>{Store.pref.speed=k;Store.savePref();settings()},
 copy:async()=>{const c=Store.code();try{await navigator.clipboard.writeText(c);toast('Save code copied. Paste it somewhere safe.')}catch(e){const t=$('#code');t.value=c;t.focus();t.select();toast('Copy the code from the box.')}},
 file:async()=>{let d=null;try{d=await Promise.race([window.claude?.use?.('downloads'),new Promise(r=>setTimeout(r,8000,null))])}catch(e){}if(!d)return toast('Files are not available here. Use the save code.');try{await d.save({filename:'aplus-quest-save.txt',data:Store.code()})}catch(e){toast('The file was not saved.')}},
 restore:()=>{const v=$('#code').value;v.trim()?restore(v):toast('Paste a save code first.')},unart:async n=>{await Art.clear(n);settings()}};
function applyPref(){document.body.classList.toggle('still',!Store.pref.motion);Sound.mix();Ros.attach()}
document.addEventListener('click',e=>{Sound.start();const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const [a,...x]=b.dataset.a.split(':');Sound.fx('tap');(ACT[a]||Trial.act[a])?.(x.join(':')||undefined)});
document.addEventListener('pointerdown',()=>{byKey=false});
document.addEventListener('keydown',e=>{byKey=true;if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if($('#over').className){if(e.key=='Tab'){const b=$$('#over button'),i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length]?.focus()}return}
 if(sett().classList.contains('on')){if(e.key=='Escape')closeSettings();return}
 if(e.key=='Escape'){e.preventDefault();return settings()}
 if($('.press')&&e.key!='Tab'){e.preventDefault();Sound.start();return menu()}
 if(/^[1-9]$/.test(e.key)){const b=$(`#app [data-n="${e.key}"]:not(:disabled)`);if(b){b.click();e.preventDefault()}}
 else if((e.key=='Enter'||e.key==' ')&&document.activeElement.tagName!='BUTTON'){const b=$('#app .go:not(:disabled)');if(b){b.click();e.preventDefault()}}});
document.addEventListener('input',e=>{if(e.target.id=='find')pages(e.target.value);if(e.target.id=='vol'){Store.pref.vol=+e.target.value;Store.savePref();Sound.mix()}});
document.addEventListener('change',async e=>{const t=e.target,f=t.files?.[0];if(!f)return;if(t.id=='sf'){restore(await f.text());t.value=''}if(t.dataset.art){try{const ok=await Art.set(t.dataset.art,f);toast(ok?'Changed.':'Changed for now, but this browser would not store it.')}catch(x){toast('That image could not be read.')}settings()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){Sound.ctx?.suspend();if(screen=='exam')Trial.keep();Store.local();Store.push()}else{Sound.ctx?.resume();Store.pull()}});
/* the save object was swapped by a sync: point at the new one, keep whatever is being played right now */
Store.onchange=changed=>{const old=S;S=Store.s;if(!S.cls&&old.cls)return menu();if(screen=='scene'&&!Review.on)S.run=old.run;if(screen=='exam')S.exam=old.exam;if(!changed)return;if(screen=='map')map();else if(screen=='title'&&!$('.press'))menu()};
