/* Save data: localStorage first, the artifact's private per-user database when there is one. */
const KEY='aplus-quest-save',now=()=>Date.now();
const fresh=()=>({v:1,name:'',cls:'',form:'m',xp:0,gold:0,quests:{},bosses:{},facts:{},talents:{},oath:'',gear:{},owned:{},potions:1,trials:[],seen:{},run:null,exam:null,land:0,hp:{},sp:{},resetAt:0,at:0});
const PREF={timing:true,music:true,sfx:true,motion:true,speed:'normal',vol:.7};
const Store={
 s:fresh(),pref:{...PREF},db:null,cloud:'local',ready:false,busy:false,dirty:false,
 load(){try{const r=JSON.parse(localStorage.getItem(KEY));if(r)this.s=this.clean(r)}catch(e){}
  try{Object.assign(this.pref,JSON.parse(localStorage.getItem(KEY+'-pref'))||{})}catch(e){}
  if(!localStorage_ok()||!matchMedia)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches&&!this.pref.motionSet)this.pref.motion=false},
 savePref(){try{localStorage.setItem(KEY+'-pref',JSON.stringify(this.pref))}catch(e){}},
 save(){this.s.at=now();this.local();this.dirty=true;clearTimeout(this.t);this.t=setTimeout(()=>this.push(),1500)},
 local(){try{localStorage.setItem(KEY,JSON.stringify(this.s))}catch(e){}},
 /* keep only values of the right shape: imports and other devices are untrusted */
 clean(r){const f=fresh(),n=(x,m=1e9)=>Number.isFinite(+x)?Math.min(m,Math.max(0,+x)):0,o=x=>x&&typeof x=='object'&&!Array.isArray(x)?x:{},str=(x,l)=>typeof x=='string'?x.slice(0,l):'';
  f.name=str(r.name,20);f.cls=CLASSES[r.cls]?r.cls:'';f.form=r.form=='f'?'f':'m';f.xp=Math.round(n(r.xp,99999));f.gold=Math.round(n(r.gold,99999));f.potions=Math.round(n(r.potions,9));f.at=n(r.at,1e14);f.resetAt=n(r.resetAt,1e14);
  for(const k in o(r.quests))if(QUEST[k])f.quests[k]=n(r.quests[k],1e14)||1;
  for(const k in o(r.bosses))if(LANDS[k])f.bosses[k]=n(r.bosses[k],1e14)||1;
  for(const k in o(r.facts))if(ITEM[k]){const x=o(r.facts[k]);f.facts[k]={r:n(x.r),w:n(x.w),s:n(x.s,20),t:n(x.t,1e14),m:n(x.m,2)}}
  for(const c in CLASSES){const t=o(o(r.talents)[c]);f.talents[c]={};for(const k in t)if(/^[0-2][0-2]$/.test(k)&&t[k])f.talents[c][k]=1}
  f.land=n(r.land,4)|0;for(const h of['hp','sp'])for(const c in CLASSES)if(o(r[h])[c]!=null)f[h][c]=n(r[h][c],1);if(f.bosses&&f.land&&!f.bosses[f.land-1])f.land=0;f.oath=OATHS[r.oath]?r.oath:'';for(const k in o(r.owned))if(GEAR[k])f.owned[k]=1;
  for(const k in o(r.gear))if(GEAR[r.gear[k]]&&['weapon','armour','charm'].includes(k.split(':')[0]))f.gear[k]=r.gear[k];
  for(const k in o(r.seen))if(/^[\w:]{1,30}$/.test(k))f.seen[k]=1;
  if(Array.isArray(r.trials))f.trials=r.trials.slice(-30).map(t=>({at:n(t.at,1e14),score:n(t.score,900),n:n(t.n,90),right:n(t.right,90),dom:(Array.isArray(t.dom)?t.dom:[]).slice(0,5).map(d=>[n(d&&d[0],90),n(d&&d[1],90)])}));
  const u=r.run;if(u&&QUEST[u.q]&&Array.isArray(u.st))f.run={q:u.q,i:n(u.i,500),st:u.st.slice(0,200).filter(x=>Array.isArray(x)&&x.length<5),xp:n(u.xp,2000),miss:n(u.miss,200)};
  const e=r.exam;if(e&&Array.isArray(e.q)){const q=e.q.filter(x=>x&&ITEM[x.k]).slice(0,90).map(x=>({k:x.k,o:(Array.isArray(x.o)?x.o:[0,1,2,3]).slice(0,4).map(i=>n(i,3)|0),a:x.a==null?null:n(x.a,3),f:x.f?1:0}));if(q.length&&q.every(x=>new Set(x.o).size==4))f.exam={q,i:Math.min(n(e.i),q.length-1),left:n(e.left,5400),timed:!!e.timed}}
  return f},
 merge(a,b){if(a.resetAt!=b.resetAt)return a.resetAt>b.resetAt?a:b;
  const [x,y]=a.at>=b.at?[a,b]:[b,a],m=JSON.parse(JSON.stringify(x));
  for(const k of['quests','bosses','owned','seen'])m[k]={...y[k],...x[k]};
  for(const k in y.facts)if(!m.facts[k]||y.facts[k].t>m.facts[k].t)m.facts[k]=y.facts[k];
  m.xp=Math.max(a.xp,b.xp);const T={};[...y.trials,...x.trials].forEach(t=>T[t.at]=t);m.trials=Object.values(T).sort((p,q)=>p.at-q.at).slice(-30);
  if(m.run&&m.quests[m.run.q]>m.at)m.run=null;return m},
 async connect(){try{if(!window.claude?.use)return;const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
   const id=await user.id();if(!id)return;this.doc=db.doc('data/users/'+id+'/save');
   const snap=await this.doc.get();if(snap.metadata?.fromCache)return this.retry();
   const had=JSON.stringify(this.s);if(snap.exists){const c=this.clean(JSON.parse(snap.data().json));this.s=this.s.at||this.s.resetAt?this.merge(this.s,c):c;this.local()}
   this.ready=true;this.cloud='synced';this.dirty=!snap.exists?!!this.s.at:snap.data().json!=JSON.stringify(this.s);
   this.onchange?.(had!=JSON.stringify(this.s));this.push()}catch(e){this.cloud='local';this.retry()}},
 retry(){this.tries=(this.tries||0)+1;if(this.tries<6)setTimeout(()=>this.connect(),this.tries*15000)},
 async push(){if(!this.ready||!this.dirty||this.busy)return;this.busy=true;this.dirty=false;
  try{const json=JSON.stringify(this.s);await this.doc.set({json,at:this.s.at});this.cloud='synced'}catch(e){this.dirty=true;this.cloud='waiting'}
  this.busy=false;if(this.dirty){clearTimeout(this.t);this.t=setTimeout(()=>this.push(),this.cloud=='waiting'?20000:1500)}},
 /* another device may have played since: re-read when the page comes back */
 async pull(){if(!this.ready||this.busy||this.dirty)return;try{const s=await this.doc.get();if(!s.exists||s.metadata?.fromCache)return;const c=this.clean(JSON.parse(s.data().json));if(c.at>this.s.at||c.resetAt>this.s.resetAt){this.s=this.merge(this.s,c);this.local();this.onchange?.(true)}}catch(e){}},
 code(){const b=new TextEncoder().encode(JSON.stringify(this.s));let t='';b.forEach(c=>t+=String.fromCharCode(c));return'APQ1.'+btoa(t)},
 parse(t){t=t.trim();if(t.startsWith('APQ1.'))t=new TextDecoder().decode(Uint8Array.from(atob(t.slice(5).replace(/\s/g,'')),c=>c.charCodeAt(0)));const r=JSON.parse(t);if(!r||r.v!==1||!r.facts)throw 0;return this.clean(r)}
};
function localStorage_ok(){try{return!!window.localStorage}catch(e){return false}}

/* every question by key: "m1.3" is fact 3 of quest m1, "m1.f0" its first repair */
const ITEM={},QUEST={};
LANDS.forEach((l,li)=>l.quests.forEach((q,qi)=>{q.land=li;q.i=qi;QUEST[q.id]=q;
 q.facts.forEach((f,i)=>ITEM[q.id+'.'+i]={k:q.id+'.'+i,land:li,quest:q.id,name:f[0],teach:f[1],q:f[2],a:f[3],w:f[4],why:f[1]});
 q.fix.forEach((f,i)=>ITEM[q.id+'.f'+i]={k:q.id+'.f'+i,land:li,quest:q.id,name:'Repair: '+q.title,teach:f[3],q:f[0],a:f[1],w:f[2],why:f[3],fix:1});
 q.hard?.forEach((f,i)=>ITEM[q.id+'.h'+i]={k:q.id+'.h'+i,land:li,quest:q.id,name:'Harder: '+q.title,teach:f[3],q:f[0],a:f[1],w:f[2],why:f[3],fix:1})}));

/* character pictures: art/<name>.webp unless the player gave their own */
const Art={own:{},db:null,
 open(){return new Promise(r=>{try{const q=indexedDB.open('aplus-quest-art',1);q.onupgradeneeded=()=>q.result.createObjectStore('a');q.onsuccess=()=>r(this.db=q.result);q.onerror=()=>r(null)}catch(e){r(null)}})},
 async load(){if(!await this.open())return;await new Promise(r=>{const c=this.db.transaction('a').objectStore('a').openCursor();c.onsuccess=()=>{const x=c.result;if(!x)return r();this.own[x.key]=x.value;x.continue()};c.onerror=r})},
 url(n){return this.own[n]||'art/'+n+'.webp'},
 async set(n,file){const src=await new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(file)});
  const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=src});
  const k=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const u=c.toDataURL('image/webp',.9);this.own[n]=u;return this.put(o=>o.put(u,n))},
 clear(n){delete this.own[n];return this.put(o=>o.delete(n))},
 put(f){return new Promise(r=>{if(!this.db)return r(false);const t=this.db.transaction('a','readwrite');f(t.objectStore('a'));t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>r(false)})}};
