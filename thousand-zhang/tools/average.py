# 478 face landmarks measured the same way on photos and on our renders. Run on the example photos it writes model_face.npy: averages of several
# faces, one per character (Su Chen, Lu Yang, elder Luo, He Yuqing), never a single person. Needs mediapipe, libegl1 and face_landmarker.task in dl/mp.
#   python average.py 1.jpg ... 7.jpg
import numpy as np,mediapipe as mp
from mediapipe.tasks.python import vision,BaseOptions
from PIL import Image
_d=None
def detect(im):
    global _d
    if _d is None: _d=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='dl/mp/face_landmarker.task',delegate=BaseOptions.Delegate.CPU),num_faces=1,min_face_detection_confidence=.2,min_face_presence_confidence=.2))
    if isinstance(im,str): im=Image.open(im).convert('RGB')
    a=np.ascontiguousarray(np.asarray(im,np.uint8)); h,w=a.shape[:2]; r=_d.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=a))
    if not r.face_landmarks: return None
    return np.array([[p.x*w,-p.y*h,-p.z*w] for p in r.face_landmarks[0]])
def align(P,Q,w=None):
    """similarity transform of P onto Q"""
    w=np.ones(len(P)) if w is None else w; w=w/w.sum(); p,q=(w[:,None]*P).sum(0),(w[:,None]*Q).sum(0); H=((P-p)*w[:,None]).T@(Q-q); U,S,Vt=np.linalg.svd(H); D=np.diag([1,1,np.sign(np.linalg.det(Vt.T@U.T))]); R=Vt.T@D@U.T; s=(S*np.diag(D)).sum()/((P-p)**2*w[:,None]).sum(); return (P-p)@R.T*s+q
def mirror_map(Q):
    from scipy.optimize import linear_sum_assignment
    from scipy.spatial.distance import cdist
    return linear_sum_assignment(cdist(Q*[-1,1,1],Q))[1]
def symmetric(P):
    """frontal, centred, symmetric version"""
    global MM
    Q=P-P.mean(0)
    for _ in range(12): M=align(Q[MM]*[-1,1,1],Q); Q=(Q+M)/2; Q=Q-Q.mean(0); n=Q[MM]*[-1,1,1]; Q=align(Q,(Q+n)/2)
    return (Q+Q[MM]*[-1,1,1])/2
MM=None
def setup(front):
    global MM; Q=front-front.mean(0); e=Q[263]-Q[33]; a=np.arctan2(e[1],e[0]); c,s=np.cos(-a),np.sin(-a); Q=Q@np.array([[c,-s,0],[s,c,0],[0,0,1]]).T; b=np.arctan2(Q[454][2]-Q[234][2],Q[454][0]-Q[234][0]); c,s=np.cos(b),np.sin(b); Q=Q@np.array([[c,0,-s],[0,1,0],[s,0,c]]); Q-=(Q[454]+Q[234])/2*[1,0,0]; MM=mirror_map(Q)
EY=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7]; EYR=[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]
LP=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146,78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]
NS=[168,6,197,195,5,4,1,19,94,2,98,97,326,327,48,278,64,294,129,358,115,344,45,275,49,279]
OV=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
BW=[70,63,105,66,107,46,53,52,65,55]; BWR=[300,293,334,296,336,276,283,282,295,285]
Wt=np.full(478,.35); Wt[EY+EYR]=4; Wt[LP]=2.5; Wt[NS]=2.5; Wt[OV]=2.0; Wt[[10,338,297,332,284,251,389,109,67,103,54,21,162]]=.15; Wt[BW+BWR]=.4; Wt[468:]=0; Wt[[152,377,148,400,176]]=3
def mean(ws):
    ref=S[1]/np.ptp(S[1][:,0]); A=[align(S[k],ref,Wt+1e-6)*w for k,w in ws.items()]; m=sum(A)/sum(ws.values()); return (m+m[MM]*[-1,1,1])/2
def ideal(P,eye,gap,taper,lip,brow,nose):
    P=P.copy(); P[NS,0]*=nose; s_=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1)); W=np.ptp(P[OV,0]); my,chy=P[13][1],P[152][1]
    for E,sg in((EY,-1),(EYR,1)): c=P[E].mean(0); P[E]=c+(P[E]-c)*[eye,eye*1.03,1]-[sg*abs(gap)*W,0,0]
    P[LP]=P[14]*[0,1,1]+(P[LP]-P[14]*[0,1,1])*[1,lip,1]; P[BW+BWR,1]-=brow*W; t=s_(P[4][1],chy,P[OV,1]) ; P[OV,0]*=1-taper*t*(1-.35*s_(my-.6*(my-chy),chy,P[OV,1])); return P
if __name__=='__main__':
    import sys; S={}
    for i,n in enumerate(sys.argv[1:],1): im=Image.open(n).convert('RGB'); s=1200/max(im.size); S[i]=detect(im.resize((int(im.width*s),int(im.height*s)),3))
    setup(S[6]); S={k:symmetric(v) for k,v in S.items()}                    # photo 6 is the straightest
    TG=[ideal(mean({1:.7,2:1,3:1,4:.2,6:.35,7:.2}),1.10,.004,.060,1.06,.010,.95),ideal(mean({1:1.1,2:1,3:1}),1.07,.004,.045,1.05,.012,.90),ideal(mean({1:1.3,2:.8,3:.8}),1.02,.003,.02,1.,.0,.95),
     ideal(mean({4:1,5:.6,6:1,7:.8,2:.3}),1.17,.004,.085,1.06,.004,.90)]
    np.save('model_face.npy',np.float32(TG))
