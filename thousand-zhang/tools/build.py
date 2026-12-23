# Rebuilds ../people.js (bodies, clothes, rig, hair guides). Work folder: this script with its neighbours, npm makehuman-data@0.0.2 unpacked
# into ./mh and npm ara3d-data@1.4.0 (CC0 skins) into ./dl/ara. Needs numpy scipy pillow trimesh embreex rtree opencv-python-headless.
#   python build.py; python tex.py; python face.py   -> out/people.js, out/tex.js, out/face.js, out/heyuqing-data.js (He Yuqing, not in the film), copied next to index.html
# Head shapes: python fit.py -> faces.json, read by mhlib.heads() (average.py makes its target from example photos)
import json,base64,io,numpy as np
from scipy.spatial import cKDTree
from PIL import Image,ImageFilter,ImageDraw
from mhlib import *
rng=np.random.default_rng(7)
C=chars(); CH=['su','lu','lo','he']; REF=C['lu']
J=RIG['joints']; RB=RIG['bones']
def jp(V,b,e='head'): return V[J[RB[b][e]]].mean(0)
# ---------- bones: keep the ones the animation drives, fold the rest into the nearest kept ancestor
keep=['root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head','jaw','eye.L','eye.R']
for s in 'LR':
    keep+=[f'{n}.{s}' for n in ['clavicle','shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02','wrist','metacarpal1','metacarpal2','metacarpal3','metacarpal4']]
    keep+=[f'finger{i}-{j}.{s}' for i in range(1,6) for j in range(1,4)]
    keep+=[f'{n}.{s}' for n in ['pelvis','upperleg01','upperleg02','lowerleg01','lowerleg02','foot']]
def anc(b):
    while b not in keep: b=RB[b]['parent']
    return b
def order(bs):
    out=[]
    def add(b):
        if b in out: return
        p=RB[b]['parent']
        if p: add(anc(p))
        out.append(b)
    for b in bs: add(b)
    return out
BONES=order(keep); BI={b:i for i,b in enumerate(BONES)}; NB=len(BONES)
PAR=[BI[anc(RB[b]['parent'])] if RB[b]['parent'] else -1 for b in BONES]
W0=np.zeros((NV,NB))
for k in range(4):
    idx=np.array([BI[anc(BIDX[i])] for i in SI[:,k]]); np.add.at(W0,(np.arange(NV),idx),SW[:,k])
W0/=np.maximum(W0.sum(1,keepdims=True),1e-9)
# ---------- expression morphs
E=lambda *n: sum(T('expression/units/asian/'+x) for x in n)
MOR={'blink':E('eye-left-closure','eye-right-closure'),'wide':E('eye-left-opened-up','eye-right-opened-up'),'browUp':E('eyebrows-left-up','eyebrows-right-up'),
 'browDown':E('eyebrows-left-down','eyebrows-right-down'),'browSad':E('eyebrows-left-inner-up','eyebrows-right-inner-up'),'open':E('mouth-open'),
 'smile':E('mouth-corner-puller'),'frown':E('mouth-depression'),'purse':E('mouth-protusion')}
# ---------- helpers
def quads(g): return F[F[:,5]==GRP.index(g)]
def tri(q): return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
def normals(P,t):
    n=np.zeros_like(P); fn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]])
    for k in range(3): np.add.at(n,t[:,k],fn)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def compact(q,*arrs):
    u,inv=np.unique(q,return_inverse=True); return inv.reshape(q.shape),[a[u] for a in arrs]
def subdiv(q,*arrs):
    n=len(arrs[0]); e=np.sort(np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]),axis=1)
    ue,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.reshape(4,-1); m=len(q)
    out=[np.concatenate([a,(a[ue[:,0]]+a[ue[:,1]])/2,a[q].mean(1)]) for a in arrs]
    ei=n+inv; ci=n+len(ue)+np.arange(m)
    return np.concatenate([np.stack([q[:,i],ei[i],ci,ei[(i+3)%4]],1) for i in range(4)]),out
def smooth(P,q,it,lam=.5):
    e=np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]); s=np.sort(e,axis=1); ue,cnt=np.unique(s,axis=0,return_counts=True)
    bd=np.zeros(len(P),bool); bd[ue[cnt==1].ravel()]=True; P=P.copy()
    for _ in range(it):
        a=np.zeros_like(P); c=np.zeros(len(P)); 
        for x,y in((0,1),(1,0)): np.add.at(a,ue[:,x],P[ue[:,y]]); np.add.at(c,ue[:,x],1)
        d=a/np.maximum(c,1)[:,None]-P; d[bd]=0; P+=lam*d
    return P
skinV=np.unique(F[F[:,5]==0][:,1:5]); tightV=np.unique(quads('helper-tights')[:,1:5])
def deformer(idx,k=5):
    tree=cKDTree(REF[idx])
    def f(P):
        d,i=tree.query(P,k=k); w=1/np.maximum(d,1e-3)**2; w/=w.sum(1,keepdims=True)
        return [P+(w[...,None]*(C[c][idx[i]]-REF[idx[i]])).sum(1) for c in CH]
    return f
defT=deformer(tightV,6); defB=deformer(skinV,5)
def wknn(P,srcP,srcW,k=4):
    d,i=cKDTree(srcP).query(P,k=k); w=1/np.maximum(d,1e-3)**2; w/=w.sum(1,keepdims=True); return (w[...,None]*srcW[i]).sum(1)
import os; os.makedirs('out',exist_ok=True)
PARTS=[]
def part(name,Ps,uv,W,t,**kw):
    """Ps: one position array per character (dm); 4 strongest weights; her=1: worn by He Yuqing only"""
    i4=np.argsort(-W,axis=1)[:,:4]; w4=np.take_along_axis(W,i4,1); w4/=np.maximum(w4.sum(1,keepdims=True),1e-9)
    PARTS.append(dict(name=name,P=Ps,uv=uv,si=i4,sw=w4,t=t,**kw)); print(name,len(uv),'v',len(t),'t')
def from_quads(name,fr,Ps,W,uvsrc,mor=None):
    vi=fr[:,1:5].ravel(); ui=fr[:,6:10].ravel(); key=np.stack([vi,ui],1)
    u,inv=np.unique(key,axis=0,return_inverse=True); q=inv.reshape(-1,4)
    M={k:m[u[:,0]] for k,m in mor.items()} if mor else None
    # recompute seamless normals on the welded mesh later in JS via 'weld' ids
    part(name,[P[u[:,0]] for P in Ps],uvsrc[u[:,1]],W[u[:,0]],tri(q),mor=M,weld=np.unique(u[:,0],return_inverse=True)[1])
VS=[C[c] for c in CH]
# ---------- body surface: one Catmull-Clark step (linear, so it applies to morphs as well)
from atlas import hu,HEADQ
bq=quads('body')
def cc(q,A):
    q2,(L,)=subdiv(q,A); c_=L[q2].mean(1); S=np.zeros_like(L); n_=np.zeros(len(L)); np.add.at(S,q2,c_[:,None]); np.add.at(n_,q2,1)
    e=np.sort(np.concatenate([q2[:,[i,(i+1)%4]] for i in range(4)]),axis=1); ue,cn=np.unique(e,axis=0,return_counts=True); bd=np.zeros(len(L),bool); bd[ue[cn==1].ravel()]=True
    m=(n_>0)&~bd; o=L.copy(); o[m]=L[m]+(S[m]/n_[m,None]-L[m])*(4/n_[m,None]); return q2,o
bv=bq[:,1:5]; Q2=None; VS2=[]
for V_ in VS: Q2,o=cc(bv,V_); VS2.append(o)
MO2={k:cc(bv,m)[1] for k,m in MOR.items()}; W2=subdiv(bv,W0)[1][0]; UQ2,(UV2,)=subdiv(bq[:,6:10],UV)
VC=[o[:NV] for o in VS2]; MC={k:o[:NV] for k,o in MO2.items()}   # smoothed control points, for everything fitted to the face
c=REF[bv].mean(1); ax=abs(c[:,0]); arm=W0[:,[i for b,i in BI.items() if b.startswith(('lowerarm','wrist','meta','finger'))]].sum(1)
armq=arm[bv].mean(1); legR=W0[:,[BI['lowerleg01.R'],BI['lowerleg02.R']]].sum(1)[bv].mean(1)
vis=((c[:,1]>5.7)&(ax<1.5))|((c[:,1]>4.65)&(ax<1.1)&(c[:,2]>.2))|(armq>.25)
isH=HEADQ(UV[bq[:,6:10]])&(ax<1.6);                                       # the left forearm's uv island reaches into the head's crop
HEADQ_=np.tile(isH&(REF[bv].mean(1)[:,2]>.6),4); v2=np.tile(vis,4); h2=np.tile(isH,4)[v2]; qv,qu=Q2[v2],UQ2[v2]; o=np.argsort(~h2,kind='stable'); qv,qu,h2=qv[o],qu[o],h2[o]
key=np.stack([qv.ravel(),qu.ravel(),np.repeat(h2,4)],1); u_,inv=np.unique(key,axis=0,return_inverse=True); sq=inv.reshape(-1,4)
suv=UV2[u_[:,1]].copy(); hm=u_[:,2]==1; suv[hm]=hu(suv[hm]); SKIN=[V_[u_[:,0]] for V_ in VS2]; c=SKIN[1][sq].mean(1); a_=abs(c[:,0]); k_=(c[:,1]>6.6)|(a_>1.9)|np.where(c[:,2]<-.2,a_<.5,c[:,1]>6.25-(.86-a_)*1.75); sq,h2=sq[k_],h2[k_]   # on the chest only what the opening of the inner shirt shows (cutV below), a little wider
st=np.concatenate([tri(sq[h2]),tri(sq[~h2])])
# ---------- occlusion and thinness by ray casting: x = open sky seen, y = how thin the flesh is behind the point (ears, nostrils)
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
def fan(n,seed=2):
    r=np.random.default_rng(seed); i=np.arange(n)+.5; ph=np.pi*(1+5**.5)*i; z=np.sqrt(1-i/n); s=np.sqrt(1-z*z); return np.stack([np.cos(ph)*s,np.sin(ph)*s,z],1)
FAN=fan(96)
def frame(n):
    a=np.where(abs(n[:,:1])>.9,[[0,1.,0]],[[1.,0,0]]); t=np.cross(n,a); t/=np.linalg.norm(t,axis=1,keepdims=True); return t,np.cross(n,t)
def occl(ray,P,N,far):
    t,b=frame(N); D=(t[:,None]*FAN[None,:,:1]+b[:,None]*FAN[None,:,1:2]+N[:,None]*FAN[None,:,2:]).reshape(-1,3); O=np.repeat(P+N*.012,len(FAN),0); hit=np.ones(len(O))*far
    loc,ri,_=ray.intersects_location(O,D,multiple_hits=False); hit[ri]=np.minimum(np.linalg.norm(loc-O[ri],axis=1),far); return (hit/far).reshape(len(P),-1)
eyeP=proxy('eyes/HighPolyEyes/HighPolyEyes'); AO=[];HM=[];EYEW=[]
for V_,Vc in zip(VS2,VC):
    ev=(Vc[eyeP['ref']]*eyeP['w'][...,None]).sum(1)+eyeP['off']; t_=tri(Q2); m_=trimesh.Trimesh(np.concatenate([V_,ev]),np.concatenate([t_,tri(eyeP['F'][:,1:5])+len(V_)]),process=False); r_=RayMeshIntersector(m_); HM.append(r_)
    n_=normals(V_,t_)[u_[:,0]]; P_=V_[u_[:,0]]; o1=occl(r_,P_,n_,1.0).mean(1); o2=occl(r_,P_-n_*.03,-n_,.5).mean(1); AO.append(np.stack([o1,np.clip(1-o2*2.2,0,1)*np.clip((abs(P_[:,0])-.62)/.06,0,1)],1))          # light shines through ears and fingers, not through folded eyelids
HEAD=dict(uv=suv[hm],q=sq[h2])
part('skin',SKIN,suv,W2[u_[:,0]],st,mor={k:m[u_[:,0]] for k,m in MO2.items()},nh=int(h2.sum()*6),ao=AO)
# ---------- face proxies (eyes, brows, lashes, teeth, tongue) follow the morphs too
def prox(name,p,keepf=None,ao=False):
    d=proxy(p); f=lambda V:(V[d['ref']]*d['w'][...,None]).sum(1)
    W=(W0[d['ref']]*d['w'][...,None]).sum(1); fr=d['F'] if keepf is None else d['F'][keepf(d)]
    vi=fr[:,1:5].ravel(); ui=fr[:,6:10].ravel(); u,inv=np.unique(np.stack([vi,ui],1),axis=0,return_inverse=True); q=inv.reshape(-1,4); Ps=[(f(V)+d['off'])[u[:,0]] for V in VC]
    kw={}
    if ao:
        kw['ao']=[]
        for P_,r_ in zip(Ps,HM): n_=normals(P_,tri(q)); cen=P_.copy(); L_=P_[:,0]>0; cen[L_]=P_[L_].mean(0); cen[~L_]=P_[~L_].mean(0); n_=n_*np.sign(((P_-cen)*n_).sum(1).mean()); o_=occl(r_,P_+n_*.02,n_,.8).mean(1); kw['ao'].append(np.stack([o_,o_],1))
    part(name,Ps,d['UV'][u[:,1]],W[u[:,0]],tri(q),mor={k:f(m)[u[:,0]] for k,m in MC.items()},**kw)
corn=lambda d:(lambda u:(u[:,0]>.88)&(u[:,1]<.12))(d['UV'][d['F'][:,6:10]].mean(1))
prox('eyes','eyes/HighPolyEyes/HighPolyEyes',lambda d:~corn(d),ao=True); prox('cornea','eyes/HighPolyEyes/HighPolyEyes',corn); prox('lashes','eyelashes/eyelashes02/eyelashes02',lambda d:((REF[d['ref']]*d['w'][...,None]).sum(1)+d['off'])[d['F'][:,1:5]].mean(1)[:,1]>jp(REF,'eye.L')[1])
assert all(np.abs((V[proxy('eyelashes/eyelashes02/eyelashes02')['ref'][:,0]])[:,0]).max()<.8 for V in VC),'lashes left the face'
prox('teeth','teeth/Teeth_Base/Teeth_Base'); prox('tongue','tongue/tongue01/tongue01')
# ---------- robe torso from the tights helper
tq=quads('helper-tights')[:,1:5]; q,(P,W)=compact(tq,REF,W0); q,(P,W)=subdiv(q,P,W)
sh=jp(REF,'upperarm01.L'); el=jp(REF,'lowerarm01.L'); ad=(el-sh)/np.linalg.norm(el-sh); alen=np.linalg.norm(el-sh)
def arms(P): m=P*[1,1,1]; m=np.where(P[:,:1]<0,P*[-1,1,1],P); return ((m-sh)@ad)/alen
ARM={g:[i for i,b in enumerate(BONES) if b.endswith('.'+t) and any(k in b for k in('arm','wrist','finger','metacarpal'))] for g,t in((1,'L'),(-1,'R'))}
def hang(p,w,back=False):                                                   # the shell with the arms down (or back to the rest pose): people mostly stand so
    a=np.arctan2(ad[1],ad[0])+np.pi/2-.16; c,s_=np.cos(a),np.sin(a); R=np.array([[c,s_,0],[-s_,c,0],[0,0,1]]); p=p.copy()
    for g in ARM:
        S=np.diag([g,1,1]); M=np.eye(3)+w[:,ARM[g]].sum(1)[:,None,None]*(S@R@S-np.eye(3)); o=sh*[g,1,1]
        p=(np.linalg.solve(M,(p-o)[...,None])[...,0] if back else np.einsum('nij,nj->ni',M,p-o))+o
    return p
def torso_shell(off,blouse,it,rest=0):                                      # rest: how closely the cloth lies on surfaces facing up
    c=P[q].mean(1); s=arms(c); keepq=(c[:,1]>1.2)&((s<.50)|(abs(c[:,0])<1.6))&(c[:,1]<6.6)
    qq,(p,w)=compact(q[keepq],P,W); w=smooth(w,qq,6); w/=w.sum(1,keepdims=True); a_=arms(p); p=hang(smooth(p,qq,it),w)
    d=np.linalg.norm(np.abs(p*[1,0,0])+p*[0,1,1]-sh,axis=1); m=np.clip((2.3-d)/1.3,0,1)[:,None]; p=p+(smooth(p,qq,70)-p)*m*m*(3-2*m)   # a soft slope instead of the ball of the shoulder
    n=normals(p,tri(qq))
    y=p[:,1]; b=np.exp(-((y-3.0)/.55)**2)*blouse+np.where(y<2.6,-.0,0)
    arm_=np.clip((a_-.02)/.25,0,1)*(abs(p[:,0])>1.4); p=p+n*((off+b)*(1-(.45+.4*rest)*arm_)*(1-rest*np.clip(n[:,1],0,1)))[:,None]
    return qq,hang(smooth(p,qq,3),w,True),w
def cyluv(p): return np.stack([np.arctan2(p[:,0],p[:,2])*1.6/ (2*np.pi)*6,p[:,1]],1)*.1
def vline(x,s,x0,y0,k): return y0-(x0-s*x)*k   # edge that starts on side s and falls to the other side
def cutV(qq,p,x0,y0,k,back):
    c=p[qq].mean(1); x,y,z=c.T
    front=(z>-.15)&(y>vline(x,1,x0,y0,k))&(y>vline(x,-1,x0,y0,k))
    neck=(np.hypot(x/.82,(z-.05)/.85)<1)&(y>back)
    return qq[~((front&(abs(x)<x0))|neck)]
defs=[]
for name,off,bl,it,x0,y0,k,back in [('robe',.22,.12,16,.80,6.05,1.85,6.15),('inner',.13,0,6,.66,6.25,1.75,6.35)]:
    qq,p,w=torso_shell(off,bl,it,.5 if name=='robe' else .75); full=(p,normals(p,tri(qq)),w)
    q2=cutV(qq,p,x0,y0,k,back)
    if name=='inner': cc=p[q2].mean(1); q2=q2[(cc[:,1]>4.2)&(abs(cc[:,0])<1.7)&((cc[:,2]<-.15)|(cc[:,1]>6.05-(1.10-abs(cc[:,0]))*1.85))]   # and no more of it than the robe's opening shows
    q3,(p3,w3)=compact(q2,p,w); part(name,defT(p3),cyluv(p3),w3,tri(q3)); defs.append((full,x0,y0,k))
    if name=='robe': RC=p3[q3].mean(1); ROBE=tri(q3)[np.tile(((RC[:,2]>-.2)&(abs(RC[:,0])<1.07))|(RC[:,1]<3.62),2)]              # what still shows of it under He Yuqing's mantle
# ---------- crossed collar bands swept on the shell surface
def catmull(G,n):
    G=np.array(G,float); g=np.vstack([2*G[0]-G[1],G,2*G[-1]-G[-2]]); out=[]
    m=len(G)-1
    for t in np.linspace(0,m-1e-6,n):
        i=int(t); f=t-i; a,b,c_,d=g[i:i+4]; out.append(.5*((2*b)+(-a+c_)*f+(2*a-5*b+4*c_-d)*f*f+(-a+3*b-3*c_+d)*f**3))
    return np.array(out)
def band(name,shell,G,w,lift,n=90,m=9,taper=None,**kw):
    (sp,sn,sw)=shell; tree=cKDTree(sp)
    def proj(p,k=6):
        d,i=tree.query(p,k=k); ww=1/np.maximum(d,.03)**2; ww/=ww.sum(1,keepdims=True)
        nn=(ww[...,None]*sn[i]).sum(1); nn/=np.linalg.norm(nn,axis=1,keepdims=True); c0=(ww[...,None]*sp[i]).sum(1)
        return p-nn*((p-c0)*nn).sum(1,keepdims=True),nn,(ww[...,None]*sw[i]).sum(1)
    cpts=catmull(G,n); cpts,nn,_=proj(cpts); 
    for _ in range(4): cpts[1:-1]=(cpts[:-2]+2*cpts[1:-1]+cpts[2:])/4
    cpts,nn,_=proj(cpts); tg=np.gradient(cpts,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); sd=np.cross(nn,tg); sd/=np.linalg.norm(sd,axis=1,keepdims=True)
    L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(cpts,axis=0),axis=1))])
    Ps,Us,Ws=[],[],[]
    for j in range(m):
        v=j/(m-1)*2-1; p,nj,wj=proj(cpts+sd*(v*w/2)); h=lift+.05*(1-v**6)
        if j in(0,m-1): h=lift-.09
        Ps.append(p+nj*h); Us.append(np.stack([L*.1,np.full(n,j/(m-1))],1)); Ws.append(wj)
    P_=np.stack(Ps,1).reshape(-1,3); g=lambda i,j:i*m+j; i,j=np.meshgrid(np.arange(n-1),np.arange(m-1),indexing='ij'); i=i.ravel();j=j.ravel()
    q_=np.stack([g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)],1); t=tri(q_); nm=normals(P_,t)
    if (nm.reshape(n,m,3)[:,m//2]*nn).sum()<0: t=t[:,::-1]
    part(name,defT(P_),np.stack(Us,1).reshape(-1,2),np.stack(Ws,1).reshape(-1,NB),t,**kw)
for nm,(shell,x0,y0,k),w,lift in [('collarIn',defs[1],.40,.06),('collar',defs[0],.52,.08)]:
    for s,l in((-1,lift),(1,lift+.07)):
        end=y0-(x0+(1.35 if nm=='collar' else .55))*k; ex=-s*(1.35 if nm=='collar' else .55)
        if nm=='collar': end=max(end,2.3); ex=-s*((y0-end)/k-x0)
        fr=((.18,.4,.6,.8,1) if s>0 else (.1,.18,.26,.34,.41)) if nm=='collar' else (.08,.16,.24,.31,.37)
        G=[[0,y0+.15,-.75],[s*.45,y0+.17,-.55],[s*.78,y0+.1,-.12],[s*(x0-.0),y0-.22,.42]]+[[s*(x0-f*(x0+abs(ex))),(y0-.05)+f*(end-y0),1.2] for f in fr]
        band(nm+('R' if s<0 else 'L'),shell,G,w,l)
        if nm=='collarIn': band('silk'+('R' if s<0 else 'L'),shell,G[:4]+[[s*(x0-f*(x0+abs(ex))),(y0-.05)+f*(end-y0),1.2] for f in(.10,.22,.34,.46,.60)],w+.06,l,her=1)   # He Yuqing's wider neckline: her silk collar closes in a full cross
# ---------- He Yuqing's open mantle: shoulders and upper back as a skinned shell, the rest is simulated from its lower edge down
qq,p,w=torso_shell(.30,.0,24,.5); full=(p,normals(p,tri(qq)),w); cc=p[qq].mean(1); x,y,z=cc.T; XO=.98; YL=3.55
q2=qq[~(((z>-.2)&(abs(x)<XO))|((np.hypot(x/.98,(z-.05)/1.0)<1)&(y>6.0)))&(y>YL)]; q3,(p3,w3)=compact(q2,p,w); part('mantle',defT(p3),cyluv(p3),w3,tri(q3),her=1)
for s in(-1,1): band('mantle'+('R' if s<0 else 'L'),full,[[0,6.42,-1.02],[s*.52,6.40,-.88],[s*.92,6.24,-.40],[s*1.02,6.0,.25],[s*1.0,5.55,.95],[s*XO,5.0,1.3],[s*XO,4.4,1.5],[s*XO,3.9,1.5],[s*XO,YL-.05,1.5]],.25,.045,her=1)
# ---------- belt: support curve of the torso at the waist
(sp,sn,sw)=defs[0][0]; rows=np.linspace(1.75,2.65,7); N=72; Ps=[];Us=[]
th=np.linspace(0,2*np.pi,N+1)
for r,y in enumerate(rows):
    m=(abs(sp[:,1]-2.2)<.5)&(abs(sp[:,0])<1.9); d=np.stack([np.sin(th),0*th,np.cos(th)],1); rad=(sp[m]@d.T).max(0)
    # ellipse-like support radius
    ex=(abs(sp[m][:,0]).max())+.10; ezf=sp[m][:,2].max()+.10; ezb=-sp[m][:,2].min()+.10
    ez=np.where(np.cos(th)>0,ezf,ezb); b=.05*(1-abs(2*r/6-1)**4)-(.12 if r in(0,6) else 0)
    Ps.append(np.stack([np.sin(th)*(ex+b),np.full(N+1,y),np.cos(th)*(ez+b)],1)); Us.append(np.stack([th*.18,np.full(N+1,r/6)],1))
P_=np.stack(Ps,1).reshape(-1,3); i,j=np.meshgrid(np.arange(N),np.arange(6),indexing='ij'); i=i.ravel();j=j.ravel(); g=lambda i,j:i*7+j
wb=np.zeros((len(P_),NB)); wb[:,BI['spine04']]=.6; wb[:,BI['spine05']]=.4
part('belt',defT(P_),np.stack(Us,1).reshape(-1,2),wb,tri(np.stack([g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)],1)))
# ---------- trousers + shoes
c=P[q].mean(1); kn=jp(REF,'lowerleg01.L')[1]; an=jp(REF,'foot.L')[1]
qq,(p,w)=compact(q[(c[:,1]<-.55)&(c[:,1]>an-.05)],P,W); p=smooth(p,qq,14); n=normals(p,tri(qq))
y=p[:,1]; ease=np.clip((y-an)/.7,0,1); f=.11+.19*np.clip((0.6-y)/4,0,1)*ease-.02*(1-ease)
a=np.arctan2(p[:,0]-np.sign(p[:,0])*1.4,p[:,2]); f=f+.045*np.sin(a*7+y*.8)*np.clip((0-y)/3,0,1)*ease
p=p+n*f[:,None]
e_=np.sort(np.concatenate([qq[:,[i,(i+1)%4]] for i in range(4)]),axis=1); ue_,cn_=np.unique(e_,axis=0,return_counts=True); bd_=np.unique(ue_[cn_==1]); bd_=bd_[p[bd_,1]<an+1]; p[bd_,1]=an+.02
for s in 'LR': w[:,BI['lowerleg02.'+s]]+=w[:,BI['foot.'+s]]; w[:,BI['foot.'+s]]=0
part('trousers',defT(p),np.stack([a*.16,y*.1],1),w,tri(qq))
qq,(p,w)=compact(q[c[:,1]<an+.55],P,W); p=smooth(p,qq,5); n=normals(p,tri(qq)); p=p+n*.07
fl=p[:,1].min(); p[:,1]=np.maximum(p[:,1],fl+.12)+np.clip((p[:,2]-1.7)/.9,0,1)**2*.22   # turned-up toe
for s in 'LR': m=(np.sign(p[:,0])==(1 if s=='L' else -1)); w[m]=0; w[m,BI['foot.'+s]]=np.clip(1-(p[m,1]-an)/.7,0,1); w[m,BI['lowerleg02.'+s]]=1-w[m,BI['foot.'+s]]
part('shoes',defT(p),np.stack([p[:,0],p[:,2]],1)*.1,w,tri(qq))
from scipy.spatial import ConvexHull
Ps,Us,Ws,Ts=[],[],[],[];o=0
for s,sg in(('L',1),('R',-1)):
    m=(np.sign(p[:,0])==sg)&(p[:,1]<fl+.7); h=p[m][:,[0,2]]; hull=h[ConvexHull(h).vertices]; cen=hull.mean(0)
    ang=np.linspace(0,2*np.pi,49)[:-1]; ds=np.stack([np.cos(ang),np.sin(ang)],1); sup=((hull-cen)@ds.T)  # radial via ray/hull
    A=hull-cen; Bn=np.roll(A,-1,0); R=[]
    for d in ds:
        e=Bn-A; den=d[0]*e[:,1]-d[1]*e[:,0]; t_=(A[:,0]*e[:,1]-A[:,1]*e[:,0])/np.where(abs(den)<1e-9,1e-9,den); u_=(A[:,0]*d[1]-A[:,1]*d[0])/np.where(abs(den)<1e-9,1e-9,den)
        R.append(t_[(t_>0)&(u_>=-1e-6)&(u_<=1+1e-6)].min())
    R=np.array(R)
    prof=[(0,-.10),(.8,-.10),(1.03,-.10),(1.05,-.02),(1.05,.16),(1.0,.2)]
    base=o
    for r,yy in prof:
        z=cen[1]+ds[:,1]*R*r; Ps.append(np.stack([cen[0]+ds[:,0]*R*r,fl+yy+np.clip((z-1.7)/.9,0,1)**2*.22,z],1)); Us.append(np.stack([ang,np.full(48,r)],1)); ww=np.zeros((48,NB)); ww[:,BI['foot.'+s]]=1; Ws.append(ww); o+=48
    for r in range(len(prof)-1):
        for i_ in range(48): a_,b_=base+r*48+i_,base+r*48+(i_+1)%48; Ts+=[[a_,b_,b_+48],[a_,b_+48,a_+48]]
part('soles',defT(np.concatenate(Ps)),np.concatenate(Us),np.concatenate(Ws),np.array(Ts))
exec(open('hair.py').read())
# ---------- Lu Yang's right shin: own cylindrical UV for the scar texture
c0=REF[bq[:,1:5]].mean(1); sel=bq[(legR>.35)&(c0[:,1]<kn+.9)&(c0[:,1]>an-.1)][:,1:5]; ql,(p,w)=compact(sel,REF,W0); ql,(p,w)=subdiv(ql,p,w); p=smooth(p,ql,1)
kj=jp(REF,'lowerleg01.R'); aj=jp(REF,'foot.R'); f=np.clip((p[:,1]-aj[1])/(kj[1]-aj[1]),-1,2); axp=aj+(kj-aj)*f[:,None]; an_=np.arctan2(p[:,0]-axp[:,0],p[:,2]-axp[:,2])
u=an_/(2*np.pi)+.5; v=(p[:,1]-(an-.2))/((kn+.95)-(an-.2)); t=tri(ql); tu=u[t]; wrap=(tu.max(1)-tu.min(1))>.5
nu,nP,nW,nv=list(u),list(p),list(w),list(v)
for k in np.where(wrap)[0]:
    for m in range(3):
        if u[t[k,m]]<.5: nu.append(u[t[k,m]]+1); nv.append(v[t[k,m]]); nP.append(p[t[k,m]]); nW.append(w[t[k,m]]); t[k,m]=len(nu)-1
part('leg',defB(np.array(nP)),np.stack([nu,nv],1),np.array(nW),t)
# ---------- landmarks for the runtime (metres, feet at 0)
floor=[C[k][skinV,1].min()-.18 for k in CH]
JP=[[ (jp(C[k],b)-[0,floor[ci],0])*.1 for b in BONES] for ci,k in enumerate(CH)]
TIP={b:[list((jp(C[k],b,'tail')-[0,floor[ci],0])*.1) for ci,k in enumerate(CH)] for b in ['head','foot.L','foot.R','finger3-3.L','finger3-3.R','finger2-3.R','finger2-3.L']}
# ---------- write: the film's three into people.js, He Yuqing into he.json (face.py packs it with her textures)
blob=bytearray(); H_=3; man={'bones':BONES,'parent':PAR,'joints':[np.round(np.array(j),5).tolist() for j in JP[:H_]],'tip':{b:v[:H_] for b,v in TIP.items()},'morphs':list(MOR),'parts':{}}
def put(a):
    while len(blob)%4: blob.append(0)
    o=len(blob); blob.extend(a.tobytes()); return [o,a.size]
posn=lambda p,ci:put(np.round((p['P'][ci]-[0,floor[ci],0])*1000).astype(np.int16)); occ=lambda p,ci:put(np.uint8(np.clip(p['ao'][ci],0,1)*255)); hairs=lambda i:{k:put(v if k=='crown' else np.float32(v-[0,floor[i]/10,0])) for k,v in HAIR[i].items()}   # 0.1 mm; metres, feet at 0
def shared(p,d):
    d['uv']=put(p['uv'].astype(np.float32)); d['si']=put(p['si'].astype(np.uint8)); d['sw']=put(np.round(p['sw']*255).astype(np.uint8)); d['idx']=put(p['t'].astype(np.uint16)); assert len(p['uv'])<65536
for p in PARTS:
    if p.get('her'): continue
    d={'n':len(p['uv'])}
    d['pos']=[posn(p,ci) for ci in range(H_)]; shared(p,d)
    if p.get('weld') is not None: d['weld']=put(p['weld'].astype(np.uint16))
    if p.get('nh'): d['nh']=p['nh']
    if p.get('ao'): d['ao']=[occ(p,ci) for ci in range(H_)]
    if p.get('mor'):
        d['mor']={}
        for k,m in p['mor'].items():
            nz=np.where(np.abs(m).max(1)>2e-3)[0]
            if len(nz): d['mor'][k]=[put(nz.astype(np.uint16)),put(np.round(m[nz]*1000).astype(np.int16))]
    man['parts'][p['name']]=d
man['hair']=[hairs(i) for i in range(H_)]
b64=lambda b:base64.b64encode(bytes(b)).decode(); man['blob']=b64(blob); print('blob',len(blob))
open('out/people.js','w').write('window.PEOPLE='+json.dumps(man,separators=(',',':'))+';')
blob=bytearray(); he=dict(joints=np.round(np.array(JP[H_]),5).tolist(),tip={b:v[H_] for b,v in TIP.items()},pos={},ao={},parts={})
for p in PARTS:
    if p.get('her'): d={'n':len(p['uv']),'pos':[0]*H_+[posn(p,H_)]}; shared(p,d); he['parts'][p['name']]=d; continue
    he['pos'][p['name']]=posn(p,H_)
    if p.get('ao'): he['ao'][p['name']]=occ(p,H_)
he['robe']=put(ROBE.astype(np.uint16)); he['hair']=hairs(H_); he['blob']=b64(blob); json.dump(he,open('out/he.json','w'),separators=(',',':')); print('he',len(blob))
