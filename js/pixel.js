/* Pixel art made in code: ground, walls, trees, people, monsters. Everything is drawn once and kept. */
const PX={cache:{},
 cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c},
 rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},
 mix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.max(0,Math.min(255,Math.round(v+(y[i]-v)*t))).toString(16).padStart(2,'0')).join('')},
 dk(c,t=.3){return this.mix(c,'#0a0618',t)},lt(c,t=.3){return this.mix(c,'#fff6e0',t)},
 /* dark outline round whatever is drawn */
 line(c,col='#120b1f'){const g=c.getContext('2d'),w=c.width,h=c.height,d=g.getImageData(0,0,w,h),a=d.data,o=[];const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&a[(y*w+x)*4+3]>128;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!at(x,y)&&(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)))o.push([x,y]);g.fillStyle=col;o.forEach(p=>g.fillRect(...p,1,1));return c},
 /* 64px ground tiles that repeat. kind picks the pattern */
 tile(kind,cols){const c=this.cv(64,64),g=c.getContext('2d'),r=this.rng(kind.length*77+cols[0].charCodeAt(2)*31+cols[0].charCodeAt(4)),R=(x,y,w,h,f)=>{g.fillStyle=f;for(const dx of[0,-64])for(const dy of[0,-64])g.fillRect(x+dx,y+dy,w,h)};R(0,0,64,64,cols[0]);
  if(kind=='grass'){for(let i=0;i<420;i++)R(r()*64|0,r()*64|0,1+r()*3|0,1,cols[1+r()*2|0]);for(let i=0;i<90;i++){const x=r()*64|0,y=r()*64|0;R(x,y,1,3,cols[2]);R(x+1,y+1,1,2,cols[3])}for(let i=0;i<9;i++)R(r()*64|0,r()*64|0,2,2,cols[4])}
  if(kind=='stone'||kind=='brick'){const bh=kind=='brick'?8:16,bw=16;for(let y=0;y<64;y+=bh)for(let x=0;x<64;x+=bw){const o=(y/bh%2)*8,k=cols[1+r()*3|0];R(x+o,y,bw-1,bh-1,k);R(x+o,y,bw-1,1,this.lt(k,.16));R(x+o,y+bh-2,bw-1,1,this.dk(k,.2));for(let i=0;i<5;i++)R(x+o+1+r()*12|0,y+1+r()*(bh-3)|0,2,1,this.dk(k,.12))}}
  if(kind=='path'){for(let i=0;i<300;i++)R(r()*64|0,r()*64|0,1+r()*4|0,1,cols[1+r()*2|0]);for(let i=0;i<34;i++){const x=r()*64|0,y=r()*64|0,w=2+r()*4|0;R(x,y,w,2,cols[3]);R(x,y+2,w,1,this.dk(cols[0],.3))}}
  if(kind=='wood'){for(let x=0;x<64;x+=8){const k=cols[1+r()*3|0];R(x,0,7,64,k);R(x,0,1,64,this.lt(k,.13));for(let i=0;i<6;i++)R(x+1+r()*5|0,r()*64|0,1,4+r()*8|0,this.dk(k,.2))}R(0,30,64,3,this.dk(cols[0],.15))}
  if(kind=='roof'){for(let y=0;y<64;y+=8)for(let x=0;x<64;x+=8){const k=cols[1+r()*3|0],o=(y/8%2)*4;R(x+o,y,7,7,k);R(x+o,y+5,7,2,this.dk(k,.28));R(x+o,y,7,1,this.lt(k,.15))}}
  if(kind=='cliff'){for(let i=0;i<70;i++){const x=r()*64|0,y=r()*64|0,w=4+r()*12|0,h=3+r()*7|0,k=cols[1+r()*3|0];R(x,y,w,h,k);R(x,y,w,1,this.lt(k,.16));R(x,y+h-1,w,1,this.dk(k,.3))}}
  if(kind=='water'){for(let i=0;i<60;i++)R(r()*64|0,r()*64|0,4+r()*12|0,1,cols[1+r()*3|0])}
  return c},
 /* trees and bushes: a trunk and clumps of leaf, lit from the upper left */
 tree(kind,cols,seed){const c=this.cv(56,72),g=c.getContext('2d'),r=this.rng(seed),P=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x|0,y|0,w,h)};const [lf,tr]=cols;
  if(kind=='pine'){P(26,56,5,16,tr);P(26,56,2,16,this.lt(tr,.2));for(let k=0;k<5;k++){const y=6+k*11,w=10+k*8;for(let j=0;j<14;j++){const ww=w*(j/14)*1.1+2,jag=(r()*3|0);P(28-ww/2-jag/2,y+j,ww+jag,1,j>10?this.dk(lf,.35):j<4?this.lt(lf,.2):lf)}for(let i=0;i<8;i++)P(28-w/2+r()*w*.55,y+6+r()*6,3,1,this.lt(lf,.3))}}
  if(kind=='oak'){P(24,44,8,28,tr);P(24,44,3,28,this.lt(tr,.2));P(18,48,8,3,tr);P(31,45,7,3,tr);for(let i=0;i<34;i++){const a=r()*6.3,d=r()*17,x=28+Math.cos(a)*d*1.25,y=26+Math.sin(a)*d,s=6+r()*6,k=y>30?this.dk(lf,.3):lf;g.fillStyle=k;g.beginPath();g.arc(x,y,s,0,7);g.fill();P(x-s*.5,y-s*.6,s*.8,2,this.lt(k,.22));P(x-s*.2,y-s*.2,2,1,this.lt(k,.32))}}
  if(kind=='dead'){const b=(x,y,a,l,w)=>{for(let i=0;i<l;i++){x+=Math.cos(a);y+=Math.sin(a);a+=(r()-.5)*.25;P(x-w/2,y,w,2,tr);P(x-w/2,y,1,2,this.lt(tr,.3))}if(w>1.5)for(let k=0;k<3;k++)b(x,y,a+(r()-.5)*1.9,l*.62,w*.6)};b(28,72,-1.57,26,7)}
  if(kind=='crystal'){for(const [x,y,w,h] of[[28,70,14,58],[16,71,9,32],[41,71,10,38],[34,71,7,22]]){for(let j=0;j<h;j++){const t=j/h,ww=t<.22?w*t/.22:w;P(x-ww/2,y-h+j,ww/2,1,this.lt(lf,.42));P(x,y-h+j,ww/2,1,this.dk(lf,.12))}P(x-1,y-h+h*.2,1,h*.7,'#ffffff')}}
  const d=g.getImageData(0,0,56,72);for(let i=3;i<d.data.length;i+=4)d.data[i]=d.data[i]>110?255:0;g.putImageData(d,0,0);return this.line(c,this.dk(kind=='dead'?tr:lf,.72))},
 tuft(col,seed){const c=this.cv(16,12),g=c.getContext('2d'),r=this.rng(seed);for(let i=0;i<9;i++){const x=1+r()*14|0,h=3+r()*7|0;g.fillStyle=[col,this.lt(col,.25),this.dk(col,.25)][i%3];g.fillRect(x,12-h,1,h)}if(seed%3==0){g.fillStyle='#ffd9f0';g.fillRect(4,3,2,2);g.fillRect(11,5,2,2)}return c},
 prop(kind,o={}){const c=this.cv(kind=='stall'?48:24,kind=='stall'||kind=='lamp'||kind=='gate'?40:24),g=c.getContext('2d'),P=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},w='#7a5230',m='#8a90a8';
  if(kind=='barrel'){P(5,6,14,17,w);P(4,9,16,11,w);P(7,6,3,17,'#9c6d42');P(4,9,16,2,m);P(4,18,16,2,m);P(6,5,12,2,'#5b3c22')}
  if(kind=='crate'){P(3,6,18,17,'#8c6238');P(3,6,18,2,'#b98a55');P(3,21,18,2,'#5b3c22');P(3,6,2,17,'#a87848');P(19,6,2,17,'#6b4726');for(let i=0;i<13;i++)P(5+i,8+i,2,1,'#5b3c22')}
  if(kind=='rock'){P(4,12,16,11,'#6c6880');P(7,8,10,5,'#7d7994');P(7,8,6,2,'#a09cba');P(4,19,16,4,'#4c4860')}
  if(kind=='lamp'){P(11,12,3,28,'#3b3450');P(11,12,1,28,'#6a6288');P(8,37,9,3,'#3b3450');P(7,3,11,10,'#3b3450');P(9,5,7,7,o.c||'#ffd27a');P(11,6,3,4,'#fffbe6');P(6,2,13,2,'#5b5276');P(11,0,3,2,'#5b5276')}
  if(kind=='sign'){P(11,12,3,12,w);P(3,3,18,10,'#a87848');P(3,3,18,1,'#d0a26a');P(6,6,12,1,'#4a2f18');P(6,9,9,1,'#4a2f18')}
  if(kind=='chest'||kind=='open'){P(3,10,18,13,'#8c5a2a');P(3,15,18,2,'#d8a94a');P(3,10,2,13,'#d8a94a');P(19,10,2,13,'#d8a94a');if(kind=='open'){P(3,3,18,6,'#6b4220');P(5,9,14,5,'#1a0f08')}else{P(3,7,18,4,'#a87038');P(4,6,16,2,'#c48a4a');P(10,13,4,6,'#ffe9a0')}}
  if(kind=='fire'){P(5,20,14,3,'#5b3c22');P(8,18,10,3,'#7a5230');P(8,10,8,9,'#ff7a2a');P(10,5,5,12,'#ffb23a');P(11,10,3,7,'#fff0a8');P(7,13,2,4,'#ff5a2a')}
  if(kind=='anvil'){P(4,7,17,5,'#6f7690');P(1,8,5,2,'#6f7690');P(4,7,17,1,'#b4bbd2');P(9,12,7,5,'#4b5068');P(6,17,13,5,'#5b6079')}
  if(kind=='stall'){for(let i=0;i<8;i++)P(i*6,2,6,10,i%2?'#e9dfcf':o.c||'#b8404f');for(let i=0;i<8;i++)P(i*6+1,12,4,2,i%2?'#cfc3b0':this.dk(o.c||'#b8404f',.3));P(2,12,3,27,w);P(43,12,3,27,w);P(0,24,48,6,'#a87848');P(0,24,48,1,'#d0a26a');P(2,30,44,9,'#7a5230');for(let i=0;i<7;i++)P(5+i*6,20,4,4,['#e06a5a','#7fce8a','#f2cf7a','#7ab8ee'][i%4])}
  if(kind=='gate'){P(0,0,24,40,'#1a1230');P(3,4,18,36,o.c||'#7a5ad0');P(6,8,12,32,this.lt(o.c||'#7a5ad0',.35));P(9,14,6,26,'#fff')}
  return kind=='gate'?c:this.line(c)},
 /* people. sheet: 4 frames across (stand, step, step, strike), 3 rows (front, side, back), 28x34 each
    o: {hair,skin,cloth,trim,cape,hat,robe,arm,wp,long} */
 who(o){const key=JSON.stringify(o);if(this.cache[key])return this.cache[key];const FW=28,FH=34,sheet=this.cv(FW*4,FH*3),G=sheet.getContext('2d'),sk=o.skin||'#f0c39c',cl=o.cloth,t=o.trim||'#f2cf7a',hr=o.hair;
  for(let d=0;d<3;d++)for(let f=0;f<4;f++){const c=this.cv(FW,FH),g=c.getContext('2d'),P=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};const bob=f==1||f==2?1:0,y=bob,st=f==1?1:f==2?-1:0,leg=o.robe?this.dk(cl,.25):o.legs||'#3c3350',boot='#4a3020',ar=o.arm||cl;
   if(o.cape&&d!=2){if(d==0)P(6,17+y,16,13-y,this.dk(o.cape,.2));else{P(5-(f==3?2:0),17+y,8,13-y,o.cape);P(5,28,7,2,this.dk(o.cape,.3))}}
   if(o.long&&d!=2){if(d==0)P(6,9+y,16,15,this.dk(hr,.22));else P(5,9+y,8,16,this.dk(hr,.15))}
   /* legs */
   if(d==1){P(11+st*2,26,4,5,this.dk(leg,.15));P(13-st*2,26,4,5,leg);P(11+st*2,31,5,2,this.dk(boot,.2));P(13-st*2,31,5,2,boot)}else{P(9,26-(st>0?1:0),4,5,leg);P(15,26-(st<0?1:0),4,5,leg);P(9,31-(st>0?2:0),4,2,boot);P(15,31-(st<0?2:0),4,2,boot)}
   /* body */
   const bx=d==1?10:8,bw=d==1?9:12;P(bx,17+y,bw,10,cl);P(bx,17+y,2,10,this.lt(cl,.22));P(bx+bw-2,17+y,2,10,this.dk(cl,.25));P(bx,23+y,bw,2,o.belt||'#5b3c22');P(bx+bw/2-1|0,23+y,2,2,t);P(bx,17+y,bw,1,t);
   if(o.robe){P(bx-1,25+y,bw+2,6-y,cl);P(bx-1,25+y,2,6-y,this.lt(cl,.18));P(bx+bw-1,25+y,2,6-y,this.dk(cl,.3));P(bx-1,30,bw+2,1,t)}
   if(o.mail&&d!=2){P(bx+2,18+y,bw-4,4,'#c4cbe0');P(bx+3,18+y,2,2,'#fff')}
   if(o.cape&&d==2){P(6,17+y,16,14-y,o.cape);P(6,17+y,2,14-y,this.lt(o.cape,.2));P(20,17+y,2,14-y,this.dk(o.cape,.25));P(6,29,16,2,t)}
   /* arms and weapon */
   const wp=(x,yy,up)=>{const w=o.wp;if(!w)return;if(w=='sword'){for(let i=0;i<13;i++)up?P(x+i*.35|0,yy-i,2,1,i<3?'#8c6238':'#e8eefc'):P(x+i,yy-(i>>2),1,2,i<2?'#8c6238':'#e8eefc');up?P(x-1,yy-3,5,1,t):P(x+2,yy-3,1,5,t)}if(w=='staff'){up?(P(x,yy-16,2,24,'#8c6238'),P(x-1,yy-19,4,4,o.gem||'#b48aff'),P(x,yy-18,1,1,'#fff')):(P(x-4,yy,16,2,'#8c6238'),P(x+11,yy-1,4,4,o.gem||'#b48aff'))}if(w=='bow'){for(let i=-8;i<=8;i++)P(x+3-(i*i>>4),yy+i,2,1,'#a87848');P(x,yy-8,1,17,'#efe8f7');if(!up)P(x-3,yy,12,1,'#fff')}if(w=='dagger'){up?P(x,yy-5,2,6,'#e8eefc'):P(x,yy,8,2,'#e8eefc');P(x-1,yy,2,2,t)}};
   if(d==1){if(f==3){P(17,18+y,6,3,ar);P(22,18+y,3,3,sk);wp(23,19+y,false)}else{const s=st*2;if(o.wp)wp(17+s,24+y,true);P(13+s,18+y,4,6,this.dk(ar,.12));P(13+s,24+y,4,2,sk)}}
   else{const a=st;P(5,18+y+a,3,6,ar);P(5,24+y+a,3,2,sk);P(20,18+y-a,3,6,this.dk(ar,.15));P(20,24+y-a,3,2,sk);if(o.wp&&d==0&&o.wp!='bow')wp(21,24+y-a,true)}
   if(o.pad){P(d==1?11:5,17+y,d==1?7:5,3,'#c4cbe0');if(d!=1)P(18,17+y,5,3,'#9aa2bd')}
   /* head */
   const hx=d==1?8:7,hw=d==1?13:14;P(hx,6+y,hw,11,d==2?hr:sk);if(d!=2)P(hx+hw-2,8+y,2,8,this.dk(sk,.14));P(hx,4+y,hw,4,hr);P(hx+2,3+y,hw-4,2,this.lt(hr,.2));
   if(d==0){P(hx,6+y,2,8,hr);P(hx+hw-2,6+y,2,8,hr);P(hx+3,8+y,3,1,hr);P(hx+8,8+y,4,1,hr);P(10,11+y,2,3,'#241433');P(16,11+y,2,3,'#241433');P(10,11+y,1,1,'#fff');P(16,11+y,1,1,'#fff');if(o.beard)P(hx+2,14+y,hw-4,4,hr)}
   if(d==1){P(hx,5+y,6,10,hr);P(hx+6,7+y,4,2,hr);P(17,11+y,2,3,'#241433');if(o.ear){P(12,11+y,4,2,sk);P(9,10+y,4,1,sk)}if(o.beard)P(14,14+y,7,4,hr)}
   if(d==2){P(hx,4+y,hw,12,hr);P(hx+2,5+y,4,3,this.lt(hr,.2));if(o.long)P(7,14+y,14,12,hr)}
   if(o.hat=='witch'){P(0,6+y,28,2,this.lt(o.hatc,.1));P(2,5+y,24,1,t);P(7,1+y,14,4,o.hatc);P(10,-2+y,9,4,o.hatc);P(7,4+y,14,1,t);if(d==1)P(5,0+y,5,2,o.hatc)}
   if(o.hat=='hood'){P(hx-1,3+y,hw+2,4,o.hatc);P(hx-1,4+y,3,12,o.hatc);if(d!=1)P(hx+hw-2,4+y,3,12,o.hatc);if(d==2)P(hx-1,3+y,hw+2,14,o.hatc);P(hx+2,2+y,hw-4,2,this.lt(o.hatc,.15))}
   if(o.hat=='band'){P(hx,7+y,hw,2,o.hatc);if(d==1)P(hx-3,8+y,4,2,o.hatc)}
   if(o.hat=='cap'){P(hx-1,3+y,hw+2,4,o.hatc);P(hx+1,1+y,hw-2,3,o.hatc);P(hx-1,6+y,hw+2,1,t)}
   if(o.hat=='helm'){P(hx-1,3+y,hw+2,6,'#aeb6cc');P(hx+1,2+y,hw-3,2,'#e0e6f6');P(hx-1,8+y,hw+2,1,'#6f7690');if(d!=2)P(d==1?16:12,9+y,2,4,'#aeb6cc')}
   this.line(c);G.drawImage(c,d==0?f*FW:f*FW,d*FH)}
  return this.cache[key]=sheet},
 /* small monsters, mirrored down the middle */
 foe(kind,col){const c=this.cv(36,36),g=c.getContext('2d'),M=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(18-x-w,y,w,h);g.fillRect(18+x,y,w,h)},d=this.dk(col,.35),l=this.lt(col,.35),e='#fff7c0';
  if(kind=='wisp'){M(0,8,8,18,col);M(0,4,4,6,col);M(0,0,2,5,l);M(6,12,4,12,d);M(8,8,2,7,col);M(0,26,6,5,d);M(0,31,3,4,d);M(3,15,3,4,'#1a0f24');M(4,16,1,2,e);M(0,22,3,2,'#1a0f24');M(0,8,3,8,l)}
  if(kind=='slime'){M(0,14,12,18,col);M(0,10,8,5,col);M(0,31,14,3,d);M(10,20,4,12,d);M(4,12,4,3,l);M(4,20,3,4,'#1a0f24');M(5,20,1,2,'#fff');M(0,27,4,2,'#1a0f24');M(0,15,2,2,l)}
  if(kind=='bat'){M(0,12,5,12,col);M(2,8,3,5,col);M(5,13,5,6,d);M(9,10,6,7,d);M(14,7,3,12,d);M(6,19,3,3,d);M(12,17,2,4,d);M(1,15,2,3,e);M(0,20,1,3,'#fff');M(0,24,3,4,d)}
  if(kind=='spider'){M(0,14,8,12,col);M(0,10,5,5,l);M(8,12,5,2,d);M(12,8,2,6,d);M(8,17,7,2,d);M(14,17,2,10,d);M(7,22,6,2,d);M(11,23,2,10,d);M(6,25,2,8,d);M(1,12,2,2,e);M(3,16,2,1,e);M(0,19,2,4,'#ff6a6a')}
  if(kind=='golem'){M(0,8,9,18,col);M(0,2,6,8,l);M(9,9,6,8,d);M(11,17,5,12,col);M(2,26,6,9,d);M(1,5,3,2,e);M(0,13,3,5,e);M(6,10,2,14,d);M(0,8,9,1,l)}
  if(kind=='eye'){M(0,6,10,20,col);M(9,10,4,12,d);M(0,9,7,12,'#fff');M(0,11,4,8,'#7a2ad0');M(0,13,2,4,'#0a0618');M(2,26,2,8,d);M(6,24,2,9,d);M(0,27,1,8,col);M(0,6,7,2,l)}
  if(kind=='snake'){const P=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)};P(4,28,26,6,col);P(4,32,26,2,d);P(26,23,6,8,col);P(10,21,20,5,col);P(10,25,16,1,d);P(8,14,6,10,col);P(10,9,6,8,col);P(13,5,8,7,col);P(17,3,11,8,col);P(17,3,11,2,l);P(24,5,2,3,e);P(28,9,4,1,'#ff6a6a');P(31,8,2,1,'#ff6a6a');P(18,9,9,2,d);P(8,14,2,9,l);P(6,28,22,1,l);P(1,30,4,2,col);for(let i=0;i<5;i++)P(8+i*5,30,2,2,d)}
  if(kind=='ink'){M(0,6,7,12,col);M(5,10,5,14,d);M(0,17,11,9,col);M(8,24,5,8,d);M(3,26,3,8,d);M(0,26,2,9,col);M(2,11,3,3,e);M(0,8,2,3,l);M(11,30,3,3,d)}
  return this.line(c)},
 /* a big painted monster turned into pixels */
 async boss(name,h=120){if(this.cache['b'+name])return this.cache['b'+name];const im=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=Art.url(name)}),w=Math.round(h*im.width/im.height),c=this.cv(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';g.filter='contrast(1.2) saturate(1.25) brightness(1.12)';g.drawImage(im,0,0,w,h);g.filter='none';const d=g.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){a[i+3]=a[i+3]>120?255:0;for(let k=0;k<3;k++)a[i+k]=Math.round(a[i+k]/17)*17}g.putImageData(d,0,0);return this.cache['b'+name]=this.line(c)}
};
const LOOK={
 paladin:{hair:'#e8c35a',cloth:'#4668b8',cape:'#2f3f96',trim:'#f2cf7a',mail:1,pad:1,arm:'#aeb6cc',wp:'sword'},
 wizard:{hair:'#cfd3ea',cloth:'#5a3a9a',robe:1,hat:'witch',hatc:'#43287e',trim:'#f2cf7a',wp:'staff',gem:'#6fd8ee'},
 rogue:{hair:'#3b2c3f',cloth:'#4a3444',cape:'#7a2438',hat:'hood',hatc:'#6a2034',trim:'#d8a0a8',wp:'dagger'},
 ranger:{hair:'#a4562a',cloth:'#3f7a4a',cape:'#2c5a3a',hat:'band',hatc:'#c89a4a',trim:'#d8c07a',wp:'bow'},
 rosalind:{hair:'#a86ae0',cloth:'#2a2238',robe:1,long:1,hat:'witch',hatc:'#2a2238',trim:'#f2cf7a',wp:'staff',gem:'#ff5a9a',skin:'#f6d2b8'},
 merchant:{hair:'#8a4a2a',cloth:'#b8603a',trim:'#f0d8a0',hat:'cap',hatc:'#7a3a4a'},smith:{hair:'#5a4a44',cloth:'#7a4a30',arm:'#d9a47a',beard:1,trim:'#c8b08a',skin:'#dba57c'},
 scholar:{hair:'#d8d8e2',cloth:'#3a5a8a',robe:1,beard:1,trim:'#d8e0f0'},guard:{hair:'#5a3a2a',cloth:'#6a7290',mail:1,pad:1,hat:'helm',arm:'#aeb6cc',trim:'#c8a85a'},
 healer:{hair:'#e8d0a0',cloth:'#e6e0f0',robe:1,long:1,trim:'#7ac8a8'},captain:{hair:'#2a2a38',cloth:'#6a2a3a',cape:'#3a1a2a',beard:1,trim:'#f2cf7a'},
 inn:{hair:'#c87a4a',cloth:'#5a7a5a',trim:'#f0e8d0',long:1},folk1:{hair:'#6a4a3a',cloth:'#7a6a9a'},folk2:{hair:'#b08a4a',cloth:'#5a7a8a',long:1}};
