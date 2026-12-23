// Self-check: plays the whole film step by step in a headless browser and fails on script errors,
// broken cloth (NaN, flying off, a leg through the skirt) or a character jumping anywhere but at a cut.
// Needs Playwright with Chromium. Run: node tools/check.js
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const probe=([from,to])=>{const F=__film,A=STAGE.AC,bad=new Set(),V=ACT.V;STAGE.R.render=()=>{};F.seek(from,0);let shot=from,last=[],n=0;
 const cut=(q,t)=>(q.cut||[]).concat(q.a.map(x=>x-.06)).some(c=>Math.abs(c-t)<.12);
 for(;;){F.step(4);n++;/* every step is simulated, every 4th is drawn and inspected */const[i,t]=F.at,q=F.Q[i],note=(k,s)=>bad.add(`shot ${i}, actor ${k}: ${s}`);if(i>=to||i===F.Q.length-1&&t>q.d-.1)break;if(i!==shot){shot=i;last=[]}
  A.forEach((P,k)=>{const s=F.st[k];if(!s.on){last[k]=null;return}
   for(const c of[P.skirt,P.sleeves.L,P.sleeves.R])for(let e=0;e<c.n*3;e++)if(!(Math.abs(c.P[e])<2.3)){note(k,'cloth flew off');break}
   const p=P.root.position;if(last[k]&&!s.o.air&&p.distanceTo(last[k])>.3&&!cut(q,t))note(k,`jumped at ${t.toFixed(1)} s`);last[k]=p.clone();
   if(n%2||P.skirt.grab.length)return;const c=P.skirt,Q=P.root.quaternion,up=V(0,1,0).applyQuaternion(Q);let through=0;
   for(const L of P.legC){if(!L.leg)continue;const x=L.b.clone().sub(L.a),len=x.length();x.divideScalar(len);if(Math.abs(x.dot(up))<.5)continue;
    for(let a=0;a<c.nu;a++){const d=c.dirs[a].clone().applyQuaternion(P.wq[c.anchor]).applyQuaternion(Q);d.addScaledVector(x,-d.dot(x));if(d.length()<.2)continue;d.normalize();
     for(let j=2;j<c.nv;j++){const o=(j*c.nu+a)*3,r=V(c.P[o]-L.a.x,c.P[o+1]-L.a.y,c.P[o+2]-L.a.z),u=r.dot(x);if(u<0||u>len)continue;const R=L.ra+(L.rb-L.ra)*u/len,al=r.dot(d);if(r.lengthSq()-u*u-al*al<R*R*.6&&al<-.02)through++}}}
   if(through>12)note(k,`leg through the skirt at ${t.toFixed(1)} s`)})}
 return{n,bad:[...bad]}};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':path.normalize(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});r.end(d)})});
srv.listen(0,'127.0.0.1',async()=>{const fail=[];let steps=0;
 await Promise.all([[0,18],[18,36],[36,99]].map(async range=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:320,height:240}});
  p.on('pageerror',e=>fail.push('script error: '+e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/`);await p.waitForSelector('body.ready',{state:'attached',timeout:120000});
  const r=await p.evaluate(probe,range);steps+=r.n*4;fail.push(...r.bad);await b.close()})).catch(e=>fail.push(String(e)));
 console.log(fail.length?fail.join('\n'):`ok: ${steps} steps`);process.exit(fail.length?1:0)});
