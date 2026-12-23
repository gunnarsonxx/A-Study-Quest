// Tiny painter's toolkit on canvas 2D. Every form is a smooth silhouette lit from one direction.
let C; // current ctx
const setC=c=>C=c;let LW=.62,BL=1;const setBL=v=>BL=v;
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}; const rr=(a,b)=>a+(b-a)*rnd();
const reseed=s=>seed=s;
const lerp=(a,b,t)=>a+(b-a)*t;
// spline through points. A point [x,y,1] is a sharp corner.
let WARP=null;const setWarp=f=>WARP=f;const wp=p=>WARP?WARP(p):p;
function spline(pts,closed=true,k=.5){
  pts=pts.map(wp);
  const p=new Path2D(),n=pts.length;p.moveTo(pts[0][0],pts[0][1]);
  const g=i=>closed?pts[(i+n)%n]:pts[Math.max(0,Math.min(n-1,i))];
  const m=closed?n:n-1;
  for(let i=0;i<m;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
    const t1=b[2]?[0,0]:[(c[0]-a[0])*k/5.4,(c[1]-a[1])*k/5.4], t2=c[2]?[0,0]:[(d[0]-b[0])*k/5.4,(d[1]-b[1])*k/5.4];
    p.bezierCurveTo(b[0]+t1[0],b[1]+t1[1],c[0]-t2[0],c[1]-t2[1],c[0],c[1]);}
  if(closed)p.closePath();return p}
const S=(pts,k=1)=>spline(pts,true,k), O=(pts,k=1)=>spline(pts,false,k);
const mir=(pts,cx)=>pts.map(p=>[2*cx-p[0],p[1],p[2]]);
const sym=(half,cx)=>half.concat(mir(half,cx).reverse()); // half listed top->bottom on one side
const lin=(x0,y0,x1,y1,...st)=>{const g=C.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(st.length-1),s));return g};
const rad=(x,y,r,...st)=>{const g=C.createRadialGradient(x,y,0,x,y,r);st.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(st.length-1),s));return g};
function inner(path,dx,dy,blur,color,a=1){ // light or shadow creeping in from an edge
  const M=C.getTransform(),sc=Math.hypot(M.a,M.b); C.save();C.clip(path);C.globalAlpha*=a;C.shadowColor=color;C.shadowBlur=blur*sc*BL;
  // shadow offsets ignore the transform, so push the caster away in device space
  const off=9000;C.shadowOffsetX=off+dx*sc;C.shadowOffsetY=dy*sc;const I=new DOMMatrix([M.a,M.b,M.c,M.d,0,0]).inverse(),v=[-off*I.a,-off*I.b];
  const o=new Path2D();o.rect(-3000+v[0],-3000+v[1],8000,8000);const q=new Path2D();q.addPath(path,new DOMMatrix([1,0,0,1,v[0],v[1]]));o.addPath(q);
  C.fillStyle='#000';C.fill(o,'evenodd');C.restore()}
// base fill, soft shade, hard cel shade, rim light, ink line
function form(path,base,o={}){
  C.save();C.fillStyle=base;C.fill(path);
  if(o.in){C.save();C.clip(path);o.in();C.restore()}
  if(o.sh)for(const s of [].concat(o.sh[0].length?o.sh:[o.sh]))inner(path,...s);
  if(o.rim)for(const s of [].concat(o.rim[0].length?o.rim:[o.rim]))inner(path,...s);
  if(o.line!==0){C.strokeStyle=o.line||'rgba(6,3,12,.85)';C.lineWidth=(o.w||2)*LW;C.lineJoin='round';C.stroke(path)}
  C.restore()}
const soft=(blur,f)=>{C.save();C.filter=`blur(${blur*Math.hypot(C.getTransform().a,C.getTransform().b)}px)`;f();C.restore()};
// sample a guide polyline smoothly
function samp(g,t){const n=g.length-1,x=Math.min(t,.9999)*n,i=Math.floor(x),f=x-i,a=g[Math.max(0,i-1)],b=g[i],c=g[i+1],d=g[Math.min(n,i+2)];
  const h=k=>.5*((2*b[k])+(-a[k]+c[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(-a[k]+3*b[k]-3*c[k]+d[k])*f*f*f);return[h(0),h(1)]}
function taper(g,w,color,o={}){g=g.map(wp); // stroke that swells and thins
  const N=o.n||26,L=[],R=[];const prof=o.prof||(t=>Math.sin(Math.PI*Math.min(1,t*.96+.03)));
  for(let i=0;i<=N;i++){const t=i/N,p=samp(g,t),q=samp(g,Math.min(1,t+.01)),r=samp(g,Math.max(0,t-.01));let dx=q[0]-r[0],dy=q[1]-r[1],l=Math.hypot(dx,dy)||1;const h=w*prof(t)/2;L.push([p[0]-dy/l*h,p[1]+dx/l*h]);R.push([p[0]+dy/l*h,p[1]-dx/l*h])}
  C.fillStyle=color;C.beginPath();L.concat(R.reverse()).forEach((p,i)=>i?C.lineTo(...p):C.moveTo(...p));C.closePath();C.fill()}
// a lock of hair between two edge guides that share root and tip areas
function lock(a,b,pal,o={}){
  const pts=[];for(let i=0;i<=18;i++)pts.push(samp(a,i/18));const back=[];for(let i=0;i<=18;i++)back.push(samp(b,i/18));
  const path=spline(pts.concat(back.reverse()),true,.9);
  const y0=Math.min(a[0][1],b[0][1]),y1=Math.max(a.at(-1)[1],b.at(-1)[1]),x0=a[0][0],x1=a.at(-1)[0];
  form(path,lin(x0,y0,x1,y1,...(pal.base)),{line:pal.line,w:o.w||1.6,sh:o.sh,rim:o.rim});
  C.save();C.clip(path);const n=o.n||24;
  for(let i=0;i<n;i++){const t=rnd(),j=rr(-.06,.06);const g=[];for(let k=0;k<=8;k++){const u=k/8,p=samp(a,u),q=samp(b,u),m=Math.max(0,Math.min(1,t+j*u));g.push([lerp(p[0],q[0],m),lerp(p[1],q[1],m)])}
    const d=rnd();C.globalAlpha=rr(.15,.6);taper(g,rr(1,o.sw||4),d<.5?pal.dark:d<.86?pal.mid:pal.light,{n:16})}
  // sheen band
  for(const s of (o.sheen||[])){for(let i=0;i<n*.8;i++){const t=rnd();const g=[];const u0=s[0]+rr(-.03,.03),u1=s[0]+s[1]*rr(.5,1.1);for(let k=0;k<=5;k++){const u=lerp(u0,u1,k/5),p=samp(a,u),q=samp(b,u);g.push([lerp(p[0],q[0],t),lerp(p[1],q[1],t)])}C.globalAlpha=rr(.25,.8)*(s[2]||1);taper(g,rr(1,4),pal.light,{n:12})}}
  C.restore();return path}
const glow=(x,y,r,c,a=1)=>{C.save();C.globalCompositeOperation='lighter';C.globalAlpha=a;const g=C.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(.35,c.replace(/[\d.]+\)$/,'.35)'));g.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));C.fillStyle=g;C.fillRect(x-r,y-r,2*r,2*r);C.restore()};
const line=(pts,w,c,o)=>taper(pts,w,c,o);

/* ---------- face kit: anime, mature proportions. origin = centre between the eyes, unit s=1 => face 160 wide ---------- */
function face(o){ // o:{x,y,s,skin:{base,sh,deep,hi,line},eye,glow,closed,masc,mouth,brow,lip,turn,age}
  C.save();C.translate(o.x,o.y);C.scale(o.s||1,o.s||1);C.rotate(o.tilt||0);
  const k=o.skin,m=o.masc?1:0,tx=(o.turn??4);
  const jaw=m?[[-80,-70],[-82,-10],[-76,42],[-56,82],[-22,108],[0,111]]:[[-78,-70],[-80,-10],[-71,38],[-46,76],[-14,106],[0,110]];
  const head=S(jaw.concat(mir(jaw.slice(0,-1),0).reverse(),[[60,-118],[0,-138],[-60,-118]]),1);
  form(head,lin(-60,-90,60,100,k.hi,k.base,k.base,k.sh),{w:2,line:k.line,sh:[[-14,-10,18,k.deep,.75]],rim:o.rim?[o.rim]:undefined,in(){
    soft(9,()=>{C.fillStyle=k.deep;C.globalAlpha=.75;C.fill(S([[-90,-150],[90,-150],[84,-52],[30,-60],[0,-50],[-30,-62],[-84,-46]])); // hair shadow
      C.globalAlpha=.55;C.fill(S([[80,-20],[44,30],[40,62],[12,112],[70,110],[95,40]]));});
    soft(6,()=>{C.fillStyle=o.blush||'rgba(170,70,120,.35)';C.beginPath();C.ellipse(-46+tx,34,20,9,-.15,0,7);C.ellipse(44+tx,34,17,9,.15,0,7);C.fill()});
    soft(5,()=>{C.fillStyle=k.hi;C.globalAlpha=.8;C.beginPath();C.ellipse(-44+tx,22,16,6,-.3,0,7);C.fill();C.beginPath();C.ellipse(tx-2,20,4,18,0,0,7);C.fill();C.beginPath();C.ellipse(tx-3,86,10,6,0,0,7);C.fill()});
    // eye sockets
    soft(6,()=>{C.fillStyle=k.deep;C.globalAlpha=.6;C.beginPath();C.ellipse(-36+tx,-10,30,13,0,0,7);C.ellipse(38+tx,-10,28,13,0,0,7);C.fill()});
  }});
  // nose
  soft(2.2,()=>{C.globalAlpha=.6;C.fillStyle=k.deep;C.fill(S([[tx+2,14],[tx+9,38],[tx+4,46],[tx-3,45,1],[tx+3,38]],.8))});
  taper([[tx-7,45],[tx-1,48],[tx+6,45]],2.4,k.line);
  if(m)taper([[tx+3,-6],[tx+6,14],[tx+9,34]],2,k.deep);
  C.fillStyle='rgba(255,255,255,.55)';C.beginPath();C.ellipse(tx-2,37,2.4,3.4,0,0,7);C.fill();
  // mouth
  const my=72,mw=m?20:17,sm=o.mouth??3;
  if(!m){C.fillStyle=o.lip||k.lip;C.globalAlpha=.95;
    C.fill(S([[tx-mw,my-sm*.6,1],[tx-6,my-6],[tx,my-4],[tx+6,my-6],[tx+mw,my-sm,1],[tx+7,my+8],[tx,my+9.5],[tx-7,my+8]],1));C.globalAlpha=1;
    C.fillStyle='rgba(255,235,255,.55)';C.beginPath();C.ellipse(tx-3,my+4.5,5,1.7,0,0,7);C.fill()}
  taper([[tx-mw-2,my-sm*.8],[tx-7,my+.6],[tx,my-.4],[tx+7,my+.6],[tx+mw+2,my-sm*1.3]],m?3.4:3,k.line);
  soft(2,()=>{C.fillStyle=k.deep;C.globalAlpha=.7;C.beginPath();C.ellipse(tx,my+(m?12:14),8,2.4,0,0,7);C.fill()});
  // eyes
  for(const d of [-1,1]){C.save();C.translate(d*37+tx+(d<0?0:-1),-2);C.scale(d*(d>0?.95:1),1);
    const h=(o.lid??(m?.7:.86)); // local: inner corner at -x... outer +x
    if(o.closed){taper([[-21,6],[-8,13],[8,13],[25,1]],7,k.ink||'#08040f',{prof:t=>.35+.65*Math.sin(Math.PI*Math.min(1,t*.8+.15))});
      if(!m){taper([[20,4],[27,2],[33,-6]],4,k.ink||'#08040f',{prof:t=>1-t})}}
    else{
    const eye=S([[-25,9,1],[-15,-5*h],[1,-12*h],[16,-12*h],[28,-5,1],[21,7*h],[5,13*h],[-12,13*h]],1);
    C.save();C.fillStyle=o.white||'#e9e2f4';C.fill(eye);C.clip(eye);
    const ix=1-(o.look||0)*d,iy=-1,R=14.5*(m?.86:1);
    C.fillStyle=rad(ix,iy+5,R*1.15,o.eye[2],o.eye[1],o.eye[0]);C.beginPath();C.ellipse(ix,iy,R*.9,R*1.06,0,0,7);C.fill();
    C.strokeStyle='#0a0414';C.lineWidth=2.4;C.stroke();
    C.strokeStyle=o.eye[2];C.globalAlpha=.55;C.lineWidth=1;for(let i=0;i<16;i++){const a=i/16*6.283;C.beginPath();C.moveTo(ix+Math.cos(a)*5,iy+Math.sin(a)*6);C.lineTo(ix+Math.cos(a)*R*.75,iy+Math.sin(a)*R*.9);C.stroke()}C.globalAlpha=1;
    C.fillStyle='#07020f';C.beginPath();C.ellipse(ix,iy,4.2,o.slit?7.5:5.6,0,0,7);C.fill();
    C.fillStyle='rgba(10,2,24,.6)';C.fillRect(-30,-22,64,16);// lid shadow
    C.fillStyle='#fff';C.beginPath();C.ellipse(ix-d*5,iy-5,3.6,4.4,0,0,7);C.fill();C.globalAlpha=.8;C.beginPath();C.ellipse(ix+d*5,iy+6,1.8,2.2,0,0,7);C.fill();C.restore();
    // lashes
    taper([[-27,11],[-16,-6*h],[1,-13.5*h],[17,-13.5*h],[31,-6]],m?5.5:9.5,k.ink||'#08040f',{prof:t=>.25+.75*Math.sin(Math.PI*Math.min(1,.12+t*.62))});
    if(!m){taper([[16,-12],[29,-11],[42,-20]],7,k.ink||'#08040f',{prof:t=>1-t});taper([[22,-6],[33,-6],[41,-11]],5,k.ink||'#08040f',{prof:t=>1-t});taper([[-4,13],[9,13],[27,-2]],2.4,k.ink||'#08040f')}
    else taper([[-8,10],[6,11],[21,4]],2,k.ink||'#08040f');
    C.globalAlpha=.7;taper([[-16,-12*h],[2,-20*h],[24,-13*h]],2.2,k.line);C.globalAlpha=1}
    // brow
    const b=o.brow??0;
    taper([[-24,-17*(m?.85:1)+b],[-4,-26*(m?.8:1)+b*.3],[17,-33*(m?.78:1)],[41,-29*(m?.8:1)]],m?9:6,o.browc||'#1a1322',{prof:t=>.35+.65*Math.sin(Math.PI*Math.min(1,.2+t*.75))});
    C.restore();
    if(o.glow&&!o.closed)glow(d*37+tx,-3,o.glowr||46,o.glow,o.glowa||.5)}
  C.restore();return head}

/* ---------- three-quarter anime face, looking toward viewer's left (scale x by -1 for right). origin between brows & nose; ~150 wide ---------- */
function face34(o){const k=o.skin,m=o.masc?1:0;C.save();C.translate(o.x,o.y);C.scale((o.flip?-1:1)*(o.s||1),o.s||1);C.rotate(o.tilt||0);
  const out=m?[[-52,-104],[-66,-62],[-67,-26],[-61,-8],[-64,14],[-59,44],[-49,76],[-36,103],[-20,113],[-2,110],[30,90],[58,54],[70,10],[76,-50],[60,-112],[4,-134]]
             :[[-50,-104],[-64,-62],[-65,-26],[-58,-8],[-62,13],[-57,40],[-45,70],[-31,97],[-20,106],[-9,103],[22,80],[52,44],[67,6],[74,-50],[58,-112],[4,-134]];
  const P=S(out,1);
  form(P,lin(-70,-60,70,80,k.hi,k.base,k.base),{line:k.line,w:2.4,in(){
    // cel shadow: side plane, under fringe, under cheekbone
    C.fillStyle=k.sh;C.globalAlpha=.92;if(o.calm)C.fill(S([[58,-140],[58,-30],[62,10],[46,44],[24,72],[2,92],[-24,104],[-8,120],[60,120],[110,0],[90,-140]],1));else C.fill(S([[30,-140],[44,-40],[54,-8],[44,20],[26,46],[8,76],[-8,120],[60,120],[110,0],[90,-140]],1));
    C.globalAlpha=1;C.fill(S([[-90,-140],[90,-140],[90,-52],[54,-46],[30,-58],[2,-48],[-24,-62],[-46,-52],[-90,-58]],1));
    soft(7,()=>{C.fillStyle=k.deep;C.globalAlpha=o.calm?.3:.75;C.fill(S([[44,-140],[58,-30],[60,20],[30,66],[6,100],[20,120],[110,60],[100,-140]],1));C.fillStyle=k.hi;C.globalAlpha=.5;C.beginPath();C.ellipse(-46,22,13,8,.5,0,7);C.fill();C.beginPath();C.ellipse(6,24,22,9,-.3,0,7);C.fill();C.beginPath();C.ellipse(-20,-34,24,9,0,0,7);C.fill();C.beginPath();C.ellipse(-24,95,8,5,0,0,7);C.fill();
      C.fillStyle=o.blush||'rgba(200,80,110,.22)';C.globalAlpha=1;C.beginPath();C.ellipse(14,30,20,8,-.25,0,7);C.fill();C.beginPath();C.ellipse(-50,28,9,7,.2,0,7);C.fill()});
  },rim:o.rim});
  // nose: only a tip shadow and one fine line, the way anime does it
  C.fillStyle=k.sh;C.fill(S([[-37,34,1],[-27,38],[-22,43],[-31,46,1]],.8));taper([[-39,33],[-37,39],[-31,43]],2.2,k.line);
  soft(1.2,()=>{C.fillStyle=k.hi;C.beginPath();C.ellipse(-37,29,2.4,4.6,.15,0,7);C.fill()});
  if(m)taper([[-34,-14],[-36,6],[-39,28]],1.6,k.sh);
  // mouth: small, closed, one corner lifted
  const sm=o.smirk??1;soft(1.6,()=>{C.fillStyle=o.lip||k.lip;C.globalAlpha=m?.18:.6;C.fill(S([[-44,66,1],[-35,62],[-29,64],[-22,61],[-8,62-sm*4,1],[-19,71],[-29,74],[-38,71]],1))});
  taper([[-46,65],[-37,67.5],[-28,66.5],[-17,66-sm],[-5,61-sm*5]],2.7,k.line,{prof:t=>.4+.6*Math.sin(Math.PI*Math.min(1,t*.8+.2))});
  if(!m){C.globalAlpha=.75;C.fillStyle='#f3d6f6';C.beginPath();C.ellipse(-31,70.4,4.4,1.1,.05,0,7);C.fill();C.globalAlpha=1}
  taper([[-35,78],[-28,79.5],[-20,77.5]],1.8,k.deep);
  // eyes. local frame: inner corner left, outer right; far eye is mirrored and foreshortened
  const eye=(x,y,sx,sy,far)=>{C.save();C.translate(x,y);C.scale(sx,sy);
    const lid=o.lid??(m?.1:.0); // 0 half-lidded, 1 wide
    const top=[[-23,9],[-15,-.5-6*lid],[-2,-6-7*lid],[12,-7-6*lid],[28,-4-2*lid]];
    if(o.closed){taper([[-23,5],[-10,12],[8,12],[27,2]],6,k.ink,{prof:t=>.3+.7*Math.sin(Math.PI*Math.min(1,t*.75+.2))});if(!m)taper([[21,5],[31,2],[37,-5]],4,k.ink,{prof:t=>1-t});C.restore();return}
    // smoky lid
    if(!m)soft(3,()=>{C.fillStyle=o.shadow||'rgba(120,40,170,.55)';C.fill(S([[-22,4],[-4,-18],[16,-20],[36,-14],[28,-2],[4,-8]],1))});
    const E=S([...top.map((p,i)=>i==0||i==4?[...p,1]:p),[18,8],[4,13],[-12,12.5]],1);
    C.save();C.fillStyle=o.white||'#eee6f6';C.fill(E);C.clip(E);
    const ix=(far?-1:1)*0+1+(o.look||0)*(far?-1:1),iy=.5;
    C.fillStyle=lin(0,iy-15,0,iy+14,o.eye[0],o.eye[0],o.eye[1],o.eye[2]);C.beginPath();C.ellipse(ix,iy,11.6,14.6,0,0,7);C.fill();C.strokeStyle=k.ink;C.lineWidth=1.8;C.stroke();
    C.fillStyle=k.ink;C.beginPath();C.ellipse(ix,iy-1.5,3.6,6.6,0,0,7);C.fill();
    C.globalCompositeOperation='lighter';C.fillStyle=o.eye[1];C.globalAlpha=.7;C.beginPath();C.ellipse(ix,iy+8,7,4,0,0,7);C.fill();C.globalCompositeOperation='source-over';C.globalAlpha=1;
    C.fillStyle='rgba(12,4,28,.5)';C.fill(S([[-30,8],[-14,3-7*lid],[0,-3-7*lid],[14,-3.5-6*lid],[32,2],[32,-30],[-30,-30]],1));
    C.fillStyle='#fff';const f=far?1:-1;C.beginPath();C.ellipse(ix+f*-4.2*(o.flip?-1:1)*(far?1:1)*(far?-1:1),iy-3.4,2.7,3.4,.2,0,7);C.fill();C.globalAlpha=.75;C.beginPath();C.ellipse(ix+3.4,iy+7,1.4,1.8,0,0,7);C.fill();C.restore();
    taper(top,m?5:7.4,k.ink,{prof:t=>.22+.78*Math.sin(Math.PI*Math.min(1,.1+t*.66))});
    if(!m){taper([[17,-8],[30,-6.5],[42,-15]],6,k.ink,{prof:t=>1-t});taper([[22,-3],[33,-3],[41,-7]],3.6,k.ink,{prof:t=>1-t});taper([[2,13.6],[14,11],[27,-1]],2,k.ink);taper([[17,9],[21,13],[25,14]],1.6,k.ink,{prof:t=>1-t})}else taper([[0,13],[12,11],[24,0]],1.5,k.ink);
    C.globalAlpha=.8;taper([[-15,-10-6*lid],[0,-15.5-7*lid],[20,-14-6*lid]],1.5,k.line);C.globalAlpha=1;C.restore()};
  C.save();C.beginPath();C.rect(-66,-60,200,200);C.clip();C.save();C.translate(-49,-1);C.scale(-1,1);C.rotate(-.03);C.translate(0,0);eye(0,0,.62,m?.86:1,true);C.restore();C.restore();
  C.save();C.rotate(-.05);eye(8,0,m?.98:1.06,m?.88:1.04,false);C.restore();
  // brows: fine, the near one cocked
  const bc=o.browc||k.ink,bw=m?5.6:3.4,r=o.raise??3;
  taper([[-29,-21],[-42,-29],[-55,-30],[-63,-25]],bw,bc,{prof:t=>1-t*.75});
  taper([[-13,-20],[4,-30-r*.5],[24,-35-r],[45,-28-r]],bw*1.1,bc,{prof:t=>1-t*.75});
  if(o.glow&&!o.closed){glow(-47,2,26,o.glow,.3);glow(8,2,34,o.glow,.32)}
  if(o.marks){C.globalAlpha=.9;filigree([[18,22],[14,34],[3,47]],o.marks,2);filigree([[27,20],[24,29],[17,38]],o.marks,1.6);filigree([[-55,22],[-54,32],[-49,42]],o.marks,1.6);C.globalAlpha=1}
  C.restore();return P}
// cel-shaded lock: clean shape, one shadow plane, a few deliberate strands
function cel(a,b,pal,o={}){const pts=[],back=[];for(let i=0;i<=16;i++){pts.push(samp(a,i/16));back.push(samp(b,i/16))}
  const path=spline(pts.concat(back.reverse()),true,.9),y0=Math.min(a[0][1],b[0][1]),y1=Math.max(a.at(-1)[1],b.at(-1)[1]);
  const mix=(u,t)=>{const p=samp(a,u),q=samp(b,u);return[lerp(p[0],q[0],t),lerp(p[1],q[1],t)]};
  form(path,lin(0,y0,0,y1,...(o.base||pal.base)),{line:pal.line,w:o.w||1.7,in(){
    const s0=o.shade??.62;const sh=[];for(let i=0;i<=8;i++)sh.push(mix(i/8,s0+Math.sin(i*1.7+a[0][0])*.09));for(let i=8;i>=0;i--)sh.push(mix(i/8,1.15));C.globalAlpha=.75;C.fillStyle=pal.dark;C.fill(spline(sh,true,.9));
    const n=o.n??5;for(let i=0;i<n;i++){const t=(i+.7)/(n+.4)+rr(-.05,.05);C.globalAlpha=rr(.35,.7);taper([0,.25,.5,.75,1].map(u=>mix(u,t+(u*.08*(i%2?1:-1)))),rr(1.6,o.sw||4),i%3?pal.dark:pal.light,{n:18})}
    // angel-ring highlight, broken into darts
    for(const s of o.sheen||[]){for(let i=0;i<(o.darts||7);i++){const t=(i+.5)/(o.darts||7),h=s[1]*(.6+.5*Math.sin(i*2.3+1));C.globalAlpha=(s[2]||.9)*.62*(i%3==1?.45:1);taper([s[0]-h*.7,s[0],s[0]+h*.7].map(u=>mix(Math.max(0,u),t+rr(-.03,.03))),(o.dw||4.2)*rr(.5,1.3),pal.light,{n:12})}}C.globalAlpha=1},
    rim:o.rim??[-2.5,0,2.5,'rgba(205,170,255,.9)',.8]});return path}
const grade=(x0,y0,x1,y1,...c)=>{C.save();C.globalCompositeOperation='source-atop';C.fillStyle=lin(x0,y0,x1,y1,...c);C.fillRect(-500,-500,2200,3200);C.restore()};
