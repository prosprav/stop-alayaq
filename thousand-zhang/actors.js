// Actors: skinned bodies, IK posing, facial morphs, simulated cloth and hair.
{
const T3=THREE,V=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z),Qn=()=>new T3.Quaternion(),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const M=PEOPLE,raw=Uint8Array.from(atob(M.blob),c=>c.charCodeAt(0)).buffer;PEOPLE.blob=null;
const arr=(C,[o,n])=>new C(raw,o,n),BI={};M.bones.forEach((b,i)=>BI[b]=i);
const load=n=>{const t=new T3.Texture(),i=new Image();i.onload=()=>{t.image=i;t.needsUpdate=true};i.src=TEX[n];t.wrapS=t.wrapT=T3.RepeatWrapping;t.anisotropy=8;return t},srgb=t=>(t.colorSpace=T3.SRGBColorSpace,t);
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.anisotropy=8;return t};
const rnd=(s=>()=>(s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296))(1234567);

// ---- shared textures
const tx={skinY:srgb(load('skinY')),skinO:srgb(load('skinO')),eye:srgb(load('eye')),brow:srgb(load('brow')),browO:srgb(load('browO')),lash:srgb(load('lash')),teeth:srgb(load('teeth')),scar:srgb(load('scar')),scarN:load('scarN')};
const weave=canvas(256,256,(g,w,h)=>{const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,a=((x>>1)+(y>>1))%4,n=(rnd()-.5)*26,s=a<2?1:-1;d.data[i]=128+(x%2?22:-22)*s+n;d.data[i+1]=128+(y%2?22:-22)*s+n;d.data[i+2]=235;d.data[i+3]=255}g.putImageData(d,0,0)});
const cloud=(g,x,y,s)=>{g.beginPath();for(const[a,b,r]of[[0,0,1],[1.5,-.5,.75],[-1.5,-.4,.7],[2.7,.1,.45]]){for(let k=0;k<=30;k++){const t=k/30*Math.PI*3.4,q=r*s*(1-k/34);const px=x+a*s+Math.cos(t)*q,py=y+b*s+Math.sin(t)*q;k?g.lineTo(px,py):g.moveTo(px,py)}}g.moveTo(x-3*s,y+s);g.quadraticCurveTo(x,y+1.5*s,x+3.6*s,y+.7*s);g.stroke()};
const trim=(bg,fg,edge)=>srgb(canvas(512,128,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=3.2;g.lineCap='round';for(let i=0;i<4;i++)cloud(g,64+i*128,i%2?78:58,15);g.fillStyle=edge;g.fillRect(0,0,w,7);g.fillRect(0,h-7,w,7);g.globalAlpha=.35;g.fillRect(0,14,w,2);g.fillRect(0,h-16,w,2)}));
const skirtMap=(c,hem,fg,motif)=>srgb(canvas(2048,1024,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);
 for(let i=0;i<90;i++){const x=rnd()*w,b=10+rnd()*46;const q=g.createLinearGradient(x-b,0,x+b,0),a=.03+rnd()*.05;q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.5,`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${a})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-b,0,2*b,h)}
 if(motif){g.strokeStyle=motif;g.lineWidth=4;g.globalAlpha=.4;for(let i=0;i<16;i++)cloud(g,64+i*128+(i%3)*20,h*(.35+.42*((i*7)%5)/5),20+(i%4)*5);g.globalAlpha=1}
 g.fillStyle=hem;g.fillRect(0,h-92,w,92);g.strokeStyle=fg;g.lineWidth=4;for(let i=0;i<22;i++)cloud(g,46+i*93,h-46,13);g.fillStyle=fg;g.fillRect(0,h-92,w,5);g.fillRect(0,h-9,w,5)}));

// ---- materials
const wv={};const wvr=(a,b)=>wv[a+'_'+b]??=(()=>{const t=weave.clone();t.repeat.set(a,b);return t})();
const cloth=({wr=[9,9],...o})=>{const m=new T3.MeshStandardMaterial({roughness:.86,metalness:0,normalMap:wvr(...wr),normalScale:new T3.Vector2(.3,.3),side:T3.DoubleSide,...o});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float fz=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),3.);outgoingLight+=diffuseColor.rgb*fz*.22;
#include <opaque_fragment>`)};return m};
const skinMat=(map,tint)=>{const m=new T3.MeshStandardMaterial({map,color:tint,roughness:.56});m.onBeforeCompile=s=>{
 // wrapped, red-shifted diffuse: cheap subsurface look
 s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>',T3.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','vec3 wr=vec3(.42,.16,.10);vec3 irradiance=saturate((dot(geometryNormal,directLight.direction)+wr)/(1.+wr))*directLight.color;'))
 .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;{vec2 q=vMapUv*900.;vec2 i=floor(q);float n=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);roughnessFactor+=(n-.5)*.16;}`)};return m};
const streak=`float hs(float x){return fract(sin(x*127.1)*43758.5453);}float hn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}`;
const hairMat=(root,tip,cut)=>{const m=new T3.MeshStandardMaterial({color:0xffffff,roughness:.42,side:T3.DoubleSide,alphaToCoverage:true});m.defines={USE_UV:''};m.onBeforeCompile=s=>{s.uniforms.cR={value:new T3.Color(root)};s.uniforms.cT={value:new T3.Color(tip)};
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#undef OPAQUE\n#include <common>\nuniform vec3 cR,cT;'+streak)
 .replace('#include <map_fragment>',cut==='cap'?`float sx=vUv.x*620.;float st=.5*hn(sx)+.3*hn(sx*2.7+9.)+.2*hn(vUv.x*96.);float ed=vUv.y-.055*hn(sx*.55+3.)-.03*hn(sx*2.1);diffuseColor.a=clamp(ed/max(fwidth(vUv.y)*1.5,.004)+.5,0.,1.);if(diffuseColor.a<.05)discard;diffuseColor.rgb=mix(cR,cT,st*st);diffuseColor.rgb*=.75+.5*hn(vUv.x*96.);`
 :`float sx=vUv.x*34.+floor(vUv.x)*31.;float st=.55*hn(sx)+.45*hn(sx*2.3+4.);float e1=1.05-.62*hn(sx*.8+7.)-vUv.y,e2=hn(sx*.7+vUv.y*2.+3.)-vUv.y*.62+.12;diffuseColor.a=clamp(e1*9.,0.,1.)*clamp(e2*7.,0.,1.);if(diffuseColor.a<.05)discard;diffuseColor.rgb=mix(cR,cT,st*st);`)
 .replace('#include <normal_fragment_maps>','{vec3 tx=normalize(dFdx(vUv.x)*-dFdx(vViewPosition)+dFdy(vUv.x)*-dFdy(vViewPosition)+1e-6);normal=normalize(normal+tx*(st-.5)*.7);}')
 // strand highlight along the hair, not across it
 .replace('#include <opaque_fragment>',`{vec3 e=normalize(vViewPosition);float a=1.-abs(dot(e,normal));outgoingLight+=cT*(.10+.55*pow(a,2.5))*(.35+st)*.6;}
#include <opaque_fragment>`)};return m};
const LOOKS=[
 {skin:'skinY',tint:0xfff4ec,robe:'#7f9db6',collar:trim('#263f5a','#9fc0d8','#c9dbe6'),skirt:skirtMap('#7f9db6','#2b4663','#a9c6da'),belt:trim('#1e3148','#7fa3bf','#a9c6da'),trousers:'#86a3bb',shoes:'#22252b',hair:['#0b0908','#2e2622'],sleeve:.30},
 {skin:'skinY',tint:0xfffaf6,robe:'#cfcfca',collar:trim('#cfd6da','#8fa1ad','#ffffff'),skirt:skirtMap('#cfcfca','#c2c9cc','#7f94a2'),belt:trim('#8c9aa5','#e9eef0','#e9eef0'),trousers:'#dddcd6',shoes:'#e6e4dd',hair:['#070708','#25252b'],sleeve:.42},
 {skin:'skinO',tint:0xfff1e6,robe:'#33484c',collar:trim('#14191c','#b89a5a','#b89a5a'),skirt:skirtMap('#33484c','#14191c','#b89a5a','#6f8a8a'),belt:trim('#171c1f','#b89a5a','#c9ad6b'),trousers:'#3c4244',shoes:'#15171a',hair:['#9a9a98','#f4f4f0'],sleeve:.46}];

// ---- geometry of a part for character c
const CACHE={};
function geo(name,c){const key=name+c;if(CACHE[key])return CACHE[key];const p=M.parts[name],n=p.n,ip=arr(Int16Array,p.pos[c]),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=ip[i]*1e-4;
 const g=new T3.BufferGeometry(),idx=arr(Uint16Array,p.idx);g.setAttribute('position',new T3.BufferAttribute(pos,3));g.setAttribute('uv',new T3.BufferAttribute(arr(Float32Array,p.uv),2));g.setIndex(new T3.BufferAttribute(idx,1));
 g.setAttribute('skinIndex',new T3.BufferAttribute(arr(Uint8Array,p.si),4));const sw=new Float32Array(n*4),rw=arr(Uint8Array,p.sw);for(let i=0;i<n;i++){let s=0;for(let k=0;k<4;k++)s+=rw[i*4+k];for(let k=0;k<4;k++)sw[i*4+k]=rw[i*4+k]/(s||1)}g.setAttribute('skinWeight',new T3.BufferAttribute(sw,4));
 // normals welded across uv seams
 const id=new Uint32Array(n),mp=new Map();for(let i=0;i<n;i++){const k=ip[i*3]+','+ip[i*3+1]+','+ip[i*3+2];if(!mp.has(k))mp.set(k,i);id[i]=mp.get(k)}
 const N=new Float32Array(n*3);for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,d=idx[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[d]-pos[a],vy=pos[d+1]-pos[a+1],vz=pos[d+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const q of[idx[t],idx[t+1],idx[t+2]]){const o=id[q]*3;N[o]+=nx;N[o+1]+=ny;N[o+2]+=nz}}
 const Nn=new Float32Array(n*3);for(let i=0;i<n;i++){const o=id[i]*3,l=Math.hypot(N[o],N[o+1],N[o+2])||1;Nn[i*3]=N[o]/l;Nn[i*3+1]=N[o+1]/l;Nn[i*3+2]=N[o+2]/l}g.setAttribute('normal',new T3.BufferAttribute(Nn,3));
 if(p.mor){g.morphTargetsRelative=true;g.morphAttributes.position=M.morphs.map(k=>{const a=new Float32Array(n*3),m=p.mor[k];if(m){const ii=arr(Uint16Array,m[0]),dd=arr(Int16Array,m[1]);for(let q=0;q<ii.length;q++)for(let e=0;e<3;e++)a[ii[q]*3+e]=dd[q*3+e]*1e-4}return new T3.BufferAttribute(a,3)})}
 return CACHE[key]=g}

// ---- PBD cloth: a tube (or strip) of nu x nv particles, simulated relative to the actor's root translation
class Cloth{
 constructor(nu,nv,rest,{closed=true,mat,drag=1,up=2,uv=[1,1],mass=1}){this.nu=nu;this.nv=nv;this.closed=closed;this.drag=drag;const n=this.n=nu*nv;this.P=new Float32Array(n*3);this.O=new Float32Array(n*3);this.w=new Float32Array(n).fill(1);this.rest=new Float32Array(n*3);this.pins=[];this.grab=[];
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const r=rest(i,j),k=(j*nu+i)*3;this.rest[k]=r[0];this.rest[k+1]=r[1];this.rest[k+2]=r[2]}
  const c=[],add=(a,b,s)=>{const R=this.rest;c.push([a,b,Math.hypot(R[a*3]-R[b*3],R[a*3+1]-R[b*3+1],R[a*3+2]-R[b*3+2]),s])},at=(i,j)=>j*nu+(closed?(i+nu)%nu:i),ok=i=>closed||i<nu;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){if(j+1<nv)add(at(i,j),at(i,j+1),1);if(ok(i+1))add(at(i,j),at(i+1,j),.9);if(j+1<nv&&ok(i+1)){add(at(i,j),at(i+1,j+1),.35);add(at(i+1,j),at(i,j+1),.35)}if(j+2<nv)add(at(i,j),at(i,j+2),.12);if(ok(i+2))add(at(i,j),at(i+2,j),.06)}
  this.ca=new Uint16Array(c.map(q=>q[0]));this.cb=new Uint16Array(c.map(q=>q[1]));this.cl=new Float32Array(c.map(q=>q[2]));this.cs=new Float32Array(c.map(q=>q[3]));
  this.reach=new Float32Array(n);for(let j=1;j<nv;j++)for(let i=0;i<nu;i++){const a=((j-1)*nu+i)*3,b=(j*nu+i)*3,R=this.rest;this.reach[j*nu+i]=this.reach[(j-1)*nu+i]+Math.hypot(R[a]-R[b],R[a+1]-R[b+1],R[a+2]-R[b+2])*1.1}
  const U=this.U=up,ru=this.ru=(closed?nu:nu-1)*U+1,rv=this.rv=(nv-1)*U+1,g=this.g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(new Float32Array(ru*rv*3),3));g.setAttribute('normal',new T3.BufferAttribute(new Float32Array(ru*rv*3),3));
  const uvA=new Float32Array(ru*rv*2),ix=[];for(let j=0;j<rv;j++)for(let i=0;i<ru;i++){uvA[(j*ru+i)*2]=i/(ru-1)*uv[0];uvA[(j*ru+i)*2+1]=1-j/(rv-1)*uv[1];if(j+1<rv&&i+1<ru){const a=j*ru+i;ix.push(a,a+ru,a+1,a+1,a+ru,a+ru+1)}}
  g.setAttribute('uv',new T3.BufferAttribute(uvA,2));g.setIndex(ix);this.mesh=new T3.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.nr=new Float32Array(n*3)}
 pin(k,bone,soft=1){const j=this.J[bone];this.pins.push({k,b:BI[bone],l:V(this.rest[k*3]-j.x,this.rest[k*3+1]-j.y,this.rest[k*3+2]-j.z),s:soft})}
 reset(A){// drop the cloth in its rest shape rotated with the pelvis
  const v=V(),b=this.anchor,j=A.J[b],q=A.wq[b],p=A.wp[b];for(let k=0;k<this.n;k++){v.set(this.rest[k*3]-j.x,this.rest[k*3+1]-j.y,this.rest[k*3+2]-j.z).applyQuaternion(q).add(p).applyQuaternion(A.root.quaternion);this.P[k*3]=this.O[k*3]=v.x;this.P[k*3+1]=this.O[k*3+1]=v.y;this.P[k*3+2]=this.O[k*3+2]=v.z}}
 step(A,dt,wind,cols,grav){const{P,O,w,n,nu,nv,nr,ca,cb,cl,cs}=this,cx=this.closed,v=V(),d2=dt*dt;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*nu+i,a=(j*nu+(cx?(i+1)%nu:Math.min(i+1,nu-1)))*3,b=(j*nu+(cx?(i+nu-1)%nu:Math.max(i-1,0)))*3,c=(Math.min(j+1,nv-1)*nu+i)*3,d=(Math.max(j-1,0)*nu+i)*3,ux=P[a]-P[b],uy=P[a+1]-P[b+1],uz=P[a+2]-P[b+2],tx=P[c]-P[d],ty=P[c+1]-P[d+1],tz=P[c+2]-P[d+2];let x=uy*tz-uz*ty,y=uz*tx-ux*tz,z=ux*ty-uy*tx;const l=Math.hypot(x,y,z)||1;nr[k*3]=x/l;nr[k*3+1]=y/l;nr[k*3+2]=z/l}
  for(let k=0;k<n;k++){const o=k*3,vx=(P[o]-O[o])*.985,vy=(P[o+1]-O[o+1])*.985,vz=(P[o+2]-O[o+2])*.985;wind(P[o],P[o+1],P[o+2],v);const rx=v.x-vx/dt,ry=v.y-vy/dt,rz=v.z-vz/dt,f=clamp((nr[o]*rx+nr[o+1]*ry+nr[o+2]*rz)*this.drag,-60,60);
   O[o]=P[o];O[o+1]=P[o+1];O[o+2]=P[o+2];const lim=.09;P[o]+=clamp(vx+(nr[o]*f+rx*.25*this.drag)*d2,-lim,lim);P[o+1]+=clamp(vy+(nr[o+1]*f+ry*.25*this.drag-grav)*d2,-lim,lim);P[o+2]+=clamp(vz+(nr[o+2]*f+rz*.25*this.drag)*d2,-lim,lim)}
  for(const p of this.pins){v.copy(p.l).applyQuaternion(A.wq[p.b]).add(A.wp[p.b]).applyQuaternion(A.root.quaternion);p.x=v.x;p.y=v.y;p.z=v.z}
  const up=V(0,1,0).applyQuaternion(A.root.quaternion),D=this.dirs&&this.dirs.map(d=>d.clone().applyQuaternion(A.wq[this.anchor]).applyQuaternion(A.root.quaternion));
  for(let it=0;it<7;it++){
   for(let q=0;q<ca.length;q++){const a=ca[q]*3,b=cb[q]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6,wa=w[ca[q]],wb=w[cb[q]],s=wa+wb;if(!s)continue;let f=(l-cl[q])/l/s*cs[q];if(l<cl[q]&&cs[q]<.5)f*=.4;P[a]+=x*f*wa;P[a+1]+=y*f*wa;P[a+2]+=z*f*wa;P[b]-=x*f*wb;P[b+1]-=y*f*wb;P[b+2]-=z*f*wb}
   for(const p of this.pins){const o=p.k*3;P[o]+=(p.x-P[o])*p.s;P[o+1]+=(p.y-P[o+1])*p.s;P[o+2]+=(p.z-P[o+2])*p.s}
   for(const p of this.grab){const o=p.k*3;P[o]+=(p.x-P[o])*p.s;P[o+1]+=(p.y-P[o+1])*p.s;P[o+2]+=(p.z-P[o+2])*p.s}
   if(it%2==0){if(this.dirs&&!this.grab.length)keepSide(P,O,nu,nv,cols,D,up);collide(P,O,n,cols,A,.012)}}
  for(let j=1;j<nv;j++)for(let i=0;i<nu;i++){const o=(j*nu+i)*3,a=i*3,x=P[o]-P[a],y=P[o+1]-P[a+1],z=P[o+2]-P[a+2],l=Math.sqrt(x*x+y*y+z*z),m=this.reach[j*nu+i];if(l>m){const s=m/l;P[o]=P[a]+x*s;P[o+1]=P[a+1]+y*s;P[o+2]=P[a+2]+z*s}}
 }
 draw(){// Catmull-Rom upsampling, then smooth normals
  const{nu,nv,U,ru,rv,P,closed}=this,pa=this.g.attributes.position.array,na=this.g.attributes.normal.array,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),ci=i=>closed?(i+nu)%nu:clamp(i,0,nu-1),cj=j=>clamp(j,0,nv-1),row=new Float32Array(12);
  for(let j=0;j<rv;j++){const j0=Math.min(Math.floor(j/U),nv-2),tj=j/U-j0;for(let i=0;i<ru;i++){const i0=closed?Math.floor(i/U):Math.min(Math.floor(i/U),nu-2),ti=i/U-i0;
   for(let e=0;e<3;e++){for(let q=0;q<4;q++){const r=cj(j0+q-1)*nu;row[q]=cr(P[(r+ci(i0-1))*3+e],P[(r+ci(i0))*3+e],P[(r+ci(i0+1))*3+e],P[(r+ci(i0+2))*3+e],ti)}pa[(j*ru+i)*3+e]=cr(row[0],row[1],row[2],row[3],tj)}}}
  for(let j=0;j<rv;j++)for(let i=0;i<ru;i++){const il=i?i-1:closed?ru-2:0,ir=i<ru-1?i+1:closed?1:i,a=(j*ru+ir)*3,b=(j*ru+il)*3,c=(Math.min(j+1,rv-1)*ru+i)*3,d=(Math.max(j-1,0)*ru+i)*3,ux=pa[a]-pa[b],uy=pa[a+1]-pa[b+1],uz=pa[a+2]-pa[b+2],tx=pa[c]-pa[d],ty=pa[c+1]-pa[d+1],tz=pa[c+2]-pa[d+2],x=ty*uz-tz*uy,y=tz*ux-tx*uz,z=tx*uy-ty*ux,l=Math.hypot(x,y,z)||1,o=(j*ru+i)*3;na[o]=x/l;na[o+1]=y/l;na[o+2]=z/l}
  this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}
}
// a skirt panel stays on its own side of the leg: nearest-point pushes let a fast stride pass through the cloth
function keepSide(P,O,nu,nv,cols,D,up){const x=V(),d=V(),r=V();for(const c of cols){if(!c.leg)continue;x.subVectors(c.b,c.a);const L=x.length();x.divideScalar(L);/* a lap: the cloth just lies on the thigh */if(Math.abs(x.dot(up))<.5)continue;for(let i=0;i<nu;i++){d.copy(D[i]).addScaledVector(x,-D[i].dot(x));const m=d.length();if(m<.2)continue;d.divideScalar(m);
 for(let j=2;j<nv;j++){const o=(j*nu+i)*3;r.set(P[o]-c.a.x,P[o+1]-c.a.y,P[o+2]-c.a.z);const t=r.dot(x);if(t<0||t>L)continue;const R=c.ra+(c.rb-c.ra)*t/L+.012,al=r.dot(d),la=r.lengthSq()-t*t-al*al;if(la>=R*R)continue;const s=Math.sqrt(R*R-la)-al;if(s>0){P[o]+=d.x*s;P[o+1]+=d.y*s;P[o+2]+=d.z*s;O[o]+=d.x*s*.9;O[o+1]+=d.y*s*.9;O[o+2]+=d.z*s*.9}}}}}
// capsules {a,b,ra,rb} and the ground, all relative to the root translation
function collide(P,O,n,cols,A,pad){for(let k=0;k<n;k++){const o=k*3;let x=P[o],y=P[o+1],z=P[o+2],hit=0;for(const c of cols){const dx=c.b.x-c.a.x,dy=c.b.y-c.a.y,dz=c.b.z-c.a.z,t=clamp(((x-c.a.x)*dx+(y-c.a.y)*dy+(z-c.a.z)*dz)/(dx*dx+dy*dy+dz*dz+1e-9)),qx=x-c.a.x-dx*t,qy=y-c.a.y-dy*t,qz=z-c.a.z-dz*t,r=c.ra+(c.rb-c.ra)*t+pad,l=qx*qx+qy*qy+qz*qz;if(l<r*r){const s=r/(Math.sqrt(l)||1e-6);x+=qx*(s-1);y+=qy*(s-1);z+=qz*(s-1);hit=1}}
 if(A.floor){const g=A.floor(x+A.root.position.x,z+A.root.position.z)-A.root.position.y+.012;if(y<g&&y>g-(A.floorD||.6)){y=g;hit=2}}
 if(hit){P[o]=x;P[o+1]=y;P[o+2]=z;const f=hit==2?.5:.12;O[o]+=(x-O[o])*f;O[o+1]+=(y-O[o+1])*f;O[o+2]+=(z-O[o+2])*f}}}

// ---- hair, ribbons, beard, tassels: chains rendered as tapered strand-shaded tubes
class Strands{
 constructor(defs,mat,seg=9){this.d=defs;this.m=seg+1;this.n=defs.length*this.m;this.P=new Float32Array(this.n*3);this.O=new Float32Array(this.n*3);const R=this.R=7,L=this.L=seg*2+1,g=this.g=new T3.BufferGeometry(),nv=defs.length*L*(R+1),uv=new Float32Array(nv*2),ix=[];
  defs.forEach((d,q)=>{for(let j=0;j<L;j++)for(let i=0;i<=R;i++){const k=(q*L+j)*(R+1)+i;uv[k*2]=q+i/R*.999;uv[k*2+1]=d.solid?0:j/(L-1);if(j+1<L&&i<R)ix.push(k,k+1,k+R+1,k+1,k+R+2,k+R+1)}});
  g.setAttribute('position',new T3.BufferAttribute(new Float32Array(nv*3),3));g.setAttribute('normal',new T3.BufferAttribute(new Float32Array(nv*3),3));g.setAttribute('uv',new T3.BufferAttribute(uv,2));g.setIndex(ix);this.mesh=new T3.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=true}
 root(A,d,v){const b=BI[d.bone];return v.set(d.p[0]-A.J[b].x,d.p[1]-A.J[b].y,d.p[2]-A.J[b].z).applyQuaternion(A.wq[b]).add(A.wp[b]).applyQuaternion(A.root.quaternion)}
 dir(A,d,v){return v.set(...d.d).normalize().applyQuaternion(A.wq[BI[d.bone]]).applyQuaternion(A.root.quaternion)}
 reset(A){const v=V(),u=V();this.d.forEach((d,q)=>{this.root(A,d,v);this.dir(A,d,u);for(let j=0;j<this.m;j++){const o=(q*this.m+j)*3;this.P[o]=this.O[o]=v.x;this.P[o+1]=this.O[o+1]=v.y;this.P[o+2]=this.O[o+2]=v.z;v.addScaledVector(u,d.len/(this.m-1));u.y-=.35;u.normalize()}})}
 step(A,dt,wind,cols,grav){const{P,O,m}=this,v=V(),u=V(),d2=dt*dt;this.d.forEach((d,q)=>{const s=q*m,l=d.len/(m-1);for(let j=1;j<m;j++){const o=(s+j)*3,vx=(P[o]-O[o])*.96,vy=(P[o+1]-O[o+1])*.96,vz=(P[o+2]-O[o+2])*.96;wind(P[o],P[o+1],P[o+2]+q*.05,v);const c=(d.drag||.42)*(1.2+1.4*j/m);O[o]=P[o];O[o+1]=P[o+1];O[o+2]=P[o+2];P[o]+=clamp(vx+(v.x-vx/dt)*c*d2,-.12,.12);P[o+1]+=clamp(vy+((v.y-vy/dt)*c-grav)*d2,-.12,.12);P[o+2]+=clamp(vz+(v.z-vz/dt)*c*d2,-.12,.12)}
   this.root(A,d,v);this.dir(A,d,u);const st=d.stiff??.5;for(let it=0;it<3;it++){let o=s*3;P[o]=v.x;P[o+1]=v.y;P[o+2]=v.z;for(let j=1;j<m;j++){const a=(s+j-1)*3,b=(s+j)*3,k=st*Math.pow(1-j/m,2);if(it==0){P[b]+=(P[a]+u.x*l-P[b])*k;P[b+1]+=(P[a+1]+u.y*l-P[b+1])*k;P[b+2]+=(P[a+2]+u.z*l-P[b+2])*k}let x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2];const e=l/(Math.hypot(x,y,z)||1e-6);P[b]=P[a]+x*e;P[b+1]=P[a+1]+y*e;P[b+2]=P[a+2]+z*e}
    if(it<2&&!d.free)collide(P.subarray(s*3+3,(s+m)*3),O.subarray(s*3+3,(s+m)*3),m-1,cols,A,d.r*.6)}})}
 draw(A){const{P,m,R,L}=this,pa=this.g.attributes.position.array,na=this.g.attributes.normal.array,p=V(),t=V(),s=V(),b=V(),h=V().setFromMatrixColumn(new T3.Matrix4().makeRotationFromQuaternion(Qn().multiplyQuaternions(A.root.quaternion,A.wq[BI.head])),0);
  const at=(q,x,out)=>{const i=Math.min(Math.floor(x),m-2),f=x-i,g=k=>(q*m+clamp(k,0,m-1))*3,a=g(i-1),B=g(i),c=g(i+1),d=g(i+2);for(let e=0;e<3;e++){const A0=P[a+e],B0=P[B+e],C0=P[c+e],D0=P[d+e];out.setComponent(e,.5*(2*B0+(C0-A0)*f+(2*A0-5*B0+4*C0-D0)*f*f+(3*B0-A0-3*C0+D0)*f*f*f))}return out},p2=V();
  this.d.forEach((d,q)=>{for(let j=0;j<L;j++){const x=j/(L-1)*(m-1);at(q,x,p);at(q,Math.min(x+.2,m-1),p2);t.copy(p2);at(q,Math.max(x-.2,0),p2);t.sub(p2).normalize();s.copy(h).addScaledVector(t,-h.dot(t)).normalize();if(d.tw){b.crossVectors(t,s);const c=Math.cos(d.tw),e=Math.sin(d.tw);s.multiplyScalar(c).addScaledVector(b,e).normalize()}b.crossVectors(t,s);const f=j/(L-1),tp=d.solid?1:Math.min(1,.55+f*3)*(1-Math.pow(f,3)*.75),w=d.w*tp,r=d.r*tp;
   for(let i=0;i<=R;i++){const a=i/R*6.28318,ca=Math.cos(a),sa=Math.sin(a),k=((q*L+j)*(R+1)+i)*3;pa[k]=p.x+s.x*ca*w+b.x*sa*r;pa[k+1]=p.y+s.y*ca*w+b.y*sa*r;pa[k+2]=p.z+s.z*ca*w+b.z*sa*r;let nx=s.x*ca/w+b.x*sa/r,ny=s.y*ca/w+b.y*sa/r,nz=s.z*ca/w+b.z*sa/r;const l=Math.hypot(nx,ny,nz)||1;na[k]=nx/l;na[k+1]=ny/l;na[k+2]=nz/l}}});
  this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}
}

const basis=(u,h,out)=>{const w=V().crossVectors(u,h).normalize(),h2=V().crossVectors(w,u);return out.setFromRotationMatrix(new T3.Matrix4().makeBasis(u,h2,w))};
const FACE=M.morphs;
class Person{
 constructor(c,scene){this.c=c;const L=this.L=LOOKS[c],J=this.J=M.joints[c].map(j=>V(...j));this.root=new T3.Group();scene.add(this.root);const bones=this.bones=M.bones.map((b,i)=>{const o=new T3.Bone();o.name=b;return o});
  bones.forEach((b,i)=>{const p=M.parent[i];p<0?(this.root.add(b),b.position.copy(J[i])):(bones[p].add(b),b.position.subVectors(J[i],J[p]))});this.root.updateMatrixWorld(true);const sk=this.sk=new T3.Skeleton(bones);
  this.wq=J.map(Qn);this.wp=J.map(j=>j.clone());this.k=(J[BI['upperleg01.L']].y)/(M.joints[1][BI['upperleg01.L']][1]);this.face=Object.fromEntries(FACE.map(k=>[k,0]));this.parts={};this.colL=[];this.sims=[];this.look=null;this.lookW=0;this.t=0;
  const add=(n,mat,o={})=>{const m=new T3.SkinnedMesh(geo(n,c),mat);m.bind(sk,new T3.Matrix4());m.frustumCulled=false;m.castShadow=o.cast!==false;m.receiveShadow=true;if(o.order)m.renderOrder=o.order;this.root.add(m);if(m.geometry.morphAttributes.position)m.updateMorphTargets();return this.parts[n]=m};
  add('skin',[skinMat(tx[L.skin],L.tint),cloth({color:L.robe})]);{const g=this.parts.skin.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,I=g.index.array,hid=new Set(['upperarm01.L','upperarm02.L','upperarm01.R','upperarm02.R','lowerarm01.L','lowerarm01.R'].map(n=>BI[n])),h=i=>{let s=0;for(let k=0;k<4;k++)if(hid.has(si.array[i*4+k]))s+=sw.array[i*4+k];return s>.5};const o=[],u=[];for(let t=0;t<I.length;t+=3)(h(I[t])&&h(I[t+1])&&h(I[t+2])?u:o).push(I[t],I[t+1],I[t+2]);g.setIndex([...o,...u]);g.clearGroups();g.addGroup(0,o.length,0);g.addGroup(o.length,u.length,1)}add('eyes',new T3.MeshStandardMaterial({map:tx.eye,roughness:.35,color:0xf4f0ec}));
  add(c==2?'browsO':'brows',new T3.MeshStandardMaterial({map:c==2?tx.browO:tx.brow,transparent:true,depthWrite:false,roughness:.8}),{cast:false,order:2});add('cornea',new T3.MeshPhysicalMaterial({transparent:true,opacity:.10,roughness:.04,clearcoat:1,clearcoatRoughness:.02,depthWrite:false}),{cast:false,order:4});
  add('lashes',new T3.MeshStandardMaterial({map:tx.lash,transparent:true,depthWrite:false,side:T3.DoubleSide,color:c==2?0x555555:0x0a0808}),{cast:false,order:3});
  add('teeth',new T3.MeshStandardMaterial({map:tx.teeth,roughness:.25}));add('tongue',new T3.MeshStandardMaterial({color:0x9c4a48,roughness:.45}));
  add('robe',cloth({color:L.robe}));add('inner',cloth({color:0xf3f0e8}));{/* only the neckline shows: elsewhere the shirt would poke through the robe */const g=this.parts.inner.geometry,p=g.attributes.position,I=g.index.array,o=[];for(let t=0;t<I.length;t+=3)if([0,1,2].some(e=>Math.abs(p.getX(I[t+e]))<.095))o.push(I[t],I[t+1],I[t+2]);g.setIndex(o)}const inC=cloth({color:0xf5f2ea});add('collarInR',inC);add('collarInL',inC);const col=cloth({map:L.collar});L.collar.repeat.set(3,1);add('collarR',col);add('collarL',col);L.belt.repeat.set(5,1);add('belt',cloth({map:L.belt}));
  add('trousers',cloth({color:L.trousers}));add('shoes',cloth({color:L.shoes,roughness:.8}));add('soles',cloth({color:0xe9e4d8}));this.capMat=hairMat(...L.hair,'cap');add('cap',this.capMat);
  if(c==1)add('leg',new T3.MeshStandardMaterial({map:tx.scar,normalMap:tx.scarN,normalScale:new T3.Vector2(1.1,1.1),roughness:.55}));
  this.trRest=this.parts.trousers.geometry.attributes.position.array.slice();
  this.buildCloth(scene);this.buildHair(scene);
  // rest frames for IK
  const j=n=>J[BI[n]],d=(a,b)=>V().subVectors(j(b),j(a)).normalize();this.lim={};
  for(const s of'LR'){const sg=s=='L'?1:-1,u=d('upperarm01.'+s,'lowerarm01.'+s),l=d('lowerarm01.'+s,'wrist.'+s),f=d('wrist.'+s,'finger3-1.'+s),side=V().subVectors(j('finger2-1.'+s),j('finger5-1.'+s)).normalize(),palm=V().crossVectors(side,f).multiplyScalar(-sg).normalize(),h=V().crossVectors(u,l).normalize();
   this.lim['a'+s]={u,l,h,q0:basis(u,h,Qn()).invert(),q1:basis(l,h,Qn()).invert(),f,palm,qh:basis(f,palm,Qn()).invert(),la:j('upperarm01.'+s).distanceTo(j('lowerarm01.'+s)),lb:j('lowerarm01.'+s).distanceTo(j('wrist.'+s)),hinge:V().crossVectors(f,palm).normalize()};
   const lu=d('upperleg01.'+s,'lowerleg01.'+s),ll=d('lowerleg01.'+s,'foot.'+s),x=V(1,0,0);this.lim['l'+s]={u:lu,l:ll,q0:basis(lu,x,Qn()).invert(),q1:basis(ll,x,Qn()).invert(),la:j('upperleg01.'+s).distanceTo(j('lowerleg01.'+s)),lb:j('lowerleg01.'+s).distanceTo(j('foot.'+s))}}
  this.chest=V().addVectors(j('upperarm01.L'),j('upperarm01.R')).multiplyScalar(.5);this.ankle={L:j('foot.L').clone(),R:j('foot.R').clone()};this.visible=true}
 buildCloth(scene){const c=this.c,J=this.J,L=this.L,g=geo('belt',c).attributes.position.array,n=geo('belt',c).attributes.position.count;let y0=1e9,rx=0,zf=0,zb=0;for(let i=0;i<n;i++)y0=Math.min(y0,g[i*3+1]);for(let i=0;i<n;i++)if(g[i*3+1]<y0+.03){rx=Math.max(rx,g[i*3]);zf=Math.max(zf,g[i*3+2]);zb=Math.max(zb,-g[i*3+2])}
  const top=y0+.03,bot=c==2?.055:.10,NU=44,NV=17,hem=c==2?1.62:1.55;
  const sk=new Cloth(NU,NV,(i,j)=>{const a=i/NU*6.28318,f=j/(NV-1),w=1+(hem-1)*Math.pow(f,.8)+.035*f*Math.cos(a*11),s=Math.sin(a),k=Math.cos(a);return[s*(rx-.012)*w*(1-.12*f),top-(top-bot)*f,(k>0?zf-.012:zb-.012)*k*w*(1+.25*f)]},{mat:cloth({map:L.skirt,wr:[24,9]}),drag:1.5,uv:[1,1]});
  sk.J=Object.fromEntries(M.bones.map((b,i)=>[b,J[i]]));for(let i=0;i<NU;i++){sk.pin(i,'spine05');sk.pin(NU+i,'root',.5)}sk.anchor=BI.root;sk.dirs=[...Array(NU).keys()].map(i=>{const a=i/NU*6.28318;return V(Math.sin(a),.35*Math.cos(a),Math.cos(a)).normalize()});sk.mesh.material.map.repeat.set(1,1);this.skirt=sk;scene.add(sk.mesh);this.sims.push(sk);
  this.sleeves={};for(const s of'LR'){const A=J[BI['upperarm01.'+s]],E=J[BI['lowerarm01.'+s]],W=J[BI['wrist.'+s]],la=A.distanceTo(E),lb=E.distanceTo(W),tot=la+lb+.02,start=la*.40,NR=16,NL=13,wide=L.sleeve,ua=V().subVectors(E,A).normalize(),rp=geo('robe',c).attributes.position,rad=new Array(NR).fill(0);{const dn=V(0,-1,0).addScaledVector(ua,ua.y).normalize(),sd=V().crossVectors(ua,dn),q=V();for(let i=0;i<rp.count;i++){q.fromBufferAttribute(rp,i).sub(A);if(Math.abs(q.dot(ua)-start)<.035&&q.length()<start+.12){const a=Math.atan2(q.dot(sd),-q.dot(dn)),r=Math.hypot(q.dot(sd),q.dot(dn)),n=(Math.round(a/6.28318*NR)+NR)%NR;for(const m of[n,(n+1)%NR,(n+NR-1)%NR])rad[m]=Math.max(rad[m],r)}}/* the armpit side also catches the torso: cap it */const md=rad.slice().sort((x,y)=>x-y)[4]||.06;for(let i=0;i<NR;i++)rad[i]=clamp(rad[i],md*.95,md*1.18)}
   const cl=new Cloth(NR,NL,(i,j)=>{const f=j/(NL-1),d=start+(tot-start)*f,p=V();let ax;if(d<la){ax=V().subVectors(E,A).normalize();p.copy(A).addScaledVector(ax,d)}else{ax=V().subVectors(W,E).normalize();p.copy(E).addScaledVector(ax,d-la)}
    const dn=V(0,-1,0).addScaledVector(ax,ax.y).normalize(),sd=V().crossVectors(ax,dn),r0=lerp((rad[i]||.06)+.005,.062,Math.min(1,f*3)),hang=wide*Math.pow(f,1.25)*.5,a=i/NR*6.28318,ry=r0+hang*.62,rz=r0*(1-.0*f)+.018*f;p.addScaledVector(dn,-Math.cos(a)*ry+(ry-r0));p.addScaledVector(sd,Math.sin(a)*rz);return[p.x,p.y,p.z]},{mat:cloth({color:L.robe,wr:[8,5]}),drag:1.5,uv:[1,1]});
   cl.J=sk.J;for(let i=0;i<NR;i++)cl.pin(i,'upperarm01.'+s);cl.pin((NL-1)*NR,'lowerarm02.'+s,.8);cl.pin((NL-1)*NR+1,'lowerarm02.'+s,.3);cl.pin(NL*NR-1,'lowerarm02.'+s,.3);cl.anchor=BI['lowerarm01.'+s];this.sleeves[s]=cl;scene.add(cl.mesh);this.sims.push(cl);
   // cuff trim: reuse the last two rendered rows
   const cg=new T3.BufferGeometry();cg.setAttribute('position',cl.g.attributes.position);cg.setAttribute('normal',cl.g.attributes.normal);const cu=new Float32Array(cl.ru*cl.rv*2),ci=[];for(let j=cl.rv-4;j<cl.rv;j++)for(let i=0;i<cl.ru;i++){const k=j*cl.ru+i;cu[k*2]=i/(cl.ru-1);cu[k*2+1]=(j-cl.rv+4)/3;if(j+1<cl.rv&&i+1<cl.ru)ci.push(k,k+cl.ru,k+1,k+1,k+cl.ru,k+cl.ru+1)}cg.setAttribute('uv',new T3.BufferAttribute(cu,2));cg.setIndex(ci);const cm=cloth({map:L.collar});cm.polygonOffset=true;cm.polygonOffsetFactor=-2;cm.polygonOffsetUnits=-2;const mm=new T3.Mesh(cg,cm);mm.frustumCulled=false;mm.receiveShadow=true;scene.add(mm);cl.cuff=mm}
 }
 buildHair(scene){const c=this.c,H=this.J[BI.head],E=this.J[BI['eye.L']],y=E.y,cz=.042,hm=hairMat(...this.L.hair,'lock'),defs=[],S=c==2?1:1;this.hc=V(0,y+.025,cz);const cr=[0,Math.sin(1.082),-Math.cos(1.082)],top=V(cr[0],cr[1],cr[2]).multiplyScalar(.112).add(this.hc);
  const lock=(p,d,len,w,r,o={})=>defs.push({bone:'head',p,d,len,w,r,...o});
  if(c!=1){for(let i=0;i<24;i++){const a=Math.PI*(.60+.8*i/23),lay=i%2,q=.083+lay*.006;lock([Math.sin(a)*q,y-.005+lay*.03,cz-.012+Math.cos(a)*(q+.012)],[Math.sin(a)*.25,-1,-.25],(c==2?.44:.50)+rnd()*.10,.0165,.0075,{stiff:.35})}}
  else for(let i=0;i<30;i++){const a=i/30*6.283,q=.006+.012*((i*7%10)/10);lock([top.x+Math.cos(a)*q,top.y+.020+Math.sin(a)*q*.7,top.z-.034+Math.sin(a)*q*.3],[Math.cos(a)*.16,.12+Math.sin(a)*.10,-1],.62+rnd()*.14,.0135,.0075,{stiff:.26})}
  for(const s of[-1,1]){for(let i=0;i<4;i++)lock([s*(.074-.003*i),y+.040+.007*i,cz+.030+.007*i],[s*(.62+.1*i),-1,.02],(c==1?.25:.21)+rnd()*.05,.0046,.0018,{stiff:.42});
   if(c!=2)for(let i=0;i<4;i++)lock([s*(.054-.0085*i),y+.079+.0018*i,cz+.082+.0032*i],[s*(1.15-.05*i),-.40,.42],.085+.018*(i%3)+rnd()*.02,.0040,.0016,{stiff:.8,free:1})}
  if(c==2){const m=this.J[BI.jaw],my=y-.076;for(let i=0;i<23;i++){const a=(i/22-.5)*2;defs.push({bone:'jaw',p:[a*.036,my-.036+Math.abs(a)*.018,.128-.034*a*a],d:[a*.25,-1,.32],len:.25-.09*a*a+rnd()*.03,w:.0072,r:.0036,stiff:.45,free:0})}
   for(const s of[-1,1])for(let k=0;k<3;k++)lock([s*(.008+.010*k),my+.013-.002*k,.1445-.004*k],[s*1.1,-.6,.35],.15-.02*k,.0036,.0024,{stiff:.8,free:1})}
  this.hair=new Strands(defs,hm,9);scene.add(this.hair.mesh);this.sims.push(this.hair);
  // topknot / ponytail base, ribbon, hairpin
  const kn=new T3.Group(),hb=this.bones[BI.head],knot=new T3.SphereGeometry(1,28,20),kp=knot.attributes.position,uvk=knot.attributes.uv;for(let i=0;i<kp.count;i++){const a=Math.atan2(kp.getZ(i),kp.getX(i)),h=kp.getY(i),w=1+.09*Math.sin(a*5+h*4.5);kp.setXYZ(i,kp.getX(i)*w,h,kp.getZ(i)*w);uvk.setXY(i,(a/6.283+h*.35)*3+9,.02)}knot.computeVertexNormals();
  const kM=hm,bun=new T3.Mesh(knot,kM);if(c==1)bun.scale.set(.026,.034,.026),bun.position.set(0,.012,0);else bun.scale.set(.033,.036,.033),bun.position.set(0,.036,0);bun.castShadow=true;kn.add(bun);
  const rib=new T3.Mesh(new T3.CylinderGeometry(.0215,.026,.018,28,1,true),cloth({color:[0x2c4f78,0xf4f4f0,0xb99a55][c],roughness:.6}));rib.position.y=.006;rib.castShadow=true;kn.add(rib);
  if(c==2){const gold=new T3.MeshStandardMaterial({color:0xc9a55a,metalness:.9,roughness:.32}),gu=new T3.Mesh(new T3.CylinderGeometry(.03,.036,.034,24,1,true,.5,5.28),gold);gu.position.y=.026;gu.material.side=T3.DoubleSide;kn.add(gu);for(let i=0;i<5;i++){const f=new T3.Mesh(new T3.ConeGeometry(.007,.022,8),gold);const a=(i-2)*.42;f.position.set(Math.sin(a)*.031,.05,Math.cos(a)*.031);kn.add(f)}}
  if(c!=1){const pin=new T3.Mesh(new T3.CylinderGeometry(.0026,.0018,.15,10),new T3.MeshStandardMaterial(c==2?{color:0xc9a55a,metalness:.9,roughness:.3}:{color:0x4a2f1c,roughness:.5}));pin.rotation.z=Math.PI/2+.12;pin.position.y=.03;kn.add(pin);const kb=new T3.Mesh(new T3.SphereGeometry(.006,14,10),pin.material);kb.position.set(-.075,.021,0);kn.add(kb)}
  kn.position.subVectors(top,H);kn.quaternion.setFromUnitVectors(V(0,1,0),V(...cr));if(c==1){kn.rotateX(-.55)}hb.add(kn);this.knot=kn;
  // ribbon tails, sash tails
  const rc=cloth({color:[0x2c4f78,0xf6f6f2,0x20282b][c],roughness:.7}),rd=[];if(c!=2)for(const s of[-1,1])rd.push({bone:'head',p:[top.x+s*.012,top.y+.004,top.z-.022],d:[s*.3,-.2,-1],len:c?.46:.36,w:.0085,r:.0011,solid:1,stiff:.3,drag:1.8,tw:s*.5});
  const bz=this.beltFront();for(const s of[-1,1])rd.push({bone:'spine05',p:[-.055+s*.014,bz.y+.03,bz.z+.012],d:[s*.12,-1,.25],len:c==2?.62:.52,w:.02,r:.0014,solid:1,stiff:.1,drag:1.6});
  this.rib=new Strands(rd,rc,9);scene.add(this.rib.mesh);this.sims.push(this.rib);
  const bow=new T3.Mesh(new T3.TorusKnotGeometry(.013,.0065,60,8,2,3),rc);bow.position.set(-.055,bz.y+.035,bz.z+.012).sub(this.J[BI.spine05]);bow.scale.set(1.2,1,.6);bow.castShadow=true;this.bones[BI.spine05].add(bow);
  if(c==2){const j=new T3.Mesh(new T3.TorusGeometry(.021,.0085,14,36),new T3.MeshPhysicalMaterial({color:0x8fcfae,roughness:.18,clearcoat:.8,transmission:0}));this.jade=j;j.castShadow=true;scene.add(j)}
 }
 beltFront(){const g=geo('belt',this.c).attributes.position,o=V(0,1e9,-1);for(let i=0;i<g.count;i++){if(Math.abs(g.getX(i)+.055)<.03&&g.getZ(i)>o.z)o.z=g.getZ(i);o.y=Math.min(o.y,g.getY(i))}o.y+=.03;return o}
 show(v){this.visible=v;this.root.visible=v;for(const s of this.sims){s.mesh.visible=v;if(s.cuff)s.cuff.visible=v}if(this.jade)this.jade.visible=v}
 fk(i,q){const p=M.parent[i];this.bones[i].quaternion.copy(q);if(p<0)this.wq[i].copy(q);else{this.wq[i].multiplyQuaternions(this.wq[p],q);this.wp[i].subVectors(this.J[i],this.J[p]).applyQuaternion(this.wq[p]).add(this.wp[p])}}
 fkW(i,Q){const p=M.parent[i];this.fk(i,Qn().copy(this.wq[p]).invert().multiply(Q))}
 local(v){return v.clone().sub(this.root.position).applyQuaternion(this.root.quaternion.clone().invert())}
 // pose: see POSE below. All lengths are for Lu Yang's build and scale with leg length
 apply(p,t){const k=this.k,q=Qn(),e=new T3.Euler(),I=Qn(),B=n=>BI[n],eu=(a,s=1)=>q.setFromEuler(e.set(a[0]*s,a[1]*s,a[2]*s,'YXZ')),R=B('root');this.t=t;this.pose=p;
  this.bones[R].position.set(this.J[R].x+p.hip[0]*k,this.J[R].y+p.hip[1]*k,this.J[R].z+p.hip[2]*k);this.wp[R].copy(this.bones[R].position);this.fk(R,eu(p.pr));
  const br=Math.sin(t*1.7+this.c)*.006;for(const n of['spine05','spine04','spine03','spine02','spine01'])this.fk(B(n),eu([p.sp[0]+(n=='spine01'?-br*3:0),p.sp[1],p.sp[2]],.2));
  // head: authored rotation plus look-at
  let ly=0,lx=0;this.eyeT=null;const H=B('head');for(const n of['neck01','neck02','neck03'])this.fk(B(n),I);
  if(this.look&&this.lookW>0){const tg=this.local(this.look),o=this.wp[B('neck03')].clone();o.y+=.12*k;const d=tg.sub(o).applyQuaternion(this.wq[B('spine01')].clone().invert()).normalize();ly=clamp(Math.atan2(d.x,d.z),-1.15,1.15)*this.lookW*.85;lx=-clamp(Math.asin(clamp(d.y,-1,1)),-.75,.75)*this.lookW*.8}
  const hh=[p.hd[0]+lx,p.hd[1]+ly,p.hd[2]];for(const[n,w]of[['neck01',.18],['neck02',.18],['neck03',.2],['head',.44]])this.fk(B(n),eu(hh,w));this.fk(B('jaw'),I);
  for(const s of'LR'){let ex=0,ey=0;if(this.look){const d=this.local(this.look).sub(this.wp[H]).applyQuaternion(this.wq[H].clone().invert()).normalize();ey=clamp(Math.atan2(d.x,d.z),-.42,.42)*this.lookW;ex=-clamp(Math.asin(d.y)+.0,-.3,.3)*this.lookW}const sc=Math.sin(t*.9+this.c*2)*Math.sin(t*2.3)*.03;this.fk(B('eye.'+s),eu([ex,ey+sc,0]))}
  // arms
  const S1=B('spine01'),cr=V().subVectors(this.chest,this.J[S1]).applyQuaternion(this.wq[S1]).add(this.wp[S1]);
  for(const s of'LR'){const sg=s=='L'?1:-1,L=this.lim['a'+s],h=p['h'+s],tg=V(h[0]*k,h[1]*k,h[2]*k).applyQuaternion(this.wq[S1]).add(cr),hw=p['hw'+s];if(hw&&hw[3]>0)tg.lerp(this.local(V(hw[0],hw[1],hw[2])),hw[3]);
   const rise=clamp((tg.y-cr.y)/(.5*k),-.2,1);this.fk(B('clavicle.'+s),eu([0,0,sg*clamp(rise,0,1)*.32]));this.fk(B('shoulder01.'+s),I);const iu=B('upperarm01.'+s);this.fk(iu,I);const A=this.wp[iu],pole=V(...p['e'+s]).applyQuaternion(this.wq[S1]);
   const{u,l,hinge}=ik(A,tg,L.la,L.lb,pole);this.fkW(iu,basis(u,hinge,Qn()).multiply(L.q0));this.fk(B('upperarm02.'+s),I);const Ql=basis(l,hinge,Qn()).multiply(L.q1);this.fkW(B('lowerarm01.'+s),Ql);
   // wrist: follow the forearm, or blend to an authored finger/palm frame
   const w=p['w'+s],iw=B('wrist.'+s);let Qh=Ql.clone();if(w[6]>0){const f=V(w[0],w[1],w[2]).normalize().applyQuaternion(this.wq[S1]),pm=V(w[3],w[4],w[5]).normalize().applyQuaternion(this.wq[S1]);Qh.slerp(basis(f,pm,Qn()).multiply(L.qh),w[6])}
   const rel=Ql.clone().invert().multiply(Qh),ax=L.l,pr=rel.x*ax.x+rel.y*ax.y+rel.z*ax.z,tw=new T3.Quaternion(ax.x*pr,ax.y*pr,ax.z*pr,rel.w).normalize();this.fk(B('lowerarm02.'+s),Qn().slerp(tw,.55));this.fkW(iw,Qh);
   const c=p['c'+s];for(let m=1;m<5;m++)this.fk(B(`metacarpal${m}.${s}`),I);for(let f=1;f<6;f++)for(let j=1;j<4;j++){const a=c[f-1]*(f==1?[.25,.5,.7]:[1.35,1.55,1.0])[j-1];if(f==1)q.setFromAxisAngle(V().copy(L.hinge).lerp(L.f,-.5*sg).normalize(),-a);else q.setFromAxisAngle(L.hinge,-a);this.fk(B(`finger${f}-${j}.${s}`),q)}}
  // legs
  for(const s of'LR'){this.fk(B('pelvis.'+s),I);const L=this.lim['l'+s],f=p['f'+s],iu=B('upperleg01.'+s);this.fk(iu,I);const an=this.ankle[s],tg=V(an.x+f[0]*k,an.y+f[1]*k,an.z+f[2]*k),pole=V(...p['k'+s]);const{u,l,hinge}=ik(this.wp[iu],tg,L.la,L.lb,pole,1);this.fkW(iu,basis(u,hinge,Qn()).multiply(L.q0));this.fk(B('upperleg02.'+s),I);this.fkW(B('lowerleg01.'+s),basis(l,hinge,Qn()).multiply(L.q1));this.fk(B('lowerleg02.'+s),I);this.fkW(B('foot.'+s),Qn().setFromEuler(e.set(f[3],f[4],0,'YXZ')))}
  // face
  const F=this.face,m=this.parts;for(const n of['skin','eyes','cornea','brows','browsO','lashes','teeth','tongue'])if(m[n]?.morphTargetInfluences)FACE.forEach((x,i)=>m[n].morphTargetInfluences[i]=F[x]);
  this.root.updateMatrixWorld(true)}
 cols(){const w=n=>this.wp[BI[n]].clone().applyQuaternion(this.root.quaternion),k=this.k,c=(a,b,ra,rb)=>({a,b,ra,rb}),o=[],f=(v,x,y,z)=>v;const hip=w('root'),q=Qn().multiplyQuaternions(this.root.quaternion,this.wq[BI.spine03]),off=(v,x,y,z,qq=q)=>v.add(V(x*k,y*k,z*k).applyQuaternion(qq));
  this.legC=[c(off(w('root'),0,.03,.07),off(w('root'),0,.03,.09),.125,.125)];for(const s of'LR'){this.legC.push(c(w('upperleg01.'+s),w('lowerleg01.'+s),.118,.096),c(w('lowerleg01.'+s),w('foot.'+s),.094,.070));for(const e of this.legC.slice(-2))e.leg=1;this.legC.push(c(w('foot.'+s),off(w('foot.'+s),0,-.03,.12,Qn().multiplyQuaternions(this.root.quaternion,this.wq[BI['foot.'+s]])),.05,.045))}
  this.torC=[c(off(w('spine04'),0,0,.045),off(w('spine01'),0,.05,.075),.13,.135),c(w('upperarm01.L'),w('upperarm01.R'),.07,.07),c(off(w('head'),0,.06,0),off(w('head'),0,.09,0),.093,.093)];this.armC={};for(const s of'LR')this.armC[s]=[c(w('upperarm01.'+s),w('lowerarm01.'+s),.05,.043),c(w('lowerarm01.'+s),w('wrist.'+s),.043,.032)]}
 stepSim(dt,wind,grav=9.8){this.cols();this.skirt.step(this,dt,wind,[...this.legC,...(this.extra||[])],grav);for(const s of'LR')this.sleeves[s].step(this,dt,wind,[...this.armC[s],this.torC[0],...this.legC.slice(0,3),...(this.extra||[])],grav);this.hair.step(this,dt,wind,this.torC,grav*.8);this.rib.step(this,dt,wind,[...this.torC,...this.legC.slice(0,2)],grav*.7)}
 // start a shot: drop the cloth on a standing body, then move into the pose so nothing ends up inside out
 warm(pose,t,wind,n=70){this.apply(POSE.base,t);for(const s of this.sims)s.reset(this);for(let i=0;i<n;i++){this.apply(i<n*.6?POSE.mix(POSE.base,pose,(i+1)/(n*.6)):pose,t);this.stepSim(1/60,wind)}}
 lift(a){// pull the right trouser leg up to the knee: a 0..1
  if(this._lift===a)return;this._lift=a;const g=this.parts.trousers.geometry,p=g.attributes.position,r=this.trRest,kn=this.J[BI['lowerleg01.R']],an=this.J[BI['foot.R']],h=kn.y+.035-an.y;for(let i=0;i<p.count;i++){const x=r[i*3],y=r[i*3+1],z=r[i*3+2];if(x>=0||y>kn.y+.06){continue}const f=clamp((kn.y+.06-y)/h,0,1.05),cy=kn.y+.06-f*h,ax=lerp(an.x,kn.x,(cy-an.y)/(kn.y-an.y)),az=lerp(an.z,kn.z,(cy-an.y)/(kn.y-an.y)),f2=f*(1-a*.86),ny=kn.y+.06-f2*h,bx=lerp(an.x,kn.x,(ny-an.y)/(kn.y-an.y)),bz=lerp(an.z,kn.z,(ny-an.y)/(kn.y-an.y)),fold=1+a*(.10*Math.sin(f*34)*f+.12);p.setXYZ(i,bx+(x-ax)*fold,ny,bz+(z-az)*fold)}p.needsUpdate=true;g.computeVertexNormals()}
 draw(){const o=this.root.position;for(const s of this.sims){s.draw(this);s.mesh.position.copy(o);if(s.cuff)s.cuff.position.copy(o)}if(this.jade){const P=this.rib.P,m=this.rib.m,k=(m*1-3)*3;this.jade.position.set(P[k],P[k+1],P[k+2]).add(o);this.jade.quaternion.copy(this.root.quaternion)}}
}
function ik(A,T,la,lb,pole,leg){const d=V().subVectors(T,A);let l=clamp(d.length(),Math.abs(la-lb)+.02,(la+lb)*.9985);d.normalize();const ca=clamp((la*la+l*l-lb*lb)/(2*la*l),-1,1),sa=Math.sqrt(1-ca*ca),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),u=d.clone().multiplyScalar(ca).addScaledVector(p,sa),K=A.clone().addScaledVector(u,la),l2=A.clone().addScaledVector(d,l).sub(K).normalize();
 // hinge: rest arms have h=u x l; legs use +x
 const hinge=V().crossVectors(p,d).normalize();if(leg){/* knee forward (+z), leg down (-y) -> +x */}else hinge.crossVectors(u,l2).normalize();return{u,l:l2,hinge}}

// ---- poses. h*: hand from chest centre (chest frame); e*: elbow pole; w*: finger dir, palm dir, weight; c*: finger curls; f*: ankle offset, pitch, yaw; k*: knee pole
const base={hip:[0,0,0],pr:[0,0,0],sp:[0,0,0],hd:[0,0,0],hL:[.232,-.56,.05],hR:[-.232,-.56,.05],eL:[.35,-.1,-1],eR:[-.35,-.1,-1],wL:[0,-1,.12,-1,0,0,.8],wR:[0,-1,.12,1,0,0,.8],cL:[.35,.26,.34,.4,.46],cR:[.35,.26,.34,.4,.46],fL:[-.07,0,-.01,0,.16],fR:[.07,0,-.01,0,-.16],kL:[.12,0,1],kR:[-.12,0,1],hwL:[0,0,0,0],hwR:[0,0,0,0]};
const mk=(o={},b=base)=>{const r={};for(const k in b)r[k]=(o[k]||b[k]).slice();return r},mix=(a,b,t)=>{const r={};for(const k in a){const x=a[k],y=b[k];r[k]=x.map((v,i)=>v+(y[i]-v)*t)}return r};
Object.assign(window,{Person,POSE:{base,mk,mix},ACT:{V,Qn,clamp,lerp,canvas,cloth,hairMat,srgb,load,rnd,BI,Strands,trim,geo,streak}});
}
