# fast textured preview of head shapes: python-side ray casting, front / three-quarter / profile
import numpy as np,cv2,trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
from mhlib import *; from landmarks import VI,_q,_u; from atlas import hu
q,uq=_q,_u; T3=lambda a:np.concatenate([a[:,[0,1,2]],a[:,[0,2,3]]]); tv,tu=T3(q),T3(uq); HU=hu(UV)
E_=proxy('eyes/HighPolyEyes/HighPolyEyes'); _c=E_['UV'][E_['F'][:,6:10]].mean(1); _c=~((_c[:,0]>.88)&(_c[:,1]<.12)); ef=E_['F'][_c,1:5]; eu=E_['F'][_c,6:10]     # without the cornea
def eyes(V):
    P=(V[E_['ref']]*E_['w'][...,None]).sum(1); s=1.; return P+E_['off']*s
def smooth_n(V,f):
    n=np.zeros_like(V); fn=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]); [np.add.at(n,f[:,i],fn) for i in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def tex(im,uv):
    h,w=im.shape[:2]; n=len(uv); m=-(-n//4096)*4096; g=np.float32(np.resize(np.stack([uv[:,0]*w-.5,(1-uv[:,1])*h-.5],1),(m,2))).reshape(-1,4096,2); return cv2.remap(im,g[...,0],g[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3)[:n].astype(float)
def shot(V,head,eye,ay,w=420,h=560,span=2.35):
    P=eyes(V); nb=len(V); A=np.vstack([V,P]); f=np.vstack([tv,T3(ef)+nb]); uvh=np.vstack([HU[tu.reshape(-1)],E_['UV'][T3(eu).reshape(-1)]]).reshape(-1,3,2)
    N=np.vstack([smooth_n(V,tv),smooth_n(P,T3(ef))]); m=trimesh.Trimesh(A,f,process=False); R=RayMeshIntersector(m); ey=V[RIG['joints'][RIG['bones']['eye.L']['head']]].mean(0)
    x,y=np.meshgrid((np.arange(w)/w-.5)*span*w/h,(.5-np.arange(h)/h)*span); c,s=np.cos(ay),np.sin(ay); d=np.array([-s,0,-c]); r=np.array([c,0,-s]); o=np.array([0,ey[1]-.12,.6+.0*abs(s)])+0*r+np.array([0,0,-.02 if abs(s)<.9 else .22])+x.reshape(-1,1)*r+y.reshape(-1,1)*np.array([0,1,0])-d*6
    t=R.intersects_first(o,np.tile(d,(len(o),1))); out=np.full((w*h,3),(156,151,140),float); k=np.where(t>=0)[0]; tr=A[f[t[k]]]; n0=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]); D=np.tile(d,(len(k),1)); l=((tr[:,0]-o[k])*n0).sum(1)/(D*n0).sum(1); p=o[k]+D*l[:,None]; b=np.clip(trimesh.triangles.points_to_barycentric(tr,p),0,1); b/=b.sum(1,keepdims=True)
    n=(N[f[t[k]]]*b[...,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True); uv=(uvh[t[k]]*b[...,None]).sum(1); isE=t[k]>=len(tv); col=np.where(isE[:,None],tex(eye,uv),tex(head,uv))
    L=np.array([.55,.55,.65]); L/=np.linalg.norm(L); g=np.clip((n@L+.35)/1.35,0,1)*.75+.36*(.5+.5*n[:,1])+.12; out[k]=np.clip(col*g[:,None]*1.08,0,255); return np.uint8(out.reshape(h,w,3))
def sheet(vs,cs,name='z.png',views=(0,.6,1.5)):
    H=[cv2.imread(f'out/{n}.jpg') for n in('headSu','headLu','headLo','headHe')]; e=[cv2.imread(f'out/{n}.jpg') for n in('eye','eye','eyeO','eyeH')]
    from concurrent.futures import ThreadPoolExecutor
    cv2.imwrite(name,np.hstack([np.vstack([shot(V,H[c],e[c],a) for a in views]) for V,c in zip(vs,cs)]))
