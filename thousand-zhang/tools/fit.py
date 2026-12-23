# Finds the shape-target weights (faces.json) that turn each base head into its averaged model face: render, find the landmarks, pin them to the mesh, solve.
import sys,json,numpy as np,cv2,trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
from scipy.optimize import lsq_linear
from average import *
from landmarks import marks
from prev import *
from landmarks import _POOL
from atlas import uv2crop
TG=np.load('model_face.npy').astype(float)                              # written by average.py
POOL=[(n,hi,p) for a,hi,p in _POOL for n in a.split() if 'cheek-volume' not in n and 'cheek-bones' not in n]+[('nose/nose-nostril-width-min',.8,1),('nose/nose-width1-min',.8,1),('nose/nose-width2-min',.8,1),('nose/nose-width1-max',.6,1),('nose/nose-width2-max',.6,1),('nose/nose-point-width-less',.7,1),('nose/nose-point-width-more',.5,1),('nose/nose-flaring-decr',.6,1),('nose/nose-point-up',.4,1),('nose/nose-point-down',.4,1),
 ('mouth/mouth-cupidsbow-incr',1,1),('mouth/mouth-angles-up',.5,1),('mouth/mouth-angles-down',.5,1),('mouth/mouth-scale-vert-incr',.7,1),('mouth/mouth-scale-vert-decr',.7,1),('mouth/mouth-upperlip-middle-up',.6,1),('mouth/mouth-upperlip-ext-up',.6,1),('mouth/mouth-lowerlip-ext-down',.6,1),('mouth/mouth-upperlip-width-min',.6,1),('mouth/mouth-lowerlip-width-min',.6,1),
 ('eyes/*-eye-epicanthus-out',.8,1),('eyes/*-eye-epicanthus-in',.8,1),('eyes/*-eye-push1-in',.6,1.5),('eyes/*-eye-push2-in',.6,1.5),('eyes/*-eye-eyefold-down',.7,1.5),('eyes/*-eye-eyefold-up',.5,1.5),('head/head-rectangular',.6,1),('head/head-square',.6,1),('head/head-diamond',.6,1),('head/head-angle-in',.4,1),('head/head-angle-out',.4,1),('forehead/forehead-temple-in',.6,1),('forehead/forehead-temple-out',.6,1),
 ('eyebrows/eyebrows-trans-vert-less',.6,1),('eyebrows/eyebrows-trans-depth-more',.6,1)]
D_=[T(n.replace('*','l'))+T(n.replace('*','r')) if '*' in n else T(n) for n,_,_ in POOL]; HI=np.array([h for _,h,_ in POOL]); PR=np.array([p for _,_,p in POOL])
IMG=[cv2.imread(f'out/{n}.jpg') for n in('headSu','headLu','headLo','headHe')]; EYE=[cv2.imread(f'out/{n}.jpg') for n in('eye','eye','eyeO','eyeH')]
w_,h_,SP=700,930,2.35
def look(V,c): return shot(V,IMG[c],EYE[c],0.,w_,h_,SP)[...,::-1]
def pins(V,P):
    """landmark pixels -> mesh triangle + barycentric weights (front orthographic view of prev.shot)"""
    ey=V[RIG['joints'][RIG['bones']['eye.L']['head']]].mean(0); x=(P[:,0]/w_-.5)*SP*w_/h_; y=(.5+P[:,1]/h_)*SP+ey[1]-.12; m=trimesh.Trimesh(V,tv,process=False); R=RayMeshIntersector(m); o=np.stack([x,y,np.full(len(x),6.)],1); t=R.intersects_first(o,np.tile([0,0,-1.],(len(o),1)))
    out=np.where(t<0)[0]; F_=tv[np.where(t<0,0,t)]; tr=V[F_]; b=trimesh.triangles.points_to_barycentric(tr[...,:]*[1,1,0]+[0,0,0]+0*tr,np.stack([x,y,0*x],1)) if 0 else None
    A=tr[:,:,:2]; v0,v1,v2=A[:,1]-A[:,0],A[:,2]-A[:,0],np.stack([x,y],1)-A[:,0]; d=v0[:,0]*v1[:,1]-v1[:,0]*v0[:,1]; b1=(v2[:,0]*v1[:,1]-v1[:,0]*v2[:,1])/d; b2=(v0[:,0]*v2[:,1]-v2[:,0]*v0[:,1])/d; b=np.stack([1-b1-b2,b1,b2],1)
    for i in out:                                                          # silhouette points just off the mesh: nearest outline vertex
        j=np.argmin(((V[VI][:,:2]-[x[i],y[i]])**2).sum(1)); F_[i]=VI[j]; b[i]=[1,0,0]
    return F_,b
SIZE=[1.31,1.34,1.34,1.25]; PROF=[dict(tip=.135,ls=.035,li=.022,pog=-.03,nas=.045),dict(tip=.145,ls=.040,li=.028,pog=-.02,nas=.055),dict(tip=.155,ls=.045,li=.030,pog=-.04,nas=.060),dict(tip=.130,ls=.030,li=.018,pog=-.05,nas=.040)]
def profile(V,c,M0_,n):
    """side view, dm: nose tip in front of its base, lips behind the nose-chin line, chin under the brow, bridge height over the eye corner"""
    M=marks(V,258,(78,379)); y=lambda k:M[k][1]@V[M[k][0],1]; z=lambda k:np.r_[[M[k][1]@d[M[k][0],2] for d in D_],0,0,0,0,M[k][1]@M0_[M[k][0],2]]; p=PROF[c]; R=[]
    def eq(a,b): a=a.copy(); a[-1]-=b; R.append(a)
    eq(z('tip')-z('sn'),p['tip'])
    for q in('ls','li'): f=(y(q)-y('tip'))/(y('pog')-y('tip')); eq(z('tip')*(1-f)+z('pog')*f-z(q),p[q])
    eq(z('pog')-z('gla'),p['pog']); eq(z('nas')-z('inn'),p['nas']+.05); return np.array(R)
def solve(V0_,c,lam,rounds=5,zw=0.,w0=None,pw=5.):
    w=np.zeros(len(POOL)) if w0 is None else w0; Tg=TG[c]; res=[]
    for r in range(rounds):
        V=V0_+sum(a*d for a,d in zip(w,D_)); P=detect(look(V,c)); f,b=pins(V,P); g=lambda X:(X[f]*b[...,None]).sum(1)        # 478x3
        M0=g(V0_); Dm=np.stack([g(d) for d in D_],2); q=np.sqrt(Wt); rows=[];rhs=[]; n=len(POOL)
        for ax,k in((0,1),(1,1),(2,zw)):
            A=np.zeros((478,n+4)); A[:,:n]=Dm[:,ax]; A[:,n]=-Tg[:,ax]; A[:,n+1+ax]=-1; rows.append(A*(q*k)[:,None]); rhs.append(-M0[:,ax]*q*k)
        PF=profile(V,c,V0_,n)*pw; rows.append(PF[:,:-1]); rhs.append(-PF[:,-1]); reg=np.zeros((n,n+4)); reg[:,:n]=np.diag(lam*PR); lo=np.r_[np.zeros(n),SIZE[c]*.998,-20,-20,-20]; up=np.r_[HI,SIZE[c]*1.002,20,20,20]
        s=lsq_linear(np.vstack(rows+[reg]),np.r_[np.concatenate(rhs),np.zeros(n)],(lo,up)).x; w=s[:n]*.8+w*.2 if r else s[:n]; e=(g(V0_+sum(a*d for a,d in zip(w,D_)))-(s[n]*Tg+s[n+1:]))[:,:2]; res.append(round(float(np.sqrt((Wt[:,None]*e**2).sum()/Wt.sum()))*100,2))
    return w,V0_+sum(a*d for a,d in zip(w,D_)),res,(s[n],s[n+1:])

def browline(V,c,sc):
    """centre line and half height of the brow in skin-map pixels, read off the averaged face"""
    s,t=sc; Q=s*TG[c]+t; up=Q[[336,296,334,293,300]]; lo=Q[[285,295,282,283,276]]; ey=0; m=trimesh.Trimesh(V,tv,process=False); R=RayMeshIntersector(m); uvc=uv2crop(HU[tu]); o_=[]
    for P in(up,lo): t_,_=None,None; o=np.stack([P[:,0],P[:,1],np.full(5,6.)],1); t_=R.intersects_first(o,np.tile([0,0,-1.],(5,1))); A=V[tv[t_]][:,:,:2]; v0,v1,v2=A[:,1]-A[:,0],A[:,2]-A[:,0],P[:,:2]-A[:,0]; d=v0[:,0]*v1[:,1]-v1[:,0]*v0[:,1]; b1=(v2[:,0]*v1[:,1]-v1[:,0]*v2[:,1])/d; b2=(v0[:,0]*v2[:,1]-v2[:,0]*v0[:,1])/d; o_.append((uvc[t_]*np.stack([1-b1-b2,b1,b2],1)[...,None]).sum(1))
    return ((o_[0]+o_[1])/2).round(1).tolist(),(np.abs(o_[1][:,1]-o_[0][:,1])/2).round(1).tolist()

if __name__=='__main__':
    H=heads(raw=True); vs=[]; out={}
    for c,k in enumerate(H):
        w,V,res,sc=solve(H[k],c,.10); vs.append(V); out[k]={POOL[i][0]:round(float(w[i]),3) for i in range(len(w)) if w[i]>.015}; print(k,res,'mm'); print('   brow',browline(V,c,sc)); assert res[-1]<1,k
    json.dump(out,open('faces.json','w'),indent=0); sheet(vs,[0,1,2,3])
