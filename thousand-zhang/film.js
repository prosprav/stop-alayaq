// Film: acting helpers, the shot list, and the player.
{
const{V,Qn,clamp,lerp,BI}=ACT,{ground,radius,stair,RISE,NS,TH,n3,sst}=WORLD,{R,scene,cam,sun,W,AC,at,band,gust,breeze,leaves,qi,vortex,trail,pebbles,strip,small}=STAGE,{mk,mix,gait,GAIT}=POSE,PI=Math.PI,T3=THREE;
const SU=0,LU=1,LO=2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),yawTo=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]),pol=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r],rim=t=>radius(t,0),UP=V(0,1,0),G=(x,z)=>ground(x,z)+.008;
const bump=(t,a,b,c,d)=>sst(a,b,t)*(1-sst(c,d,t)),v3=a=>a.isVector3?a.clone():V(...a);

// ---- poses
const P={stand:mk()};
P.back=mk({hL:[.06,-.44,-.17],hR:[-.06,-.42,-.19],eL:[1,-.1,-.35],eR:[-1,-.1,-.35],wL:[-.8,-.5,0,0,0,-1,.8],wR:[.8,-.5,0,0,0,-1,.8],cL:[.3,.5,.5,.5,.5],cR:[.3,.5,.5,.5,.5]});
P.palm=mk({hR:[-.26,-.20,.36],eR:[-.7,-1,-.3],wR:[.1,.15,1,.35,1,.1,.95],cR:[.1,.12,.16,.22,.28]},P.back);
P.beard=mk({hR:[-.02,-.10,.235],eR:[-.8,-1,.1],wR:[.55,.75,.1,.1,.0,-1,.7],cR:[.4,.55,.6,.65,.7]},P.back);
P.five=mk({hR:[-.17,.02,.36],eR:[-.6,-1,-.1],wR:[-.05,1,.05,0,0,1,1],cR:[-.25,.02,.02,.02,.04]},P.back);
P.cup=mk({hL:[.045,-.13,.36],hR:[-.055,-.15,.31],eL:[1,-.35,-.1],eR:[-1,-.35,-.1],wL:[-.62,.78,0,0,0,-1,1],wR:[.9,.35,.1,0,0,-1,.6],cL:[.2,.12,.12,.12,.15],cR:[.8,1,1,1,1]});
P.bow=mk({sp:[.55,0,0],pr:[.22,0,0],hip:[0,0,-.05],hd:[.25,0,0]},P.cup);
P.sit=mk({hip:[0,-.42,-.05],pr:[-.05,0,0],sp:[.2,0,0],fL:[-.03,0,.40,0,.1],fR:[.03,0,.36,0,-.1],hL:[.17,-.21,.345],hR:[-.17,-.21,.345],eL:[.8,-.3,-.6],eR:[-.8,-.3,-.6],wL:[-.1,-.35,1,0,-1,-.35,1],wR:[.1,-.35,1,0,-1,-.35,1]});
P.nape=mk({hR:[-.10,.06,-.03],eR:[-1,.35,.25],wR:[.7,.35,-.6,.2,0,-1,.8],cR:[.3,.5,.5,.55,.6],hd:[.18,-.12,.08]},P.sit);
P.think=mk({hR:[-.03,-.02,.24],eR:[-.7,-1,.1],wR:[.4,.9,.1,.2,.0,-1,.8],cR:[.3,.5,.9,1,1],hL:[-.02,-.30,.24],eL:[1,-.5,.1],wL:[-1,.1,.1,0,0,-1,.7]});
P.pant=mk({sp:[.62,0,0],pr:[.15,0,0],hip:[0,-.06,-.10],hL:[.13,-.44,.30],hR:[-.13,-.44,.30],eL:[1,-.1,-.2],eR:[-1,-.1,-.2],wL:[0,-1,.4,0,-.3,-1,.8],wR:[0,-1,.4,0,-.3,-1,.8],hd:[-.35,0,0]});
P.brace=mk({sp:[.28,0,0],hip:[0,-.04,0],hL:[.27,-.12,.36],eL:[.8,-1,-.2],hR:[-.30,-.30,.18],eR:[-1,-.4,-.4]});
P.reach=mk({sp:[.38,0,0],pr:[.10,0,0],hip:[0,-.05,.03],hR:[-.16,.02,.46],eR:[-.8,-1,0],wR:[0,.3,1,0,-1,.2,.9],cR:[.1,.1,.12,.15,.2],hL:[.34,-.40,.02],hd:[-.15,0,0]});
P.crouch=mk({hip:[0,-.30,-.10],pr:[.30,0,0],sp:[.45,0,0],hL:[.32,-.36,-.26],hR:[-.32,-.36,-.26],hd:[-.4,0,0]});
P.leap=mk({pr:[.15,0,0],sp:[.15,0,0],hL:[.40,.10,.22],hR:[-.46,-.02,-.12],fL:[-.05,.36,.42,-.2,0],fR:[.05,.20,-.42,.9,0],hd:[-.1,0,0]});
P.fall=mk({pr:[0,0,0],sp:[-.22,0,0],hd:[-.55,0,0],hL:[.66,.02,-.06],hR:[-.66,.02,-.06],eL:[0,-.2,-1],eR:[0,-.2,-1],wL:[1,.05,.0,0,-.2,1,.9],wR:[-1,.05,.0,0,-.2,1,.9],cL:[.1,.1,.1,.15,.2],cR:[.1,.1,.1,.15,.2],fL:[.10,.12,-.22,.9,.1],fR:[-.10,.15,-.24,.9,-.1]});
P.glide=mk({pr:[.10,0,0],sp:[-.05,0,0],hd:[-.42,0,0],hL:[.44,-.30,-.20],hR:[-.44,-.30,-.20],eL:[.4,.1,-1],eR:[-.4,.1,-1],wL:[.5,-.8,-.2,0,-.3,-1,.8],wR:[-.5,-.8,-.2,0,-.3,-1,.8],cL:[.1,.1,.12,.18,.25],cR:[.1,.1,.12,.18,.25],fL:[-.05,.06,-.12,.75,0],fR:[.05,.26,-.26,.95,0]});
P.hover=mk({sp:[.10,0,0],hd:[.1,0,0],hL:[.48,-.22,.08],hR:[-.48,-.22,.08],eL:[.3,-.2,-1],eR:[-.3,-.2,-1],wL:[1,-.3,.2,0,-1,0,.9],wR:[-1,-.3,.2,0,-1,0,.9],cL:[.1,.05,.05,.1,.15],cR:[.1,.05,.05,.1,.15],fL:[-.06,.03,.06,.45,0],fR:[.06,.14,-.10,.7,0]});
P.branch=mk({hip:[0,-.05,0],sp:[.06,0,0],fL:[-.12,0,.16,0,-.1],fR:[.12,0,-.14,0,.1],hL:[.34,-.44,.02],hR:[-.34,-.44,.02]});
P.sprawl=mk({hip:[0,-.80,-.12],pr:[-.42,0,0],sp:[.12,0,0],hd:[.15,0,0],fL:[-.04,.02,.58,-.25,.2],fR:[.10,.02,.42,-.1,-.25],hL:[.28,-.45,-.22],hR:[-.28,-.45,-.22],eL:[.4,.2,-1],eR:[-.4,.2,-1],wL:[.4,-.2,-1,0,-1,0,.9],wR:[-.4,-.2,-1,0,-1,0,.9]});
P.knees=mk({hip:[0,-.52,.02],pr:[.55,0,0],sp:[.55,0,0],fL:[-.03,.10,-.42,1.1,0],fR:[.03,.02,.30,0,0],hL:[.14,-.52,.22],hR:[-.14,-.46,.26],wL:[0,-.4,1,0,-1,-.4,.9],wR:[0,-.4,1,0,-1,-.4,.9],hd:[-.4,0,0]});
P.run=mk({sp:[.26,0,0],pr:[.14,0,0],hip:[0,-.07,0],hL:[.24,-.30,.10],hR:[-.24,-.30,.10],eL:[.3,-.2,-1],eR:[-.3,-.2,-1],cL:[.6,.8,.8,.8,.8],cR:[.6,.8,.8,.8,.8]});
P.hands=mk({hL:[.05,-.40,.23],hR:[-.05,-.41,.24],eL:[1,-.1,-.3],eR:[-1,-.1,-.3],wL:[-.8,-.5,.2,0,0,-1,.8],wR:[.8,-.5,.2,0,0,-1,.8],cL:[.4,.6,.6,.65,.7],cR:[.4,.6,.6,.65,.7]});
P.sad=mk({hd:[.36,0,0],sp:[.14,0,0]},P.stand);
// arm pointing along a direction given in the actor's own frame
const point=(b,s,d)=>{const v=V(...d).normalize(),sg=s=='L'?1:-1,o={};o['h'+s]=[sg*.19+v.x*.50,v.y*.50,v.z*.50];o['e'+s]=[sg*.4,-1,-.3];o['w'+s]=[v.x,v.y,v.z,0,-1,0,1];o['c'+s]=[.55,0,1,1,1];return mk(o,b)};

// ---- acting state. put() is called every step by the shot; upper bodies follow through critically damped springs
const st=AC.map(()=>({on:0,was:0,x:V(),q:Qn(),yw:0,cy:0,vy:0,o:{},pose:P.stand,S:null,face:{}}));
const SM=['sp','hd','hL','hR','eL','eR','wL','wR','cL','cR','hwL','hwR'];
const put=(i,p,yaw,pose,o={})=>{const s=st[i];s.on=1;s.x.copy(p);s.yw=yaw;o.q?s.q.copy(o.q):s.q.setFromAxisAngle(UP,yaw);s.pose=pose;s.o=o};
const flat=(i,xz,yaw,pose,o)=>put(i,V(xz[0],G(xz[0],xz[1]),xz[1]),yaw,pose,o);
// flying bodies turn about their middle, not their soles
const fly=(i,c,yaw,pitch,roll,pose,o={})=>{const q=Qn().setFromEuler(new T3.Euler(pitch,yaw,roll,'YXZ'));put(i,V(0,-.95,0).applyQuaternion(q).add(c),yaw,pose,{air:1,...o,q})};
const fit=(A,p)=>{// keep the pelvis low enough for both feet to reach the ground
 let d=0;const k=A.k;for(const s of'LR'){const L=A.lim['l'+s],h=A.J[BI['upperleg01.'+s]],a=A.ankle[s],f=p['f'+s],x=a.x+f[0]*k-h.x-p.hip[0]*k,z=a.z+f[2]*k-h.z-p.hip[2]*k,r=(L.la+L.lb)*.988;d=Math.max(d,h.y+p.hip[1]*k-a.y-f[1]*k-Math.sqrt(Math.max(.02,r*r-x*x-z*z)))}p.hip[1]-=d/k};

// ---- walking: feet are planted on world positions and never slide
const way=(pts,y0,y1,step=.62,Y=G)=>{const c=new T3.CatmullRomCurve3(pts.map(p=>V(p[0],0,p[1])),false,'centripetal'),N=Math.max(1,Math.round(c.getLength()/step));const E=N>2?.7:1,M=N-2+2*E;/* the first and the last step are shorter */const tg=f=>{const g=c.getTangentAt(f);return Math.atan2(g.x,g.z)},d0=y0==null?0:wrap(tg(0)-y0),d1=y1==null?0:wrap(y1-tg(1)),many=d=>clamp(Math.abs(d)/1.0,1,Math.max(1,N*.75));return{N,at(j){j=clamp(j,0,N);const f=(j<1?j*E:j>N-1?M-(N-j)*E:j-1+E)/M,p=c.getPointAt(f);let w=tg(f);/* the wider the turn, the more steps it takes */if(d0)w-=d0*(1-sst(0,many(d0),j));if(d1)w+=d1*sst(N-many(d1),N,j);return{x:p.x,y:Y(p.x,p.z),z:p.z,yaw:w}}}};
const spot=(xz,y0,y1,N=2)=>({N,at:j=>({x:xz[0],y:G(...xz),z:xz[1],yaw:y0+wrap(y1-y0)*clamp(j/N)})});
const step=(i,up,lat=0)=>{const s=stair(i+.5),c=Math.cos(s.t),d=Math.sin(s.t);return{x:s.x+c*lat,y:-RISE*i,z:s.z+d*lat,yaw:s.yaw+(up?PI:0),t:s.t}};
const steps=(a,b,lat=-.06)=>({N:Math.abs(b-a),az:-.055,stair:1,at(j){const i=a+(b-a)*clamp(j/Math.abs(b-a));return step(i,b<a,lat)}});
const join=(p,q)=>({N:p.N+q.N,at:j=>j<=p.N?p.at(j):q.at(j-p.N),stair:p.stair,az:0});
const stairFloor=(x,z,f)=>{const t=Math.atan2(z,x),a=f%2?TH[1]:TH[0],b=f%2?TH[0]:TH[1];return-RISE*Math.floor(clamp((t-a)/(b-a))*NS+f*NS)};
const ramp=(x,r=.16)=>x<=0?0:x>=1?1:x<r?x*x/(2*r*(1-r)):x>1-r?1-(1-x)*(1-x)/(2*r*(1-r)):(x-r/2)/(1-r);
const U=(t,t0,N,rate=1.75)=>-.62+(N+1.24)*ramp((t-t0)*rate/(N+1.6)),took=(N,rate=1.75)=>(N+1.6)/rate;
// where the ankle goes when the shoe rolls over its heel (pitch < 0) or over ball and toes (pitch > 0): [up, forward]
const roll=(pt,k)=>{const y=.088*k,z=pt<0?.062*k:-(.115+.05*clamp(pt/.5))*k,c=Math.cos(pt),q=Math.sin(pt);return[y*c-z*q-y,y*q+z*c-z]};
// a foot stands for the share D of its stride (two steps), then swings. u: see POSE.gait
const walk=(i,pa,u,pose=P.stand,o={})=>{const A=AC[i],k=A.k,g=GAIT[A.c],N=pa.N,run=o.run?1:0,D=run?.36:.6,b=clamp(u,0,N),c=pa.at(b),hw=Math.min(.7,b,N-b),y1=pa.at(b-hw).yaw,yaw=y1+wrap(pa.at(b+hw).yaw-y1)*.5,cs=Math.cos(yaw),sn=Math.sin(yaw),p=mk({},pose),mv=bump(u,-.6,.1,N-.4,N+.5),st0=pa.stair;
 const c0=pa.at(clamp(b-.5,0,N)),c1=pa.at(clamp(b+.5,0,N)),len=Math.hypot(c1.x-c0.x,c1.z-c0.z)/k,e=mv*clamp(st0?.7:.35+.65*len/.6,0,1.15);
 for(const s of'LR'){const sg=s=='L'?1:-1,side=sg>0?0:1,an=A.ankle[s],az=(pa.az||0)+an.z-.01,wd=sg*lerp(an.x-.07*k,(o.wide||g.wide)*k,mv),pl=j=>{const q=pa.at(clamp(j,0,N));return{x:q.x+Math.cos(q.yaw)*wd+Math.sin(q.yaw)*az,y:q.y,z:q.z-Math.sin(q.yaw)*wd+Math.cos(q.yaw)*az,yaw:q.yaw+sg*lerp(.16,g.toe,mv)}};
  const j=Math.floor((u+D-side)/2)*2+side,q=(u+D-j)/2,a=pl(j),n=pl(j+2),far=clamp(Math.hypot(n.x-a.x,n.z-a.z)/.8),pr=pl(j-2),came=clamp(Math.hypot(a.x-pr.x,a.z-pr.z)/.8),strike=run||st0?0:-g.strike,off=(run?.95:st0?.5:.78)*far;let x=a,pt=0,h=0;
  if(q<D){const f=q/D;pt=strike*came*(1-sst(0,.17,f))+(j<0?off*sst(-.62,D-1,u):f>.5?off*Math.pow((f-.5)/.5,1.7):0)}
  else{const v=(q-D)/(1-D),t=v*v*(3-2*v),d=wrap(n.yaw-a.yaw);x={x:lerp(a.x,n.x,t),z:lerp(a.z,n.z,t),y:lerp(a.y,n.y,n.y>a.y?sst(0,.65,v):sst(.4,1,v)),yaw:a.yaw+d*t};pt=lerp(off,strike*1.1*far,sst(0,.82,v));if(v>.82)pt=lerp(pt,strike*far,(v-.82)/.18);
   h=Math.pow(Math.sin(PI*v),1.3)*(o.lift||.034)*Math.max(far,clamp(Math.abs(d)*1.5))+(run?.20*far*bump(v,0,.35,.4,.95):0)}
  const[ry,rz]=roll(pt,k),dx=x.x-c.x+sn*rz,dz=x.z-c.z+cs*rz;p['f'+s]=[(cs*dx-sn*dz-an.x)/k,(x.y-c.y+h+ry)/k,(sn*dx+cs*dz-an.z)/k,pt,wrap(x.yaw-yaw)]}
 const G0=gait(A,u,e,o.swing===undefined?1:o.swing/.42,run),add={};for(const m in G0)if(m=='hip'||m=='pr')G0[m].forEach((v,x)=>p[m][x]+=v);else add[m]=G0[m];
 /* only a hanging arm swings */for(const s of'LR'){const f=run?1:1-clamp((Math.hypot(...[0,1,2].map(x=>pose['h'+s][x]-(A.stand||P.stand)['h'+s][x]))-.03)/.10);for(const m of['h','w'])add[m+s]=add[m+s].map(x=>x*f)}
 /* the pelvis is lowest while both feet carry it; a runner is highest between the steps */const reach=.6*len-.03,low=run?.03:clamp(.858-Math.sqrt(Math.max(.4,.735-reach*reach)),.012,.05);p.hip[1]+=run?-.035*Math.cos(2*PI*u)*e:-mv*(st0?.022-.008*Math.cos(2*PI*u):.012+(low-.012)*g.bob*(.5-.5*Math.cos(2*PI*u)));
 /* the eyes turn into a bend first */if(!o.look)add.hd[1]+=clamp(wrap(pa.at(clamp(b+1.4,0,N)).yaw-yaw)*.6,-.6,.6)*mv;
 if(st0)add.sp[0]+=.08*mv;
 put(i,V(c.x,c.y,c.z),yaw,p,{...o,walk:1,add,fl:st0&&c.y<-.05?Math.floor((-c.y/RISE+.001)/NS):undefined});return u>=N};
// feet of someone who stands: each stays where it is until the body has turned or moved away from it, then it steps after
const plant=(A,s,p,fresh)=>{const k=A.k,yaw=s.cy,c=Math.cos(yaw),n=Math.sin(yaw),F=s.F||={},want={};let busy=0,far=null,most=1;
 for(const e of'LR'){const f=p['f'+e],an=A.ankle[e],x=an.x+f[0]*k,z=an.z+f[2]*k,w=want[e]={x:s.x.x+c*x+n*z,z:s.x.z-n*x+c*z,yaw:yaw+f[4],free:f[1]>.02||Math.abs(f[3])>.25};let q=F[e];
  if(fresh||!q||w.free||q.y!==undefined&&Math.abs(q.y-s.x.y)>.02){F[e]={x:w.x,z:w.z,yaw:w.yaw,v:1,y:s.x.y};continue}
  if(q.v<1){busy=1;continue}const err=Math.max(Math.hypot(w.x-q.x,w.z-q.z)/.065,Math.abs(wrap(w.yaw-q.yaw))/.30);if(err>most){most=err;far=e}}
 if(!busy&&far){const q=F[far];q.v=0;q.a=[q.x,q.z,q.yaw]}
 for(const e of'LR'){const q=F[e],w=want[e],f=p['f'+e],an=A.ankle[e];let h=0,pt=0;if(w.free)continue;if(q.v<1){q.v=Math.min(1,q.v+1/60/.38);const v=q.v,t=v*v*(3-2*v);q.x=lerp(q.a[0],w.x,t);q.z=lerp(q.a[1],w.z,t);q.yaw=q.a[2]+wrap(w.yaw-q.a[2])*t;h=.040*Math.sin(PI*v);pt=.30*bump(v,0,.25,.3,.8)}
  const x=q.x-s.x.x,z=q.z-s.x.z,[ry]=roll(pt,k);f[0]=(c*x-n*z-an.x)/k;f[2]=(n*x+c*z-an.z)/k;f[1]+=(h+ry)/k;f[3]+=pt;f[4]=wrap(q.yaw-yaw)}};

// ---- places
const DIAL=[.55,7.75],aY=1.33,aL=1.47,YP=pol(aY,rim(aY)-1.7),LP=pol(aL,rim(aL)-1.35),SA=[6.2,5.9],sY=.32,SEAT=[W.seat.x+Math.sin(sY)*.24,W.seat.z+Math.cos(sY)*.24],SF=[SEAT[0]+Math.sin(sY)*.36,SEAT[1]+Math.cos(sY)*.36],SG=[4.75,8.7];
const aF=.70,rF=rim(aF)-1.25,FS=pol(aF-.03,rF-.75),FL=pol(aF+.075,rF-.85),oS=PI/2-aF,BS=pol(.66,rim(.66)-1.25-.72),bY=Math.atan2(Math.sin(.66),-Math.cos(.66)),BL=[BS[0]-Math.sin(bY)*.47,BS[1]-Math.cos(bY)*.47],YF=pol(1.02,rim(1.02)-2.3),STAIR=V(15.8,-.3,1.9);
const br=W.branch,EX=pol(aY,rim(aY)+.55),wall=y=>pol(aY,radius(aY,y)+2.7),mid=V(0,.95,0);
const bez=(a,b,c,d)=>{const k=new T3.CubicBezierCurve3(v3(a),v3(b),v3(c),v3(d));return u=>k.getPoint(clamp(u))};
const wl=wall(-96),toPine=bez([wl[0],-95.5,wl[1]],[wl[0]+4,-104,wl[1]+16],[14,-26,34],[br.x,br.y+1.0,br.z-.1]),home=bez([br.x,br.y+1.0,br.z],[52,30,74],[56,17,16],[YP[0],.98,YP[1]]);
const vel=(f,t)=>f(t+.02).sub(f(t-.02)).multiplyScalar(25);
// body along a flight path: leans into its speed and banks in turns
const soar=(i,f,t,pose,o={})=>{const v=vel(f,t),a=vel(f,t+.25),s=v.length(),y=Math.atan2(v.x,v.z),bank=clamp(wrap(Math.atan2(a.x,a.z)-y)*1.3,-.6,.6);fly(i,f(t),y,clamp(s*.055,0,o.lean??.95)-clamp(v.y/(s+1),-.5,.5)*.4,-bank*clamp(a.length()/4),pose,{wind:v.multiplyScalar(-Math.min(1,9/(s+.01))),...o})};
const look=i=>at(AC[i],'head').add(V(0,.05,0));

// ---- cameras. every camera is (t,T,u) -> {p,t,f}; u = 0..1 inside its cut
const on=(i,{a=.5,d=1.6,y=1.5,h=0,f=28,s=0,da=0,dd=0,dh=0,ty=0}={})=>(t,T,u)=>{const o=st[i],w=o.yw+a+da*u,D=d+dd*u,b=o.x,r=w+PI/2;return{p:V(b.x+Math.sin(w)*D,b.y+y+h+dh*u,b.z+Math.cos(w)*D),t:V(b.x+Math.sin(r)*s,b.y+y+ty,b.z+Math.cos(r)*s),f}};
const go=(p,t,f,p1=p,t1=t,f1=f)=>(q,T,u)=>{const e=u*u*(3-2*u)*.6+u*.4;return{p:v3(p).lerp(v3(p1),e),t:v3(t).lerp(v3(t1),e),f:lerp(f,f1,e)}};
const aside=(i,d,h,f,o=0,y=1)=>(t,T,u)=>{const b=st[i].x,a=Math.atan2(b.z,b.x),w=V(Math.cos(a),0,Math.sin(a)),n=V(-w.z,0,w.x);return{p:b.clone().addScaledVector(w,d).addScaledVector(n,o).add(V(0,h,0)),t:b.clone().add(V(0,y,0)),f}};

// ---- recurring blocking
const others=(o={})=>{const s=o.su===undefined?SG:o.su;if(s)flat(SU,s,yawTo(s,LP),P.stand,{look:look(LO)});if(o.lu!==0)flat(LU,YP,yawTo(YP,s||SA),P.stand,{look:look(o.yl??SU),...(o.yo||{})});if(o.lo!==0)flat(LO,LP,yawTo(LP,s||SA),o.pose||P.back,{look:look(o.ll??SU),...(o.oo||{})})};
const seated=(x=1,pose=P.sit,o={})=>{const p=mix(P.stand,pose,x),f=[lerp(SF[0],SEAT[0],x),lerp(SF[1],SEAT[1],x)];put(SU,V(f[0],lerp(G(...SF),G(...SEAT),x),f[1]),sY,p,{seat:x>.35,...o})};
const fence=(o={})=>{flat(SU,FS,o.sy??oS+.55,o.sp||P.stand,{look:look(LO),...(o.so||{})});flat(LO,FL,o.ly??oS-.75,o.lp||P.back,{look:look(SU),...(o.lo||{})});if(o.lu!==0)flat(LU,YF,yawTo(YF,FS),P.stand,{look:look(LO)})};
const elder=(T,a,b=P.back)=>T.sp==LO?a:b;
const windy=[-.25,-.97,8.5,1],calm=[.75,.55,2.0,.5];

// ---- memory: the bamboo ground
const MY=2000,mem=()=>MY,mway=(p,a,b,s)=>way(p,a,b,s,mem),pole=(i,j)=>W.poles[i*6+j];
const hitA=pole(4,2),hitB=pole(5,3);

const n='n',s='s',y='y',l='l',Q=[];
const shot=(o)=>Q.push(o);

/* 1 */
shot({scene:'Отвесная скала',cap:[[n,'В отличие от старейшины Хэ, жившего возле лекарственных садов, старейшина Ло предпочитал уединение.']],pre:.6,fade:1.4,near:1,sh:45,cam:go([78,-34,118],[0,-34,0],40,[60,14,84],[0,-9,0],33),act(){}});
shot({cap:[[n,'Его обитель располагалась на вершине почти отвесной скалы, на которую с восточной стороны вела узкая лестница из вырубленных в камне ступеней.']],sh:20,cam:(t,T)=>{const u=ramp(t/T.d,.25),p=new T3.CatmullRomCurve3([V(3,3.0,8.5),V(14,4.6,9.5),V(25,3.5,3),V(24,-4,-7)]).getPoint(u),q=new T3.CatmullRomCurve3([V(-7,2.3,-5.5),V(4,.8,-1),V(15,-1,0),V(14.5,-9,-3.5)]).getPoint(u);return{p,t:q,f:lerp(44,40,u)}},act(){}});
shot({cap:[[n,'За несколько столетий ветер и дождь сгладили их края,'],[n,'а местами целые участки обрушились вместе с породой.']],min:7.5,sh:4,wind:windy,
 cam:[(t,T,u)=>{const a=step(112+u*5,0),o=V(Math.cos(a.t),0,Math.sin(a.t));return{p:V(a.x,a.y+1.15,a.z-.9).addScaledVector(o,3.0),t:V(a.x,a.y,a.z).addScaledVector(o,.1),f:30}},(t,T,u)=>{const a=step(97.6,0),o=V(Math.cos(a.t),0,Math.sin(a.t));return{p:V(a.x,a.y+1.2-u*.4,a.z+.6).addScaledVector(o,3.9),t:V(a.x,a.y-.15,a.z),f:42}}],
 act(t,T){const a=step(95.6,0,.35);pebbles.set(V(a.x,a.y-.1,a.z),V(Math.cos(a.t),0,Math.sin(a.t)),t-T.a[1]-.5)}});
/* 2 */
shot({scene:'Последние двести чжанов',cap:[[n,'Су Чэнь преодолел большую часть пути довольно легко,']],min:4.2,sh:5,wind:[.2,-.9,3.5,.6],cam:aside(SU,5.2,.9,34,-1.8,.9),act(t){walk(SU,steps(124,104),t*2.3,P.stand,{look:null,swing:.5})}});
shot({min:3.6,sh:5,wind:[.2,-.9,4.5,.6],cam:(t,T,u)=>{const a=step(97.7,0),o=V(Math.cos(a.t),0,Math.sin(a.t));return{p:V(a.x,a.y+.9,a.z-1.4+u*.8).addScaledVector(o,5.0),t:V(a.x,a.y+.95,a.z),f:38}},
 act(t){const pa=steps(104,100);if(t<1.75){walk(SU,pa,U(t,-.3,4,3),P.stand);if(t>1.35){const p=mix(st[SU].pose,P.crouch,sst(1.35,1.72,t));st[SU].pose=p}qi.set(AC[SU],bump(t,.9,1.6,2.6,3.2),V(0,0,-3));return}
  const A=step(100,1,-.06),B=step(95,1,-.06),u=clamp((t-1.75)/.72),x=V(lerp(A.x,B.x,u),lerp(A.y,B.y,u)+1.05*4*u*(1-u)*.72,lerp(A.z,B.z,u)),L=t-2.47;const p=u<1?mix(mix(P.crouch,P.leap,sst(0,.35,u)),P.crouch,sst(.72,1,u)):mix(P.crouch,P.stand,sst(.12,.9,L));put(SU,x,A.yaw+wrap(B.yaw-A.yaw)*u,p,{air:u<1&&u>0,hard:L<.1,fl:2});qi.set(AC[SU],bump(t,.9,1.6,2.6,3.4),V(0,-2,-3));if(t>1.8)pebbles.set(V(A.x,A.y-.05,A.z),V(Math.cos(A.t)*.8,0,-.4),t-1.8)}});
shot({cap:[[n,'однако на последних двухстах чжанах ему пришлось неоднократно останавливаться.']],min:8.2,sh:5,wind:[-.1,-1,6.5,1],cut:[3.9],cam:[aside(SU,3.7,.7,32,1.3,1.0),aside(SU,3.1,.2,30,2.2,1.05)],
 act(t){const pant=.05*Math.sin(t*7),q=(a,p)=>{const r=mk({},p);r.sp[0]+=pant;r.hd[0]+=pant*.5;walk(SU,steps(a,a-3),9,r,{face:{open:.35+.2*Math.sin(t*7),browSad:.5,blink:.25}})};const pa=steps(80,77),pb=steps(64,60);
  if(t<3.9)t<1.7?walk(SU,pa,U(t,-.7,3,1.5),P.brace,{face:{open:.2,browSad:.3}}):q(80,P.pant);else{const w=t-3.9;w<1.5?q(67,P.pant):walk(SU,pb,U(w,1.5,4,1.35),P.brace,{face:{browDown:.5,open:.2}})}qi.set(AC[SU],.5,V(0,0,-5))}});
shot({cap:[[n,'На такой высоте дул сильный ветер. При каждом порыве края одежды хлопали за спиной,']],sh:4,wind:[.10,-1,12,1.6],gust:.8,cam:(t,T,u)=>{const c=aside(SU,2.9,.9,36,2.4-u*3.9,1.0)(t,T,u);return c},act(t){walk(SU,steps(54,46),U(t,.2,8,1.35),mk({hR:[-.12,.10,.30],eR:[-1,-.6,0],wR:[.6,.8,.1,0,0,1,.8]},P.brace),{face:{blink:.45,browDown:.7}});qi.set(AC[SU],.55,V(.5,0,-9))}});
shot({cap:[[n,'а выпущенная для укрепления ног духовная энергия расходовалась с пугающей быстротой.']],sh:3,wind:[.10,-1,10,1.5],gust:.5,cam:(t,T,u)=>{const b=st[SU].x,a=Math.atan2(b.z,b.x);return{p:b.clone().add(V(Math.cos(a)*2.0,.55,Math.sin(a)*2.0-.7+u*.5)),t:b.clone().add(V(0,.42+u*.25,-.12)),f:36}},act(t,T){walk(SU,steps(44,37),U(t,-.4,7,1.35),P.brace,{face:{browSad:.8,open:.3}});qi.set(AC[SU],1.15-.5*sst(1.5,T.d,t)+.35*Math.max(0,n3(t*1.8,3)),V(.6,.6,-10-6*Math.max(0,n3(t*1.8,3))))}});
/* 3 */
shot({scene:'На краю обрыва',cap:[[n,'Когда юноша наконец добрался до вершины,'],[n,'он обнаружил старейшину Ло на краю обрыва.']],min:7.4,sh:12,wind:[.2,-1,5,.8],
 cam:[(t,T,u)=>({p:V(18.6,1.5+u*.5,-1.6),t:V(15.3,.75,1.9),f:38}),(t,T,u)=>{const b=st[SU].x;return{p:V(b.x+2.0,b.y+1.95,b.z-1.15),t:V(LP[0]+1.4,1.15,LP[1]-1),f:27-u*5}}],
 act(t,T){const a=steps(7,0),e=a.at(7),pa=join(a,way([[e.x,e.z],[15.2,2.3],[13.4,2.1],[10.5,2.9],[8.4,4.2]],e.yaw));walk(SU,pa,Math.min(-.4+t*1.9,pa.N+.6),mk({sp:[.12,0,0]}),{look:t>T.a[1]-.6?V(LP[0],1.3,LP[1]):V(12,1.2,3),face:{open:.2}});flat(LO,LP,.12,P.back);flat(LU,YP,.35,P.stand)}});
shot({cap:[[n,'Рядом с ним стоял худощавый ученик лет семнадцати, облачённый в свободные белые одежды.']],sh:4,cam:on(LU,{a:.75,d:4.0,y:1.02,h:.25,f:29,da:-.5,dd:-.9}),act(t,T){others({su:SA,ll:SU});st[LU].o.look=t<1.4?V(8,0,20):look(SU)}});
shot({cap:[[n,'За спиной молодого человека висел длинный меч в чёрных ножнах.']],sh:3,cam:on(LU,{a:-2.0,d:2.3,y:1.20,h:.25,f:34,da:-.95,dd:-.3}),act(){others({su:SA})}});
shot({cap:[[l,'Понадобилось чуть больше получаса,'],[n,'заметил старейшина, взглянув на солнечные часы.'],[l,'Для первого раза вполне сносно. Садись, передохни немного.']],sh:3.5,
 cam:[go([-1.15,1.55,6.0],[1.1,1.12,9.5],36,[-.9,1.5,6.2],[1.1,1.15,9.5],35),go([.30,1.66,7.05],[DIAL[0],1.05,DIAL[1]],34,[.42,1.60,7.12],[DIAL[0],1.05,DIAL[1]],30),on(LO,{a:.35,d:1.7,y:1.42,h:.05,f:33,da:-.15})],
 act(t,T){others({su:SA,pose:T.i==2?P.palm:P.beard,oo:{look:T.i<2?W.dialFace:look(SU),face:{smile:.25}}})}});
shot({cap:[[n,'Су Чэнь с благодарностью опустился на ближайший камень.']],min:8,sh:5,cam:go([8.3,1.75,10.4],[5.4,.85,6.9],38,[7.4,1.35,10.6],[4.7,.75,7.4],33),
 act(t){const pa=way([SA,[5.95,7.0],[5.45,7.8],SF],yawTo(SA,LP),sY),t1=1.7,t2=t1+took(pa.N,1.8);if(t<t1)flat(SU,SA,yawTo(SA,LP),t<1.2?P.bow:P.stand,{look:t<.5||t>1.2?look(LO):null,face:{smile:.5}});else if(t<t2)walk(SU,pa,U(t,t1,pa.N,1.8),P.stand,{look:V(W.seat.x,.5,W.seat.z)});else seated(sst(t2+.1,t2+1.3,t),P.sit,{face:{smile:.3,open:.25*bump(t,t2+.9,t2+1.4,t2+1.6,t2+2.1)}});const o=st[SU];others({su:null});o.on=1}});
/* 4 */
shot({scene:'Как на ладони',cap:[[n,'Отсюда почти вся территория секты лежала как на ладони.']],min:6,near:.25,sh:6,fog:.00016,cl:.75,cam:(t,T,u)=>({p:V(3.1-u*.2,1.75+u*.75,6.3-u*.1),t:V(9.6,-.9+u*.2,10.4),f:44}),act(){seated(1,P.sit,{look:V(900,-500,560)})}});
shot({cap:[[n,'Далеко внизу виднелось знакомое озеро внутреннего двора,']],min:5,near:4,sh:4,fog:.00011,cl:.2,gl:.93,cam:(t,T,u)=>({p:V(16,3,11),t:V(W.lake.x-40+u*60,W.lake.y,W.lake.z),f:lerp(34,24,ramp(u,.3))}),act(){}});
shot({cap:[[n,'а за покрытыми облаками лесами на востоке поблёскивала широкая лента реки.']],min:5.5,near:4,sh:4,fog:.00010,cl:.5,gl:.45,cam:(t,T,u)=>({p:V(18,6,8),t:V(4700,-760,lerp(-1500,-500,u)),f:21}),act(){}});
shot({cap:[[n,'В хорошую погоду, наверное, можно было различить даже крыши Города Семи Мостов.']],min:6.5,near:20,sh:4,fog:t=>lerp(.00034,.00007,sst(.6,4.2,t)),cl:t=>lerp(.7,.05,sst(.6,4.2,t)),cam:(t,T,u)=>({p:V(18,9,8),t:V(W.city.x,W.city.y+18,W.city.z+lerp(-60,40,u)),f:lerp(13,8.5,sst(0,1,u))}),act(){}});
/* 5 */
const seat5=(T,o={})=>{seated(1,o.sp||P.sit,{look:o.look||look(LO),...(o.so||{})});flat(LO,LP,yawTo(LP,SEAT),o.lp||P.back,{look:look(SU),...(o.lo||{})});flat(LU,YP,yawTo(YP,SEAT),P.stand,{look:look(o.yl??LO),...(o.yo||{})})};
const cL=on(LO,{a:.42,d:1.75,y:1.44,f:31,da:-.2}),cS=on(SU,{a:-.55,d:1.55,y:1.06,h:.06,f:31,da:.15}),cS2=on(SU,{a:.35,d:1.35,y:1.08,h:.03,f:29,da:-.15});
shot({scene:'Условия старейшины',cap:[[l,'Ты вчера посещал лекарственный павильон?'],[s,'Да, старейшина Хэ позволил мне ознакомиться с условиями обучения.'],[l,'Сколько дней в месяц он потребовал работать в саду?'],[s,'Десять.'],[l,'Мне достаточно пяти.'],[l,'Кроме того, каждый сезон я предоставляю ученикам право пользоваться собственной пещерой духовного ветра.']],sh:4.5,
 cam:[go([7.7,1.75,5.7],[3.1,.95,9.1],36,[7.4,1.7,5.9],[3.0,.98,9.2],34),cS,cL,cS2,on(LO,{a:-.30,d:1.55,y:1.42,h:.05,f:33}),on(LO,{a:.5,d:2.4,y:1.35,h:.1,f:34,da:-.35})],
 act(t,T){seat5(T,{lp:T.i==0?P.beard:T.i==4?P.five:T.i==5?P.palm:P.back,lo:{face:{smile:T.i>=4?.45:.1}},so:{face:{smile:.2}},sp:T.i==1?mk({hR:[-.22,-.24,.36],wR:[.1,.2,1,.3,1,0,.9],cR:[.1,.15,.2,.2,.3]},P.sit):P.sit})}});
shot({cap:[[n,'Старейшина Ло говорил с такой уверенностью в привлекательности своего предложения,'],[n,'что Су Чэню стало немного неловко задавать следующий вопрос.'],[s,'Простите, а что представляет собой пещера духовного ветра?']],sh:4,cam:[on(LO,{a:.12,d:1.7,y:1.40,h:-.12,f:32,da:.25}),cS2,cS],
 act(t,T){seat5(T,{lp:P.beard,lo:{face:{smile:.6,browUp:.4}},sp:T.i==1?P.nape:P.sit,look:T.i==1?V(5.6,0,9.0):null,so:{face:{browSad:.7,smile:.35,purse:T.i==1?.4:0}}})}});
shot({cap:[[n,'Стоявший рядом молодой человек удивлённо посмотрел на него.']],sh:3,cam:on(LU,{a:-.28,d:1.35,y:1.48,h:.02,f:30,dd:-.2}),act(t,T){seat5(T,{yl:t<.9?LO:SU,yo:{face:{wide:sst(.8,1.3,t),browUp:sst(.8,1.3,t),open:.14*sst(1,1.5,t)}}})}});
shot({cap:[[l,'Во внешнем дворе об этом месте почти не рассказывают,'],[n,'напомнил старейшина ученику.'],[l,'Лу Ян, покажи ему, чему ты научился за последние полгода.']],sh:4,cam:[go([3.6,1.62,8.2],[1.9,1.32,11],37),go([3.6,1.62,8.2],[2.0,1.32,11],36,[3.7,1.6,8.4],[2.0,1.32,11],35),on(LO,{a:.75,d:1.8,y:1.4,f:34})],
 act(t,T){seat5(T,{yl:T.i<1?SU:LO,lp:T.i==2?mk({hR:[-.40,-.10,.30],eR:[-.7,-1,-.2],wR:[-.6,.1,.8,.2,1,.1,.95],cR:[.1,.1,.12,.18,.25]},P.back):P.back});st[LO].o.look=look(LU);if(T.i==2)st[LO].yw+=0}});
/* 6 */
shot({scene:'Шаг в пропасть',cap:[[n,'Юноша слегка поклонился и направился к краю обрыва.']],min:5.6,sh:5,cam:go([3.3,1.55,7.7],[2.1,1.0,11.2],38,[4.6,1.45,8.3],[2.7,.9,11.8],38),
 act(t,T){seat5(T,{yl:LO});const e=pol(aY,rim(aY)-.75),y0=yawTo(YP,LP),pa=way([YP,[(YP[0]+e[0])/2+.1,(YP[1]+e[1])/2],e],y0,PI/2-aY,.5);if(t<2.1)flat(LU,YP,y0,t>.3&&t<1.4?mk({sp:[.36,0,0],hd:[.2,0,0]},P.cup):P.stand,{look:t<.4?look(LO):null});else walk(LU,pa,U(t,2.1,pa.N,1.45),P.stand);st[LO].o.look=look(LU);st[SU].o.look=look(LU)}});
shot({cap:[[n,'Су Чэнь ожидал, что сейчас увидит полёт на мече, о котором вчера упоминал старейшина Ло.'],[n,'Однако Лу Ян даже не притронулся к висевшему за спиной оружию.']],sh:4,cam:[on(SU,{a:.2,d:1.5,y:1.05,f:30,da:-.2}),(t,T,u)=>{const b=st[LU].x;return{p:V(b.x-1.0+u*.5,1.42,b.z-1.75),t:V(b.x,1.12,b.z),f:33}}],
 act(t,T){seat5(T);const e=pol(aY,rim(aY)-.75);flat(LU,e,PI/2-aY,P.stand,{look:V(e[0],-8,60)});st[SU].o.look=T.i?look(LU):at(AC[LU],'spine01').add(V(0,.3,0));st[SU].o.face={wide:.4,browUp:.4};st[LO].o.look=look(LU)}});
shot({cap:[[n,'Подойдя к самому краю, он совершенно спокойно шагнул в пропасть.']],min:5.8,near:.15,sh:6,wind:[.3,-.9,3.5,.7],cam:(t,T,u)=>{const e=pol(aY,rim(aY));return{p:V(e[0]+4.3,.55+u*.3,e[1]+1.5),t:V(e[0]+.1,lerp(.75,-1.4,sst(3.0,4.6,t)),e[1]+.1),f:40}},
 act(t){const r=rim(aY),a=pol(aY,r-.75),b=pol(aY,r-.12),yw=PI/2-aY,pa=way([a,b],yw,yw,.32),t1=2.7;if(t<t1)walk(LU,pa,U(t,.3,pa.N,1.5),P.stand,{look:t<1.8?V(b[0]*1.4,-3,b[1]*1.4):V(b[0]*3,1,b[1]*3)});else{const w=t-t1,h=clamp(w/.55),f=Math.max(0,w-.42),x=(r-.12)+.62*sst(0,.75,w)+f*.9,q=pol(aY,x);const p=mix(mk({fL:[-.02,.10,.52*h,-.15,0],fR:[.05,0,-.42*h,.5*h,0]}),P.hover,sst(.45,1.1,w));put(LU,V(q[0],G(...b)-4.9*f*f,q[1]),yw,p,{air:f>0,wind:f>.1?V(0,Math.min(9,f*9.8),-1):null})}flat(LO,LP,yawTo(LP,b),P.back,{look:look(LU)})}});
shot({cap:[[n,'Су Чэнь невольно подался вперёд.']],min:3.6,sh:4.5,wind:calm,cam:go([7.0,1.35,11.1],[4.9,1.0,8.2],36,[6.3,1.35,11.2],[4.8,1.05,8.6],33),act(t){const u=sst(.15,.75,t),w=way([SF,SG],sY,yawTo(SG,EX),.5),F={wide:1,browUp:.8,open:.45},o={look:V(EX[0],-3,EX[1]),face:F};if(t<.75)seated(1-u,P.sit,o);else walk(SU,w,U(t,.7,w.N,2.4),P.reach,{...o,swing:0});flat(LO,LP,yawTo(LP,EX),P.back,{look:V(EX[0],-5,EX[1])})}});
const drop=(y0,y1,t0,d)=>t=>{const Y=lerp(y0,y1,clamp((t-t0)/d,-1,2)),q=wall(Y);return V(q[0],Y,q[1])};
shot({cap:[[n,'Среди облаков мелькнуло белое пятно.']],min:3.6,near:.3,sh:30,cl:1,wind:calm,cam:(t,T,u)=>{const e=0,q=pol(aY,rim(aY)+13);const o=pol(aY,rim(aY)+1.0);return{p:V(o[0]+.5,2.6-u*.5,o[1]),t:V(q[0]+.5,-40-u*6,q[1]),f:34}},act(t){const f=t=>{const u=clamp((t+.5)/4.1,-.2,1.2),q=pol(aY,rim(aY)+3.5+u*13);return V(q[0],-10-u*58,q[1])};const p=f(t);fly(LU,p,PI/2-aY,1.25,0,P.fall,{wind:V(0,9,0)});trail.set(f,t,.5,.10,.7)}});
shot({cap:[[n,'Молодой человек стремительно падал вдоль скалы, широко раскинув руки,']],min:5,near:.2,sh:9,cam:(t,T,u)=>{const b=drop(-22,-84,0,T.d)(t),a=aY+.02,w=V(Math.cos(a),0,Math.sin(a)),k=V(-w.z,0,w.x);return{p:b.clone().addScaledVector(k,-3.2+u*2.2).addScaledVector(w,2.1+u*.5).add(V(0,1.1-u*1.7,0)),t:b,f:44}},act(t,T){const f=drop(-22,-84,0,T.d);fly(LU,f(t),PI/2-aY,1.22+.06*Math.sin(t*2),.10*Math.sin(t*1.6),P.fall,{wind:V(.6,10,-.6),look:f(t+.6)});trail.set(f,t,.45,.03,.35);gust.set(f(t),V(0,1,0),17,.6)}});
shot({cap:[[n,'а когда преодолел около пятидесяти чжанов, под его ногами возник едва заметный воздушный вихрь.']],min:6,near:.15,sh:6,cam:(t,T,u)=>{const q=wall(-92),e=st[LU].x;return{p:V(q[0]+2.6-u*.6,e.y-.1+u*.5,q[1]+2.5),t:V(e.x,e.y+.72-.25*u,e.z),f:46}},
 act(t,T){const u=clamp(t/3.0),Y=-84-11.5*(1-(1-u)*(1-u)),q=wall(-95.5),q0=wall(-84),e=sst(.2,1,u),c=V(lerp(q0[0],q[0],e),Y+.10*Math.sin(t*2.2)*sst(2.5,3.5,t),lerp(q0[1],q[1],e)),v=9.5*(1-u);const r=sst(.7,2.4,t);fly(LU,c,PI/2-aY,1.22*(1-r),0,mix(P.fall,P.hover,r),{wind:V(0,Math.max(2.2,v),0),look:r>.6?V(c.x+3,c.y-3,c.z+20):null});vortex.set(st[LU].x.clone().add(V(0,.05,0)),.5*sst(1.0,2.8,t));gust.set(c,V(0,1,0),2+v,.35*(1-u))}});
shot({cap:[[n,'Поток ветра подхватил Лу Яна и понёс в сторону соседней вершины.']],min:7,near:.3,sh:10,cut:[3.1],cam:[(t,T,u)=>{const b=toPine(ramp(t/7.4,.3));return{p:b.clone().add(V(4.6,-.6+u,2.4)),t:b.clone().add(V(0,.1,0)),f:42}},(t,T,u)=>{const b=toPine(ramp(t/7.4,.3));return{p:b.clone().add(V(9.5-u*2,3.4-u*1.2,-8.5+u*1.5)),t:b.clone().lerp(V(br.x,br.y,br.z),.03).add(V(0,-.9,0)),f:40}}],
 act(t){const f=x=>toPine(ramp(x/7.4,.3));soar(LU,f,t,P.glide,{lean:.8});vortex.set(st[LU].x.clone().add(V(0,.1,0)),.28);trail.set(f,t,.55,t>3.1?.12:.04,1.0)}});
shot({cap:[[n,'Вскоре юноша уже стоял на ветке старой сосны, росшей над пропастью.']],min:5.6,near:.15,sh:7,wind:[.8,.2,3.5,.8],cam:(t,T,u)=>({p:V(br.x+lerp(6.0,4.2,u),br.y+lerp(2.2,1.0,u),br.z-lerp(3.6,3.0,u)),t:V(br.x-.1,br.y+1.05,br.z+.2),f:40}),
 act(t){const u=clamp(t/1.1),q=V(br.x,br.y+.02,br.z);if(u<1){const p0=q.clone().add(V(4.5,1.6,-4.5));const c=p0.lerp(q,sst(0,1,u)).add(V(0,.6*Math.sin(PI*u),0));put(LU,c,lerp(-.75,PI,sst(.2,1,u)),mix(P.glide,P.crouch,sst(.5,1,u)),{air:1,wind:V(3,0,-3)});vortex.set(c,.25*(1-u))}else put(LU,q,PI,mix(mix(P.crouch,P.branch,.35),P.branch,sst(1.15,1.9,t)),{look:V(2,1,9)})}});
shot({cap:[[n,'Оттолкнувшись от неё, он описал в воздухе широкую дугу и вернулся обратно.']],min:11,near:.2,sh:9,wind:calm,cut:[1.7,4.2,6.9],cam:[(t,T,u)=>({p:V(br.x+3.6,br.y+.7,br.z-3.2),t:V(br.x+.4+u*u*3,br.y+.95+u*u*1.6,br.z+u*u),f:42}),(t,T,u)=>{const g=x=>home(ramp((x-1)/8.3,.2)),b=g(t),v=vel(g,t).normalize(),r=V(-v.z,0,v.x).normalize();return{p:b.clone().addScaledVector(v,-4.6+u*2).addScaledVector(r,3.4).add(V(0,1.5-u,0)),t:b.clone().addScaledVector(v,.8).add(V(0,-.5,0)),f:46}},(t,T,u)=>{const b=home(ramp((t-1)/8.3,.2));const c=V(SG[0]-2.3,1.05,SG[1]-1.2);return{p:c,t:b.clone().sub(c).normalize().lerp(V(.86,.10,.50),.55).multiplyScalar(20).add(c),f:42}},(t,T,u)=>({p:V(1.5,1.5,6.9),t:V(lerp(4.6,YP[0],sst(0,.5,u)),lerp(3.2,1.0,sst(0,.5,u)),lerp(11.5,YP[1],sst(0,.5,u))),f:42})],
 act(t){const f=x=>home(ramp((x-1)/8.3,.2)),t9=9.3;if(t<1)put(LU,V(br.x,br.y+.02,br.z),PI-1.0*sst(.1,.8,t),mix(P.branch,P.crouch,sst(.05,.75,t)),{hard:0});else if(t<t9){soar(LU,f,t,mix(P.glide,P.crouch,sst(8.6,9.3,t)),{lean:.75*(1-sst(8.2,9.2,t))});trail.set(f,t,.55*(1-sst(8.6,9.2,t)),t>4.2&&t<6.9?.16:.04,1.2);vortex.set(st[LU].x.clone().add(V(0,.05,0)),.25*(1-sst(8.9,9.3,t)))}else{const y0=Math.atan2(YP[0]-56,YP[1]-16);flat(LU,YP,lerp(y0+2*PI,yawTo(YP,SG)+2*PI,0),mix(mix(P.crouch,P.stand,.2),P.stand,sst(9.45,10.2,t)),{look:look(SU),face:{smile:.35}})}
  if(t>1.7){flat(SU,SG,yawTo(SG,t>1.7&&t<8?[f(t).x,f(t).z]:YP),P.stand,{look:look(LU),face:{wide:.8,smile:.6,open:.25,browUp:.6}});flat(LO,LP,t<8?.7:yawTo(LP,YP),P.back,{look:look(LU),face:{smile:.3}})}}});
/* 7 */
shot({scene:'Естественные потоки',cap:[[n,'Су Чэнь смотрел на него с нескрываемым восхищением.'],[s,'На каком уровне можно этому научиться?'],[l,'При достаточном мастерстве шестого будет достаточно.'],[l,'Лу Ян сейчас находится на седьмом, хотя впервые сумел подняться в воздух ещё прошлой осенью.']],sh:4.5,cam:[on(SU,{a:-.35,d:1.45,y:1.44,f:30,dd:-.25}),on(SU,{a:.4,d:1.6,y:1.42,f:30}),on(LO,{a:.35,d:1.7,y:1.42,f:31}),go([4.9,1.6,8.0],[2.0,1.2,11.4],40,[5.2,1.6,8.2],[2.4,1.2,11.4],37)],
 act(t,T){others({pose:T.i==3?mk({hR:[-.42,-.16,.26],eR:[-.7,-1,-.2],wR:[-.7,.1,.6,.2,1,.1,.9],cR:[.1,.1,.12,.18,.25]},P.back):P.beard,ll:T.i==3&&t<T.a[3]+2?LU:SU,yo:{face:{smile:T.i==3?.4:.1}}});const f=st[SU].o;f.look=T.i<2?(T.i==0?look(LU):look(LO)):look(LO);f.face={wide:.6,smile:.8,browUp:.5}}});
shot({cap:[[n,'Старейшина Ло подвёл его к невысокой каменной ограде.']],min:5.2,sh:7,cam:go([6.6,1.6,14.0],[4.9,.95,9.4],36,[8.6,1.6,12.8],[7.3,.95,8.0],36),act(t){const a=way([[3.6,10.3],[5.4,9.7],[7.0,8.9],FL],null,oS),b=way([[2.3,9.6],[4.0,9.7],[6.0,9.2],[7.4,8.0],FS],null,oS);walk(LO,a,U(t,-1.0,a.N,1.75),P.back,{swing:0});walk(SU,b,U(t,-.9,b.N,1.85),P.stand,{look:look(LO)});flat(LU,YP,yawTo(YP,FS),P.stand,{look:look(SU)})}});
shot({cap:[[l,'Ты наверняка слышал о культиваторах Формирования Основания, способных передвигаться по воздуху без помощи духовного оружия.'],[l,'На самом деле на ранних этапах даже для них подобное путешествие обходится довольно дорого.'],[l,'Если же научиться пользоваться естественными потоками ветра, расход духовной энергии можно сократить в несколько раз.']],sh:4.5,gust:.25,cam:[go([5.6,1.75,5.4],[9.4,1.05,8.4],36,[5.3,1.7,6.0],[9.3,1.05,8.2],34),on(LO,{a:.15,d:1.65,y:1.42,f:31,da:-.3}),on(LO,{a:-.65,d:2.3,y:1.35,h:.1,f:34,da:.3})],
 act(t,T){fence({ly:oS-.35,sy:oS+.25,lp:T.i==1?P.beard:T.i==2?mk({hR:[-.42,-.02+.05*Math.sin(t*1.4),.30+.05*Math.sin(t*.9)],eR:[-.6,-1,-.2],wR:[-.5,.2,.8,0,-1,.2,.95],cR:[.1,.06,.08,.12,.2]},P.back):P.palm,lo:{look:T.i==1?look(SU):V(60,2,60)}});st[SU].o.look=T.i==0&&t<3?V(60,2,50):look(LO)}});
shot({cap:[[n,'Он повернулся и указал на лестницу, по которой поднялся Су Чэнь.'],[l,'Покойный владелец твоей книги провёл здесь сорок лет. За это время ему удалось создать три разновидности Шагов По Ветру.'],[l,'Ты изучил одну из них, причём довольно любопытным образом.'],[s,'Что вы имеете в виду?']],sh:6,cam:[go([6.0,1.65,4.0],[8.2,1.1,7.4],40,[6.3,1.6,3.6],[8.5,1.1,7.2],40),(t,T,u)=>({p:V(20.5-u*1.2,3.6-u*.6,5.6),t:V(15.6,-1.5,-.9),f:42}),on(LO,{a:.5,d:1.7,y:1.42,f:31}),on(SU,{a:-.45,d:1.5,y:1.42,f:30})],
 act(t,T){const y1=yawTo(FL,[STAIR.x,STAIR.z]),yy=oS-.35+wrap(y1-oS+.35)*1;const pt=T.i<2&&t>.9;const d=STAIR.clone().sub(V(FL[0],1.35,FL[1])),q=t>T.a[2]?wrap(yawTo(FL,FS)-y1):0;const pa=spot(FL,oS-.35,yy),pb=spot(FL,y1,yawTo(FL,FS));const c=Math.cos(-y1),z=Math.sin(-y1);
  fence({lu:0,sy:T.i<2?yawTo(FS,[STAIR.x,STAIR.z])+.1:yawTo(FS,FL)});const lp=pt?point(P.back,'R',[-.12,-.10,1]):T.i==2?P.beard:P.back,o={look:pt?STAIR:look(SU),face:{smile:T.i==2?.4:0}};T.i<2?walk(LO,pa,U(t,.1,2,1.7),lp,{...o,swing:0}):walk(LO,pb,U(t,T.a[2],2,1.9),lp,{...o,swing:0});st[SU].o.look=T.i<2?STAIR:look(LO);if(T.i==3)st[SU].o.face={browUp:.6,wide:.3}}});
shot({cap:[[l,'Все семь исправлений сделаны правильно. Вот только последние два движения предназначались для культиваторов, уже научившихся ощущать воздушные потоки.'],[l,'Обычно их изучали после шестого уровня. Мне интересно, как тебе удалось добиться результата на третьем.']],sh:4.5,cam:[on(LO,{a:.45,d:1.7,y:1.42,f:31,da:-.15}),go([5.4,1.7,8.8],[9.0,1.15,7.4],36,[5.6,1.65,8.4],[9.0,1.2,7.4],33)],act(t,T){fence({ly:yawTo(FL,FS),sy:yawTo(FS,FL),lp:T.i==0?(T.u<.4?mk({cR:[.8,0,.02,1,1]},P.five):P.palm):P.beard,lo:{face:{browUp:T.i?.5:.1,smile:T.i?.3:0}},so:{face:T.i?{wide:.3}:{}}})}});
/* 8 */
const mem8={sep:1,mem:1,sh:7,wind:[.6,.3,.8,.3],near:.1};
shot({...mem8,scene:'Бамбуковые шесты',cap:[[n,'Су Чэнь припомнил многочисленные столкновения с бамбуковыми шестами.']],min:10.4,cut:[3.7,7.1],cam:[go([-4.6,MY+1.25,-1.55],[-.1,MY+.95,-1.45],42,[-4.0,MY+1.05,-1.5],[0,MY+.72,-1.5],38),go([6.9,MY+1.35,-.05],[2.4,MY+.95,-.05],42,[6.4,MY+1.0,0],[2.4,MY+.62,.05],37),go([-3.9,MY+1.2,.05],[-.2,MY+.65,0],36,[-3.4,MY+1.35,0],[-.2,MY+.95,0],33)],
 act(t){const F={open:.4,browSad:.8,wide:.5};const sway=(p,q,w,dx,dz)=>{if(w<0||p!==q)return[0,0];const a=.16*Math.exp(-w*1.7)*Math.cos(w*11);return[a*dz,-a*dx]};
  if(t<3.7){const e=[hitA.x+.02,hitA.z-.27],pa=mway([[-1.0,-6],[-.85,-3.75],[-.05,-2.25],e],null,0,.86),t1=took(pa.N,3.3)-.35,w=t-t1;if(w<0)walk(SU,pa,Math.min(pa.N,U(t,-.4,pa.N,3.3)),P.run,{run:1});else{const b=sst(0,.65,w);put(SU,V(e[0]-.1*b,MY,e[1]-.75*b),.0+.25*b,mix(mk({hL:[.22,.02,.30],hR:[-.2,.05,.30],sp:[-.15,0,0],hd:[-.3,0,0]},P.stand),P.sprawl,sst(.12,.62,w)),{face:F,air:0})}W.setPoles(p=>sway(p,hitA,w,.0,1))}
  else if(t<7.1){const g=t-3.7,e=[hitB.x-.10,hitB.z-.27],pa=mway([[.9,-5.4],[.85,-3.75],[1.7,-2.25],[2.5,-.8],e],null,.2,.86),t1=took(pa.N,3.2)-.35,w=g-t1;if(w<0)walk(SU,pa,Math.min(pa.N,U(g,-.4,pa.N,3.2)),P.run,{run:1});else{const b=sst(0,.7,w);put(SU,V(e[0]-.15*b,MY,e[1]-.45*b),.2+.9*b,mix(mk({sp:[0,.4,-.25],hR:[-.4,.2,.2],hL:[.3,.05,.25]},P.stand),P.knees,sst(.1,.6,w)),{face:F})}W.setPoles(p=>sway(p,hitB,w,1,.3))}
  else{const g=t-7.1;const u=sst(1.0,2.4,g);put(SU,V(-.2,MY,0),-1.05,mix(P.sprawl,P.brace,u),{face:{browDown:.9*sst(.4,1.2,g),open:.2},look:V(-6,MY+1.4,3)});W.setPoles(()=>[0,0])}}});
shot({...mem8,cap:[[s,'Я тренировался до тех пор, пока не перестал падать при изменении направления.']],min:6.4,mute:1,cam:(t,T,u)=>{const b=st[SU].x;return{p:V(1.5-u*1.2,MY+4.3-u*1.6,lerp(4.2,10.2,u)),t:V(lerp(b.x,.4,.3),MY+.80,b.z+.2),f:30}},act(t){const pa=mway([[0,-6.0],[.85,-3.75],[0,-2.25],[-.85,-.75],[0,.75],[.85,2.25],[1.7,3.75],[1.0,5.1],[.5,6.2]],null,0,.84);walk(SU,pa,U(t,-.2,pa.N,3.0),P.run,{run:1,face:{browDown:.4,smile:.25*sst(4,5,t)},look:V(pa.at(clamp(t*2.7+2,0,pa.N)).x,MY+1.2,pa.at(clamp(t*2.7+2,0,pa.N)).z+2)});qi.set(AC[SU],.35,V(0,0,-2));W.setPoles(()=>[0,0])}});
shot({cap:[[s,'До сегодняшнего дня мне вообще не было известно, что при этом нужно ощущать ветер.'],[l,'Тогда попробуем кое-что выяснить.']],sh:4.5,cam:[on(SU,{a:-.4,d:1.55,y:1.42,f:30,da:.15}),on(LO,{a:.4,d:1.6,y:1.42,f:30})],act(t,T){fence({ly:yawTo(FL,FS),sy:yawTo(FS,FL),sp:T.i==0?mk({hR:[-.24,-.22,.34],wR:[.1,.2,1,.3,1,0,.9],cR:[.1,.15,.2,.2,.3]}):P.stand,lp:T.i?P.beard:P.back,lo:{face:{smile:T.i?.4:0,browUp:T.i?.3:0}},so:{face:{browSad:.4}}})}});
/* 9 */
const HL=p=>AC[SU].root.localToWorld(V(...p)); // point near Su Chen in his own frame
const blind=(t,a,o={})=>{put(SU,V(BS[0],G(...BS),BS[1]),bY,o.sp||P.stand,{face:o.face,look:o.look});band.wrap(a,t,o.w)};
const tie=(t,a,near=1)=>{const e=band.ends(Math.max(.18,a)),b=V(Math.sin(bY),0,Math.cos(bY)),h=e.map((p,i)=>p.addScaledVector(b,.035*(1-a)*1.6-.06*a).add(V(0,-.02,0)));put(LO,V(BL[0],G(...BL),BL[1]),bY,mk({hL:[.20,.12,.42],hR:[-.20,.12,.42],eL:[1,-.45,-.1],eR:[-1,-.45,-.1],wL:[-.35,.4,1,-1,0,0,.6],wR:[.35,.4,1,1,0,0,.6],cL:[.5,.7,.8,.85,.9],cR:[.5,.7,.8,.85,.9],hwL:[h[0].x,h[0].y,h[0].z,near],hwR:[h[1].x,h[1].y,h[1].z,near],sp:[.10,0,0]}),{look:at(AC[SU],'head').add(V(0,.05,0)),hard:1})};
const LW=[BS[0]-Math.sin(bY)*1.0-Math.cos(bY)*-1.05,BS[1]-Math.cos(bY)*1.0+Math.sin(bY)*-1.05];
const watch=(o={})=>{flat(LO,LW,yawTo(LW,BS),o.lp||P.back,{look:look(SU),...o});flat(LU,YF,yawTo(YF,BS),P.stand,{look:look(SU)})};
const cF=o=>on(SU,{a:.35,d:1.7,y:1.42,h:.02,f:32,...o});
shot({scene:'Чёрная повязка',cap:[[n,'Старейшина Ло попросил его встать возле каменной ограды'],[n,'и закрыл ему глаза полоской чёрной ткани.']],min:8.4,cut:[3.6],sh:4,cam:[go([4.9,1.7,5.6],[9.0,1.0,6.8],38,[5.3,1.6,5.2],[8.9,1.05,6.4],35),cF({a:.55,d:1.5,f:32,da:-.25})],
 act(t){const w=t-3.6;if(w<0){const m=sst(.9,2.3,t);flat(SU,[lerp(FS[0],BS[0],m),lerp(FS[1],BS[1],m)],t<.7?yawTo(FS,FL):bY,P.stand,{look:t<.7?look(LO):null});const pb=way([FL,BL],yawTo(FL,FS),bY,.55);walk(LO,pb,U(t,1.1,pb.N,1.5),t<1.2?P.palm:P.stand,{look:look(SU)});flat(LU,YF,yawTo(YF,BS),P.stand,{look:look(SU)});band.wrap(0,t)}
  else{const a=lerp(.22,1,sst(.9,3.0,w));blind(t,a,{face:{blink:sst(.2,.7,w)}});tie(t,a,1-sst(4.0,4.6,w));flat(LU,YF,yawTo(YF,BS),P.stand,{look:look(SU)})}}});
const puff=(p,d,op,k=1.8)=>{const w=V(...d).applyQuaternion(AC[SU].root.quaternion);breeze.set(HL(p),w,k,op)};
shot({cap:[[n,'Через несколько мгновений юноша почувствовал возле лица лёгкое дуновение.'],[l,'Укажи направление.'],[n,'Су Чэнь поднял руку справа.']],sh:3.5,wind:t=>[-Math.cos(bY)*-1,-Math.sin(bY),2.6*sst(1,2,t),.3],cam:[cF({a:.15,d:.95,y:1.5,f:33,dd:.12}),on(LO,{a:.35,d:1.7,y:1.42,f:31}),cF({a:.25,d:2.7,y:1.25,f:35})],
 act(t,T){const p=sst(T.a[2]+.2,T.a[2]+1,t)>.1;blind(t,1,{w:1.3,sp:p?point(P.stand,'R',[-1,.12,.22]):mk({hd:[-.05,-.12*sst(1.5,2.5,t),0]}),face:{browUp:.5*sst(1.2,2,t),open:.1}});watch({lp:mk({hR:[-.30,-.02,.34],eR:[-.6,-1,-.2],wR:[-.1,.5,1,0,-1,.5,.95],cR:[.1,.05,.05,.1,.15]},P.back)});puff([0,1.56,.12],[1,0,-.15],.85*sst(.8,1.6,t))}});
shot({cap:[[n,'Ветер переменился. Теперь он ощущался возле левого плеча,'],[n,'затем коснулся волос на затылке.']],min:8,sh:3,wind:(t,T)=>{const w=V(...(T.i?[.15,0,1]:[-1,0,.1])).applyAxisAngle(UP,bY);return[w.x,w.z,T.i?3.6:3,.3,T.i?1.6:0]},cam:[cF({a:.75,d:1.35,y:1.42,f:32,da:.25}),cF({a:2.35,d:1.25,y:1.45,h:.12,f:31,da:.35})],
 act(t,T){blind(t,1,{w:1.5,sp:T.i==0?(t>1.8?point(P.stand,'R',[-.2,.1,1]):mk({hd:[0,.18,0]})):t>T.a[1]+2?point(P.stand,'L',[1,.1,.3]):mk({hd:[.18,0,0]}),face:{browDown:.4,purse:.3}});watch({lp:mk({hR:[-.30,.0,.36],eR:[-.6,-1,-.2],wR:[-.1,.5,1,0,-1,.5,.95],cR:[.1,.05,.05,.1,.15]},P.back)});T.i?puff([0,1.52,-.20],[.12,.25,1],.9,1.7):puff([.24,1.36,.03],[-1,.05,.05],.9*sst(.2,.9,t))}});
const TRY=[[[0,1.5,.2],[0,0,-1],'R',[-.9,.1,.4],.35],[[-.2,1.45,0],[1,0,0],'R',[-1,.1,.1],-.5],[[.2,1.5,0],[-1,0,0],'L',[.3,.1,1],.9],[[0,1.5,-.2],[0,0,1],'R',[-.3,.1,1],.1],[[0,1.62,.1],[0,-1,-.3],'L',[1,.1,.2],-.75],[[.15,1.5,.15],[-.7,0,-.7],'L',[.7,.1,.7],.5]];
shot({cap:[[n,'После десятка попыток старейшина снял повязку.']],min:10.6,sh:3.5,cut:TRY.slice(1).map((_,i)=>(i+1)*.95).concat(5.7),wind:(t)=>{const k=TRY[Math.min(5,t/.95|0)],w=V(...k[1]).applyAxisAngle(UP,bY);return[w.x,w.z,t<5.7?2.6:1.2,.2]},cam:TRY.map(k=>cF({a:k[4],d:1.9,y:1.35,f:33})).concat(cF({a:.5,d:1.5,f:32,da:-.35})),
 act(t){const i=t/.95|0;if(i<6){const k=TRY[i];blind(t,1,{w:1.4,sp:t%.95>.28?point(P.stand,k[2],k[3]):P.stand,face:{browDown:.5,purse:.3}});watch();puff(k[0],k[1],.9)}else{const w=t-5.7,a=lerp(1,.18,sst(1.2,2.7,w)),off=w>3.0;blind(t,off?0:a,{face:{blink:1-sst(2.4,3.1,w)*.95+.3*bump(w,3.4,3.5,3.55,3.7),browDown:.4*bump(w,2.6,3,3.6,4.3)}});band.m.visible=!off;strip.set(w>2.9?AC[LO]:null,t);tie(t,a,sst(.3,1.0,w)*(1-sst(3.1,3.6,w)));flat(LU,YF,yawTo(YF,BS),P.stand,{look:look(SU)})}}});
const HS=mk({hR:[-.20,-.36,.24],eR:[-1,-.3,-.4],wR:[.25,-.35,.9,.9,0,-.2,.8],cR:[.5,.8,.85,.9,.9],hL:P.back.hL,eL:P.back.eL,wL:P.back.wL,cL:P.back.cL});
const after=(T,o={})=>{strip.set(o.st?AC[LO]:null,t);flat(SU,BS,yawTo(BS,LW),o.sp||P.stand,{look:look(LO),...(o.so||{})});flat(LO,LW,yawTo(LW,BS),o.lp||P.back,{look:look(SU),...(o.lo||{})});flat(LU,YF,yawTo(YF,BS),P.stand,{look:look(LO)})};
shot({cap:[[l,'Из двенадцати раз ты правильно определил направление только в четырёх случаях.'],[l,'У обыкновенного человека результат оказался бы примерно таким же.'],[n,'В голосе старейшины слышалось некоторое разочарование.']],sh:4,cam:[on(LO,{a:.3,d:1.75,y:1.38,f:33,da:-.15}),(t,T,u)=>{const c=on(LO,{a:-.62,d:3.0,y:1.3,h:.15,f:35})(t,T,u);return c},on(LO,{a:.3,d:1.35,y:1.45,f:30,dd:-.15})],act(t,T){after(T,{st:1,lp:T.i==0?mk({cL:[1,.02,.02,.02,.04],hL:[.17,.02,.36],eL:[.6,-1,-.1],wL:[.05,1,.05,0,0,1,1],hR:HS.hR,eR:HS.eR,wR:HS.wR,cR:HS.cR}):T.i==1?HS:mk({hd:[.12,0,0]},HS),lo:{face:{browSad:T.i==2?.9:.35,frown:T.i==2?.8:.2},look:T.i==2&&t>T.a[2]+.8?V(LW[0]+2,.3,LW[1]):look(SU)},so:{face:{browSad:.3}}})}});
shot({cap:[[n,'Су Чэнь тоже немного расстроился.']],min:3.4,sh:3,cam:on(SU,{a:.42,d:1.35,y:1.40,h:-.24,f:29,dd:-.15}),act(t,T){after(T,{sp:mix(P.stand,P.sad,sst(.2,.8,t)),so:{look:t>.5?V(BS[0]-.6,.85,BS[1]-.4):look(LO),face:{browSad:1,frown:.8}}})}});
const dream=bez([-28,-6,64],[10,14,72],[46,20,50],[52,6,4]);
shot({cap:[[n,'Увидев, как Лу Ян свободно передвигался между вершинами, он уже успел представить, насколько приятно будет однажды самому путешествовать подобным образом.']],near:.3,sh:9,dream:1,cut:[4.4],cam:[(t,T,u)=>{const b=dream(ramp(t/T.d,.1));return{p:b.clone().add(V(3.4-u*1.2,.9,3.0+u)),t:b.clone().add(V(0,.1,0)),f:42}},(t,T,u)=>{const b=dream(ramp(t/T.d,.1));return{p:V(26,20,4),t:b.clone().lerp(V(30,8,50),.3),f:34}}],act(t,T){const f=x=>dream(ramp(x/T.d,.1));soar(SU,f,t,P.glide,{lean:.85,face:{smile:1,wide:.3}});vortex.set(st[SU].x.clone().add(V(0,.1,0)),.25);trail.set(f,t,.6,t>4.4?.12:.04,1.1)}});
shot({cap:[[l,'Впрочем, моё предложение остаётся в силе.'],[l,'Тебе понадобится больше времени, чтобы освоить основные техники, но с твоей способностью к управлению духовной энергией это вполне возможно.']],post:1.6,sh:4.5,cam:[on(LO,{a:.35,d:1.65,y:1.42,f:31}),(t,T,u)=>on(LO,{a:-.95,d:3.3,y:1.2,h:.35,f:36,da:.3,s:.3})(t,T,u)],act(t,T){const b=t>T.b[1]-.6;after(T,{lp:T.i?P.palm:P.back,lo:{face:{smile:.35}},sp:b?P.bow:P.stand,so:{look:b?null:look(LO),face:{smile:.2}}})}});
/* 10 */
const back=()=>{const p=look(SU),a=Math.atan2(p.z,p.x);return p.add(V(Math.cos(a)*2.2,-.1,Math.sin(a)*2.2+.6))};
const down=(a,b,u,g,o={})=>{walk(SU,steps(a,b),u,P.stand,{lift:.06,swing:.3,...(o.s||{})});walk(LU,steps(a+g,b+g),u-.35,P.stand,{lift:.06,swing:.3,...(o.y||{})})};
const sw=[.1,.8,3.6,.7];
shot({scene:'Предупреждение',cap:[[n,'На обратном пути Су Чэня вызвался проводить Лу Ян.']],min:5,sh:6,wind:sw,cam:(t,T,u)=>{const b=st[LU].x,a=Math.atan2(b.z,b.x)-.02;return{p:V(b.x+Math.cos(a)*5.6,b.y+2.3-u*.5,b.z+Math.sin(a)*5.6-1.6),t:V(b.x,b.y+1.15,b.z+.45),f:38}},act(t){down(101,112,-.4+t*1.7,3)}});
shot({cap:[[n,'Когда они спустились на несколько десятков чжанов, старший ученик неожиданно спросил:'],[y,'Младший брат Су, ты действительно собираешься принять предложение моего наставника?'],[s,'Пока не решил. А почему ты спрашиваешь?']],sh:5,wind:sw,cam:[aside(SU,9.5,3.2,36,-1.0,-.3),aside(LU,2.3,1.45,33,.75,1.4),aside(SU,2.3,1.35,33,1.0,1.42)],
 act(t,T){const u=Math.min(-.3+t*1.05,20);down(136,156,u,3,{y:{look:T.i?back():null},s:{look:T.i?look(LU):null}});}});
shot({cap:[[n,'Лу Ян посмотрел вверх, проверяя, не наблюдает ли за ними старейшина.']],min:5,sh:5,wind:sw,cut:[2.7],cam:[aside(LU,1.9,1.15,34,-.9,1.42),(t,T,u)=>{const a=step(155,0),o=V(Math.cos(a.t),0,Math.sin(a.t));return{p:V(31,-13-u*.6,8.5),t:V(14.2,.2,.2),f:30}}],act(t){const i=step(158,1),j=step(155,0);put(LU,V(i.x,i.y,i.z),i.yaw,P.stand,{fl:3,look:t>.6?V(12,6,2):look(SU),face:{browDown:.4}});put(SU,V(j.x,j.y,j.z),j.yaw,P.stand,{fl:3,look:look(LU)})}});
shot({cap:[[y,'Через три месяца наставник собирается отправиться в уединение.'],[y,'Старший брат, которому он поручит наше обучение, в прошлом году потерял троих учеников в пещере духовного ветра.'],[y,'Если тебя интересуют только техники, я бы посоветовал найти другой способ их получить.']],sh:5,wind:sw,cam:[aside(LU,2.2,1.42,33,.85,1.4),aside(SU,2.2,1.35,31,1.1,1.42),aside(LU,3.2,1.5,36,1.3,1.25)],
 act(t,T){const u=Math.min(-.3+t*.95,17);down(134,151,u,3,{y:{look:back(),face:{browSad:.5}},s:{look:look(LU),face:T.i?{wide:.6,browSad:.5,open:.1}:{}}})}});
const Si=step(150,0,-.10),Yi=step(153,1,-.02);
const pair=(o={})=>{put(SU,V(Si.x,Si.y,Si.z),Si.yaw,o.sp||P.stand,{fl:3,look:look(LU),...(o.so||{})});put(LU,V(Yi.x,Yi.y,Yi.z),Yi.yaw,o.yp||P.stand,{fl:3,look:look(SU),...(o.yo||{})})};
shot({cap:[[n,'Су Чэнь остановился на ступени.'],[s,'А зачем ты мне об этом рассказываешь?'],[y,'Когда я поступал, меня никто не предупредил.']],sh:4,wind:sw,cam:[aside(SU,3.0,.7,35,.9,.85),aside(SU,2.0,1.4,31,1.1,1.44),(t,T,u)=>aside(LU,1.9-u*.25,1.45,31,-.95,1.45)(t,T,u)],
 act(t,T){const a=steps(147,150,-.10),b=steps(150,153,-.02),turn={...b,N:5,at:j=>j<=3?b.at(j):{...b.at(3),yaw:b.at(3).yaw+wrap(PI*.98*clamp((j-3)/2))}};walk(SU,a,U(t,-1.4,3,1.5),P.stand,{lift:.06,look:look(LU),face:{browDown:.3,browSad:.3}});walk(LU,turn,U(t,-1.2,5,1.5),P.stand,{lift:.06,look:t>1.2?look(SU):null,face:T.i==2?{browSad:.8,frown:.3}:{}})}});
// right foot one step up, robe gathered in the left hand, trouser leg drawn up with the right
const show=(h,k)=>mix(P.stand,mk({hip:[.02,-.05,-.02],sp:[.34,-.10,0],hd:[.10,0,0],fR:[.05,RISE*2/AC[1].k,.50,0,-.10],fL:[-.05,0,-.02,0,.16],kR:[-.18,0,1],hL:[.16,-.36,.30],eL:[1,-.2,-.4],wL:[-.6,-.6,.4,-.3,0,-1,.8],cL:[.7,.85,.9,.9,.95],hR:[-.17,lerp(-.60,-.38,k),lerp(.44,.36,k)],eR:[-1,.1,-.3],wR:[.1,-1,.35,.6,0,-1,.8],cR:[.55,.7,.75,.8,.85]}),h);
const reveal=(t,h,k)=>{pair({yp:show(h,k),yo:{look:h>.4&&k<.95?at(AC[1],'lowerleg01.R'):look(SU),grab:h,face:{browSad:.5}},so:{look:h>.5?at(AC[1],'lowerleg02.R'):look(LU),face:{wide:.7*k,browSad:.8*k,open:.15*k}}});AC[1].lift(k)};
shot({cap:[[n,'Молодой человек приподнял край правой штанины.']],min:5.4,sh:3.5,wind:[.1,.8,1.6,.4],cam:(t,T,u)=>{const b=st[LU].x,a=Math.atan2(b.z,b.x);return{p:V(b.x+Math.cos(a)*lerp(2.5,1.9,u),b.y+lerp(1.15,.75,u),b.z+Math.sin(a)*2-1.35),t:V(b.x,b.y+lerp(.95,.62,u),b.z-.18),f:38}},act(t){reveal(t,sst(.3,1.6,t),sst(2.0,4.3,t))}});
shot({cap:[[n,'Начиная от колена, его нога была покрыта многочисленными мелкими шрамами.'],[n,'Некоторые тянулись так глубоко, что кожа возле них приобрела нездоровый фиолетовый оттенок.']],post:2.6,out:1.6,sh:2.2,wind:[.1,.8,1.2,.3],cam:[(t,T,u)=>{const q=at(AC[1],'lowerleg01.R'),b=at(AC[1],'foot.R'),a=Math.atan2(b.z,b.x);return{p:q.clone().add(V(Math.cos(a)*.75,.10-u*.25,-.72)),t:q.clone().lerp(b,.25+u*.35),f:34}},(t,T,u)=>{const q=at(AC[1],'lowerleg01.R'),b=at(AC[1],'foot.R'),a=Math.atan2(b.z,b.x);return{p:q.clone().lerp(b,.4).add(V(Math.cos(a)*lerp(.42,.95,sst(.55,1,u)),lerp(.02,.45,sst(.55,1,u)),-.42-.5*sst(.55,1,u))),t:q.clone().lerp(b,.42).add(V(0,.25*sst(.55,1,u),0)),f:34}}],act(t){reveal(t,1,1)}});

// ---- timing: long enough to read every line
const WHO={s:SU,y:LU,l:LO},NAME={s:'Су Чэнь',y:'Лу Ян',l:'Старейшина Ло'};
let total=0;for(const q of Q){q.cap=q.cap||[];let t=q.pre??.15;q.a=[];q.b=[];for(const c of q.cap){q.a.push(t);t+=Math.max(1.5,c[1].length/17+.75);q.b.push(t);t+=.12}q.d=Math.max(q.min||0,t+(q.post??.25));if(q.cap.length)q.b[q.b.length-1]=Math.max(q.b.at(-1),q.d-(q.post??.25));q.t0=total;total+=q.d}
const cutsOf=q=>q.cut?[0,...q.cut]:Array.isArray(q.cam)?q.a.map((x,i)=>i?x-.06:0):[0];

// ---- engine
let si=0,t=0,clock=0,playing=false,seed=0;const T={},wv=V();let wnd=calm,camNow={p:V(),t:V(),f:30},cloudAt=V(1e9,0,0);
let gk=1;const windAt=(x,y,z,o)=>{const[a,b,s,g,up=0]=wnd,k=s*gk,q=n3(x*1.3-clock*2.6,y*1.3,z*1.3+clock)*s*.55;return o.set(a*k+q*b,up*s*.5+q*.35,b*k-q*a)};
const REST=[{browSad:.45,browUp:.18,smile:.12},{browSad:.40,browUp:.22,smile:.05},{browUp:.1,smile:.08},{smile:.05,browUp:.12}];
const play=(q,first)=>{// one simulation step of shot q at local time t
 T.d=q.d;T.a=q.a;T.b=q.b;let i=0;while(i<q.cap.length-1&&t>=q.a[i+1])i++;T.i=i;T.u=q.cap.length?clamp((t-q.a[i])/(q.b[i]-q.a[i])):0;const c=q.cap[i],sp=c&&!q.mute&&t>q.a[i]&&t<q.b[i]-.45?WHO[c[0]]:undefined;T.sp=c?WHO[c[0]]:undefined;
 const w=typeof q.wind=='function'?q.wind(t,T):q.wind||calm;wnd=w;gk=.72+.22*Math.sin(clock*1.7)+1.1*w[3]*Math.max(0,n3(clock*.62,4.2));const wd=Math.hypot(w[0],w[1])||1;
 gust.set(V(0,-999,0),UP,1,0);breeze.set(V(0,-999,0),UP,1,0);qi.set(AC[0],0);vortex.set(V(),0);trail.off();pebbles.set(V(),UP,0);band.wrap(0,0);strip.set(null);for(const s of st){s.was=s.on;s.on=0}
 q.act(t,T);
 for(let k=0;k<st.length;k++){const s=st[k],A=AC[k],o=s.o;if(!s.on){if(A.visible)A.show(false);continue}
  const hop=A.root.position.distanceTo(s.x),jump=!s.was||hop>(o.air?1.2:.35)||first&&(A.root.quaternion.angleTo(s.q)>.8||!!o.air!=!!s.air);
  // people standing or sitting turn, they do not snap round
  const fresh=jump||seed||s.air||o.air;let rest=0;if(fresh||o.walk){s.cy=s.yw;s.vy=0}else{rest=wrap(s.yw-s.cy);s.vy+=clamp(clamp(rest*3.4,-2.3,2.3)-s.vy,-.13,.13);s.cy=wrap(s.cy+s.vy/60)}if(!o.air&&!o.q)s.q.setFromAxisAngle(UP,s.cy);s.air=o.air;A.root.position.copy(s.x);A.root.quaternion.copy(s.q);A.root.updateMatrixWorld(true);if(!A.visible)A.show(true);
  // springs for the upper body, gaze and face
  const p=mk({},s.pose),h=1/60,talk=sp===k,ta=talk?1:0;p.sp[2]+=.012*Math.sin(clock*.6+k*2);p.hd[1]+=.03*Math.sin(clock*.47+k);if(talk){p.hd[0]+=.05*Math.sin(clock*4.3)*Math.sin(clock*1.1);p.hR[1]+=.018*Math.sin(clock*3.1);p.hR[0]+=.014*Math.sin(clock*2.3)}
  /* the head leads a turn, the shoulders follow */if(!o.air&&!o.walk){if(!o.look)p.hd[1]+=clamp(rest*.45,-.55,.55);p.sp[1]+=clamp(rest*.25,-.3,.3)}
  if(!s.S||jump||seed){s.S={};for(const x of SM)s.S[x]={x:p[x].slice(),v:p[x].map(()=>0)};s.lk=o.look?o.look.clone():null;s.lw=o.look?1:0}
  const om=o.hard?26:7.5;for(const x of SM){const a=s.S[x];if(x[1]=='w'&&p[x][3]>0){a.x=p[x].slice();a.v.fill(0);continue}for(let e=0;e<a.x.length;e++){a.v[e]+=(om*om*(p[x][e]-a.x[e])-2*om*a.v[e])*h;a.x[e]+=a.v[e]*h}p[x]=a.x.slice()}
  if(o.add)for(const x in o.add)o.add[x].forEach((v,e)=>p[x][e]+=v);
  if(!o.air&&!o.walk){if(p.hip[1]>-.1){const a=Math.sin(clock*.5+k*2.1);p.hip[0]+=.010*a;p.pr[2]+=.012*a;p.sp[2]-=.014*a}}
  if(o.air)s.F=null;else if(o.walk){const F=s.F,c=Math.cos(s.cy),n=Math.sin(s.cy),G={};for(const e of'LR'){const f=p['f'+e],an=A.ankle[e],x=an.x+f[0]*A.k,z=an.z+f[2]*A.k,w={x:s.x.x+c*x+n*z,z:s.x.z-n*x+c*z,yaw:s.cy+f[4],v:1,y:s.x.y},q=F?.[e];/* what is left of the standing place fades while the foot is in the air */let d=fresh||!q?[0,0,0]:q.d||[q.x-w.x,q.z-w.z,wrap(q.yaw-w.yaw)];if(f[1]>.012)d=d.map(x=>x*.86);w.d=d;G[e]=w;f[0]+=(c*d[0]-n*d[1])/A.k;f[2]+=(n*d[0]+c*d[1])/A.k;f[4]+=d[2]}s.F=G}
  else{if(s.F)for(const e of'LR')if(s.F[e]?.d){const q=s.F[e];q.x+=q.d[0];q.z+=q.d[1];q.yaw+=q.d[2];delete q.d}plant(A,s,p,fresh)}
  if(o.look){s.lk?s.lk.lerp(o.look,1-Math.exp(-h*9)):s.lk=o.look.clone();if(s.lk.distanceTo(o.look)>25)s.lk.copy(o.look);s.lw+=(1-s.lw)*(1-Math.exp(-h*6))}else s.lw*=Math.exp(-h*6);A.look=s.lk;A.lookW=s.lk?s.lw:0;
  const F=A.face,f=o.face||{},bl=((clock+k*1.37)%(3.1+k*.7));for(const x in F){let v=(f[x]||0)+(REST[k][x]||0);if(x=='open'&&talk)v+=.10+.42*Math.abs(Math.sin(clock*8.7+k))*(.45+.55*Math.abs(Math.sin(clock*3.3)));if(x=='purse'&&talk)v+=.35*Math.max(0,Math.sin(clock*5.1));const r=x=='open'||x=='purse'?22:9;F[x]+=(v-F[x])*(1-Math.exp(-h*r))}
  const B=bl<.15?Math.sin(bl/.15*PI):0;F.blink=Math.max(f.blink||0,B);
  if(!o.air)fit(A,p);A.extra=o.seat?[{a:V(0,.23,-.05).applyQuaternion(s.q),b:V(0,.22,-.06).applyQuaternion(s.q),ra:.24,rb:.24}]:null;
  const fl=o.fl,y0=s.x.y;A.floorD=fl!==undefined?.24:.6;A.floor=o.air?null:fl!==undefined?(x,z)=>stairFloor(x,z,fl):()=>y0;
  const wf=o.wind?(x,y,z,v)=>{windAt(x,y,z,v).multiplyScalar(.35).add(o.wind)}:windAt;
  if(k==1&&!o.grab)A.lift(0);A.skirt.grab=[];if(o.grab)gather(A,o.grab);
  if(jump||seed){A.warm(p,clock,wf,small?45:70);if(o.grab)for(let e=0;e<50;e++){gather(A,o.grab);A.stepSim(1/60,wf)}}
  else{A.apply(p,clock);A.stepSim(1/60,wf)}}
 if(st[1].on)W.tassel.rotation.set(.35*Math.sin(clock*3)+.2,0,.62+.3*Math.sin(clock*2.2));
 const g=(q.gust??(w[2]>4?.45:.10));if(!gust.m.visible)gust.set(camNow.t.clone().lerp(camNow.p,.25),V(w[0],0,w[1]),w[2]*1.1,q.sep?0:g*.55);leaves.set(camNow.t,V(w[0]/wd,0,w[1]/wd),w[2],clock,q.near>=1||q.sep?0:clamp(w[2]/9))};
// robe hem held up in the left hand
const gather=(A,h)=>{const K=A.skirt,H=A.wp[BI['wrist.L']].clone().applyQuaternion(A.root.quaternion),f=V(0,0,1).applyQuaternion(A.root.quaternion);A.skirt.grab=[];for(const[i,j,d]of[[42,15,.02],[43,16,0],[0,16,-.02],[1,16,-.04],[41,14,.05],[40,13,.07],[2,15,-.05]]){const b=((j*K.nu+(i+K.nu)%K.nu))*3,q=[K.P[b],K.P[b+1],K.P[b+2]];K.grab.push({k:b/3,x:lerp(q[0],H.x+f.x*.06,h),y:lerp(q[1],H.y-.07+d,h),z:lerp(q[2],H.z+f.z*.06,h),s:.55*h})}};
const val=(x,d)=>x===undefined?d:typeof x=='function'?x(t):x;
let aspect=16/9;
const frame=()=>{const q=Q[si],cs=cutsOf(q);let i=0;while(i<cs.length-1&&t>=cs[i+1])i++;const e=cs[i+1]??q.d,u=clamp((t-cs[i])/(e-cs[i])),c=(Array.isArray(q.cam)?q.cam[Math.min(i,q.cam.length-1)]:q.cam)(t,T,u);
 const hh=.004*Math.min(3,c.p.distanceTo(c.t)*.35);if(!(q.near>=1)){c.p.x+=hh*Math.sin(clock*.9);c.p.y+=hh*Math.sin(clock*1.23+1);c.t.y+=hh*Math.sin(clock*.7+2)}
 cam.near=q.near||.1;cam.far=q.sep?200:20000;cam.fov=2*Math.atan(Math.tan(c.f*PI/360)*clamp(1.62/aspect,1,2.2))*180/PI;cam.aspect=aspect;cam.position.copy(c.p);cam.up.copy(UP);cam.lookAt(c.t);cam.updateProjectionMatrix();camNow=c;
 const sh=q.sh||6,sc=sun.shadow.camera;if(sc.right!=sh){sc.left=sc.bottom=-sh;sc.right=sc.top=sh;sc.near=1;sc.far=160;sc.updateProjectionMatrix()}const fc=c.t.clone();if(fc.distanceTo(c.p)>40&&!(q.sh>12))fc.copy(c.p);const tx=sh*2/sun.shadow.mapSize.x*8;/* snap so shadow edges do not crawl */fc.set(Math.round(fc.x/tx)*tx,Math.round(fc.y/tx)*tx,Math.round(fc.z/tx)*tx);sun.target.position.copy(fc);sun.position.copy(fc).addScaledVector(WORLD.SUN,80);
 scene.fog.density=val(q.fog,.00022);W.cloudMat.uniforms.op.value=val(q.cl,1);W.glint.value=q.gl||.9;W.near.visible=W.far.visible=W.clouds.visible=!q.sep;W.bamboo.visible=!!q.sep;if(cam.position.distanceTo(cloudAt)>12){cloudAt.copy(cam.position);W.sortClouds(cloudAt)}
 qi.u.px.value=R.domElement.height*1.1/Math.tan(cam.fov*PI/360)*.5;W.time.value=clock;AC.forEach((A,k)=>st[k].on&&A.draw());R.render(scene,cam)};

// ---- player
const $=id=>document.getElementById(id),el={sub:$('sub'),who:$('who'),line:$('line'),bar:$('bar'),time:$('time'),pp:$('play'),scene:$('scene'),shade:$('shade'),stage:$('stage'),list:$('list'),menu:$('menu'),intro:$('intro'),start:$('start'),state:$('state')};
let capKey='',lastScene=-1;const scenes=Q.map((q,i)=>q.scene&&{i,name:q.scene,t:q.t0}).filter(Boolean),fmt=x=>`${x/60|0}:${String(Math.floor(x%60)).padStart(2,'0')}`;
const ui=()=>{const q=Q[si],i=q.cap.findIndex((c,k)=>t>=q.a[k]-.02&&t<q.b[k]+.12),k=si+'.'+i;if(k!==capKey){capKey=k;const c=q.cap[i];el.sub.dataset.who=c?c[0]:'';el.who.textContent=c&&NAME[c[0]]||'';el.line.textContent=c?c[1]:''}
 let f=0;if(q.fade)f=1-sst(0,q.fade,t);if(q.out)f=Math.max(f,sst(q.d-q.out,q.d-.1,t));const ds=q.sep?.35:.0;if(q.sep||q.dream)f=Math.max(f,.0);el.shade.style.opacity=f;const l=q.sep?'mem':q.dream?'dream':'';if(el.stage.dataset.look!==l)el.stage.dataset.look=l;
 const now=q.t0+t;if(!dragging){el.bar.value=now}el.bar.style.setProperty('--p',now/total*100+'%');el.time.textContent=`${fmt(now)} / ${fmt(total)}`;el.bar.setAttribute('aria-valuetext',`${fmt(now)}, ${scenes.filter(s=>s.t<=now+.01).at(-1).name}`);
 const s=scenes.filter(s=>s.i<=si).length-1;if(s!==lastScene){lastScene=s;el.scene.textContent=scenes[s].name;[...el.list.children].forEach((x,j)=>x.firstChild.setAttribute('aria-current',j===s?'true':'false'))}};
const seek=(i,x=0)=>{si=clamp(i,0,Q.length-1);t=clamp(x,0,Q[si].d-.01);clock=Q[si].t0+t;seed=1;const q=Q[si];play(q,true);frame();play(q,true);seed=0;frame();ui()};
const seekTime=x=>{x=clamp(x,0,total-.05);let i=0;while(i<Q.length-1&&Q[i+1].t0<=x)i++;seek(i,x-Q[i].t0)};
const setPlay=p=>{playing=p;el.pp.setAttribute('aria-label',p?'Пауза':'Смотреть');el.pp.dataset.on=p?1:0;document.body.classList.toggle('playing',p)};
let dragging=false,last=0,acc=0,ema=16,pr=Math.min(devicePixelRatio||1,small?1.4:1.75),prMax=pr,chk=0;
const size=()=>{const r=el.stage.getBoundingClientRect();aspect=r.width/Math.max(1,r.height);R.setPixelRatio(pr);R.setSize(r.width,r.height,false);if(!playing)frame()};
const loop=now=>{requestAnimationFrame(loop);const dt=Math.min(.1,(now-last)/1000||0);last=now;if(!playing||document.hidden)return;acc+=dt;let k=0;while(acc>=1/60&&k<4){acc-=1/60;k++;t+=1/60;clock+=1/60;let first=false;if(t>=Q[si].d){if(si===Q.length-1){t=Q[si].d-.01;setPlay(false);finish();break}t-=Q[si].d;si++;first=true}play(Q[si],first);if(first){acc=0;last=performance.now();break}}
 // film time follows the wall clock even when a slow device cannot simulate every step
 if(acc>1/30){const x=Math.min(acc,Math.max(0,Q[si].d-t-.02));t+=x;clock+=x;acc=0}
 if(k)frame();ui();ema+=(dt*1000-ema)*.05;if(now-chk>1500){chk=now;const o=pr;if(ema>30)pr=Math.max(.55,pr*.85);else if(ema<18.5&&pr<prMax)pr=Math.min(prMax,pr*1.12);if(o!==pr)size()}};
const finish=()=>{el.intro.hidden=false;el.start.textContent='Смотреть сначала';el.state.textContent='Конец главы';seekPending=true};let seekPending=false;
const begin=()=>{el.intro.hidden=true;if(seekPending){seekPending=false;seek(0)}setPlay(true);el.pp.focus({preventScroll:true})};
const toggle=()=>{if(!el.intro.hidden)return begin();setPlay(!playing)},jumpScene=d=>{const c=scenes.filter(x=>x.i<=si).length-1,back=d<0&&Q[si].t0+t-scenes[c].t>2.5;const s=scenes[clamp(back?c:c+d,0,scenes.length-1)];el.intro.hidden=true;seek(s.i)};
el.bar.max=total;el.start.onclick=begin;el.pp.onclick=toggle;$('prev').onclick=()=>jumpScene(-1);$('next').onclick=()=>jumpScene(1);el.bar.oninput=()=>{dragging=true;el.time.textContent=`${fmt(+el.bar.value)} / ${fmt(total)}`;el.bar.style.setProperty('--p',el.bar.value/total*100+'%')};el.bar.onchange=()=>{dragging=false;el.intro.hidden=true;seekPending=false;seekTime(+el.bar.value)};
scenes.forEach(s=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';const a=document.createElement('span'),c=document.createElement('span');a.textContent=s.name;c.textContent=fmt(s.t);b.append(a,c);b.onclick=()=>{menu(false);el.intro.hidden=true;seekPending=false;seek(s.i);setPlay(true)};li.append(b);el.list.append(li)});
const menu=o=>{el.list.hidden=!o;el.menu.setAttribute('aria-expanded',o)};el.menu.onclick=()=>menu(el.list.hidden);const fs=$('full');if(document.fullscreenEnabled)fs.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});else fs.hidden=true;R.domElement.onclick=()=>el.list.hidden?toggle():menu(false);
addEventListener('keydown',e=>{if(e.target.closest('button,input')&&(e.key===' '||e.key==='Enter'||e.target===el.bar&&e.key.startsWith('Arrow')))return;if(e.key===' '||e.key==='k'){e.preventDefault();toggle()}else if(e.key==='ArrowRight'){seekPending=false;el.intro.hidden=true;seekTime(Q[si].t0+t+5)}else if(e.key==='ArrowLeft'){seekPending=false;el.intro.hidden=true;seekTime(Q[si].t0+t-5)}else if(e.key==='Escape')menu(false)});
new ResizeObserver(size).observe(el.stage);R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();setPlay(false);el.intro.hidden=false;el.state.textContent='Видеокарта прервала показ. Обновите страницу.'});
window.__film={walk,way,put,U,P,Q,total,seek,seekTime,st,T,step:n=>{for(let i=0;i<n;i++){t+=1/60;clock+=1/60;if(t>=Q[si].d){t-=Q[si].d;si=Math.min(si+1,Q.length-1);play(Q[si],true)}else play(Q[si],false)}frame();ui()},frame,get at(){return[si,t]},get playing(){return playing},get pr(){return pr}};
size();seek(0,3.2);W.time.value=clock;t=0;clock=0;el.start.disabled=false;el.state.textContent=`${fmt(total)}, без звука, с титрами`;document.body.classList.add('ready');requestAnimationFrame(loop);
}
