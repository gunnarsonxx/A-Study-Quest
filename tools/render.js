// node render.js scene[:out] ...  -> renders window.SCENES[scene] (parallel pages)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const names=process.argv.slice(2);const out=process.env.OUT||path.join(__dirname,'../art');fs.mkdirSync(out,{recursive:true});
const files=['paint.js','figures.js','rosalind.js','monsters.js','scenes.js'].filter(f=>fs.existsSync(path.join(__dirname,f)));
await Promise.all(names.map(async n=>{const p=await b.newPage();p.on('pageerror',e=>console.log(n,'ERR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>console.log(n,m.text()));
 await p.setContent('<body></body>');await p.addScriptTag({content:'var SCENES={};'+files.map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+';window.SCENES=SCENES;window.setC=setC;window.reseed=reseed'});
 const res=await p.evaluate(n=>{const s=SCENES[n];const o=[];for(const [suffix,arg] of Object.entries(s.layers||{'':0})){const c=document.createElement('canvas');const k=s.k||1;c.width=s.w*k;c.height=s.h*k;const x=c.getContext('2d');x.scale(k,k);setC(x);reseed(s.seed||7);s.draw(x,arg);o.push([n+suffix,c.toDataURL('image/webp',s.q||.9)])}return o},n);
 for(const [f,d] of res){fs.writeFileSync(path.join(out,f+'.webp'),Buffer.from(d.split(',')[1],'base64'));console.log(f,(fs.statSync(path.join(out,f+'.webp')).size/1024|0)+'KB')}await p.close()}));await b.close()})();
