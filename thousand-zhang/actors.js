// Actors: skinned bodies, IK posing, facial morphs, simulated cloth and hair.
{
const T3=THREE,V=(x=0,y=0,z=0)=>new T3.Vector3(x,y,z),Qn=()=>new T3.Quaternion(),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const M=PEOPLE,raw=Uint8Array.from(atob(M.blob),c=>c.charCodeAt(0)).buffer;PEOPLE.blob=null;
const arr=(C,[o,n])=>new C(raw,o,n),BI={};M.bones.forEach((b,i)=>BI[b]=i);
const load=n=>{const t=new T3.Texture(),i=new Image();i.onload=()=>{t.image=i;t.needsUpdate=true};i.src=TEX[n];t.wrapS=t.wrapT=T3.RepeatWrapping;t.anisotropy=8;return t},srgb=t=>(t.colorSpace=T3.SRGBColorSpace,t);
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.anisotropy=8;return t};
const rnd=(s=>()=>(s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296))(1234567);

// ---- shared textures
const tx={eye:srgb(load('eye')),eyeO:srgb(load('eyeO')),lash:srgb(load('lash')),headNY:load('headNY'),headNO:load('headNO'),teeth:srgb(load('teeth')),scar:srgb(load('scar')),scarN:load('scarN')};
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
// skin: wrapped red-shifted diffuse over a softened normal, light through thin flesh, two gloss lobes, baked occlusion
const GGX='BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,m2)';
const skinMat=(map,nm)=>{const m=new T3.MeshStandardMaterial({map,roughness:.52});if(nm){m.normalMap=nm;m.normalScale.set(1,1)}m.onBeforeCompile=s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ao;varying vec2 vAo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=ao;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAo;vec3 gN;')
 .replace('#include <lights_physical_pars_fragment>',T3.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',`vec3 irradiance=dotNL*directLight.color;vec3 dl=directLight.direction,wr=vec3(.36,.17,.12);
  vec3 nl=vec3(dot(normalize(mix(geometryNormal,gN,.7)),dl),dot(normalize(mix(geometryNormal,gN,.35)),dl),dot(normalize(mix(geometryNormal,gN,.15)),dl));
  vec3 sss=saturate((nl+wr)/(1.+wr))*mix(vec3(.55,.42,.38),vec3(1.),smoothstep(.15,.75,vAo.x))+saturate(.25-.75*dot(gN,dl))*vAo.y*vec3(.75,.16,.08);`)
  .replace('irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material )',`irradiance*smoothstep(.1,.6,vAo.x)*lobes(directLight.direction,geometryViewDir,geometryNormal,material)`)
  .replace('directDiffuse += irradiance *','directDiffuse += sss*directLight.color *')
  .replace('void RE_Direct_Physical(',`vec3 lobes(vec3 l,vec3 v,vec3 n,PhysicalMaterial m){m.roughness*=.72;vec3 a=BRDF_GGX(l,v,n,m);m.roughness=min(1.,m.roughness*1.75);return a*.45+BRDF_GGX(l,v,n,m)*.75;}
void RE_Direct_Physical(`))
 .replace('#include <roughnessmap_fragment>',nm?'float roughnessFactor=texture2D(normalMap,vNormalMapUv).b;':'float roughnessFactor=roughness;')
 .replace('#include <normal_fragment_maps>',nm?'gN=normal;{vec3 q=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;q.xy*=normalScale;q.z=sqrt(max(.05,1.-dot(q.xy,q.xy)));normal=normalize(tbn*q);}':'gN=normal;')
 .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=pow(vec3(clamp(vAo.x*1.12,0.,1.)),vec3(.75,1.05,1.2));reflectedLight.indirectSpecular*=vAo.x*vAo.x;')
 };return m};
// eyeball: lid shadow from the baked occlusion, a soft wet gloss
const eyeMat=map=>{const m=new T3.MeshStandardMaterial({map,roughness:.24});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ao;varying vec2 vAo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=ao;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAo;').replace('#include <opaque_fragment>','outgoingLight*=mix(vec3(.22,.14,.12),vec3(1.,.97,.95),smoothstep(.06,.60,vAo.x))*.86;\n#include <opaque_fragment>')};return m};
const sky=srgb(canvas(256,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#9fb6c9');q.addColorStop(.46,'#f4f1ea');q.addColorStop(.52,'#6d6a60');q.addColorStop(1,'#1d1b18');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(40,18,34,30)}));sky.mapping=T3.EquirectangularReflectionMapping;
const streak=`float hs(float x){return fract(sin(x*127.1)*43758.5453);}float hn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}`;
// the same noise fading to its mean once a strand is thinner than a pixel
const hq=`float hq(float x){return mix(hn(x),.5,smoothstep(.45,1.3,fwidth(x)));}`;
// hair: procedural strands, Kajiya-Kay highlights along the fibre. cut: cap (scalp shell), lock (tube), sheet (hanging curtain; layer shifts the pattern and lifts the shell)
const hairMat=(root,tip,cut,layer=0,lift=0)=>{const m=new T3.MeshStandardMaterial({color:0xffffff,roughness:.5,side:T3.DoubleSide,alphaToCoverage:true});m.defines={USE_UV:''};m.isHair=true;Object.assign(m,{blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.ZeroFactor,blendSrcAlpha:T3.ZeroFactor,blendDstAlpha:T3.OneFactor});/* coverage must not leak into the canvas alpha: it showed as a pale outline */m.customProgramCacheKey=()=>cut+layer+lift;m.onBeforeCompile=s=>{s.uniforms.cR={value:new T3.Color(root)};s.uniforms.cT={value:new T3.Color(tip)};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 hdir;varying vec3 vHT;').replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 h=hdir;\n#ifdef USE_SKINNING\nh=(skinMatrix*vec4(h,0.)).xyz;\n#endif\nvHT=normalMatrix*h;}');
 if(lift)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n{float f=1.-uv.y;transformed+=normal*(${lift.toFixed(4)})*smoothstep(.16,.42,f)*(1.-.55*f)*(.6+.8*sin(uv.x*19.+${(layer*2.1).toFixed(1)})*sin(uv.x*7.3+f*3.));}`);
 const A={cap:`float sx=vUv.x*760.;float st=.45*hq(sx)+.33*hq(sx*2.7+9.)+.22*hn(vUv.x*118.);float al=(vUv.y-.030*hq(sx*.7+3.)-.030*hq(sx*2.3)-.012*hn(vUv.x*60.))/max(fwidth(vUv.y)*1.2,.012)+.5;float shade=.62+.62*hn(vUv.x*150.)*(.6+.4*hn(vUv.x*37.));`,
 lock:`float sx=vUv.x*11.+floor(vUv.x)*31.;float st=.55*hq(sx)+.45*hq(sx*2.3+4.);float al=min((1.03-.55*hq(sx*.8+7.)-vUv.y)*9.,(hq(sx*.7+vUv.y*2.+3.)-vUv.y*.75+.22)*7.);float shade=.8+.35*hq(sx*.3);`,
 sheet:`float f=1.-vUv.y;float wv=.35*sin(f*7.+hn(vUv.x*9.+${layer}.)*6.)*f;float sx=vUv.x*300.+${layer*37}.+wv;float cl=hn(vUv.x*34.+${layer*11}.+wv*.12);float st=.5*hq(sx)+.3*hq(sx*2.6+5.)+.2*cl;float ed=min(vUv.x,1.-vUv.x);float al=min(min((1.02-.30*cl-.16*hq(sx*.7)-f)*22.,(hq(sx*.5+f*1.5)*.6+cl*.5-f*f*${layer?'.86':'.60'}+.20)*6.),(ed-.014*hq(sx*.35+f*2.)-.05*f*f)*160.);al=min(al,${layer?'(f-.20-.16*hq(sx*.6))*14.':'9.'});float shade=.55+.6*cl;`}[cut];
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#undef OPAQUE\n#include <common>\nuniform vec3 cR,cT;varying vec3 vHT;vec3 hT;float hS;'+streak+hq)
 .replace('#include <lights_physical_pars_fragment>',T3.ShaderChunk.lights_physical_pars_fragment
  .replace('reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',`{vec3 l=directLight.direction,h=normalize(l+geometryViewDir);float w=dot(geometryNormal,l),g=smoothstep(-.15,.45,w);vec3 t1=normalize(hT+geometryNormal*(.10+(hS-.5)*.34)),t2=normalize(hT-geometryNormal*(.14-(hS-.5)*.4));float a=dot(t1,h),b=dot(t2,h);
   reflectedLight.directSpecular+=directLight.color*g*(.055*pow(max(0.,1.-a*a),46.)+(cT*.8+.02)*(.45+hS)*.30*pow(max(0.,1.-b*b),16.)+cT*.05*g);float tl=dot(hT,l);irradiance=directLight.color*sqrt(max(0.,1.-tl*tl))*saturate(w*.7+.3)*.8;}`))
 .replace('#include <map_fragment>',A+`diffuseColor.a=clamp(al,0.,1.);if(diffuseColor.a<.06)discard;diffuseColor.rgb=mix(cR,cT,st*st)*shade;hS=st;`)
 .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vec3(1.12,1.,.84);')
 .replace('#include <normal_fragment_maps>','{hT=normalize(vHT+vec3(1e-6));vec3 sd=normalize(cross(hT,normal));normal=normalize(normal+sd*(st-.5)*.55);}')};return m};
const LOOKS=[
 {n:'Su',robe:'#7f9db6',collar:trim('#263f5a','#9fc0d8','#c9dbe6'),skirt:skirtMap('#7f9db6','#2b4663','#a9c6da'),belt:trim('#1e3148','#7fa3bf','#a9c6da'),trousers:'#86a3bb',shoes:'#22252b',hair:['#0c0908','#3a2c25'],sleeve:.30},
 {n:'Lu',robe:'#cfcfca',collar:trim('#cfd6da','#8fa1ad','#ffffff'),skirt:skirtMap('#cfcfca','#c2c9cc','#7f94a2'),belt:trim('#8c9aa5','#e9eef0','#e9eef0'),trousers:'#dddcd6',shoes:'#e6e4dd',hair:['#08080a','#2c2c34'],sleeve:.42},
 {n:'Lo',robe:'#33484c',collar:trim('#14191c','#b89a5a','#b89a5a'),skirt:skirtMap('#33484c','#14191c','#b89a5a','#6f8a8a'),belt:trim('#171c1f','#b89a5a','#c9ad6b'),trousers:'#3c4244',shoes:'#15171a',hair:['#6f6c66','#d6d2c8'],sleeve:.46}];

// ---- geometry of a part for character c
const CACHE={};
function geo(name,c){const key=name+c;if(CACHE[key])return CACHE[key];const p=M.parts[name],n=p.n,ip=arr(Int16Array,p.pos[c]),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=ip[i]*1e-4;
 const g=new T3.BufferGeometry(),idx=arr(Uint16Array,p.idx);g.setAttribute('position',new T3.BufferAttribute(pos,3));g.setAttribute('uv',new T3.BufferAttribute(arr(Float32Array,p.uv),2));g.setIndex(new T3.BufferAttribute(idx,1));
 g.setAttribute('skinIndex',new T3.BufferAttribute(arr(Uint8Array,p.si),4));const sw=new Float32Array(n*4),rw=arr(Uint8Array,p.sw);for(let i=0;i<n;i++){let s=0;for(let k=0;k<4;k++)s+=rw[i*4+k];for(let k=0;k<4;k++)sw[i*4+k]=rw[i*4+k]/(s||1)}g.setAttribute('skinWeight',new T3.BufferAttribute(sw,4));
 // normals welded across uv seams
 const id=new Uint32Array(n),mp=new Map();for(let i=0;i<n;i++){const k=ip[i*3]+','+ip[i*3+1]+','+ip[i*3+2];if(!mp.has(k))mp.set(k,i);id[i]=mp.get(k)}
 const N=new Float32Array(n*3);for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,d=idx[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[d]-pos[a],vy=pos[d+1]-pos[a+1],vz=pos[d+2]-pos[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const q of[idx[t],idx[t+1],idx[t+2]]){const o=id[q]*3;N[o]+=nx;N[o+1]+=ny;N[o+2]+=nz}}
 const Nn=new Float32Array(n*3);for(let i=0;i<n;i++){const o=id[i]*3,l=Math.hypot(N[o],N[o+1],N[o+2])||1;Nn[i*3]=N[o]/l;Nn[i*3+1]=N[o+1]/l;Nn[i*3+2]=N[o+2]/l}g.setAttribute('normal',new T3.BufferAttribute(Nn,3));
 if(p.ao)g.setAttribute('ao',new T3.BufferAttribute(arr(Uint8Array,p.ao[c]),2,true));
 if(p.mor){g.morphTargetsRelative=true;g.morphAttributes.position=M.morphs.map(k=>{const a=new Float32Array(n*3),m=p.mor[k];if(m){const ii=arr(Uint16Array,m[0]),dd=arr(Int16Array,m[1]);for(let q=0;q<ii.length;q++)for(let e=0;e<3;e++)a[ii[q]*3+e]=dd[q*3+e]*1e-4}return new T3.BufferAttribute(a,3)})}
 return CACHE[key]=g}

// fibre direction of a static hair mesh: where uv.y grows
const fibres=g=>{const p=g.attributes.position,u=g.attributes.uv,I=g.index.array,D=new Float32Array(p.count*3),a=V(),b=V(),t=V();for(let k=0;k<I.length;k+=3){const[i,j,l]=[I[k],I[k+1],I[k+2]];a.fromBufferAttribute(p,j).sub(t.fromBufferAttribute(p,i));b.fromBufferAttribute(p,l).sub(t);const x1=u.getX(j)-u.getX(i),x2=u.getX(l)-u.getX(i),d=x1*(u.getY(l)-u.getY(i))-x2*(u.getY(j)-u.getY(i));if(Math.abs(d)<1e-12)continue;t.set(0,0,0).addScaledVector(b,x1/d).addScaledVector(a,-x2/d).normalize();for(const q of[i,j,l]){D[q*3]+=t.x;D[q*3+1]+=t.y;D[q*3+2]+=t.z}}g.setAttribute('hdir',new T3.BufferAttribute(D,3));return g};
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
  g.setAttribute('uv',new T3.BufferAttribute(uvA,2));g.setIndex(ix);if(mat.isHair)g.setAttribute('hdir',new T3.BufferAttribute(new Float32Array(ru*rv*3),3));this.mesh=new T3.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;this.nr=new Float32Array(n*3)}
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
  const{nu,nv,U,ru,rv,P,closed}=this,pa=this.g.attributes.position.array,na=this.g.attributes.normal.array,ha=this.g.attributes.hdir?.array,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),ci=i=>closed?(i+nu)%nu:clamp(i,0,nu-1),cj=j=>clamp(j,0,nv-1),row=new Float32Array(12);
  for(let j=0;j<rv;j++){const j0=Math.min(Math.floor(j/U),nv-2),tj=j/U-j0;for(let i=0;i<ru;i++){const i0=closed?Math.floor(i/U):Math.min(Math.floor(i/U),nu-2),ti=i/U-i0;
   for(let e=0;e<3;e++){for(let q=0;q<4;q++){const r=cj(j0+q-1)*nu;row[q]=cr(P[(r+ci(i0-1))*3+e],P[(r+ci(i0))*3+e],P[(r+ci(i0+1))*3+e],P[(r+ci(i0+2))*3+e],ti)}pa[(j*ru+i)*3+e]=cr(row[0],row[1],row[2],row[3],tj)}}}
  for(let j=0;j<rv;j++)for(let i=0;i<ru;i++){const il=i?i-1:closed?ru-2:0,ir=i<ru-1?i+1:closed?1:i,a=(j*ru+ir)*3,b=(j*ru+il)*3,c=(Math.min(j+1,rv-1)*ru+i)*3,d=(Math.max(j-1,0)*ru+i)*3,ux=pa[a]-pa[b],uy=pa[a+1]-pa[b+1],uz=pa[a+2]-pa[b+2],tx=pa[c]-pa[d],ty=pa[c+1]-pa[d+1],tz=pa[c+2]-pa[d+2],x=ty*uz-tz*uy,y=tz*ux-tx*uz,z=tx*uy-ty*ux,l=Math.hypot(x,y,z)||1,o=(j*ru+i)*3;na[o]=x/l;na[o+1]=y/l;na[o+2]=z/l;if(ha){ha[o]=tx;ha[o+1]=ty;ha[o+2]=tz}}
  if(ha)this.g.attributes.hdir.needsUpdate=true;this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}
}
// a skirt panel stays on its own side of the leg: nearest-point pushes let a fast stride pass through the cloth
function keepSide(P,O,nu,nv,cols,D,up){const x=V(),d=V(),r=V();for(const c of cols){if(!c.leg)continue;x.subVectors(c.b,c.a);const L=x.length();x.divideScalar(L);/* a lap: the cloth just lies on the thigh */if(Math.abs(x.dot(up))<.5)continue;for(let i=0;i<nu;i++){d.copy(D[i]).addScaledVector(x,-D[i].dot(x));const m=d.length();if(m<.2)continue;d.divideScalar(m);
 for(let j=2;j<nv;j++){const o=(j*nu+i)*3;r.set(P[o]-c.a.x,P[o+1]-c.a.y,P[o+2]-c.a.z);const t=r.dot(x);if(t<0||t>L)continue;const R=c.ra+(c.rb-c.ra)*t/L+.012,al=r.dot(d),la=r.lengthSq()-t*t-al*al;if(la>=R*R)continue;const s=Math.sqrt(R*R-la)-al;if(s>0){P[o]+=d.x*s;P[o+1]+=d.y*s;P[o+2]+=d.z*s;O[o]+=d.x*s*.9;O[o+1]+=d.y*s*.9;O[o+2]+=d.z*s*.9}}}}}
// capsules {a,b,ra,rb} and the ground, all relative to the root translation
function collide(P,O,n,cols,A,pad){for(let k=0;k<n;k++){const o=k*3;let x=P[o],y=P[o+1],z=P[o+2],hit=0;for(const c of cols){const dx=c.b.x-c.a.x,dy=c.b.y-c.a.y,dz=c.b.z-c.a.z,t=clamp(((x-c.a.x)*dx+(y-c.a.y)*dy+(z-c.a.z)*dz)/(dx*dx+dy*dy+dz*dz+1e-9)),qx=x-c.a.x-dx*t,qy=y-c.a.y-dy*t,qz=z-c.a.z-dz*t,r=c.ra+(c.rb-c.ra)*t+pad,l=qx*qx+qy*qy+qz*qz;if(l<r*r){const s=r/(Math.sqrt(l)||1e-6);x+=qx*(s-1);y+=qy*(s-1);z+=qz*(s-1);hit=1}}
 if(A.floor){const g=A.floor(x+A.root.position.x,z+A.root.position.z)-A.root.position.y+.012;if(y<g&&y>g-(A.floorD||.6)){y=g;hit=2}}
 if(hit){P[o]=x;P[o+1]=y;P[o+2]=z;const f=hit==2?.5:.12;O[o]+=(x-O[o])*f;O[o+1]+=(y-O[o+1])*f;O[o+2]+=(z-O[o+2])*f}}}

// ---- hair, ribbons, beard, tassels: chains rendered as tapered strand-shaded tubes
class Strands{// d.g: guide points the first nodes are glued to; d.kids: tubes [across, out, half width, half depth] drawn round one simulated chain
 constructor(defs,mat,seg=9){this.d=defs;const m=this.m=seg+1;this.n=defs.length*m;this.P=new Float32Array(this.n*3);this.O=new Float32Array(this.n*3);let nt=0;for(const d of defs){d.kids??=[[0,0,d.w,d.r]];d.k0=nt;nt+=d.kids.length;if(d.g){const k=d.g.length;d.d=d.aim||V().subVectors(d.g[k-1],d.g[k-2]).toArray();d.g=along(new T3.CatmullRomCurve3(d.g).getPoints(48),d.len/seg)}else d.g=[V(...d.p)]}const R=this.R=6,L=this.L=seg*3+1,g=this.g=new T3.BufferGeometry(),nv=nt*L*(R+1),uv=new Float32Array(nv*2),ix=[];
  defs.forEach(d=>{for(let e=0;e<d.kids.length;e++){const q=d.k0+e;for(let j=0;j<L;j++)for(let i=0;i<=R;i++){const k=(q*L+j)*(R+1)+i;uv[k*2]=q+i/R*.999;uv[k*2+1]=d.solid?0:j/(L-1);if(j+1<L&&i<R)ix.push(k,k+1,k+R+1,k+1,k+R+2,k+R+1)}}});
  g.setAttribute('position',new T3.BufferAttribute(new Float32Array(nv*3),3));g.setAttribute('normal',new T3.BufferAttribute(new Float32Array(nv*3),3));g.setAttribute('uv',new T3.BufferAttribute(uv,2));g.setIndex(ix);if(mat.isHair)g.setAttribute('hdir',new T3.BufferAttribute(new Float32Array(nv*3),3));this.mesh=new T3.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=true}
 root(A,d,v,j=0){const b=BI[d.bone],p=d.g[j];return v.subVectors(p,A.J[b]).applyQuaternion(A.wq[b]).add(A.wp[b]).applyQuaternion(A.root.quaternion)}
 dir(A,d,v){return v.set(...d.d).normalize().applyQuaternion(A.wq[BI[d.bone]]).applyQuaternion(A.root.quaternion)}
 reset(A){const v=V(),u=V();this.d.forEach((d,q)=>{this.dir(A,d,u);for(let j=0;j<this.m;j++){if(j<d.g.length)this.root(A,d,v,j);else{v.addScaledVector(u,d.len/(this.m-1));u.y-=.35;u.normalize()}const o=(q*this.m+j)*3;this.P[o]=this.O[o]=v.x;this.P[o+1]=this.O[o+1]=v.y;this.P[o+2]=this.O[o+2]=v.z}})}
 step(A,dt,wind,cols,grav){const{P,O,m}=this,v=V(),u=V(),d2=dt*dt,c0=cols.filter(c=>!c.skull);this.d.forEach((d,q)=>{const s=q*m,l=d.len/(m-1),n=d.g.length;for(let j=n;j<m;j++){const o=(s+j)*3,vx=(P[o]-O[o])*.96,vy=(P[o+1]-O[o+1])*.96,vz=(P[o+2]-O[o+2])*.96;wind(P[o],P[o+1],P[o+2]+q*.05,v);const c=(d.drag||.42)*(1.2+1.4*j/m);O[o]=P[o];O[o+1]=P[o+1];O[o+2]=P[o+2];P[o]+=clamp(vx+(v.x-vx/dt)*c*d2,-.12,.12);P[o+1]+=clamp(vy+((v.y-vy/dt)*c-grav)*d2,-.12,.12);P[o+2]+=clamp(vz+(v.z-vz/dt)*c*d2,-.12,.12)}
   for(let j=0;j<n;j++){this.root(A,d,v,j);const o=(s+j)*3;O[o]=P[o];O[o+1]=P[o+1];O[o+2]=P[o+2];P[o]=v.x;P[o+1]=v.y;P[o+2]=v.z}
   this.dir(A,d,u);
   const st=d.stiff??.5;for(let it=0;it<3;it++){for(let j=n;j<m;j++){const a=(s+j-1)*3,b=(s+j)*3,k=st*Math.pow(1-(j-n+1)/(m-n+1),2);if(it==0){P[b]+=(P[a]+u.x*l-P[b])*k;P[b+1]+=(P[a+1]+u.y*l-P[b+1])*k;P[b+2]+=(P[a+2]+u.z*l-P[b+2])*k}let x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2];const e=l/(Math.hypot(x,y,z)||1e-6);P[b]=P[a]+x*e;P[b+1]=P[a+1]+y*e;P[b+2]=P[a+2]+z*e}
    if(it<2&&!d.free)collide(P.subarray((s+n)*3,(s+m)*3),O.subarray((s+n)*3,(s+m)*3),m-n,d.skull?cols:c0,A,d.pad??d.r*.6)}})}
 draw(A){const{P,m,R,L}=this,pa=this.g.attributes.position.array,na=this.g.attributes.normal.array,ha=this.g.attributes.hdir?.array,p=V(),t=V(),s=V(),b=V(),h=V().setFromMatrixColumn(new T3.Matrix4().makeRotationFromQuaternion(Qn().multiplyQuaternions(A.root.quaternion,A.wq[BI.head])),0);
  const at=(q,x,out)=>{const i=Math.min(Math.floor(x),m-2),f=x-i,g=k=>(q*m+clamp(k,0,m-1))*3,a=g(i-1),B=g(i),c=g(i+1),d=g(i+2);for(let e=0;e<3;e++){const A0=P[a+e],B0=P[B+e],C0=P[c+e],D0=P[d+e];out.setComponent(e,.5*(2*B0+(C0-A0)*f+(2*A0-5*B0+4*C0-D0)*f*f+(3*B0-A0-3*C0+D0)*f*f*f))}return out},p2=V();
  this.d.forEach((d,q)=>{for(let j=0;j<L;j++){const x=j/(L-1)*(m-1);at(q,x,p);at(q,Math.min(x+.2,m-1),p2);t.copy(p2);at(q,Math.max(x-.2,0),p2);t.sub(p2).normalize();s.copy(h).addScaledVector(t,-h.dot(t)).normalize();if(d.tw){b.crossVectors(t,s);const c=Math.cos(d.tw),e=Math.sin(d.tw);s.multiplyScalar(c).addScaledVector(b,e).normalize()}b.crossVectors(t,s);const f=j/(L-1),tp=d.solid?1:Math.min(1,(d.t0??.10)+f*5)*(1-Math.pow(f,2.4)*.82),sp=(d.sp??.6)+(1-(d.sp??.6))*Math.sin(Math.min(1,f*1.7)*1.57)-.55*f*f;
   for(let e=0;e<d.kids.length;e++){const K=d.kids[e],w=K[2]*tp,r=K[3]*tp,ph=e*2.4+q,ox=(K[0]+(d.curl||0)*f*Math.sin(f*8+ph))*sp,oy=(K[1]+(d.curl||0)*f*Math.cos(f*7+ph*1.7))*sp,cx=p.x+s.x*ox+b.x*oy,cy=p.y+s.y*ox+b.y*oy,cz=p.z+s.z*ox+b.z*oy;
   for(let i=0;i<=R;i++){const a=i/R*6.28318,ca=Math.cos(a),sa=Math.sin(a),k=(((d.k0+e)*L+j)*(R+1)+i)*3;pa[k]=cx+s.x*ca*w+b.x*sa*r;pa[k+1]=cy+s.y*ca*w+b.y*sa*r;pa[k+2]=cz+s.z*ca*w+b.z*sa*r;let nx=s.x*ca/w+b.x*sa/r,ny=s.y*ca/w+b.y*sa/r,nz=s.z*ca/w+b.z*sa/r;const l=Math.hypot(nx,ny,nz)||1;na[k]=nx/l;na[k+1]=ny/l;na[k+2]=nz/l;if(ha){ha[k]=t.x;ha[k+1]=t.y;ha[k+2]=t.z}}}}});if(ha)this.g.attributes.hdir.needsUpdate=true;
  this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}
}
// points every l along a polyline
const along=(g,l)=>{const o=[g[0].clone()];let i=0,a=g[0].clone();for(;;){let r=l;while(i+1<g.length&&a.distanceTo(g[i+1])<r){r-=a.distanceTo(g[i+1]);a.copy(g[++i])}if(i+1>=g.length)return o;a.addScaledVector(V().subVectors(g[i+1],a).normalize(),r);o.push(a.clone())}};

const basis=(u,h,out)=>{const w=V().crossVectors(u,h).normalize(),h2=V().crossVectors(w,u);return out.setFromRotationMatrix(new T3.Matrix4().makeBasis(u,h2,w))};
const FACE=M.morphs;
class Person{
 constructor(c,scene){this.c=c;const L=this.L=LOOKS[c],J=this.J=M.joints[c].map(j=>V(...j));this.root=new T3.Group();scene.add(this.root);const bones=this.bones=M.bones.map((b,i)=>{const o=new T3.Bone();o.name=b;return o});
  bones.forEach((b,i)=>{const p=M.parent[i];p<0?(this.root.add(b),b.position.copy(J[i])):(bones[p].add(b),b.position.subVectors(J[i],J[p]))});this.root.updateMatrixWorld(true);const sk=this.sk=new T3.Skeleton(bones);
  this.wq=J.map(Qn);this.wp=J.map(j=>j.clone());this.k=(J[BI['upperleg01.L']].y)/(M.joints[1][BI['upperleg01.L']][1]);this.face=Object.fromEntries(FACE.map(k=>[k,0]));this.parts={};this.colL=[];this.sims=[];this.look=null;this.lookW=0;this.t=0;
  const add=(n,mat,o={})=>{const m=new T3.SkinnedMesh(geo(n,c),mat);m.bind(sk,new T3.Matrix4());m.frustumCulled=false;m.castShadow=o.cast!==false;m.receiveShadow=true;if(o.order)m.renderOrder=o.order;this.root.add(m);if(m.geometry.morphAttributes.position)m.updateMorphTargets();return this.parts[n]=m};
  add('skin',[skinMat(srgb(load('head'+L.n)),c==2?tx.headNO:tx.headNY),skinMat(srgb(load('skin'+L.n))),cloth({color:L.robe})]);{const g=this.parts.skin.geometry,nh=M.parts.skin.nh,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,I=g.index.array,hid=new Set(['upperarm01.L','upperarm02.L','upperarm01.R','upperarm02.R','lowerarm01.L','lowerarm01.R'].map(n=>BI[n])),h=i=>{let s=0;for(let k=0;k<4;k++)if(hid.has(si.array[i*4+k]))s+=sw.array[i*4+k];return s>.5};const o=[],u=[];for(let t=0;t<I.length;t+=3)(t>=nh&&h(I[t])&&h(I[t+1])&&h(I[t+2])?u:o).push(I[t],I[t+1],I[t+2]);g.setIndex([...o,...u]);g.clearGroups();g.addGroup(0,nh,0);g.addGroup(nh,o.length-nh,1);g.addGroup(o.length,u.length,2)}add('eyes',eyeMat(c==2?tx.eyeO:tx.eye));
  add('cornea',new T3.MeshStandardMaterial({color:0,roughness:.10,envMap:sky,envMapIntensity:2.4,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}),{cast:false,order:4});
  add('lashes',new T3.MeshStandardMaterial({map:tx.lash,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,transparent:true,opacity:c==2?.45:.8,depthWrite:false,side:T3.DoubleSide,color:c==2?0x777777:0x0a0808}),{cast:false,order:3});
  add('teeth',new T3.MeshStandardMaterial({map:tx.teeth,roughness:.25}));add('tongue',new T3.MeshStandardMaterial({color:0x9c4a48,roughness:.45}));
  add('robe',cloth({color:L.robe}));add('inner',cloth({color:0xf3f0e8}));{/* only the neckline shows: elsewhere the shirt would poke through the robe */const g=this.parts.inner.geometry,p=g.attributes.position,I=g.index.array,o=[];for(let t=0;t<I.length;t+=3)if([0,1,2].every(e=>Math.abs(p.getX(I[t+e]))<.095&&p.getZ(I[t+e])>.03))o.push(I[t],I[t+1],I[t+2]);g.setIndex(o)}const inC=cloth({color:0xf5f2ea});add('collarInR',inC);add('collarInL',inC);const col=cloth({map:L.collar});L.collar.repeat.set(3,1);add('collarR',col);add('collarL',col);L.belt.repeat.set(5,1);add('belt',cloth({map:L.belt}));
  add('trousers',cloth({color:L.trousers}));add('shoes',cloth({color:L.shoes,roughness:.8}));add('soles',cloth({color:0xe9e4d8}));this.capMat=hairMat(...L.hair,'cap');fibres(geo('cap',c));add('cap',this.capMat);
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
 // hair: every root and guide comes from tools/hair.py, measured on this skull
 buildHair(scene){const c=this.c,h=M.hair[c],pts=k=>{const a=arr(Float32Array,h[k]),o=[];for(let i=0;i<a.length;i+=3)o.push(V(a[i],a[i+1],a[i+2]));return o},rows=(k,n)=>{const a=pts(k),o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o},top=pts('top')[0],up=pts('crown')[0],cr=[up.x,up.y,up.z],H=this.J[BI.head],hm=hairMat(...this.L.hair,'lock'),defs=[];this.hc=pts('hc')[0];
  {const g=geo('cap',c).attributes.position,r=[],q=V();for(let i=0;i<g.count;i++){q.fromBufferAttribute(g,i).sub(this.hc);if(q.z<-.03&&Math.abs(q.y)<.05)r.push(q.length())}r.sort((a,b)=>a-b);this.skull=r[r.length*.9|0]||.1}
  const tuft=(g,d,len,kids,o={})=>defs.push({bone:'head',g,d,len,kids,r:.004,...o}),fine=(n,w,sx,sy=sx*.5)=>[...Array(n)].map((_,i)=>[(rnd()*2-1)*sx,(rnd()*2-1)*sy,w*(.7+.6*rnd()),w*.5]);
  // hanging curtain: cloth rows glued to the skull down to the nape, free below; two lifted shells share the geometry
  const curtain=(k,layerRows,nu,bone,len,nv,hang,off)=>{const g=layerRows,ng=g[0].length,A=g.map(r=>r[ng-1]),mx=A.reduce((s,p)=>s+p.x,0)/nu,cl=new Cloth(nu,nv,(i,j)=>{const r=g[i];if(j<ng)return[r[j].x,r[j].y,r[j].z];const f=(j-ng+1)/(nv-ng),e=r[ng-1];return hang(e,f,len)},{closed:false,mat:hairMat(...this.L.hair,'sheet'),drag:.7,uv:[1,1]});cl.J=Object.fromEntries(M.bones.map((b,i)=>[b,this.J[i]]));cl.anchor=BI[bone];for(let j=0;j<ng;j++)for(let i=0;i<nu;i++)cl.pin(j*nu+i,bone,Math.min(1,(ng-j)*.22));
   cl.hair=1;cl.shells=off.map((o,q)=>{const m=new T3.Mesh(cl.g,hairMat(...this.L.hair,'sheet',q+1,o));m.frustumCulled=false;m.castShadow=m.receiveShadow=true;cl.mesh.add(m);return m});scene.add(cl.mesh);this.sims.push(cl);return cl};this.curt=[];
  if(c!=1)this.curt.push(curtain('back',rows('back',10).slice(0,17),17,'head',c==2?.38:.44,18,(e,f,l)=>[e.x*(1-.34*f*f),e.y-l*f,e.z-.01*f],[.005,-.005]));
  else{const e2=V(0,0,-1);for(let i=0;i<13;i++){const a=i/13*6.283,rg=V(Math.cos(a),0,0).addScaledVector(V().crossVectors(up,V(1,0,0)),Math.sin(a)),P=(u,b,r,y=0)=>top.clone().addScaledVector(up,u).addScaledVector(e2,b).addScaledVector(rg,r).add(V(0,y,0));tuft([P(.006,0,.008),P(.024,.004,.010),P(.033,.022,.014,-.002),P(.027,.040,.017,-.014),P(.013,.050,.019,-.036)],[0,-1,-.4],.60+rnd()*.10,fine(9,.0052,.013,.011),{skull:1,t0:.5,stiff:.05,sp:.35,curl:.004,pad:.022})}}
  rows('tem',12).forEach((g,i)=>tuft(g,[0,-1,.02],(c==1?.22:.21)+.02*(i%3)+rnd()*.03,fine(3,.0019,.0030,.0014),{stiff:.35,sp:.5,curl:.004,pad:.002}));
  if(c==0)rows('fore',12).forEach((g,i)=>tuft(g,[.1*(i<2?1:-1),-1,-.05],.20+.03*(i%2)+rnd()*.02,fine(3,.0017,.0028,.0012),{stiff:.6,sp:.4,curl:.002,pad:.002}));
  if(c==2){rows('mou',12).forEach((g,i)=>tuft(g,[i<5?.25:-.25,-1,.12],.15-.010*(i%5)+rnd()*.02,fine(3,.0019,.0022,.0012),{stiff:.6,sp:.5,curl:.002,pad:.002}));
rows('beard',12).forEach(g=>{const e=g[11],a=Math.min(1,Math.abs(e.x)/.034);tuft(g,0,.27-.10*a*a-rnd()*.04,fine(4,.0027,.0046,.0036),{bone:'jaw',aim:[-e.x*4,-1,.42],stiff:.55,drag:.2,sp:.75,curl:.004,pad:.004})})}
  this.hair=new Strands(defs,hm,14);scene.add(this.hair.mesh);this.sims.push(this.hair);
  // coiled topknot or ponytail base, ribbon, hairpin
  const kn=new T3.Group(),hb=this.bones[BI.head];const coil=(turns,r0,r1,h0,h1,w0)=>{const q=[];for(let i=0;i<=60;i++){const f=i/60,a=f*turns*6.283,r=r0+(r1-r0)*f;q.push(V(Math.cos(a)*r,h0+(h1-h0)*f,Math.sin(a)*r))}const g=new T3.TubeGeometry(new T3.CatmullRomCurve3(q),120,w0,12),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i)*2.2+5,.01+u.getX(i)*.05);const m=new T3.Mesh(fibres(g),hm);m.castShadow=m.receiveShadow=true;kn.add(m)};
  if(c!=1){coil(1.9,.0185,.010,.010,.034,.0125);const g=new T3.SphereGeometry(.0165,20,14),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*3+9,.02+.03*u.getY(i));const m=new T3.Mesh(fibres(g),hm);m.position.y=.034;m.castShadow=true;kn.add(m)}else{const g=new T3.CylinderGeometry(.0135,.021,.030,24,4,true),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*3+9,.02+.03*u.getY(i));const m=new T3.Mesh(fibres(g),hm);m.position.y=.006;m.castShadow=true;kn.add(m)}
  const rm=cloth({color:[0x24405f,0xf4f4f0,0x8b7434][c],roughness:.6});for(let i=0;i<3;i++){const r=new T3.Mesh(new T3.TorusGeometry([.0225,.0165,.0225][c]-(c==1?.0008*i:0),.0030,10,40),rm);r.rotation.x=Math.PI/2+.10*(i-1);r.position.y=(c==1?.010:.001)+.0040*i;r.castShadow=true;kn.add(r)}
  if(c==2){const gold=new T3.MeshStandardMaterial({color:0xc9a55a,metalness:.85,roughness:.34,envMap:sky,envMapIntensity:.5,side:T3.DoubleSide}),g=new T3.PlaneGeometry(1,1,48,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)*2,h=p.getY(i)+.5,a=x*1.15,H=.015+.021*Math.pow(Math.cos(x*1.45),4)+.004*Math.pow(Math.abs(Math.sin(x*4.4)),2),r=.0305+.0035*Math.sin(h*3.14)-.004*h;p.setXYZ(i,Math.sin(a)*r,-.002+h*H,Math.cos(a)*r)}g.computeVertexNormals();const u=new T3.Mesh(g,gold);u.castShadow=true;kn.add(u);for(const[y,r]of[[0,.0312],[.0042,.0326]]){const m=new T3.Mesh(new T3.TorusGeometry(r,.0011,8,40,2.42),gold);m.rotation.set(Math.PI/2,0,0);m.rotation.z=Math.PI/2-1.21;m.position.y=y;kn.add(m)}const j=new T3.Mesh(new T3.SphereGeometry(.0048,16,12),new T3.MeshStandardMaterial({color:0x7fc4a0,roughness:.15,envMap:sky,envMapIntensity:.4}));j.position.set(0,.016,.0345);kn.add(j)}
  if(c!=1){const pin=new T3.Mesh(new T3.CylinderGeometry(.0024,.0015,.135,10),new T3.MeshStandardMaterial(c==2?{color:0xc9a55a,metalness:.85,roughness:.3,envMap:sky,envMapIntensity:.5}:{color:0x4a2f1c,roughness:.5}));pin.rotation.z=Math.PI/2+.10;pin.position.y=.024;pin.castShadow=true;kn.add(pin);const kb=new T3.Mesh(new T3.SphereGeometry(.0052,14,10),pin.material);kb.position.set(-.067,.0173,0);kn.add(kb)}
  kn.position.subVectors(top,H);kn.quaternion.setFromUnitVectors(V(0,1,0),up);hb.add(kn);this.knot=kn;
  // ribbon tails, sash tails
  const rc=cloth({color:[0x24405f,0xf6f6f2,0x20282b][c],roughness:.7}),rd=[];if(c!=2)for(const s of[-1,1])rd.push({bone:'head',p:[top.x+s*(c?.022:.012),top.y+.004,top.z-(c?.012:.022)],d:[s*(c?.34:.22),-1,-.75],len:c?.40:.34,w:.0062,r:.0009,solid:1,stiff:.12,drag:1.1,tw:s*.5,skull:1,pad:c?.014:.010});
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
  const F=this.face,m=this.parts;for(const n of['skin','eyes','cornea','lashes','teeth','tongue'])if(m[n]?.morphTargetInfluences)FACE.forEach((x,i)=>m[n].morphTargetInfluences[i]=F[x]);
  {const o=.10+.9*clamp(F.open*3);m.teeth.material.color.setScalar(o);m.tongue.material.color.setRGB(.33*o,.07*o,.065*o)}
  this.root.updateMatrixWorld(true)}
 cols(){const w=n=>this.wp[BI[n]].clone().applyQuaternion(this.root.quaternion),k=this.k,c=(a,b,ra,rb)=>({a,b,ra,rb}),o=[],f=(v,x,y,z)=>v;const hip=w('root'),q=Qn().multiplyQuaternions(this.root.quaternion,this.wq[BI.spine03]),off=(v,x,y,z,qq=q)=>v.add(V(x*k,y*k,z*k).applyQuaternion(qq));
  this.legC=[c(off(w('root'),0,.03,.07),off(w('root'),0,.03,.09),.125,.125)];for(const s of'LR'){this.legC.push(c(w('upperleg01.'+s),w('lowerleg01.'+s),.118,.096),c(w('lowerleg01.'+s),w('foot.'+s),.094,.070));for(const e of this.legC.slice(-2))e.leg=1;this.legC.push(c(w('foot.'+s),off(w('foot.'+s),0,-.03,.12,Qn().multiplyQuaternions(this.root.quaternion,this.wq[BI['foot.'+s]])),.05,.045))}
  this.torC=[c(off(w('spine04'),0,0,.045),off(w('spine01'),0,.05,.075),.13,.135),c(w('upperarm01.L'),w('upperarm01.R'),.07,.07),{...c(0,0,this.skull,this.skull),skull:1}];{const b=BI.head,q=V().subVectors(this.hc,this.J[b]).applyQuaternion(this.wq[b]).add(this.wp[b]).applyQuaternion(this.root.quaternion);this.torC[2].a=q;this.torC[2].b=q}this.armC={};for(const s of'LR')this.armC[s]=[c(w('upperarm01.'+s),w('lowerarm01.'+s),.05,.043),c(w('lowerarm01.'+s),w('wrist.'+s),.043,.032)]}
 stepSim(dt,wind,grav=9.8){this.cols();this.skirt.step(this,dt,wind,[...this.legC,...(this.extra||[])],grav);for(const s of'LR')this.sleeves[s].step(this,dt,wind,[...this.armC[s],this.torC[0],...this.legC.slice(0,3),...(this.extra||[])],grav);for(const h of this.curt)h.step(this,dt,wind,this.torC.slice(0,2),grav*.8);this.hair.step(this,dt,wind,this.torC,grav*.8);this.rib.step(this,dt,wind,[...this.torC,...this.legC.slice(0,2)],grav*.7)}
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
