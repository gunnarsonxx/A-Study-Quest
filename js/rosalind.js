/* Brings Rosalind's picture to life in one shader: breath, hair, skirt, charms, staff light, blinking.
   One canvas is made once and moved between scenes. Without WebGL, or with movement off, the still picture shows. */
const Ros={c:null,state:0,t:0,
 vs:'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}',
 fs:`precision highp float;varying vec2 v;uniform sampler2D a,s,m;uniform float t,b;const vec2 Z=vec2(1010.,1935.);const vec2 G=vec2(833.,525.);
 uniform vec4 L,K,D;uniform vec3 X;
 /* sideways offset at height y along a chain of four springs */
 float ch(vec4 n,float y,float a,float b){float k=clamp((y-a)/(b-a),0.,1.)*4.;return k<1.?n.x*k:k<2.?mix(n.x,n.y,k-1.):k<3.?mix(n.y,n.z,k-2.):mix(n.z,n.w,k-3.);}
 float up(float y){return 1.-smoothstep(560.,1130.,y);}
 void main(){vec2 p=v*Z;float br=sin(t*1.45);
  vec2 q=p;q.y+=br*3.2*up(p.y);
  float hd=1.-smoothstep(330.,620.,p.y);float an=sin(t*.62)*.0085*hd;vec2 o=vec2(560.,520.),r=q-o;q=o+vec2(r.x+an*r.y,r.y-an*r.x);
  vec3 w=texture2D(m,q/Z).rgb;
  float rs=smoothstep(500.,760.,p.x),hx=mix(ch(L,p.y,460.,1230.),ch(K,p.y,460.,1230.),rs);
  q.x-=w.r*(hx+sin(t*1.9-p.y*.009+p.x*.006)*3.);q.y+=w.r*hx*hx*.006;
  float sx=ch(D,p.y,1070.,1680.);q.x-=w.g*(sx+sin(t*1.7-p.x*.012)*2.);q.y+=w.g*sx*sx*.006;
  q.x-=w.b*X.x;
  vec2 u=(p-vec2(400.,105.))/vec2(85.,80.);float wh=exp(-dot(u,u)*dot(u,u));q-=wh*vec2(X.y,X.y*.45);
  u=(p-vec2(292.,1165.))/vec2(105.,135.);q.x-=exp(-dot(u,u)*dot(u,u))*X.z*smoothstep(960.,1240.,p.y);
  vec4 c=texture2D(a,q/Z);vec4 e=texture2D(s,q/Z);c.rgb=mix(c.rgb,e.rgb,b*e.a);
  c.rgb*=c.a;vec2 g=q-G;float d=length(g),pu=.55+.45*sin(t*2.1);
  c.rgb+=vec3(1.,.42,.72)*c.a*exp(-d*d/5200.)*.42*pu;
  float h=exp(-d*d/9000.)*.34*pu*(1.-c.a);
  for(int i=0;i<7;i++){float f=float(i),k=fract(t*.13+f*.143);vec2 z=G+vec2(sin(f*2.4+t*.7)*(26.+k*60.),30.-k*230.);float l=length(p-z);h+=(exp(-l*l/14.)+.35*exp(-l*l/120.))*sin(k*3.1416)*.9;}
  gl_FragColor=min(c+vec4(vec3(1.,.5,.78)*h,h*.75),1.);}`,
 load(u){return new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=u})},
 async init(){if(this.state)return;this.state=1;try{const c=this.c=document.createElement('canvas');c.className='ros';c.width=1010;c.height=1935;c.setAttribute('aria-hidden','true');
  const g=this.g=c.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});if(!g)throw 0;
  c.addEventListener('webglcontextlost',()=>{this.state=-1;c.parentNode?.classList.remove('live');c.remove()});
  const im=await Promise.all(['rosalind.webp','rosalind_shut.webp','rosalind_map.png'].map(n=>this.load('art/'+n)));
  const P=g.createProgram();[[g.VERTEX_SHADER,this.vs],[g.FRAGMENT_SHADER,this.fs]].forEach(([k,s])=>{const h=g.createShader(k);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(P,h)});g.linkProgram(P);g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(P,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
  im.forEach((x,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,x);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);g.uniform1i(g.getUniformLocation(P,'asm'[i]),i)});
  this.un={};for(const n of'LKDX')this.un[n]=g.getUniformLocation(P,n);this.ut=g.getUniformLocation(P,'t');this.ub=g.getUniformLocation(P,'b');this.state=2;this.next=2;this.attach()}catch(e){this.state=-1;console.warn('Rosalind stays still:',e?.message||e)}},
 /* called whenever she steps on stage */
 attach(){const b=document.querySelector('.rosbody');if(!b||!Store.pref.motion)return;if(!this.state)return this.init();if(this.state!=2)return;const h=Math.min(1935,Math.max(600,Math.round(b.offsetHeight*Math.min(2,devicePixelRatio||1))));this.c.height=h;this.c.width=Math.round(h*1010/1935);this.kick(260);this.draw(this.t);b.append(this.c);b.classList.add('live');if(!this.run){this.run=1;this.last=0;requestAnimationFrame(x=>this.loop(x))}},
 loop(x){if(!this.c.isConnected||!Store.pref.motion||this.state!=2){this.run=0;this.c.parentNode?.classList.remove('live');this.c.remove();return}requestAnimationFrame(y=>this.loop(y));if(document.hidden||x-this.last<30)return;const dt=Math.min(100,this.last?x-this.last:33)/1000;this.t+=dt;this.step(dt);this.last=x;this.draw(this.t)},
 /* Springs. L and K are the left and right hair, D the skirt: each a chain of four weights hanging from the one above.
    X holds three loose pieces: staff charms, hat tip, satchel. at = where each weight is, for touch. */
 sim:{L:{x:[0,0,0,0],v:[0,0,0,0],k:46,d:4.6,w:1,max:52,at:[[330,650],[230,840],[150,1040],[130,1180]]},K:{x:[0,0,0,0],v:[0,0,0,0],k:52,d:4.8,w:.8,max:33,at:[[790,740],[850,900],[900,1080],[880,1200]]},
  D:{x:[0,0,0,0],v:[0,0,0,0],k:70,d:6,w:.45,max:34,at:[[400,1200],[330,1350],[260,1500],[230,1640]]},X:{x:[0,0,0],v:[0,0,0],k:[95,120,80],d:[1.7,5,3.4],w:[1.6,.7,.9],lims:[16,9,14],at:[[775,790],[400,105],[292,1190]]}},
 wind(t){return Math.sin(t*.55)*26+Math.sin(t*1.31+1.3)*20+Math.pow(Math.max(0,Math.sin(t*.23+.8)),6)*70},
 step(dt){const n=Math.max(1,Math.round(dt*120)),h=dt/n,S=this.sim;for(let s=0;s<n;s++){const t=this.t+s*h;for(const c of[S.L,S.K,S.D])for(let i=0;i<4;i++){const rest=i?c.x[i-1]*1.12:0;c.v[i]+=((rest-c.x[i])*c.k*(1.5-i*.12)-c.v[i]*c.d+this.wind(t-i*.22)*c.w*(.5+i*.22))*h;c.x[i]+=c.v[i]*h}
   for(let i=0;i<3;i++){S.X.v[i]+=(-S.X.x[i]*S.X.k[i]-S.X.v[i]*S.X.d[i]+this.wind(t-i*.3)*S.X.w[i])*h;S.X.x[i]+=S.X.v[i]*h}}},
 /* shove everything at once: a gust, or stopping after she steps into place */
 kick(f){const S=this.sim;for(const c of[S.L,S.K,S.D])c.v=c.v.map((v,i)=>v+f*c.w*(.25+i*.12));S.X.v=S.X.v.map((v,i)=>v+f*[.5,.25,.35][i])},
 /* a finger or cursor passing over her drags what it crosses */
 touch(e){if(this.state!=2||!this.c?.isConnected)return;const r=this.c.getBoundingClientRect(),z=1010/r.width,x=(e.clientX-r.left)*z,y=(e.clientY-r.top)*z,o=this.pt,now=e.timeStamp;this.pt={x,y,now};let f;
  if(e.type=='pointerdown'){f=0}else{if(!o||now-o.now>120)return;f=Math.max(-160,Math.min(160,x-o.x))*9}
  const S=this.sim;for(const c of[S.L,S.K,S.D,S.X])c.at.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-y),g=Math.exp(-d*d/32000);if(g<.02)return;const q=e.type=='pointerdown'?(p[0]>x?1:-1)*190:f,m=c==S.X?.45:1;c.v[i]=Math.max(-900,Math.min(900,c.v[i]+q*g*m))})},
 blink(t){if(t>this.next+.26)this.next=t+(Math.random()<.18?.12:2.4+Math.random()*3.4);const k=t-this.next;return k<0?0:k<.07?k/.07:k<.15?1:Math.max(0,1-(k-.15)/.11)},
 draw(t,b){const g=this.g;g.viewport(0,0,this.c.width,this.c.height);g.uniform1f(this.ut,t);const S=this.sim,lim=(v,m)=>m*Math.tanh(v/m);for(const n of'LKD')g.uniform4fv(this.un[n],S[n].x.map(v=>lim(v,S[n].max)));g.uniform3f(this.un.X,...S.X.x.map((v,i)=>lim(v,S.X.lims[i])));g.uniform1f(this.ub,b??this.blink(t));g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3)}};
for(const n of['pointermove','pointerdown'])addEventListener(n,e=>Ros.touch(e),{passive:true});
