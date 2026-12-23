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
def T(n): return np.array(_T[TN[n]],float).reshape(-1,3)*1e-3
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
def two(n,w): return w*(T(n.replace('*','l'))+T(n.replace('*','r')))
def chars():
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
    for k,w in(('su',.45),('lu',.35),('lo',.45)): out[k]=out[k]+w*T('torso/torso-scale-horiz-decr')+.35*T('head/head-scale-horiz-less')
    return out
RIG=json.load(open('mh/package/src/json/rigs/default.json'))
BIDX=[b['name'].replace('____head','') for b in _m['bones']]
SI=np.array(_m['skinIndices']).reshape(-1,4); SW=np.array(_m['skinWeights']).reshape(-1,4)
def proxy(p):
    d=json.load(open(B+'proxies/'+p+'.json')); md=d['metadata']
    g=lambda k: np.array(md[k] if k in md else d[k])
    f=np.array(d['faces']).reshape(-1,10); assert (f[:,0]==11).all()
    return dict(ref=g('ref_vIdxs').reshape(-1,3).astype(int),w=g('weights').reshape(-1,3).astype(float),off=g('offsets').reshape(-1,3).astype(float),F=f,UV=np.array(d['uvs'][0]).reshape(-1,2))
