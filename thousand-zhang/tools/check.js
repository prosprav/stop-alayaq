// Self-check: plays the whole film step by step in a headless browser and fails on script errors,
// broken cloth (NaN, flying off, a leg through the skirt, an arm outside its sleeve), a character jumping anywhere but at a cut,
// feet that slide along the ground, hands inside the clothes or a body that spins round too fast.
// Needs Playwright with Chromium. Run: node tools/check.js
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
// rings of a sleeve that do not wind around the arm, and rings looked at
const loose=`P=>{const V=ACT.V,q=P.root.quaternion,w=n=>P.wp[ACT.BI[n]].clone().applyQuaternion(q);let out=0,all=0;for(const s of'LR'){const S=P.sleeves[s],J=['upperarm01.','lowerarm01.','wrist.'].map(n=>w(n+s));for(let j=1;j<S.nv;j++){const g=[...Array(S.nu)].map((_,i)=>new THREE.Vector3().fromArray(S.P,(j*S.nu+i)*3)),m=V();for(const p of g)m.addScaledVector(p,1/S.nu);
 let b=null;for(const[a,c]of[[J[0],J[1]],[J[1],J[2]]]){const d=c.clone().sub(a),t=m.clone().sub(a).dot(d)/d.lengthSq(),p=a.clone().addScaledVector(d,Math.max(0,Math.min(1,t))),e=p.distanceTo(m);if(!b||e<b.e)b={e,p,d:d.normalize(),t}}if(b.t>1)continue;
 const x=V().crossVectors(b.d,V(.3,.2,1)).normalize(),y=V().crossVectors(b.d,x),A=g.map(p=>{p.sub(b.p);return Math.atan2(p.dot(y),p.dot(x))});let turn=0;A.forEach((a,i)=>{let k=A[(i+1)%S.nu]-a;k-=Math.round(k/2/Math.PI)*2*Math.PI;turn+=k});all++;if(Math.abs(turn)<3)out++}}return[out,all]}`;
// heel and toe of both soles, and which way the body faces
const soles=`P=>{const V=ACT.V,Q=P.root.quaternion,o={yaw:2*Math.atan2(Q.y,Q.w),p:P.root.position.clone()};for(const s of'LR'){const n=ACT.BI['foot.'+s],a=P.wp[n].clone().applyQuaternion(Q).add(P.root.position);o[s]=[-.06,.13].map(z=>V(0,-.088*P.k,z*P.k).applyQuaternion(P.wq[n]).applyQuaternion(Q).add(a))}return o}`;
const probe=([from,to,fn,fs])=>{const loose=eval(fn),soles=eval(fs),arm=[0,0],foot=[0,0],hand=[0,0],old=[];const F=__film,A=STAGE.AC,bad=new Set(),V=ACT.V;STAGE.R.render=()=>{};F.seek(from,0);let shot=from,last=[],n=0;
 const cut=(q,t)=>(q.cut||[]).concat(q.a.map(x=>x-.06)).some(c=>Math.abs(c-t)<.12);
 for(;;){F.step(4);n++;/* every step is simulated, every 4th is drawn and inspected */const[i,t]=F.at,q=F.Q[i],note=(k,s)=>bad.add(`shot ${i}, actor ${k}: ${s}`);if(i>=to||i===F.Q.length-1&&t>q.d-.1)break;if(i!==shot){shot=i;last=[];old.length=0}
  A.forEach((P,k)=>{const s=F.st[k];if(!s.on){last[k]=null;return}
   for(const c of[P.skirt,P.sleeves.L,P.sleeves.R])for(let e=0;e<c.n*3;e++)if(!(Math.abs(c.P[e])<2.3)){note(k,'cloth flew off');break}
   if(n%4==0){const[o,a]=loose(P);arm[0]+=o;arm[1]+=a}
   {const S=soles(P),L=old[k];old[k]=s.o.air||s.o.fl!==undefined||q.sep||cut(q,t)?null:S;if(L&&old[k]&&S.p.distanceTo(L.p)<.3){const d=Math.atan2(Math.sin(S.yaw-L.yaw),Math.cos(S.yaw-L.yaw))*15;if(Math.abs(d)>5)note(k,`turned at ${Math.abs(d).toFixed(1)} rad/s at ${t.toFixed(1)} s`);
     /* a sole on the ground in both frames must not have moved */for(const e of'LR'){const z=S[e][0].y<S[e][1].y?0:1,a=L[e][z],b=S[e][z],y=S.p.y;if(Math.max(a.y,b.y)-y<.004){foot[1]++;const m=Math.hypot(b.x-a.x,b.z-a.z);if(m>.02)foot[0]++}}}}
   const p=P.root.position;if(last[k]&&!s.o.air&&p.distanceTo(last[k])>.3&&!cut(q,t))note(k,`jumped at ${t.toFixed(1)} s`);last[k]=p.clone();
   if(n%2||P.skirt.grab.length)return;const c=P.skirt,Q=P.root.quaternion,up=V(0,1,0).applyQuaternion(Q);let through=0;
   /* a hand is neither in the leg nor under the skirt */for(const h of c.hands){const m=h.a.clone().add(h.b).multiplyScalar(.5),r=(h.ra+h.rb)/2;hand[1]++;let bad=P.legC.some(L=>{if(L.a.distanceTo(L.b)<.2)return false;const e=L.b.clone().sub(L.a),u=Math.max(0,Math.min(1,m.clone().sub(L.a).dot(e)/e.lengthSq()));return m.distanceTo(L.a.clone().addScaledVector(e,u))<L.ra+(L.rb-L.ra)*u+r-.02}),over=0;
    for(let k=c.nu;k<c.n;k++){const v=V(c.P[k*3]-m.x,c.P[k*3+1]-m.y,c.P[k*3+2]-m.z),al=v.dot(h.n);if(al<0&&al>-.12&&v.lengthSq()-al*al<r*r)over++}if(bad||over)hand[0]++}
   for(const L of P.legC){if(!L.leg)continue;const x=L.b.clone().sub(L.a),len=x.length();x.divideScalar(len);if(Math.abs(x.dot(up))<.5)continue;
    for(let a=0;a<c.nu;a++){const d=c.dirs[a].clone().applyQuaternion(P.wq[c.anchor]).applyQuaternion(Q);d.addScaledVector(x,-d.dot(x));if(d.length()<.2)continue;d.normalize();
     for(let j=2;j<c.nv;j++){const o=(j*c.nu+a)*3,r=V(c.P[o]-L.a.x,c.P[o+1]-L.a.y,c.P[o+2]-L.a.z),u=r.dot(x);if(u<0||u>len)continue;const al=r.dot(d);if(r.lengthSq()-u*u-al*al<.0065&&al<-.02)through++}}}
   if(through>12)note(k,`leg through the skirt at ${t.toFixed(1)} s`)})}
 return{n,arm,foot,hand,bad:[...bad]}};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url.split('?')[0]==='/'?'index.html':path.normalize(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(q.url==='/?he')d=String(d).replace('<script src="actors.js">','<script src="heyuqing-data.js"></script>$&').replace('<script src="film.js">','<script src="heyuqing.js"></script>$&');r.writeHead(e?404:200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'});r.end(d)})});
srv.listen(0,'127.0.0.1',async()=>{const fail=[],arm=[0,0],foot=[0,0],hand=[0,0];let steps=0;
 await Promise.all([[0,13],[13,26],[26,40],[40,99]].map(async range=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:320,height:240}});
  p.on('pageerror',e=>fail.push('script error: '+e.message));await p.goto(`http://127.0.0.1:${srv.address().port}/`,{timeout:120000});await p.waitForSelector('body.ready',{state:'attached',timeout:120000});
  const r=await p.evaluate(probe,[...range,loose,soles]);steps+=r.n*4;arm[0]+=r.arm[0];arm[1]+=r.arm[1];foot[0]+=r.foot[0];foot[1]+=r.foot[1];hand[0]+=r.hand[0];hand[1]+=r.hand[1];fail.push(...r.bad);await b.close()})).catch(e=>fail.push(String(e)));
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:320,height:240}});p.on('pageerror',e=>fail.push('He Yuqing, script error: '+e.message));
 await p.goto(`http://127.0.0.1:${srv.address().port}/?he`,{timeout:120000}).then(()=>p.waitForSelector('body.ready',{state:'attached',timeout:60000})).then(()=>p.evaluate(fn=>{const A=STAGE.AC[3],bad=[];STAGE.R.render=()=>{};A.floor=()=>0;A.warm(A.stand,1,(x,y,z,v)=>v.set(.25,0,-.1),240);A.draw();for(const c of A.sims)for(const e of c.P)if(!(Math.abs(e)<2.3)){bad.push('He Yuqing: cloth or hair flew off');break}const[o]=eval(fn)(A);if(o)bad.push(`He Yuqing: ${o} sleeve rings beside the arm`);return bad},loose)).then(x=>fail.push(...x)).catch(e=>fail.push('He Yuqing: '+e));await b.close();
 const pc=100*arm[0]/arm[1];if(pc>1.5)fail.push(`arm outside its sleeve: ${pc.toFixed(1)}% of the rings`);
 const ph=100*hand[0]/hand[1];if(ph>2)fail.push(`hands inside the clothes ${ph.toFixed(1)}% of the time`);
 const ps=100*foot[0]/foot[1];if(ps>2)fail.push(`feet slide in ${ps.toFixed(1)}% of the frames`);
 console.log(`arm outside its sleeve: ${pc.toFixed(2)}% of ${arm[1]} rings; feet sliding: ${ps.toFixed(2)}% of ${foot[1]}; hands inside the clothes: ${ph.toFixed(2)}% of ${hand[1]}`);console.log(fail.length?fail.join('\n'):`ok: ${steps} steps`);process.exit(fail.length?1:0)});
