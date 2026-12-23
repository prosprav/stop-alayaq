# Facial proportions by the golden ratio. Every landmark is a fixed blend of mesh vertices and every shape target moves vertices linearly,
# so "ratio = phi" becomes a linear equation and the best set of target weights is a bounded least-squares problem.
import numpy as np
from scipy.optimize import lsq_linear
from scipy.spatial import Delaunay
from mhlib import V0,F,UV,TN,T,RIG
from atlas import HEADQ,hu,uv2crop,scalp,BR
PHI=(1+5**.5)/2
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
def ratios(V,M):
    p={k:m[1]@V[m[0]] for k,m in M.items()}; y=lambda a,b:p[a][1]-p[b][1]; W=2*p['zyg'][0]; ey=p['out'][0]-p['inn'][0]; e=lambda q:p['tip'][2]+(p['pog'][2]-p['tip'][2])*(p[q][1]-p['tip'][1])/(p['pog'][1]-p['tip'][1])-p[q][2]
    return dict(face_len_to_width=(y('hair','men')/W,PHI),upper_third=(y('hair','brow')/y('hair','men'),1/3),middle_third=(y('brow','sn')/y('hair','men'),1/3),lower_third=(y('sn','men')/y('hair','men'),1/3),
     eye_gap_to_eye=(2*p['inn'][0]/ey,1),eye_to_width=(ey/W,.2),nose_to_eye_gap=(p['ala'][0]/p['inn'][0],1),mouth_to_nose=(p['ch'][0]/p['ala'][0],PHI),lip_chin=(y('sto','men')/y('sn','sto'),PHI),eye_mouth_chin=(y('pup','sto')/y('sto','men'),PHI),lower_to_upper_lip=(y('sto','li')/y('ls','sto'),PHI),
     jaw_to_width=(p['jaw'][0]*2/W,None),chin_to_width=(p['jaw2'][0]*2/W,None),eye_open=(y('lup','llo')/ey,None),tilt_deg=(np.degrees(np.arctan2(y('out','inn'),ey)),None),W_mm=(W*100,None),up_lip_behind_mm=(e('ls')*100,None),lo_lip_behind_mm=(e('li')*100,None),chin_vs_brow_mm=((p['pog'][2]-p['gla'][2])*100,None),nose_proj=((p['tip'][2]-p['sn'][2])*100,None))
# targets the solver may use, cheapest first: (names, upper limit, price)
_POOL=[('eyes/*-eye-size-big',1.5,.3),('eyes/*-eye-move-in eyes/*-eye-move-out eyes/*-eye-move-up eyes/*-eye-move-down',.6,1),('eyes/*-eye-corner1-up eyes/*-eye-corner1-down eyes/*-eye-corner2-up eyes/*-eye-corner2-down',.8,.8),
 ('eyes/*-eye-height1-max eyes/*-eye-height1-min eyes/*-eye-height2-max eyes/*-eye-height2-min eyes/*-eye-height3-max eyes/*-eye-height3-min',.7,1),
 ('nose/nose-scale-vert-incr nose/nose-scale-vert-decr nose/nose-trans-vert-up nose/nose-trans-vert-down nose/nose-scale-horiz-incr nose/nose-scale-horiz-decr nose/nose-width3-max nose/nose-width3-min nose/nose-scale-depth-incr nose/nose-scale-depth-decr nose/nose-trans-depth-forward nose/nose-trans-depth-backward',1,.8),
 ('mouth/mouth-scale-horiz-incr mouth/mouth-scale-horiz-decr mouth/mouth-trans-up mouth/mouth-trans-down mouth/mouth-trans-backward mouth/mouth-trans-forward mouth/mouth-upperlip-height-max mouth/mouth-upperlip-height-min mouth/mouth-lowerlip-height-max mouth/mouth-lowerlip-height-min mouth/mouth-upperlip-volume-inflate mouth/mouth-upperlip-volume-deflate mouth/mouth-lowerlip-volume-inflate mouth/mouth-lowerlip-volume-deflate',1,.8),
 ('chin/chin-height-max chin/chin-height-min chin/chin-width-max chin/chin-width-min chin/chin-prominent-more chin/chin-prominent-less chin/chin-prognathism-more chin/chin-prognathism-less chin/chin-jaw-drop-less chin/chin-jaw-drop-more chin/chin-bones-in chin/chin-bones-out chin/chin-triangle',1,.8),
 ('cheek/*-cheek-bones-in cheek/*-cheek-bones-out cheek/*-cheek-volume-inflate cheek/*-cheek-volume-deflate cheek/*-cheek-trans-vert-up cheek/*-cheek-trans-vert-down',.8,1),
 ('head/head-scale-horiz-more head/head-scale-horiz-less head/head-scale-vert-more head/head-scale-vert-less head/head-oval head/head-invertedtriangular head/head-triangular',1,1),
 ('forehead/forehead-scale-vert-more forehead/forehead-scale-vert-less forehead/forehead-trans-depth-backward forehead/forehead-trans-depth-forward forehead/forehead-nubian-less forehead/forehead-nubian-more',.8,1)]
POOL=[(n,hi,p) for a,hi,p in _POOL for n in a.split()]
_t=lambda n:T(n.replace('*','l'))+T(n.replace('*','r')) if '*' in n else T(n)
def solve(V,hair,brow,st,lam=.06):
    """head V moved to the canon; st: what makes this face itself (widths and heights as shares of the face width, depths in mm)"""
    D=[_t(n) for n,_,_ in POOL]; hi=np.array([h for _,h,_ in POOL]); pr=np.array([p for _,_,p in POOL]); w=np.zeros(len(POOL)); V1=V
    for _ in range(4):                                                     # extreme points (cheekbone, chin, eye corner) can change vertex between rounds
        M=marks(V1,hair,brow); X=[]; W0=2*(V@np.eye(3)[0])[M['zyg'][0][0]]
        def g(k,ax): m=M[k]; return np.r_[[m[1]@d[m[0],ax] for d in D],m[1]@V[m[0],ax]]
        def eq(a,b=0,k=1.): X.append((np.asarray(a)-b)*k/W0)
        y=lambda a,b:g(a,1)-g(b,1); W=2*g('zyg',0); L=y('hair','men')/3; ey=g('out',0)-g('inn',0); c=np.zeros(len(D)+1); c[-1]=1
        eq(y('hair','men'),PHI*W,1.2); eq(y('brow','sn'),L,2); eq(y('sn','men'),L,2); eq(2*g('inn',0),W*.2*st.get('gap',1),3); eq(ey,W*.2*st.get('eye',1),4); eq(g('ala',0),g('inn',0)*st.get('nose',1),2); eq(g('ch',0),PHI*g('ala',0),2)
        eq(y('sto','men'),st.get('lipchin',PHI)*y('sn','sto'),1.5); eq(y('pup','sto'),PHI*y('sto','men'),1.5); eq(y('sto','li'),PHI*y('ls','sto'),2.5); eq(y('ls','li'),W*st['lips'],3)
        eq(2*g('jaw',0),W*st['jaw'],2); eq(2*g('jaw2',0),W*st['chin'],2); eq(y('lup','pup'),ey*st['open']*.46,4); eq(y('pup','llo'),ey*st['open']*.54,4); eq(y('out','inn'),ey*np.tan(np.radians(st['tilt'])),3); eq(W,c*W0*st.get('size',1),1.5)
        z=lambda a:g(a,2); e=lambda q,f:z('tip')*(1-f)+z('pog')*f-z(q); p={k:m[1]@V1[m[0]] for k,m in M.items()}; f=lambda q:(p[q][1]-p['tip'][1])/(p['pog'][1]-p['tip'][1])
        eq(e('ls',f('ls')),c*st.get('ls',4)*.01,3); eq(e('li',f('li')),c*st.get('li',2.5)*.01,3); eq(z('pog')-z('gla'),c*st.get('pog',-2)*.01,2); eq(z('tip')-z('sn'),c*st['tip']*.01,2)
        A=np.array(X); w=lsq_linear(np.vstack([A[:,:-1],np.diag(lam*pr)]),np.r_[-A[:,-1],np.zeros(len(D))],(np.zeros(len(D)),hi)).x; V1=V+sum(a*d for a,d in zip(w,D))
    return V1,{n:round(float(a),2) for (n,_,_),a in zip(POOL,w) if a>.02}
STYLE=dict(su=dict(lips=.130,jaw=.70,chin=.40,open=.32,tilt=6,tip=14,lipchin=1.9),lu=dict(lips=.120,jaw=.71,chin=.40,open=.28,tilt=8,tip=15.5,lipchin=1.9),lo=dict(lips=.105,jaw=.73,chin=.44,open=.25,tilt=4,tip=16,lipchin=1.9,pog=-4))
def anchors(c):
    """painted hairline (on the mid-line) and highest point of the brow"""
    h=scalp(c); return float(h[np.argmin(abs(h[:-2,0]-702)),1]),(BR[c][0][2][0]-702,BR[c][0][2][1])
def report(name,V,hair,brow):
    r=ratios(V,marks(V,hair,brow)); print(f'{name:3}',' '.join(f'{k}={a:.2f}'+(f'({b:.2f})' if b else '') for k,(a,b) in r.items()))
    b=[abs(a/b-1) for a,b in r.values() if b]; return float(np.mean(b)),float(np.max(b))
if __name__=='__main__':                                                    # self-check: every face must stay within 5% of the canon on average
    from mhlib import heads
    for c,(k,V) in enumerate(heads(raw=True).items()):
        a=anchors(c); b0=report(k,V,*a); V1,w=solve(V,*a,STYLE[k]); b1=report(k,V1,*a); print(k,'mean/max deviation %.3f/%.3f -> %.3f/%.3f'%(b0+b1),w); assert b1[0]<.05,k
