/* Music. Every situation has a playlist, and the next piece takes over at the end of a phrase. Study, battle and exam pieces
   have a second file (_i) with drums, choir and brass that plays in step and is faded in by heat(). The MP3s carry a
   quarter second of margin either side of the loop. SFX are made live. */
/* beats x 60 / tempo: exact, so the loop point is seamless */
const LOOP={title:96*60/72,road:96*60/84,ashes:96*60/96,omen:64*60/66,vigil:64*60/66,cipher:96*60/92,nocturne:64*60/58,hunt:96*60/150,ambush:96*60/138,tyrant:96*60/156,hydra:96*60/132,judgment:96*60/96,dragon:96*60/112};
const LIST={title:['title','omen'],map:['road','omen','ashes'],study:['vigil','cipher','nocturne'],battle:['hunt','ambush'],boss:['tyrant','hydra'],trial:['judgment','dragon'],victory:['victory']};
const LAYER=new Set(['vigil','cipher','nocturne','hunt','ambush','tyrant','hydra','judgment','dragon']);
const Sound={ctx:null,want:'',cur:null,at:{},pos:{},hot:0,job:0,
 start(){if(this.ctx)return this.ctx.resume?.();const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();c.resume?.();
  this.m=c.createGain();this.f=c.createGain();this.m.connect(c.destination);this.f.connect(c.destination);
  const n=c.sampleRate*1.8,b=c.createBuffer(2,n,c.sampleRate);for(let h=0;h<2;h++){const d=b.getChannelData(h);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)}
  const v=c.createConvolver();v.buffer=b;const g=c.createGain();g.gain.value=.35;this.f.connect(v);v.connect(g);g.connect(c.destination);this.mix();if(this.want){const w=this.want;this.want='';this.play(w)}setInterval(()=>this.watch(),1000)},
 mix(){if(!this.ctx)return;const p=Store.pref;this.m.gain.value=p.music?p.vol*1.05:0;this.f.gain.value=p.sfx?p.vol*.5:0;if(p.music&&this.want&&!this.cur){const w=this.want;this.want='';this.play(w)}},
 /* c: which playlist. Coming back to one moves on to its next piece */
 play(c){if(this.want==c)return;this.want=c;this.hot=0;if(!this.ctx)return;if(!c){this.job++;return this.drop(1)}if(!Store.pref.music){this.job++;return this.drop(.1)}
  this.begin(LIST[c][this.at[c]=((this.at[c]??Math.random()*LIST[c].length|0)+1)%LIST[c].length],c=='victory'?.15:1.4)},
 drop(sec){const o=this.cur;this.cur=null;if(!o)return;const t=this.ctx.currentTime;this.pos[o.name]=[this.where(o),t];o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+sec);setTimeout(()=>o.stop(),sec*1000+100)},
 where(o){const L=LOOP[o.name];return L?(this.ctx.currentTime-o.t0)%L:0},
 async load(n){const r=await fetch('audio/'+n+'.mp3');if(!r.ok)throw 0;return this.ctx.decodeAudioData(await r.arrayBuffer())},
 /* the old piece keeps playing until the new one is ready, then they cross */
 async begin(name,sec){const job=++this.job,L=LOOP[name],c=this.ctx;try{const [a,b]=await Promise.all([this.load(name),LAYER.has(name)?this.load(name+'_i').catch(()=>null):null]);if(job!=this.job)return;
   const p=this.pos[name],off=L&&p&&c.currentTime-p[1]<240?p[0]:0,g=c.createGain(),h=c.createGain(),t=c.currentTime+.05,S=[];h.gain.value=this.hot;
   for(const [u,to] of[[a,g],[b,h]])if(u){const s=c.createBufferSource();s.buffer=u;if(L){s.loop=true;s.loopStart=.15;s.loopEnd=.15+L}s.connect(to);s.start(t,.15+off);S.push(s)}
   h.connect(g);g.connect(this.m);this.drop(sec);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+sec*.7);
   this.cur={name,g,h,t0:t-off,end:L?t-off+L*Math.max(1,Math.round(100/L)):0,stop(){S.forEach(s=>{try{s.stop()}catch(e){}});g.disconnect()}}}
  catch(e){if(job!=this.job||this.cur)return;const a=new Audio('audio/'+name+'.mp3'),n=()=>{},g={gain:{value:1,setValueAtTime:n,linearRampToValueAtTime:n,cancelScheduledValues:n}};a.loop=!!L;a.volume=Store.pref.vol*.7;a.play().catch(n);this.cur={name,g,t0:c.currentTime,end:0,stop(){a.pause()}}}},
 watch(){const o=this.cur;if(!o||!o.end||!Store.pref.music||this.ctx.state!='running'||this.ctx.currentTime<o.end-3)return;const l=LIST[this.want];if(!l)return;if(l.length<2){o.end+=1e9;return}o.end+=30;delete this.pos[l[this.at[this.want]=(this.at[this.want]+1)%l.length]];this.begin(l[this.at[this.want]],4)},
 /* 0 calm, 1 everything playing */
 heat(x){if(this.hot==x)return;this.hot=x;const h=this.cur?.h,t=this.ctx?.currentTime;if(!h)return;h.gain.cancelScheduledValues(t);h.gain.setValueAtTime(h.gain.value,t);h.gain.linearRampToValueAtTime(x,t+(x>.1?1.6:3))},
 note(f,t,d,v=.3,type='triangle',to){const c=this.ctx,o=c.createOscillator(),g=c.createGain(),s=c.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.008);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g);g.connect(this.f);o.start(s);o.stop(s+d+.05)},
 hiss(t,d,v,a,b){const c=this.ctx,n=c.sampleRate*d|0,u=c.createBuffer(1,n,c.sampleRate),x=u.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),w=c.currentTime+t;s.buffer=u;f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(a,w);f.frequency.exponentialRampToValueAtTime(b,w+d);g.gain.setValueAtTime(v,w);g.gain.exponentialRampToValueAtTime(.001,w+d);s.connect(f);f.connect(g);g.connect(this.f);s.start(w)},
 fx(n){if(!this.ctx||!Store.pref.sfx)return;const N=(...a)=>this.note(...a),H=(...a)=>this.hiss(...a);
  ({tap(){N(520,0,.08,.12);},page(){H(0,.18,.15,900,2600)},
   right(){N(659,0,.35,.25);N(988,.09,.5,.25);N(1319,.18,.6,.12,'sine')},wrong(){N(196,0,.4,.3,'sawtooth',130);N(147,.05,.5,.2)},
   hit(){H(0,.22,.9,2400,300);N(130,0,.25,.6,'sine',45)},crit(){H(0,.3,1,4000,300);N(150,0,.4,.8,'sine',38);N(1568,.04,.5,.15)},
   hurt(){H(0,.3,.8,500,120);N(110,0,.4,.5,'sawtooth',55)},block(){N(1175,0,.5,.25);N(1760,.02,.7,.15,'sine');H(0,.1,.4,5000,3000)},
   brk(){H(0,.6,1,6000,700);[1568,1245,988,740].forEach((f,i)=>N(f,i*.05,.5,.2));N(70,0,.7,.8,'sine',35)},
   heal(){[523,659,784,1047].forEach((f,i)=>N(f,i*.09,.7,.18,'sine'))},boost(){N(330,0,.2,.2,'triangle',660)},
   level(){[392,523,659,784,1047].forEach((f,i)=>N(f,i*.12,.9,.25));[523,659,784].forEach(f=>N(f,.65,1.6,.18))},
   shatter(){for(let i=0;i<9;i++)N(700+Math.random()*2200,i*.06,.6,.12);H(0,1.4,1,5000,200);N(60,0,1.4,.9,'sine',28)},coin(){N(988,0,.12,.2);N(1319,.09,.4,.2)}}[n]||(()=>{}))()}};
