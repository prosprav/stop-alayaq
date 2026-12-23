# Paints the head atlases: colour (headSu, headLu, headLo) and relief+roughness (headNY for the two young faces, headNO for the elder).
import numpy as np,cv2
from atlas import *
T_='dl/ara/package/assets/textures/'   # npm ara3d-data@1.4.0, CC0
rs=np.random.default_rng(5)
gx,gy=np.meshgrid((np.arange(AW)+.5)/AW,(np.arange(AH)+.5)/AH); CR=uv2crop(np.stack([gx,1-gy],-1)).astype(np.float32); CX,CY=CR[...,0],CR[...,1]
A=np.abs(CX-702)                                                       # distance from the mid-line, crop px (2.3 px = 1 mm)
def G(a,s): return cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def blob(x,y,rx,ry,p=1.): return np.exp(-(((A-x)/rx)**2+((CY-y)/ry)**2)**p)   # symmetric
def noise(lo,hi,seed):
    n=1024; r=np.random.default_rng(seed); f=np.fft.fft2(r.standard_normal((n,n))); k=np.hypot(np.fft.fftfreq(n)[:,None]*n,np.fft.fftfreq(n)[None]*n); x=np.fft.ifft2(f*((k>=lo)&(k<hi))).real; x=(x/x.std()).astype(np.float32); return np.tile(x,(2,3))
def px(p): u=crop2uv(p[...,0],p[...,1]); return np.stack([u[...,0]*AW,(1-u[...,1])*AH],-1)
def mirror(p): return p*[-1,1]+[1404,0]
def poly(p): m=np.zeros((AH,AW),np.uint8); cv2.fillPoly(m,[np.int32(px(np.array(p,float))*16)],255,cv2.LINE_AA,4); return m.astype(np.float32)/255
def dense(p,n=24): p=np.array(p,float); q=np.vstack([p,p[:1]]); return np.concatenate([a+(b-a)*np.linspace(0,1,n,endpoint=False)[:,None] for a,b in zip(q[:-1],q[1:])])
def catmull(P,n):
    P=np.array(P,float); g=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); t=np.linspace(0,len(P)-1-1e-6,n); i=t.astype(int); f=(t-i)[:,None]; a,b,c,d=g[i],g[i+1],g[i+2],g[i+3]
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3)
def line(M,p,w0,w1,v=1.):
    """tapered anti-aliased stroke; p in crop px, widths in atlas px"""
    q=np.int32(np.round(px(p)*16)); n=len(q)-1
    for i in range(n):
        w=w0+(w1-w0)*i/n; cv2.line(M,tuple(map(int,q[i])),tuple(map(int,q[i+1])),float(v*min(1,max(w,.35))),max(1,int(round(w))),cv2.LINE_AA,4)
# ---- hairs of one brow. K: centre line from the nose outwards, half-height along it, both in crop px
def brow(K,H,n,L,wd,seed):
    r=np.random.default_rng(seed); M=np.zeros((AH,AW),np.float32); k=catmull(K,60); tg=np.gradient(k,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); nr=np.stack([-tg[:,1],tg[:,0]],1); hw=np.interp(np.linspace(0,1,60),np.linspace(0,1,len(H)),H)
    for s in(0,1):
        for _ in range(n):
            t=r.beta(1.12,1.15); i=int(t*59); e=np.clip(r.normal(0,.5),-1,1); p0=k[i]+nr[i]*hw[i]*e+tg[i]*r.normal(0,4.5)*max(0,1-t*5)
            ang=np.interp(t,[0,.10,.35,1],[1.05,.62,.30,.06])*(1 if e>-.2 else .45)*(1-.0*t)+r.normal(0,.10)     # inner hairs stand up, outer ones lie along the brow; lower rows sweep up into the middle
            d=tg[i]*np.cos(ang)-nr[i]*np.sin(ang)*np.sign(nr[i][1]); l=L*r.uniform(.65,1.15)*np.interp(t,[0,.15,.8,1],[.7,1,1,.6]); m=np.linspace(0,1,7)[:,None]
            p=p0+d*l*m+tg[i]*(m**2)*l*.28; line(M,mirror(p) if s else p,wd*r.uniform(.8,1.2),wd*.2,r.uniform(.6,1))
    return M
LIP=np.array([(657,561),(668,551),(680,541),(690,536.5),(702,540),(714,536.5),(724,541),(736,551),(747,561),(738,576),(724,589),(702,594),(680,589),(666,576)],float)
LINER=np.array([(754,417.5),(757,413),(762,410),(768,408),(774,407.6),(780,408.4),(785,410.4),(789,413.4),(795,416.5)])            # visible edge of the upper lid
def lipmask(): return G(poly(catmull(np.vstack([LIP,LIP[:1]]),120)),5)
def curves(L): return [catmull(p,40) for p in L]
# ---- wrinkles of the elder: (points, depth mm, width px)
W2=[([(702,302),(650,297),(600,300),(556,314)],.42,7),([(702,282),(640,277),(580,283),(548,298)],.36,7),([(702,322),(660,318),(610,322),(575,334)],.34,6),([(702,262),(650,259),(600,264)],.26,6),([(690,384),(688,366),(691,348)],.40,6),([(676,390),(671,374),(674,360)],.22,5),
 ([(590,410),(568,402),(544,396),(522,394)],.36,5),([(589,416),(565,415),(540,416),(518,420)],.40,5),([(591,422),(570,428),(547,437),(528,450)],.36,5),([(595,428),(577,439),(558,454)],.28,5),([(588,404),(570,391),(551,380)],.24,5),
 ([(664,426),(645,436),(620,438),(598,430)],.55,8),([(660,434),(640,449),(614,452),(588,441)],.42,9),([(655,444),(632,462),(606,466)],.22,8),
 ([(676,492),(664,506),(650,528),(641,552),(638,574)],.95,13),([(655,566),(648,584),(646,606),(650,626)],.50,9),([(620,520),(606,548),(602,580)],.30,10),([(560,470),(556,510),(566,552)],.30,13),([(702,612),(676,614),(660,606)],.35,9),([(702,418),(692,416),(684,412)],.26,5),
 ([(702,690),(640,684),(590,664),(540,640)],.40,12),([(702,716),(630,706),(570,684)],.32,12)]
def relief(c):
    """height map in millimetres"""
    por=noise(130,300,11); pit=-np.clip(por-.55,0,2.2); cell=noise(60,150,12); fine=noise(330,512,13)
    zone=.30+.85*blob(0,480,46,40)+.75*blob(62,470,52,42)+.35*blob(0,300,120,60)+.4*blob(0,640,60,36); lips=lipmask(); lidz=blob(73,412,46,16)
    k=(1-lips)*(1-.75*lidz); h=k*(pit*.034*zone*(1.25 if c==2 else 1.35)+cell*.006*(1.6 if c==2 else 1.5)+fine*.004)
    ln=noise(1,512,21); s=np.interp(CX,np.linspace(600,800,260),G(rs.standard_normal((1,260)),1.3)[0]*2).astype(np.float32); s2=np.interp(CX+4*np.sin(CY*.13),np.linspace(600,800,420),rs.standard_normal(420)).astype(np.float32)
    h+=lips*(G(s+.5*s2,(1.2))*.034*(2 if c==2 else 1)*sm(0,14,np.abs(CY-561)+4)+cell*.008)
    if c==2:
        for p,d,w in W2:
            for q in(curves([p])[0],mirror(curves([p])[0])):
                q=q+rs.normal(0,.5,q.shape); M=np.zeros((AH//2,AW//2),np.float32); z=px(q)/2; n=len(z)-1
                for i in range(n): cv2.line(M,tuple(np.int32(z[i]*16)),tuple(np.int32(z[i+1]*16)),float(np.sin(np.pi*(i+1.5)/(n+2))**.6),1,cv2.LINE_AA,4)
                a=G(M,w*.42); a/=max(a.max(),1e-6); b=G(M,w*1.7); b/=max(b.max(),1e-6); h+=cv2.resize(-a*d+b*d*.62,(AW,AH),interpolation=cv2.INTER_CUBIC)
        o=cv2.remap(cv2.cvtColor(src('skin_old_asian_male'),cv2.COLOR_RGB2GRAY).astype(np.float32),CX,CY,cv2.INTER_CUBIC); hp=np.clip(G(o,1.5)-G(o,16),-14,14); h+=hp*.012*(1-lips)*(1-np.clip(G(poly(dense(scalp(2))),50)*2.6,0,1))
        xh=noise(30,90,23); h+=np.abs(xh)*-.030*(blob(95,520,60,70)+blob(73,440,40,20)+blob(0,690,140,40))
    return h
SRC=['skin_young_asian_male','skin_young_caucasian_male2','skin_old_asian_male','skin_young_asian_female']
def src(n):
    a=cv2.cvtColor(cv2.imread(T_+n+'.jpg'),cv2.COLOR_BGR2RGB); return cv2.rotate(a[Y0:Y1,X0:X1],cv2.ROTATE_90_CLOCKWISE)
def mixc(a,m,rgb): return a+(np.array(rgb,np.float32)-a)*m[...,None]
def colour(c,h,B):
    a=np.stack([cv2.remap(ch.astype(np.float32),CX,CY,cv2.INTER_CUBIC) for ch in cv2.split(src(SRC[c]))],-1); a=np.stack([G(a[...,i],1.4) for i in range(3)],-1)
    S=poly(dense(scalp(c))); lips=lipmask()
    # even out the photo: keep local detail, pull the broad colour towards a chosen complexion
    lo=np.stack([cv2.resize(G(cv2.resize(a[...,i],(AW//8,AH//8),interpolation=cv2.INTER_AREA),9),(AW,AH)) for i in range(3)],-1); tone=np.array(TONE[c],np.float32)
    a=a-lo+lo*(1-[.62,.62,.66,.62][c])+tone*[.62,.62,.66,.62][c]; m0=np.clip(G(S,[18,18,64,18][c])*[.9,.9,2.8,.9][c],0,1); a=a*(1-m0[...,None])+tone*m0[...,None]
    # blood and shade: cheeks, nose tip, ears, chin, eyelids; yellower forehead and jaw
    red=.55*blob(88,478,42,34)+.60*blob(0,490,20,20)+.35*blob(0,628,34,18)+.95*blob(294,420,44,66)+.35*blob(73,398,40,13)+.25*blob(0,520,20,12); red*=[.62,.42,.60,.62][c]; a=a*(1-red[...,None]*np.array([.035,.185,.170],np.float32))
    yel=(.5*blob(0,300,140,50)+.4*blob(150,600,120,60))*.5; a=a*(1-yel[...,None]*np.array([.01,.02,.09],np.float32))
    eye=.55*blob(73,428,34,11)+.45*blob(38,416,12,14)+.35*blob(73,392,40,10); a=a*(1-(eye*[.55,.55,.95,.55][c])[...,None]*np.array([.16,.23,.20],np.float32))
    if c==3: a*=1-(.62*blob(66,440,30,8)+.30*blob(40,432,14,12))[...,None]*np.array([.115,.150,.085],np.float32)       # tired, bluish under the eyes: her meridians are still healing
    v1,v2=noise(3,14,31),noise(14,60,32); a*=(1+(.007*v1+.007*v2)*[1,1,1.7,1][c])[...,None]*np.array([1,1,1],np.float32); a*=1+(np.clip(v2-.4,0,2)*.030)[...,None]*np.array([.2,-1,-.9],np.float32)
    # nostrils stay dark, lips: soft edge, darker towards the closed line
    lc=np.array([[204,122,114],[200,120,114],[156,106,94],[214,122,124]][c],np.float32); t=np.clip(np.abs(CY-561)/30,0,1); a=mixc(a,lips*[.72,.68,.62,.72][c],lc); seam=np.exp(-((CY-561)/3.4)**2)*sm(50,38,A); a=mixc(a,seam*[.70,.70,.92,.70][c],lc*.46); lp=lips[...,None]*np.array([.18,.30,.28],np.float32)*(np.exp(-(np.abs(CY-561)/7)**2)[...,None]*1.5+.25*sm(4,-14,CY-552)[...,None]); a*=1-lp*(.7 if c==3 else 1); a*=1+(lips*noise(20,80,33)*.03)[...,None]
    edge=np.clip(G(lips,14)-lips,0,1)*sm(6,-4,CY-545); a*=1+edge[...,None]*.10
    # relief leaves dirt and blood in the grooves
    g=np.clip(G(h,14)-h,0,1.2); a*=1-np.clip(g*[1.9,1.9,.75,1.9][c],0,.55)[...,None]*np.array([.42,.72,.74],np.float32)
    if c==2:
        for _ in range(46):
            x,y=rs.uniform(470,934),rs.uniform(255,640); r_=rs.uniform(1.5,5); s_=np.exp(-(((CX-x)/r_)**2+((CY-y)/(r_*rs.uniform(.7,1.2)))**2)**1.4); a=mixc(a,s_*rs.uniform(.12,.34),(134,88,62))
    else:                                                                # one mole each, no freckles
        for x,y,r_,k in[[(640,520,1.2,.6)],[(765,505,1.1,.55)],[],[(806,424,2.3,.92)]][c]: a=mixc(a,np.exp(-(((CX-x)**2+(CY-y)**2)/r_**2)**1.5)*k,(86,54,42))
    # painted modelling: eye sockets, sides of the nose, under the cheekbones, under the lower lip
    ct=.40*blob(38,388,16,16)+.30*blob(17,440,7,34)+.55*np.exp(-(((A-112)+(CY-520)*.35)/20)**2-((CY-520)/52)**2)+.40*blob(0,607,24,6)+.30*blob(150,500,26,70)+.30*blob(0,664,90,12); a*=1-np.clip(ct*[.22,.22,.12,.22][c],0,.4)[...,None]*np.array([.72,1.0,1.04],np.float32); a*=1+(.05*blob(0,440,5,44)+.05*blob(86,456,26,12)+.03*blob(0,300,50,30))[...,None]
    # upper lash line and the fold above it
    M=np.zeros((AH,AW),np.float32); k=catmull(LINER,60); [line(M,q,7,5) for q in(k,mirror(k))]; a=mixc(a,np.clip(G(M,2.2)*1.15,0,1)*[.90,.92,.55,.90][c],(30,20,18)); M*=0; k=catmull(LINER+[0,-7.5],60); [line(M,q,2,2) for q in(k,mirror(k))]; a=mixc(a,G(M,3)*[.9,.9,.6,.9][c],(96,54,40))
    # brows: a faint shadow under single hairs
    hc=[(26,19,17),(17,14,14),(226,224,216),(30,25,27)][c]; a=mixc(a,np.clip(G(B,7)*[.55,.62,.42,.55][c],0,.60),[(70,48,40),(52,40,36),(196,184,170),(92,72,66)][c]); a=mixc(a,np.clip(G(B,.6)*1.1,0,1)*[.80,.86,.85,.80][c],hc)
    if c==2:                                                             # white bristle round the mouth and along the jaw, so beard and moustache grow out of the skin
        M=np.zeros((AH,AW),np.float32); r=np.random.default_rng(91)
        for _ in range(5200):
            k=r.random(); s_=r.choice([-1,1])
            if k<.62: q=np.array([702+s_*abs(r.normal(0,30)),np.clip(r.normal(634,20),602,690)]); d_=np.array([s_*.12,1.])
            elif k<.85: x=r.uniform(2,58); q=np.array([702+s_*x,524+x*.02+max(0,x-34)**2*.05+r.normal(0,3.0)]); d_=np.array([s_*.9,.45])
            else: continue
            m=np.linspace(0,1,5)[:,None]; line(M,q+d_*m*r.uniform(5,13),r.uniform(.8,1.5),.5,r.uniform(.3,.85))
        a=mixc(a,np.clip(G(M,5)*.55,0,.5),(196,180,166)); a=mixc(a,np.clip(M,0,1)*.9,(228,224,215))
    # hair roots: dark scalp fading out hair by hair at the hairline
    d=cv2.distanceTransform(np.uint8(S>.5),cv2.DIST_L2,5)/2.6; rootc=[(24,18,17),(17,15,16),(172,168,160),(17,16,20)][c]; und=(sm(2,20,d+noise(20,70,41)*.6) if c==2 else sm(-1,9,d+noise(20,70,41)*.9))*S; a=mixc(a,und*[.96,.97,.94,.96][c],rootc)
    M=np.zeros((AH,AW),np.float32); P=dense(scalp(c),40); P=P[(P[:,0]>250)&(P[:,0]<1154)&(P[:,1]>150)]; ctr=np.array([702,60.]); r=np.random.default_rng(50+c)
    for _ in range(15000):
        p0=P[r.integers(len(P))]+r.normal(0,2.2,2); d_=ctr-p0+[ (p0[0]-702)*.75,0]; d_/=np.linalg.norm(d_); p0=p0+d_*r.exponential(4.)-d_*2.0; b=np.array([-d_[1],d_[0]])*r.normal(0,.22); m=np.linspace(0,1,6)[:,None]; line(M,p0+(d_+b*m)*r.uniform(12,30)*m,r.uniform(.6,1.4),.5,r.uniform(.3,.8))
    a=mixc(a,np.clip(M,0,1)*.85,[(28,21,19),(20,17,17),(226,222,214),(22,20,25)][c]); return a,S,lips
def save(n,a,q): cv2.imwrite(f'out/{n}.jpg',cv2.cvtColor(np.uint8(np.clip(a,0,255)),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
def normalmap(h,B,S,lips,c):
    h=h+G(B,.8)*.05; ux=np.abs(np.gradient(CX,axis=1))/2.3; uy=np.abs(np.gradient(CY,axis=0))/2.3    # mm per texel
    dx=np.gradient(h,axis=1)/ux; dy=np.gradient(h,axis=0)/uy; l=np.sqrt(dx*dx+dy*dy+1); ro=.56-.13*blob(0,470,34,60)-.09*blob(0,320,110,50)-.07*blob(82,455,46,26)-.11*lips-.10*blob(73,412,44,13)+.04*noise(60,200,61)+.12*S+(.03 if c==2 else 0)
    return np.stack([(-dx/l*.5+.5)*255,(dy/l*.5+.5)*255,np.clip(ro,.2,.9)*255],-1)
def body(c):
    a=cv2.cvtColor(cv2.imread(T_+SRC[c]+'.jpg'),cv2.COLOR_BGR2RGB).astype(np.float32); lo=G(a,60); tone=np.array(TONE[c],np.float32); k=[.62,.62,.66,.62][c]; a=a-lo+lo*(1-k)+tone*k; save('skin'+['Su','Lu','Lo','He'][c],cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA),80)
def eye(name,inner,outer,arc):
    """sclera from the CC0 photo texture, iris painted: fibres, collarette, limbal ring"""
    a=cv2.cvtColor(cv2.imread(T_+'eyes_blackbrown.png'),cv2.COLOR_BGR2RGB).astype(np.float32); y,x=np.mgrid[0:1024,0:1024].astype(np.float32); r=np.random.default_rng(8); g=a.mean(-1,keepdims=True); a=np.clip((a-g)*1.0+g*.98+[2,-2,-4],0,215)
    for cx,cy in((722,304),(296,727)):
        d=np.hypot(x-cx,y-cy)/139; t=np.arctan2(y-cy,x-cx); n=720; f1=G(r.standard_normal((1,n)),1.0)[0]; f2=G(r.standard_normal((1,n)),4)[0]; q=((t/(2*np.pi)+1)%1*n); fib=np.interp(q+3*np.sin(d*9),np.arange(n),f1,period=n)*1.6+np.interp(q,np.arange(n),f2,period=n)*2.6
        col=np.array(outer,np.float32)+(np.array(inner,np.float32)-np.array(outer,np.float32))*np.clip(1.25-d*1.05+.10*fib,0,1)[...,None]; col*=(1+.17*fib*sm(.34,.6,d))[...,None]; col*=(1-.80*sm(.80,1.0,d))[...,None]; col*=(.82+.42*np.clip((y-cy)/118,-1,1)*sm(.3,.6,d))[...,None]; col*=sm(.335,.40,d+.004*fib)[...,None]; col+=np.array([5,4,4])
        if arc: col+=(np.array([150,152,150])-col)*(np.exp(-((d-.95)/.07)**2)*.45)[...,None]
        k=sm(1.045,.955,d+.006*fib)[...,None]; a=a+(col-a)*k; ve=sm(1.3,2.2,d)*sm(3,2,d); a*=1-(ve*.10)[...,None]*np.array([0,.8,.7],np.float32)
    save(name,a,86)
def pack():
    """face.js: everything painted here, as data URIs"""
    import base64,json; o={n:'data:image/jpeg;base64,'+base64.b64encode(open(f'out/{n}.jpg','rb').read()).decode() for n in['headSu','headLu','headLo','headNY','headNO','skinSu','skinLu','skinLo','eye','eyeO']}
    l=cv2.imread(T_+'eyelashes_eyelashes03.png',cv2.IMREAD_UNCHANGED); m=np.full(l.shape[:2],255,np.uint8)     # keep only the first millimetres above the lid: long lashes looked like a doll's
    for dy in(0,137): cv2.polylines(m,[np.int32([(30,103),(98,97),(139,85),(180,83),(214,93),(247,112),(267,138),(285,160)])+[0,dy]],False,0,2)
    l[165:195]=0; l[305:]=0; dm=cv2.distanceTransform(m,cv2.DIST_L2,5)
    def lash(a,b): k=l.copy(); k[...,3]=np.uint8(k[...,3]*(1-sm(a,b,dm))); return 'data:image/png;base64,'+base64.b64encode(cv2.imencode('.png',k,[cv2.IMWRITE_PNG_COMPRESSION,9])[1]).decode()
    o['lash']=lash(12,32); s='Object.assign(TEX,'+json.dumps(o)+');'; open('out/face.js','w').write(s); print({k:len(v)//1024 for k,v in o.items()},len(s)//1024,'KB')
def pack_he():
    """heyuqing-data.js: her geometry from build.py and her textures, appended to the film's data before actors.js runs"""
    import base64,json; h=json.load(open('out/he.json')); tex={n:'data:image/jpeg;base64,'+base64.b64encode(open(f'out/{n}.jpg','rb').read()).decode() for n in['headHe','headNF','skinHe','eyeH']}
    s='{const H='+json.dumps(h,separators=(',',':'))+r''',P=PEOPLE,n=atob(P.blob).length,k=n+(-n&3),at=a=>[a[0]+k,a[1]];
P.blob=btoa(atob(P.blob)+'\0'.repeat(k-n)+atob(H.blob));P.joints.push(H.joints);for(const b in H.tip)P.tip[b].push(H.tip[b]);for(const p in H.pos)P.parts[p].pos.push(at(H.pos[p]));for(const p in H.ao)P.parts[p].ao.push(at(H.ao[p]));
for(const p in H.parts){const d=H.parts[p];P.parts[p]={...d,pos:d.pos.map(a=>a&&at(a)),uv:at(d.uv),si:at(d.si),sw:at(d.sw),idx:at(d.idx)}}P.heRobe=at(H.robe);P.hair.push(Object.fromEntries(Object.entries(H.hair).map(([a,b])=>[a,at(b)])));
Object.assign(TEX,'''+json.dumps(tex)+')}'; open('out/heyuqing-data.js','w').write(s); print('heyuqing-data.js',len(s)//1024,'KB')
TONE=[[222,176,152],[225,184,164],[203,162,137],[230,198,184]]
if __name__=='__main__':
    from multiprocessing import Pool
    def job(c):
        global rs; rs=np.random.default_rng(5+(c==2)); h=relief(c); K,H=BR[c]; B=brow(K,H,[1500,1550,620,950][c],[11,12,17,9][c],[1.3,1.35,1.6,1.05][c],70+c); a,S,lips=colour(c,h,B); save(['headSu','headLu','headLo','headHe'][c],a,86)
        if c!=1: save({0:'headNY',2:'headNO',3:'headNF'}[c],cv2.resize(normalmap(h,B,S,lips,c),(1536,1024) if c==3 else (2304,1536),interpolation=cv2.INTER_AREA),84)
        body(c); [lambda:eye('eye',(96,58,34),(38,22,16),0),lambda:None,lambda:eye('eyeO',(104,76,52),(50,36,28),1),lambda:eye('eyeH',(46,32,29),(17,13,14),0)][c]()
    with Pool(4) as p: p.map(job,[int(a) for a in __import__('sys').argv[1:]] or range(4))
    pack(); pack_he()
