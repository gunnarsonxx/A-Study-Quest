/* Turn: read the foe's intent, pick one of two topics, set Boost and Guard, answer. */
/* the simple one-hero fight, kept for devices without WebGL */
const BattleList={
 start(kind,li){const L=LANDS[li],boss=kind=='boss',k=stats();if(!landOpen(li)||(boss&&qDone(li)<L.quests.length))return;Review.on=false;
  const B=this.b={kind,li,L,boss,k,id:boss?L.boss:'wraith',name:boss?L.bossName:'Wraith of '+L.name,max:boss?Math.round(L.hp*1.15):110+li*35,sh:boss?L.shield:3,hearts:k.hearts,bp:k.bp,boost:0,guard:false,turn:0,broken:0,streak:0,asked:new Set(),phase:1,
   shields:k.shields,heal:k.heal,banish:k.banish,fire:k.fire,skip:k.skip,eye:k.eye,hint:k.hint,last:k.last,fired:false,veng:false,snared:false,right:0,wrong:0,missed:[],xp:0};
  B.hp=B.max;B.shMax=B.sh;B.quests=L.quests.filter(q=>S.quests[q.id]).map(q=>q.id);
  bg(L.bg,.1);FX.col=[L.color,'#ffffff'];Sound.play(boss?'boss':'battle');
  B.tok=show('battle',`<div class="stage"><button class="ib leave" data-b="flee" aria-label="Retreat">${ico('back')}</button><div class="foe-hud"><b>${esc(B.name)}</b><div class="hp"><i id="hp"></i></div><div class="shs" id="shs"></div></div>
   <div class="hero" id="hero">${img(heroArt(),'breathe',S.name)}</div><div class="foe" id="foe">${img('m_'+B.id,'breathe',B.name)}</div><div class="flash" id="flash"></div><div class="nums" id="nums"></div></div>
   <div class="status"><div class="hearts" id="hearts" role="img"></div><div class="bps" id="bps"></div></div><section class="cmd" id="cmd" aria-live="polite"></section>`);
  $('#app').onclick=e=>this.click(e);this.hud();
  if(boss)this.speech(L.taunt,()=>this.turn());else this.turn()},
 alive(){return this.b&&this.b.tok==TOK},
 hud(){const B=this.b;const low=B.hearts<=1,half=B.hp<=B.max/2;Sound.heat(B.broken||low?1:half?(B.boss?.85:.6):B.streak>=3?.4:0);$('#hp').style.width=100*Math.max(0,B.hp)/B.max+'%';$('#shs').innerHTML=B.broken?'<em>Broken</em>':ico('shield').repeat(B.sh);$('#hearts').innerHTML=Array.from({length:B.k.hearts},(_,i)=>`<span class="${i<B.hearts?'':'gone'}">${ico('heart')}</span>`).join('')+(B.shields?`<span class="ward">${ico('shield')}</span>`:'');$('#hearts').setAttribute('aria-label',B.hearts+' of '+B.k.hearts+' hearts');
  $('#bps').innerHTML='Boost '+[0,1,2,3,4].map(i=>`<i class="${i<B.bp?'on':''}"></i>`).join('')},
 speech(t,next){const c=$('#cmd');c.innerHTML=`<p class="taunt">${esc(t)}</p><button class="btn go" data-b="ok">Fight</button>`;this.next=next;focusGo()},
 intent(){const B=this.b,seq=RUNES[B.id];if(B.broken)return'broken';return seq[(B.turn+(B.phase>1?1:0))%seq.length]},
 topics(){const B=this.b,left=q=>keysOf(q).filter(k=>!B.asked.has(k));let qs=B.quests.filter(q=>left(q).length);if(!qs.length){B.asked.clear();qs=B.quests}
  const s=shuffle(qs).map(q=>({q,v:Math.random()*1.2+Math.max(...left(q).map(need))/60})).sort((a,b)=>b.v-a.v).slice(0,2).map(x=>({q:x.q,k:left(x.q).sort((a,b)=>need(b)-need(a))[0],weak:false}));
  if(s.length>1)(mastery(s[0].q)<=mastery(s[1].q)?s[0]:s[1]).weak=true;return shuffle(s)},
 turn(){const B=this.b;if(!this.alive())return;B.now=this.intent();B.opt=this.topics();B.boost=0;B.guard=false;B.cur=null;this.choose()},
 choose(){const B=this.b,I=INTENT[B.now],mx=B.snared?0:Math.min(3,B.bp);
  const sk=[B.heal&&B.hearts<B.k.hearts&&['heal','Lay on Hands'],B.fire&&!B.fired&&['fire','Fireball'],S.potions&&B.hearts<B.k.hearts&&['potion','Draught ('+S.potions+')']].filter(Boolean);
  $('#cmd').innerHTML=`<p class="intent i-${B.now}"><b>${I[0]}</b> ${I[1]}</p><div class="picks">${B.opt.map((o,i)=>`<button class="topic ${o.weak?'weak':''}" data-n="${i+1}" data-b="pick:${i}"><small>${o.weak?'Weak point, breaks 1 more shield':'Topic'}</small><b>${esc(QUEST[o.q].title)}</b></button>`).join('')}</div>
   <div class="tools"><button class="btn sm ${B.boost?'sel':''}" data-b="boost" ${mx?'':'disabled'}>${B.snared?'Snared':'Boost'} ${B.boost?'x'+B.boost:''}</button><button class="btn sm ${B.guard?'sel':''}" data-b="guard" aria-pressed="${B.guard}">Guard</button>${sk.map(s=>`<button class="btn sm" data-b="${s[0]}">${s[1]}</button>`).join('')}</div>
   <p class="dim tip">${B.fired?'Fire gathers in your hand. Your next correct answer will be terrible.':B.boost?'Boost is a wager: more damage and shields if you are right, wasted if you are not.':B.guard?'Guard: you hit half as hard, but a miss costs one heart less.':B.turn<2&&!S.seen.fight?'Pick a topic to attack with. Answer correctly to strike and wear down its shields.':''}</p>`;focusGo()},
 question(i){const B=this.b,o=B.cur=B.opt[i],I=ITEM[o.k];B.asked.add(o.k);B.opts=shuffle([I.a,...I.w]);B.hid=new Set();B.lock=false;
  $('#cmd').innerHTML=`<p class="tag">${esc(QUEST[o.q].title)}${B.boost?', Boost x'+B.boost:''}${B.guard?', Guarding':''}</p><h2 class="qtext">${esc(I.q)}</h2><div class="opts">${B.opts.map((t,j)=>`<button class="opt" data-n="${j+1}" data-b="ans:${j}"><span>${j+1}</span>${esc(t)}</button>`).join('')}</div><div class="tools after" id="qt"></div>`;this.qtools()},
 qtools(){const B=this.b,I=ITEM[B.cur.k];$('#qt').innerHTML=[B.banish&&B.hid.size<2&&['banish',`Banish (${B.banish})`],B.eye&&B.hid.size<2&&['eye',`Keen Eye (${B.eye})`],B.skip&&['skip',`Shadowstep (${B.skip})`],B.hint&&!I.fix&&['hint',`Hint (${B.hint})`]].filter(Boolean).map(s=>`<button class="btn sm" data-b="${s[0]}">${s[1]}</button>`).join('')},
 hide(n){const B=this.b,a=ITEM[B.cur.k].a;shuffle([0,1,2,3].filter(i=>B.opts[i]!=a&&!B.hid.has(i))).slice(0,n).forEach(i=>{B.hid.add(i);const e=$(`#cmd [data-b="ans:${i}"]`);e.disabled=true;e.classList.add('gone')});Sound.fx('boost');this.qtools()},
 async click(e){const b=e.target.closest('[data-b]');if(!b||b.disabled||!this.alive())return;const B=this.b,[a,x]=b.dataset.b.split(':');Sound.start();
  if(a=='flee'){if(await modal(`<h2>Retreat?</h2><p>You keep what you have learned, but the fight starts over.</p><button class="btn go" data-r="n">Stand firm</button><button class="btn quiet" data-r="y">Retreat</button>`)=='y'){$('#app').onclick=null;land_(B.li)}return}
  if(a=='ok'){const n=this.next;this.next=null;return n?.()}
  if(a=='pick'&&!B.cur){Sound.fx('tap');return this.question(+x)}
  if(a=='boost'){B.boost=(B.boost+1)%(Math.min(3,B.bp)+1);Sound.fx('boost');return this.choose()}
  if(a=='guard'){B.guard=!B.guard;Sound.fx('block');return this.choose()}
  if(a=='heal'){B.heal--;this.mend(S.oath=='devotion'?4:2);return this.choose()}
  if(a=='potion'){S.potions--;Store.save();this.mend(2);return this.choose()}
  if(a=='fire'){B.fire--;B.fired=true;Sound.fx('crit');return this.choose()}
  if(a=='banish'){B.banish--;return this.hide(1)}if(a=='eye'){B.eye--;return this.hide(2)}
  if(a=='hint'){B.hint--;Sound.fx('page');b.outerHTML=`<p class="why">${esc(ITEM[B.cur.k].teach)}</p>`;return}
  if(a=='skip'&&!B.lock){B.skip--;B.lock=true;Sound.fx('page');toast('You step through the shadow.');return this.turn()}
  if(a=='ans'&&!B.lock){B.lock=true;return this.answer(+x)}},
 mend(n){const B=this.b;B.hearts=Math.min(B.k.hearts,B.hearts+n);Sound.fx('heal');this.num('+'+n,'heal','#hero');this.hud()},
 num(t,c,at){const e=document.createElement('b');e.className=c;e.textContent=t;const r=$(at).getBoundingClientRect(),s=$('.stage').getBoundingClientRect();e.style.left=r.left-s.left+r.width*(.4+Math.random()*.2)+'px';e.style.top=r.top-s.top+r.height*.3+'px';$('#nums').append(e);setTimeout(()=>e.remove(),1300)},
 anim(id,c,ms=500){const e=$(id);e.classList.remove(c);void e.offsetWidth;e.classList.add(c);setTimeout(()=>e.classList.remove(c),ms)},
 async answer(j){const B=this.b,o=B.cur,I=ITEM[o.k],ok=B.opts[j]==I.a,K=B.k;$$('#cmd .opt').forEach((x,i)=>{x.disabled=true;if(B.opts[i]==I.a)x.classList.add('right');else if(i==j)x.classList.add('wrong')});$('#qt').innerHTML='';
  const f=record(o.k,ok);S.seen.fight=1;const wasBroken=B.broken>0;B.snared=false;if(ok){B.right++;B.streak++;B.xp+=gain(f?10:4)}else{B.wrong++;B.streak=0;B.missed.push(o.k)}
  Sound.fx(ok?'right':'wrong');await wait(ok?450:700);if(!this.alive())return;
  B.tm=await this.timing(ok?'Strike':'Parry',ok);if(!this.alive())return;if(ok)await this.strike(o,wasBroken);else await this.struck();if(!this.alive())return;
  const spentB=B.boost;B.bp=Math.max(0,B.bp-spentB);if(!spentB)B.bp=Math.min(5,B.bp+1);
  if(B.hp<=0)return this.win();
  if(!wasBroken&&!B.broken){if(!(ok&&o.weak)){if(B.now=='harden'&&B.sh<B.shMax){B.sh++;Sound.fx('block')}if(B.now=='drain')B.bp=Math.max(0,B.bp-1);if(B.now=='snare')B.snared=true}}
  if(wasBroken&&--B.broken<=0){B.broken=0;B.sh=B.shMax;$('#foe').classList.remove('down')}
  B.turn++;this.hud();if(B.hearts<=0)return this.lose(I);
  if(B.phase==1&&B.boss&&B.hp<=B.max/2){B.phase=2;B.shMax++;if(!B.broken)B.sh=B.shMax;this.anim('#foe','rage',900);Sound.fx('hurt');this.hud();if(!ok||B.op)toast(B.L.bossName.split(',')[0]+' grows desperate. Its shields thicken.')}
  const opNow=!B.op&&B.hp<=B.max/2;if(ok){await wait(350);if(!this.alive())return;if(opNow){B.op=1;await this.overload();if(!this.alive())return;if(B.hearts<=0)return this.lose(I)}this.turn()}else{$('#qt').innerHTML=`<p class="why"><b>${esc(I.a)}.</b> ${esc(I.why)}</p><button class="btn go" data-b="ok">Continue</button>`;this.next=()=>this.turn();focusGo();$('#qt .go').scrollIntoView({block:'nearest'})}},
 /* a bar sweeps once: 2 in the gold, 1 near it, 0 otherwise. Never worse than not playing */
 timing(word,good){if(!Store.pref.timing||this.b.now=='broken'&&!good)return 0;return new Promise(res=>{const c=$('#cmd'),e=document.createElement('button'),z=22+Math.random()*50,w=good?16:13,ms=good?1150:1000;e.className='timing';e.innerHTML=`<b>${word}!</b><span><i class="z" style="left:${z}%;width:${w}%"></i><i class="m"></i></span>`;c.append(e);const m=$('.m',e);let t0=0,end=false,x=0;e.scrollIntoView({block:'nearest'});e.focus({preventScroll:true});
  const fin=()=>{if(end)return;end=true;removeEventListener('keydown',key,true);const h=x>=z&&x<=z+w?2:x>0&&x<100&&x>=z-9&&x<=z+w+9?1:0;e.classList.add('r'+h);if(h==2){Sound.fx('boost');this.num(good?'Perfect':'','word','#hero')}setTimeout(()=>{e.remove();res(h)},160)};
  const key=k=>{if(k.key==' '||k.key=='Enter'){k.preventDefault();k.stopPropagation();fin()}};addEventListener('keydown',key,true);e.onpointerdown=k=>{k.preventDefault();k.stopPropagation();fin()};
  const f=t=>{if(end)return;if(!this.alive()){end=true;removeEventListener('keydown',key,true);return res(0)}t0=t0||t;if(sett().classList.contains('on')){t0=t-x/100*ms}else x=(t-t0)/ms*100;m.style.left=Math.min(100,x)+'%';x>=100?fin():requestAnimationFrame(f)};requestAnimationFrame(f)})},
 /* half way down, the foe breaks something for real: mend it against the clock */
 async overload(I){const B=this.b,ls=B.quests.filter(q=>LABS[q]&&labOpen(q));if(!ls.length)return;const q=ls.sort((a,b)=>(S.seen['op:'+a]?1:0)-(S.seen['op:'+b]?1:0)||Math.random()-.5)[0],L=LABS[q];Sound.heat(1);Sound.fx('hurt');this.anim('#foe','rage',900);
  await new Promise(r=>{this.speech(`${B.name.split(',')[0]} tears at the machine beside you. "${L.name}": you have mended this before. Do it again, in ${L.sec} seconds. Succeed and its guard shatters. Fail and it strikes you twice.`,r);$('#cmd .go').textContent='Begin'});if(!this.alive())return;
  $('#app').classList.add('op');const c=$('#cmd');c.classList.add('lab');const keep=$('#app').onclick;$('#app').onclick=e=>{if(e.target.closest('[data-b="flee"]'))keep(e)};const r=await Lab.run(c,q,{sec:L.sec});if(!this.alive())return;$('#app').onclick=keep;$('#app').classList.remove('op');c.classList.remove('lab');c.innerHTML='';S.seen['op:'+q]=1;
  if(r.ok){const d=Math.max(1,Math.min(B.hp-1,Math.round(B.max*(r.flawless?.2:.14))));B.sh=0;B.broken=2+B.k.brkTurns;B.xp+=gain(r.flawless?30:20);Sound.fx('brk');this.anim('#flash','on',250);$('#foe').classList.add('down');B.hp-=d;this.num(d,'crit','#foe');this.num('Mended','word','#foe');Store.save()}
  else{B.now='heavy';B.guard=false;B.tm=0;this.num('Too late','word','#hero');await this.struck()}if(!this.alive())return;this.hud();await wait(900)},
 async strike(o,broken){const B=this.b,K=B.k;let hits=K.smite&&B.streak%K.smite==0?2:1;
  for(let h=0;h<hits;h++){let d=K.pow*(1+B.boost*.5)*(B.guard?.5:1)*(broken?K.brokenMul:1),crit=Math.random()*100<K.crit;if(o.weak&&K.backstab)d*=1.5;if(K.streak)d*=1+Math.min(.6,(B.streak-1)*K.streak/100);if(crit)d*=1.5;d*=[1,1.15,1.4][B.tm||0];if(B.fired)d*=3;if(B.veng)d*=2;
   d=Math.max(1,Math.round(d*(.93+Math.random()*.14)));let s=h?0:1+B.boost+(o.weak?1+K.weak:0)+(B.fired?2:0);B.fired=B.veng=false;
   this.anim('#hero','lunge');await wait(180);if(!this.alive())return;Sound.fx(crit||hits>1&&h?'crit':'hit');this.anim('#foe','hit');this.anim('#flash','on',250);const r=$('#foe').getBoundingClientRect();burst(crit?34:20,r.left+r.width/2,r.top+r.height/2,[B.L.color,'#fff'],7);
   B.hp-=d;this.num(d,crit||broken?'crit':'dmg','#foe');if(h)this.num('Smite','word','#foe');
   if(!broken&&!B.broken){B.sh=Math.max(0,B.sh-s);if(!B.sh&&B.hp>0){B.broken=2+K.brkTurns;$('#foe').classList.add('down');Sound.fx('brk');this.num('Break','word','#foe');if(K.breakHeal)this.mend(K.breakHeal);if(K.breakShield)B.shields=1}}
   this.hud();await wait(480);if(!this.alive()||B.hp<=0)return}},
 async struck(){const B=this.b,K=B.k;if(B.now=='broken')return this.num('Miss','word','#foe');this.anim('#foe','attack');await wait(260);if(!this.alive())return;
  let d=B.now=='heavy'?2:1;if(B.guard)d=K.guardFull?0:d-1;if(d&&B.tm==2){d--;this.num('Parry','word','#hero');if(!d){Sound.fx('block');return wait(400)}}
  if(d&&Math.random()*100<K.dodge){d=0;Sound.fx('page');this.num('Evaded','word','#hero');return}
  if(!d||B.shields){if(d)B.shields--;Sound.fx('block');this.num(d?'Shielded':'Guarded','word','#hero');this.hud();return wait(400)}
  B.hearts-=d;if(B.hearts<=0&&B.last){B.last=0;B.hearts=1;toast('You refuse to fall.')}Sound.fx('hurt');this.anim('#hero','hit');this.anim('#app','shake',400);this.num('-'+d,'dmg','#hero');if(S.oath=='vengeance'&&S.cls=='paladin'&&lvl()>=4)B.veng=true;this.hud();await wait(450)},
 async win(){const B=this.b,first=B.boss&&!S.bosses[B.li];this.hud();Sound.fx('shatter');Sound.play('victory');const f=$('#foe'),r=f.getBoundingClientRect();this.shatter(f);for(let i=0;i<4;i++)burst(34,r.left+Math.random()*r.width,r.top+Math.random()*r.height,[B.L.color,'#fff','#f2cf7a'],10);
  await wait(1500);if(!this.alive())return;$('#app').onclick=null;const xp=B.xp+gain(first?200:B.boss?60:30),g=gold(first?120:B.boss?45:25);if(first)S.bosses[B.li]=now();Store.save();burst(80);
  await modal(`<p class="over-t">Victory</p><h2 class="big">${esc(B.name)}</h2>${B.boss?`<p class="taunt">\u201c${esc(B.L.fall)}\u201d</p>`:''}<p class="row"><span class="xp">+${xp} XP</span><span class="coin">${ico('gold')}+${g}</span><span>${B.right} right, ${B.wrong} wrong</span></p>${first?`<p class="learn"><b>${esc(B.L.relic[0])}</b> ${esc(B.L.relic[1])} You also gain a talent point.</p>`:''}<button class="btn go" data-r="1">Onward</button>`,'level');
  if(!this.alive())return;if(first){Sound.play('study');bg(B.L.bg,0);const t=scene(B.L.bg,'rosalind','Rosalind');await say('Rosalind',B.L.lit,B.L.name+' is free');if(t!=TOK)return;await say('Rosalind',B.li<4?`${LANDS[B.li+1].name} lies ahead. Rest first. Then we go on.`:'That was the last of them. Only the Examiner remains. Practise until you are bored of being right, and then go and be judged.');if(t!=TOK)return;return map()}land_(B.li)},
 shatter(f){if(!Store.pref.motion){f.style.visibility='hidden';return}const src=$('img',f).src,n=5;f.classList.remove('down');f.innerHTML='';f.classList.add('shards');for(let y=0;y<n;y++)for(let x=0;x<n;x++){const s=document.createElement('i');const p=100/n;s.style.cssText=`background-image:url("${src}");clip-path:polygon(${x*p}% ${y*p}%,${(x+1)*p}% ${y*p+Math.random()*8}%,${(x+1)*p-Math.random()*6}% ${(y+1)*p}%,${x*p}% ${(y+1)*p}%);--dx:${(x-2)*60+Math.random()*50-25}px;--dy:${(y-3)*50+Math.random()*60}px;--rt:${Math.random()*160-80}deg;animation-delay:${Math.random()*.25}s`;f.append(s)}},
 async lose(){const B=this.b;Sound.play('');await wait(700);if(!this.alive())return;$('#app').onclick=null;const ms=[...new Set(B.missed)].map(k=>ITEM[k]);
  const r=await modal(`<p class="over-t">You fall back</p><h2 class="big">Not yet</h2><p>Nothing is lost. These are the things that hurt you:</p><ul class="missed">${ms.map(i=>`<li><b>${esc(i.a)}</b> ${esc(i.why)}</li>`).join('')}</ul><button class="btn go" data-r="r">Rise and try again</button><button class="btn quiet" data-r="l">Return to ${esc(B.L.name)}</button>`);if(!this.alive())return;r=='r'?this.start(B.kind,B.li):land_(B.li)}
};
