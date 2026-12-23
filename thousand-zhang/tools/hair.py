# Hair fitted to each skull: a combed shell from the painted hairline to the tie, and guide curves for everything that moves. Runs inside build.py (decimetres).
from scipy.interpolate import LinearNDInterpolator
from atlas import scalp,HL,uv2crop
import trimesh
U,VV=288,30; HAIR=[]; capP=[];capS=[]; hz=np.random.default_rng(11).random(600)
def hn(u): return sum(a*np.interp((u*f)%f,np.arange(f+1),np.r_[hz[o:o+f],hz[o]]) for a,f,o in((.5,30,0),(.3,71,40),(.2,140,130)))
hcr=uv2crop(HEAD['uv']); hq=HEAD['q']; hi=np.unique(hq); assert len(hi)==len(hcr); full_uv=np.full((len(SKIN[0]),2),np.nan); full_uv[hi]=hcr     # crop pixels of the head vertices
def inside(p,poly):
    import cv2; return np.array([cv2.pointPolygonTest(np.float32(poly).reshape(-1,1,2),(float(x),float(y)),True) for x,y in p])
def sph(a,e): return np.stack([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)],-1)
KN=[(62,.0),(56,.0),(64,.0),(46,.0)]                                               # elevation of the tie behind the crown, per character
for ch in range(4):
    P=SKIN[ch]; ey=jp(VS[ch],'eye.L'); hc=np.array([0,ey[1]+.25,.42]); d_=np.full(len(P),-99.); d_[hi]=inside(hcr,scalp(ch))
    fq=hq[(d_[hq]>-10).any(1)]; m_=trimesh.Trimesh(P,tri(fq),process=False); R=RayMeshIntersector(m_)
    full=trimesh.Trimesh(P,tri(hq),process=False)
    def rad(D):
        D=D.reshape(-1,3); r=np.full(len(D),np.nan); loc,ri,_=R.intersects_location(np.tile(hc,(len(D),1)),D,multiple_hits=False); r[ri]=np.linalg.norm(loc-hc,axis=1); return r
    left=hcr[:,0]<=704; f3=LinearNDInterpolator(hcr[left],P[hi][left]); at=lambda p:f3(np.clip(p[:,0],12,702),p[:,1])*[-1,1,1]     # the crop's left half is the -x side
    poly=scalp(ch); k0=np.argmin(abs(poly[:-2,0]-702)); L=poly[:k0+1][::-1].copy(); L[:,1]-=1.5    # hairline from the forehead to the nape, crop px
    if ch!=1: L=L[:13]                                                     # half-up: only as far as the top of the ear, the rest hangs
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; n_=np.linspace(0,t[-1],400); B=at(np.stack([np.interp(n_,t,L[:,k]) for k in(0,1)],1)); B=B[~np.isnan(B[:,0])]
    D=B-hc; D/=np.linalg.norm(D,axis=1,keepdims=True)
    if ch!=1:
        a0,e0=np.arctan2(D[-1,0],D[-1,2]),np.arcsin(D[-1,1]); s=np.linspace(0,1,90)[1:]; D=np.concatenate([D,sph(a0+(np.pi-a0)*s,e0+(np.radians([4,0,6,2][ch])-e0)*s**.8)])
    D=np.concatenate([D,D[-2:0:-1]*[-1,1,1]]); D=np.vstack([D,D[:1]]); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(D,axis=0),axis=1))]
    uu=np.linspace(0,1,U+1); D0=np.stack([np.interp(uu*t[-1],t,D[:,k]) for k in range(3)],1)
    for _ in range(3): D0[:-1]=(np.roll(D0[:-1],1,0)+2*D0[:-1]+np.roll(D0[:-1],-1,0))/4; D0[-1]=D0[0]
    D0/=np.linalg.norm(D0,axis=1,keepdims=True); el=np.radians(KN[ch][0]); crown=np.array([0,np.sin(el),-np.cos(el)]); om=np.arccos(np.clip(D0@crown,-1,1)); fs=(np.arange(VV)/(VV-1))**1.12*.955
    DD=(np.sin((1-fs)[None]*om[:,None])[...,None]*D0[:,None]+np.sin(fs[None]*om[:,None])[...,None]*crown)/np.sin(om)[:,None,None]
    # strands leave the forehead straight back, then turn to the tie
    rr=rad(DD).reshape(U+1,VV)
    for j in range(VV):                                                    # bridge the ears, keep the ring smooth
        c_=rr[:-1,j]; bad=np.isnan(c_); ii=np.arange(U); 
        if bad.any(): c_[bad]=np.interp(ii[bad],ii[~bad],c_[~bad],period=U)
        med=np.array([np.median(np.take(c_,range(i-5,i+6),mode='wrap')) for i in range(U)]); c_=np.where(abs(c_-med)>.05,med,c_)
        for _ in range(2): c_=(np.roll(c_,1)+2*c_+np.roll(c_,-1))/4
        rr[:-1,j]=c_; rr[-1,j]=c_[0]
    sc=hc+DD*rr[...,None]; sc=trimesh.proximity.closest_point(m_,sc.reshape(-1,3))[0].reshape(sc.shape)          # onto the scalp itself, then smooth along and across
    for _ in range(4): sc[:,1:-1]=(sc[:,:-2]+2*sc[:,1:-1]+sc[:,2:])/4; sc[:-1]=(np.roll(sc[:-1],1,0)+2*sc[:-1]+np.roll(sc[:-1],-1,0))/4; sc[-1]=sc[0]
    gi=np.concatenate([sc[-2:-1],sc,sc[1:2]]); nn=np.cross(gi[2:]-gi[:-2],np.gradient(sc,axis=1)); nn/=np.maximum(np.linalg.norm(nn,axis=2,keepdims=True),1e-9); nn*=np.sign((nn*DD).sum(2,keepdims=True)); nn=nn+DD*.6; nn/=np.linalg.norm(nn,axis=2,keepdims=True)
    comb=hn(uu)[:,None]-.5; lift=.012+.055*np.sin(np.pi*np.clip(fs*1.05,0,1))**.8*[1.15,.75,.85,1.45][ch]; puff=comb*.035*np.clip(fs*4,0,1)
    dome=np.clip((om[:,None]*(1-fs))/.24,0,1); lift_=lift[None]+puff+.10*(1-dome)**2
    cp=sc+nn*lift_[...,None]; capP.append(cp.reshape(-1,3));
    top=np.median(sc[:,-1],axis=0)+crown*.05; h=dict(top=np.float32(top/10),crown=np.float32(crown),hc=np.float32(hc/10))
    fc=lambda p,o:(lambda q:q[0]+full.face_normals[q[2]]*o)(trimesh.proximity.closest_point(full,p))
    # ---- raised strands lying on the shell: start (u), first row, last row, half width
    r_=np.random.default_rng(21+ch); S=[]
    for i in range(150):
        u0=(i+r_.uniform(0,1))/150; f0=r_.uniform(.05,.50); w=r_.uniform(.012,.030); du=r_.normal(0,.010); ks=np.linspace(f0,.955,12); row=[]
        for f in ks:
            x=((u0+du*np.sin((f-f0)*3))%1)*U; j=np.interp(f,fs,np.arange(VV)); i0=int(x)%U; fx=x-int(x); j0=min(int(j),VV-2); fj=j-j0
            row.append((cp[i0,j0]*(1-fx)+cp[i0+1,j0]*fx)*(1-fj)+(cp[i0,j0+1]*(1-fx)+cp[i0+1,j0+1]*fx)*fj)
        row=np.array(row); tg=np.gradient(row,axis=0); n__=row-hc; n__/=np.linalg.norm(n__,axis=1,keepdims=True); sd=np.cross(tg,n__); sd/=np.linalg.norm(sd,axis=1,keepdims=True); tt=np.linspace(0,1,12)[:,None]; hgt=.020*np.sin(np.pi*np.clip(tt*.95,0,1))+.001; ww=w*np.clip(.05+tt*2.6,0,1)*(1-.45*tt)
        S.append(np.stack([row-sd*ww,row+n__*hgt,row+sd*ww],1))
    capS.append(np.array(S).reshape(-1,3))
    # ---- guides, metres
    if ch!=1:                                                              # back curtain: under the shell, over the occiput, then straight down
        nu,ng=17,10; hp=at(np.stack([np.interp(np.linspace(0,1,60),np.linspace(0,1,6),v) for v in((352,338,331,320,300,262),(362,402,440,474,500,511))],1))-hc; hp=hp[~np.isnan(hp[:,0])]; ea=np.arcsin(hp[:,1]/np.linalg.norm(hp,axis=1)); aa=np.arctan2(hp[:,0],hp[:,2]); o_=np.argsort(ea); edge=lambda e:np.interp(e,ea[o_],aa[o_])-np.radians(1)   # hairline behind the ear
        g=np.zeros((2,nu,ng,3))
        for ly in(0,1):
            for i in range(nu):
                es=np.radians(np.linspace([24,20,26,20][ch],-46,60)); e_=edge(es); a=e_+(2*np.pi-2*e_)*i/(nu-1); r=rad(sph(a,es)); ok=~np.isnan(r); assert ok.any(),(ch,i,np.degrees(e_[::12]),np.degrees(ea[::8]),np.degrees(aa[::8]),len(hp)); r=np.interp(es[::-1],es[ok][::-1],r[ok][::-1])[::-1]
                p=hc+sph(a,es)*(r+np.interp(np.arange(60),[0,16,30,59],[-.03,.0,.035,.06])+(.045 if ly else 0)*np.clip(np.arange(60)/20,0,1))[:,None]; hr=np.hypot(p[:,0],p[:,2]-.1); m__=np.maximum.accumulate(hr); s_=(m__/hr)[:,None]; q=p.copy(); q[:,0]*=s_[:,0]; q[:,2]=.1+(p[:,2]-.1)*s_[:,0]
                l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; x=np.arange(ng)*l[-1]/(ng-1); g[ly,i]=np.stack([np.interp(x,l,q[:,k]) for k in range(3)],1)
        h['back']=np.float32(g/10)
    # face locks: polylines in crop px, dropped on the skin
    def lay(px_,o0,o1,sgn):
        px_=np.array(px_,float); t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(px_,axis=0),axis=1))]; n__=np.linspace(0,t[-1],24); p=at(np.stack([np.interp(n__,t,px_[:,k]) for k in(0,1)],1)); p=p[~np.isnan(p[:,0])]; q=fc(p,np.linspace(o0,o1,len(p))[:,None]); return q*[sgn,1,1]
    tem=[]
    for sgn in(1,-1):
        for i in range(3): tem.append(lay([(506-7*i,330+16*i),(494-6*i,372+12*i),(484-5*i,424+6*i),(486-5*i,474),(496-5*i,520)],.012,.05+.012*i,sgn))
    h['tem']=np.float32(np.array([np.stack([np.interp(np.linspace(0,1,12),np.linspace(0,1,len(q)),q[:,k]) for k in range(3)],1) for q in tem])/10)
    if ch!=2:                                                              # loose strands over the forehead: parted curtain for Su, a few uneven wisps for Lu; (side, start and end distance from the mid-line, height of the tip) in crop px
        fr=[]; hx=np.array([p[0] for p in HL[:9]][::-1],float); hy=np.array([p[1] for p in HL[:9]][::-1],float)
        for i,(sgn,s0,e,ye) in enumerate([[(1,4,96,372),(1,7,118,436),(1,13,134,505),(1,20,146,560),(1,30,150,470),(1,42,158,600),(-1,3,88,384),(-1,8,112,420),(-1,12,130,520),(-1,22,148,585),(-1,32,146,455),(-1,45,160,545)],
            [(1,2,44,376),(1,8,70,392),(1,15,96,418),(1,26,128,500),(1,38,148,560),(-1,5,74,372),(-1,14,108,404),(-1,28,138,520)],[],
            [(1,24,176,590),(1,33,181,620),(1,43,186,650),(1,54,190,674),(-1,7,128,530),(-1,13,140,565),(-1,20,150,592),(-1,28,158,618),(-1,37,165,645),(-1,47,170,668)]][ch]):
            t=np.linspace(0,1,9); xs=702-(s0+(e-s0)*(1-(1-t)**1.9)); y0=np.interp(xs[0],hx,hy)-16; fr.append(lay(np.stack([xs,y0+(ye-y0)*t**1.15],1),.02,.045+.006*(i%4),sgn))
        h['fore']=np.float32(np.array([np.stack([np.interp(np.linspace(0,1,12),np.linspace(0,1,len(q)),q[:,k]) for k in range(3)],1) for q in fr])/10)
    if ch==2:                                                              # beard roots over the chin, moustache along the upper lip
        be=[]
        for a,b,n in((0,56,11),(8,46,9),(14,34,6)):                                   # outer row along the chin line, inner row under the lip
            for i in range(n):
                s=(i-(n-1)/2)/((n-1)/2); x=702-abs(s)*b; y_=r_.uniform(-9,9); q=lay([(x,614+y_+a*1.5+8*abs(s)),(x-2,630+a),(x-3,648+a*.5),(x-3,662)],.012,.055,1 if s>=0 else -1); be.append(np.stack([np.interp(np.linspace(0,1,12),np.linspace(0,1,len(q)),q[:,k]) for k in range(3)],1))
        be=np.array(be); h['beard']=np.float32(be/10); mu=[]
        for sgn in(1,-1):
            for i in range(5): mu.append(lay([(698-7*i,522+2*i),(686-6*i,527),(668-4*i,538),(652-2*i,554),(642-i,576),(638,600)],.015,.07+.01*i,sgn))
        h['mou']=np.float32(np.array([np.stack([np.interp(np.linspace(0,1,12),np.linspace(0,1,len(q)),q[:,k]) for k in range(3)],1) for q in mu])/10)
    HAIR.append(h)
G_=lambda i,j:i*VV+j
cq=np.array([[G_(i,j),G_(i+1,j),G_(i+1,j+1),G_(i,j+1)] for i in range(U) for j in range(VV-1)])
cuv=np.stack([np.repeat(uu,VV),np.tile(fs,U+1)],1); n0=len(cuv); sqd=[];suv_=[]; r_=np.random.default_rng(3)
for s in range(150):
    o=n0+s*36; b_=r_.uniform(0,1)
    for j in range(12):
        for k in range(3): suv_.append([b_+k*.004,.06+j/11*.9])
        if j<11: sqd+= [[o+j*3+k,o+j*3+k+1,o+j*3+k+4,o+j*3+k+3] for k in(0,1)]
cuv=np.vstack([cuv,suv_]); cq=np.vstack([cq,sqd]); Wc=np.zeros((len(cuv),NB)); Wc[:,BI['head']]=1
Pc=[np.vstack([a,b]) for a,b in zip(capP,capS)]; tc=tri(cq); n_=normals(Pc[1],tc); 
if (n_*(Pc[1]-np.array([0,jp(REF,'eye.L')[1]+.25,.42]))).sum(1).mean()<0: tc=tc[:,[0,2,1]]
part('cap',Pc,cuv,Wc,tc)
