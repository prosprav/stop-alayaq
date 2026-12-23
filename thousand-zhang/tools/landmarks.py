# Landmarks on the head mesh and the shape targets fit.py may use. Every landmark is a fixed blend of mesh vertices.
import numpy as np
from scipy.spatial import Delaunay
from mhlib import V0,F,UV,RIG
from atlas import HEADQ,hu,uv2crop
_q,_u=F[:,1:5],F[:,6:10]; _k=HEADQ(UV[_u])&(_q.max(1)<13380); _q,_u=_q[_k],_u[_k]
VI,_i=np.unique(_q.reshape(-1),return_index=True); CROP=uv2crop(hu(UV[_u.reshape(-1)[_i]]))            # head vertices and their place in the upright skin map
_R=CROP[:,0]>=700; _D=Delaunay(CROP[_R]); _V=VI[_R]
def at(x,y):
    """blend of vertices under the skin-map point, x given as distance from the mid-line"""
    s=int(_D.find_simplex((702+x,y))); assert s>=0,(x,y); t=_D.transform[s]; b=t[:2]@(np.array([702+x,y])-t[2]); return _V[_D.simplices[s]],np.r_[b,1-b.sum()]
def lid(V=V0):
    """vertices along the visible edge of the +x eyelids: where the skin turns from facing out to facing in"""
    P=V[_q]; n=np.cross(P[:,2]-P[:,0],P[:,3]-P[:,1])[:,2]; near=(np.abs(CROP[np.searchsorted(VI,_q)].mean(1)-[775,415])<[60,35]).all(1)
    e={}
    for a,z in zip(_q[near],n[near]):
        for i in range(4): e.setdefault(frozenset((a[i],a[(i+1)%4])),[]).append(z>0)
    return np.unique([list(k) for k,v in e.items() if len(v)==2 and v[0]!=v[1]])
LID=lid()
def one(i): return np.array([i]),np.array([1.])
def marks(V,hair,brow):
    P=lambda m:m[1]@V[m[0]]; L=V[LID]; mid=lambda y:at(-.3,y)
    front=VI[(CROP[:,0]>702)&(V[VI,2]>.35)&(CROP[:,1]>430)&(CROP[:,1]<480)&(CROP[:,0]<885)]; low=VI[(abs(CROP[:,0]-702)<6)&(CROP[:,1]>600)]
    M=dict(hair=mid(hair),brow=at(*brow),pup=(RIG['joints'][RIG['bones']['eye.L']['head']],np.full(8,1/8)),inn=one(LID[L[:,0].argmin()]),out=one(LID[L[:,0].argmax()]),lup=one(LID[L[:,1].argmax()]),llo=one(LID[L[:,1].argmin()]),
     zyg=one(front[V[front,0].argmax()]),ala=at(36,490),tip=mid(478),sn=mid(514),ls=mid(540),sto=mid(561),li=mid(594),ch=at(45,561),pog=mid(628),men=one(low[V[low,1].argmin()]),gla=mid(361),nas=mid(400),jaw=at(155,560),jaw2=at(100,624),fore=mid(300),temple=at(140,330))
    assert len(M['pup'][0])==len(M['pup'][1]); return M
# targets the solver may use, cheapest first: (names, upper limit, price)
_POOL=[('eyes/*-eye-size-big',1.5,.3),('eyes/*-eye-move-in eyes/*-eye-move-out eyes/*-eye-move-up eyes/*-eye-move-down',.6,1),('eyes/*-eye-corner1-up eyes/*-eye-corner1-down eyes/*-eye-corner2-up eyes/*-eye-corner2-down',.8,.8),
 ('eyes/*-eye-height1-max eyes/*-eye-height1-min eyes/*-eye-height2-max eyes/*-eye-height2-min eyes/*-eye-height3-max eyes/*-eye-height3-min',.7,1),
 ('nose/nose-scale-vert-incr nose/nose-scale-vert-decr nose/nose-trans-vert-up nose/nose-trans-vert-down nose/nose-scale-horiz-incr nose/nose-scale-horiz-decr nose/nose-width3-max nose/nose-width3-min nose/nose-scale-depth-incr nose/nose-scale-depth-decr nose/nose-trans-depth-forward nose/nose-trans-depth-backward',1,.8),
 ('mouth/mouth-scale-horiz-incr mouth/mouth-scale-horiz-decr mouth/mouth-trans-up mouth/mouth-trans-down mouth/mouth-trans-backward mouth/mouth-trans-forward mouth/mouth-upperlip-height-max mouth/mouth-upperlip-height-min mouth/mouth-lowerlip-height-max mouth/mouth-lowerlip-height-min mouth/mouth-upperlip-volume-inflate mouth/mouth-upperlip-volume-deflate mouth/mouth-lowerlip-volume-inflate mouth/mouth-lowerlip-volume-deflate',1,.8),
 ('chin/chin-height-max chin/chin-height-min chin/chin-width-max chin/chin-width-min chin/chin-prominent-more chin/chin-prominent-less chin/chin-prognathism-more chin/chin-prognathism-less chin/chin-jaw-drop-less chin/chin-jaw-drop-more chin/chin-bones-in chin/chin-bones-out chin/chin-triangle',1,.8),
 ('cheek/*-cheek-bones-in cheek/*-cheek-bones-out cheek/*-cheek-volume-inflate cheek/*-cheek-volume-deflate cheek/*-cheek-trans-vert-up cheek/*-cheek-trans-vert-down',.8,1),
 ('head/head-scale-horiz-more head/head-scale-horiz-less head/head-scale-vert-more head/head-scale-vert-less head/head-oval head/head-invertedtriangular head/head-triangular',1,1),
 ('forehead/forehead-scale-vert-more forehead/forehead-scale-vert-less forehead/forehead-trans-depth-backward forehead/forehead-trans-depth-forward forehead/forehead-nubian-less forehead/forehead-nubian-more',.8,1)]
