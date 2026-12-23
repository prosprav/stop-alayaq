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
    for k,w in(('su',.45),('lu',.35),('lo',.45)): out[k]=out[k]+w*T('torso/torso-scale-horiz-decr')+.35*T('head/head-scale-horiz-less')
    return out
def heads():
    out={}
    a={'young':.80,'child':.20}
    V=mixrace(macro(a,-.3,-.6,.12,.8),a,.45)
    out['su']=add(V,head__head_oval=.35,head__head_invertedtriangular=.35,head__head_scale_horiz_less=.90,chin__chin_triangle=.28,chin__chin_width_min=.05,chin__chin_prominent_more=.35,mouth__mouth_lowerlip_volume_deflate=.45,mouth__mouth_upperlip_volume_deflate=.35,mouth__mouth_lowerlip_height_min=.35,mouth__mouth_upperlip_height_min=.25,chin__chin_bones_out=.35,chin__chin_height_max=.15,chin__chin_jaw_drop_less=.25,nose__nose_scale_horiz_decr=.45,nose__nose_width2_min=.35,nose__nose_width3_min=.35,nose__nose_greek_moregreek=.18,nose__nose_point_up=.12,
        eyes__eye_size_big=.70,eyes__eye_epicanthus_in=.10,eyes__eye_height2_min=.30,eyes__eye_corner1_up=.22,mouth__mouth_scale_horiz_decr=.15,mouth__mouth_cupidsbow_incr=.35,mouth__mouth_angles_up=.35,cheek__cheek_volume_deflate=.75,cheek__cheek_inner_deflate=.35,cheek__cheek_bones_out=.10,eyebrows__eyebrows_trans_vert_less=.20,ears__ear_wing_in=.7,ears__ear_size_small=.35,neck__neck_scale_horiz_less=.20,forehead__forehead_scale_vert_less=.35)
    a={'young':.92,'child':.08}
    V=mixrace(macro(a,-.2,-.8,.2,.9),a,.60)
    out['lu']=add(V,head__head_oval=.35,head__head_invertedtriangular=.35,head__head_scale_horiz_less=.90,chin__chin_triangle=.20,chin__chin_width_min=.0,chin__chin_prominent_more=.40,nose__nose_scale_horiz_decr=.50,nose__nose_width2_min=.40,nose__nose_width3_min=.45,nose__nose_greek_moregreek=.45,nose__nose_point_width_less=.3,
        eyes__eye_corner1_up=.45,eyes__eye_size_big=.55,eyes__eye_height2_min=.22,eyes__eye_epicanthus_in=.12,cheek__cheek_bones_out=.18,cheek__cheek_volume_deflate=.80,cheek__cheek_inner_deflate=.35,mouth__mouth_scale_horiz_decr=.12,mouth__mouth_upperlip_height_min=.30,mouth__mouth_lowerlip_height_min=.35,mouth__mouth_lowerlip_volume_deflate=.45,mouth__mouth_upperlip_volume_deflate=.35,chin__chin_bones_out=.40,chin__chin_height_max=.20,mouth__mouth_cupidsbow_incr=.3,eyebrows__eyebrows_trans_vert_less=.25,ears__ear_wing_in=.7,ears__ear_size_small=.25,neck__neck_scale_horiz_less=.15,forehead__forehead_scale_vert_less=.30)
    a={'old':.85,'young':.15}
    V=mixrace(macro(a,-.4,-.55,.1,.7),a,.40)
    out['lo']=add(V,head__head_rectangular=.30,head__head_oval=.25,head__head_scale_horiz_less=.50,cheek__cheek_volume_deflate=.75,cheek__cheek_bones_out=.55,nose__nose_hump_morehump=.40,nose__nose_scale_horiz_decr=.25,nose__nose_point_down=.2,head__head_age_more=.45,eyes__eye_size_big=.30,eyes__eye_bag_max=.55,eyes__eye_corner1_down=.25,eyes__eye_eyefold_down=.3,
        mouth__mouth_laugh_lines_in=.6,mouth__mouth_angles_up=.25,mouth__mouth_upperlip_height_min=.3,forehead__forehead_temple_in=.5,ears__ear_lobe_max=.5,ears__ear_wing_in=.4,neck__neck_scale_horiz_less=.35)
    return out
def chars():
    """old bodies (all clothes and poses are fitted to them) with the new heads grafted on along the neck"""
    B_,H_=bodies(),heads(); o={}
    for k in B_:
        b,h=B_[k],H_[k]; jy=lambda V,n:V[RIG['joints'][RIG['bones'][n]['head']]].mean(0); d=jy(b,'neck01')-jy(h,'neck01'); y0,y1=jy(b,'neck01')[1]+.10,jy(b,'head')[1]-.10; t=np.clip((b[:,1]-y0)/(y1-y0),0,1); t=t*t*(3-2*t); o[k]=b+(h+d-b)*t[:,None]
    return o
RIG=json.load(open('mh/package/src/json/rigs/default.json'))
BIDX=[b['name'].replace('____head','') for b in _m['bones']]
SI=np.array(_m['skinIndices']).reshape(-1,4); SW=np.array(_m['skinWeights']).reshape(-1,4)
def proxy(p):
    d=json.load(open(B+'proxies/'+p+'.json')); md=d['metadata']
    g=lambda k: np.array(md[k] if k in md else d[k])
    f=np.array(d['faces']).reshape(-1,10); assert (f[:,0]==11).all()
    return dict(ref=g('ref_vIdxs').reshape(-1,3).astype(int),w=g('weights').reshape(-1,3).astype(float),off=g('offsets').reshape(-1,3).astype(float),F=f,UV=np.array(d['uvs'][0]).reshape(-1,2))
