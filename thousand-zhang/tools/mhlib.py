import json,numpy as np
B='mh/package/public/data/'
_m=json.load(open(B+'models/human_full_size.json'))
V0=np.array(_m['vertices']).reshape(-1,3); F=np.array(_m['faces']).reshape(-1,10)
UV=np.array(_m['uvs'][0]).reshape(-1,2)
GRP=[x['DbgName'] for x in _m['materials']]
NV=len(V0)
_t=sorted(json.load(open('mh/package/src/json/targets/target-list.json'))['targets'])
TN={n.replace('data/targets/','').replace('.target',''):i for i,n in enumerate(_t)}
_T=np.memmap(B+'targets/targets.bin',dtype=np.int16,mode='r',shape=(len(_t),NV*3))
def T(n):
    t=np.array(_T[TN[n]],float).reshape(-1,3)*1e-3
    if n[:5]=='eyes/': t[np.abs(t).max(1)>1]=0                              # r-eye-bag-max ships broken: it throws the lash helpers 2 m away
    return t
def macro(ages,muscle,weight,height,prop):
    """ages {'young':w,..}; muscle/weight/height/prop in -1..1"""
    V=V0.copy()
    def ax(v,a): # -> [(name,w)]
        return [('average'+a,1-abs(v)),(('max' if v>0 else 'min')+a,abs(v))]
    for ag,wa in ages.items():
        V+=wa*T(f'macrodetails/asian-male-{ag}')
        for mu,wm in ax(muscle,'muscle'):
            for we,ww in ax(weight,'weight'):
                w=wa*wm*ww
                if w<1e-4: continue
                V+=w*T(f'macrodetails/universal-male-{ag}-{mu}-{we}')
                if height: V+=w*abs(height)*T(f'macrodetails/height/male-{ag}-{mu}-{we}-{"max" if height>0 else "min"}height')
                if prop: V+=w*abs(prop)*T(f'macrodetails/proportions/male-{ag}-{mu}-{we}-{"ideal" if prop>0 else "uncommon"}proportions')
    return V
def woman(weight,height,prop,mix):
    """grown woman; weight below average, height and proportions above it, share of the second ancestry"""
    V=V0+(1-mix)*T('macrodetails/asian-female-young')+mix*T('macrodetails/caucasian-female-young')
    for we,w in(('averageweight',1-weight),('minweight',weight)): V=V+w*(T(f'macrodetails/universal-female-young-averagemuscle-{we}')+height*T(f'macrodetails/height/female-young-averagemuscle-{we}-maxheight')+prop*T(f'macrodetails/proportions/female-young-averagemuscle-{we}-idealproportions'))
    return V
def two(n,w): return w*(T(n.replace('*','l'))+T(n.replace('*','r')))
def mixrace(V,ages,c):
    for ag,wa in ages.items(): V=V+wa*c*(T(f'macrodetails/caucasian-male-{ag}')-T(f'macrodetails/asian-male-{ag}'))
    return V
def add(V,**k):
    for n,w in k.items():
        g,_,r=n.partition('__'); r=r.replace('_','-')
        V=V+w*(T(f'{g}/{r}') if g not in('eyes','cheek','ears') else T(f'{g}/l-{r}')+T(f'{g}/r-{r}'))
    return V
def bodies():
    out={}
    V=macro({'young':.72,'child':.28},-.3,-.6,.12,.8)
    V+=.5*T('head/head-oval')+.35*T('chin/chin-triangle')+.3*T('nose/nose-scale-horiz-decr')+two('eyes/*-eye-size-big',.45)+two('eyes/*-eye-epicanthus-in',.3)+.25*T('mouth/mouth-scale-horiz-decr')
    out['su']=V
    V=macro({'young':.86,'child':.14},-.25,-.8,.2,.9)
    V+=.6*T('head/head-invertedtriangular')+.5*T('chin/chin-triangle')+.45*T('nose/nose-scale-horiz-decr')+.3*T('nose/nose-greek-moregreek')+two('eyes/*-eye-corner1-up',.35)+two('eyes/*-eye-size-big',.25)+two('cheek/*-cheek-bones-out',.25)+two('cheek/*-cheek-volume-deflate',.5)+.35*T('eyebrows/eyebrows-angle-up')
    out['lu']=V
    V=macro({'old':.8,'young':.2},-.4,-.55,.1,.7)
    V+=.5*T('head/head-rectangular')+two('cheek/*-cheek-volume-deflate',.7)+two('cheek/*-cheek-bones-out',.5)+.4*T('nose/nose-hump-morehump')+.25*T('head/head-age-more')
    out['lo']=V
    out['he']=woman(.55,HE_H,.6,.2)
    for k,w in(('su',.45),('lu',.35),('lo',.45)): out[k]=out[k]+w*T('torso/torso-scale-horiz-decr')+.35*T('head/head-scale-horiz-less')
    return out
HE_H=.22                                                                  # about 168 cm
def blend(ages,mix,fem,mus,wt):
    """undistorted face from the population averages: ages, share of the second ancestry, share of feminine softness, muscle and weight below average"""
    V=mixrace(macro(ages,-mus,-wt,.12,.9),ages,mix)
    for ag,w in ages.items():
        V=V+w*fem*(T(f'macrodetails/asian-female-{ag}')-T(f'macrodetails/asian-male-{ag}'))
        for m_,wm in(('averagemuscle',1-mus),('minmuscle',mus)):
            for g,wg in(('averageweight',1-wt),('minweight',wt)): V=V+w*fem*wm*wg*(T(f'macrodetails/universal-female-{ag}-{m_}-{g}')-T(f'macrodetails/universal-male-{ag}-{m_}-{g}'))
    return V
def heads(raw=False):
    ears=dict(ears__ear_wing_in=.7,ears__ear_size_small=.35)
    out=dict(su=add(blend({'young':.88,'child':.12},.35,.25,.2,.5),**ears),
     lu=add(blend({'young':.98,'child':.02},.55,.08,.1,.6),nose__nose_greek_moregreek=.25,**ears),
     lo=add(blend({'old':.62,'young':.38},.45,0,.3,.55),head__head_age_more=.25,eyes__eye_bag_max=.3,mouth__mouth_laugh_lines_in=.4,ears__ear_lobe_max=.5,ears__ear_wing_in=.5),
     he=add(woman(.45,HE_H,.6,.30),**ears))
    for k,(o,d,i) in dict(su=(.25,.55,.1),lu=(.45,.80,.2),lo=(.35,.35,0),he=(.15,.25,.05)).items(): out[k]=out[k]+two('cheek/*-cheek-bones-out',o)+two('cheek/*-cheek-volume-deflate',d)+two('cheek/*-cheek-inner-deflate',i)
    if raw: return out
    for k,w in json.load(open('faces.json')).items(): out[k]=out[k]+sum(two(n,a) if '*' in n else a*T(n) for n,a in w.items())       # written by fit.py
    return out
def chars():
    """old bodies (all clothes and poses are fitted to them) with the new heads grafted on along the neck; the jaw hangs below the head joint, so it follows its bones, not its height"""
    par=[b['parent'] for b in _m['bones']]; h=BIDX.index('head'); fam=np.zeros(len(par),bool)
    for i,p in enumerate(par): fam[i]=i==h or (p>=0 and fam[p])
    HEADW=(SW*fam[SI]).sum(1)[:len(V0)]; HEADW=HEADW*HEADW*(3-2*HEADW)
    B_,H_=bodies(),heads(); o={}
    for k in B_:
        b,h=B_[k],H_[k]; jy=lambda V,n:V[RIG['joints'][RIG['bones'][n]['head']]].mean(0); d=jy(b,'neck01')-jy(h,'neck01'); y0,y1=jy(b,'neck01')[1]+.10,jy(b,'head')[1]-.10; t=np.clip((b[:,1]-y0)/(y1-y0),0,1); t=np.maximum(t*t*(3-2*t),HEADW); o[k]=b+(h+d-b)*t[:,None]
    return o
RIG=json.load(open('mh/package/src/json/rigs/default.json'))
BIDX=[b['name'].replace('____head','') for b in _m['bones']]
SI=np.array(_m['skinIndices']).reshape(-1,4); SW=np.array(_m['skinWeights']).reshape(-1,4)
def proxy(p):
    d=json.load(open(B+'proxies/'+p+'.json')); md=d['metadata']
    g=lambda k: np.array(md[k] if k in md else d[k])
    f=np.array(d['faces']).reshape(-1,10); assert (f[:,0]==11).all()
    return dict(ref=g('ref_vIdxs').reshape(-1,3).astype(int),w=g('weights').reshape(-1,3).astype(float),off=g('offsets').reshape(-1,3).astype(float),F=f,UV=np.array(d['uvs'][0]).reshape(-1,2))
