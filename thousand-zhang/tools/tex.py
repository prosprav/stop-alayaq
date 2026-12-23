import numpy as np,io,base64,json
from PIL import Image,ImageFilter,ImageDraw,ImageEnhance
from scipy.ndimage import gaussian_filter as gf
B='mh/package/public/data/'; rng=np.random.default_rng(3); OUT={}
def uri(im,fmt='JPEG',**k):
    b=io.BytesIO(); im.save(b,fmt,**k); return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
def put(n,im,fmt='JPEG',**k):
    k=k or ({'quality':86} if fmt=='JPEG' else {}); OUT[n]=uri(im,fmt,**k); im.convert('RGB').save(f'out/{n}.png'); print(n,im.size,len(OUT[n])//1024,'KB')
def img(a): return Image.fromarray(np.uint8(np.clip(a,0,255)))
# periodic noise by spectral filtering
def pnoise(n,beta,lo=1,hi=1e9,aniso=(1,1),seed=0):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.standard_normal((n,n))); fy=np.fft.fftfreq(n)[:,None]*n*aniso[1]; fx=np.fft.fftfreq(n)[None]*n*aniso[0]
    k=np.hypot(fx,fy); a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**beta,0); x=np.fft.ifft2(f*a).real; return (x-x.mean())/x.std()
def normal(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; l=np.sqrt(dx*dx+dy*dy+1); return img(np.stack([(-dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255],-1))
# ---- skin
def skin(p,n,warm,sat,tone,mixk):
    a=Image.open(B+p).convert('RGB'); a.paste(a.getpixel((495,300)),(499,380,512,512))
    a=np.array(a.resize((2048,2048),Image.LANCZOS),float); base=np.array([214,170,142.]) 
    # shaved-scalp shading would show through the hairline: pull dark scalp texels to skin tone
    H=np.zeros((2048,2048)); H[380:1740,1300:1720]=1; H=gf(H,40); lum=a.mean(-1); k=np.clip((165-lum)/60,0,1)*H; k=gf(k,6)[...,None]; a=a*(1-k)+np.array([205,165,138.])*k
    por=pnoise(2048,.2,200,900,seed=1)*2.2+pnoise(2048,1,6,120,seed=2)*2.0; a+=por[...,None]*[1,.9,.85]
    g=a.mean(-1,keepdims=True); a=g+(a-g)*sat; a=a+(np.array(tone)-a)*mixk; a=(a-128)*1.04+128; a*=warm; put(n,img(a),quality=84)
skin('skins/young_asian_male/textures/young_lightskinned_male_diffuse3.png','skinY',np.array([1.04,1.03,1.02]),.74,(236,208,190),.28)
skin('skins/old_asian_male/textures/old_lightskinned_male_diffuse2.png','skinO',np.array([1.0,1.0,1.0]),.62,(214,184,162),.22)
def rgba(p,n,size=512):
    im=Image.open(B+'proxies/'+p).convert('RGBA'); put(n,im.resize((size,size),Image.LANCZOS) if im.size[0]!=size else im,'PNG',optimize=True)
rgba('eyes/HighPolyEyes/textures/brown_eye.png','eye'); 
import glob

for i,n_ in((4,'brow'),(9,'browO')):
    im=np.array(Image.open(glob.glob(B+f'proxies/eyebrows/eyebrow{i:03d}/textures/*')[0]).convert('RGBA').resize((512,512),Image.LANCZOS),float)
    im[...,:3]=[22,17,15] if i==4 else [226,226,220]; im[...,3]=np.clip(im[...,3]*1.25,0,255); put(n_,Image.fromarray(np.uint8(im)),'PNG',optimize=True)
rgba('eyelashes/eyelashes02/textures/eyelashes02.png','lash'); 
t=Image.open(B+'proxies/teeth/Teeth_Base/textures/teeth.png').convert('RGB'); put('teeth',t)
# ---- scarred shin, cylindrical UV: x around (0.5 = front), y up
n=1024; S=2; N=n*S; col=np.ones((n,n,3))*[214,176,152]; col+=(pnoise(n,1.2,2,60,seed=5)*4+pnoise(n,.2,150,500,seed=6)*2.5)[...,None]*[1,1,.95]
yy,xx=np.mgrid[0:n,0:n]/n; col*= (1-.06*np.cos(4*np.pi*(xx-.5)))[...,None]
fade=np.clip((1-yy)*-1+1.0,0,1)
hgt=np.zeros((n,n)); pur=np.zeros((n,n)); r=np.random.default_rng(11)
def stroke(L,w,ang,cx,cy,curv,jag):
    im=Image.new('L',(n,n)); d=ImageDraw.Draw(im); m=26; s=np.linspace(-.5,.5,m); 
    px=cx+np.cos(ang)*s*L-np.sin(ang)*curv*L*(s*s*4-1)+r.normal(0,jag,m); py=cy+np.sin(ang)*s*L+np.cos(ang)*curv*L*(s*s*4-1)+r.normal(0,jag,m)
    for i in range(m-1):
        ww=max(1,w*(1-(2*abs(s[i]))**2.2)**.6)
        for ox in(-n,0,n): d.line([px[i]+ox,py[i],px[i+1]+ox,py[i+1]],fill=255,width=int(round(ww))); d.ellipse([px[i]+ox-ww/2,py[i]-ww/2,px[i]+ox+ww/2,py[i]+ww/2],fill=255)
    return np.array(im,float)/255
light=np.zeros((n,n)); dark=np.zeros((n,n)); red=np.zeros((n,n))
KY=int(n*(1-.80)) # knee line in image y (v=.80)
for i in range(230):   # many small cuts from the knee down
    cy=KY+(n-KY)*r.random()**.95; a=r.normal(.55,.45)*r.choice([1,1,-1]); m=stroke(r.uniform(28,120),r.uniform(2,5),a,r.random()*n,cy,r.uniform(-.12,.12),.8)
    light=np.maximum(light,m*r.uniform(.45,1)); 
deep=[]
for i in range(17):
    cy=KY+30+(n-KY-60)*(i+.5+r.uniform(-.3,.3))/17; cx=n*(.5+r.normal(0,.2)); a=r.normal(.7,.35)*r.choice([1,1,-1]); L=r.uniform(130,300)
    m=stroke(L,r.uniform(11,20),a,cx,cy,r.uniform(-.15,.15),1.6); core=stroke(L*.9,5,a,cx,cy,0,1.2) if 0 else gf(m,1)*(gf(m,5)>.55); red=np.maximum(red,m); dark=np.maximum(dark,core); pur=np.maximum(pur,np.clip(gf(m,24,mode=('nearest','wrap'))*3.4,0,1)*r.uniform(.75,1)); 
pur*=np.clip(.8+.35*pnoise(n,1.3,3,60,seed=9),.2,1.2)
c=lambda k,rgb: k[...,None]*(np.array(rgb)-col)
col=col+c(np.clip(pur,0,1)*.82,[112,62,118]); vein=np.clip(1-np.abs(pnoise(n,1.5,3,40,seed=12))*7,0,1)*gf(pur,8); col=col+c(gf(vein,1)*.5,[72,44,110])
col=col+c(np.clip(gf(red,2.2)*1.2,0,1)*.8,[166,92,104]); col=col+c(gf(light,.7)*.75,[240,214,200]); edge=np.clip(gf(light,2.5)-gf(light,.8),0,1); col=col+c(edge*.7,[176,112,104]); col=col+c(gf(dark,1.2)*.85,[92,40,66])
put('scar',img(col),quality=88)
h=gf(light,1.2)*1.2+gf(red,3)*2.2-gf(dark,2)*4+pnoise(n,.3,120,400,seed=21)*.06; put('scarN',normal(h,3.2),quality=85)
# ---- rock: layered ridged noise, cracks, lichen
n=1024
def ridged(seed,lo,hi,an=(1,1)): x=pnoise(n,1.15,lo,hi,an,seed); return 1-np.abs(x)
h=.55*pnoise(n,1.5,2,200,seed=30)+.8*ridged(31,3,70,(1,.55))+.35*ridged(32,10,220)+.12*pnoise(n,.7,60,500,seed=33)
cr=np.clip(1-np.abs(pnoise(n,1.45,2,60,(1,.5),34))*16,0,1); h-=gf(cr,1.2)*1.5; h=(h-h.min())/(h.max()-h.min())
g=np.clip((h-.25)/.6,0,1); a=np.stack([104+g*92,100+g*90,95+g*85],-1); w=pnoise(n,1.5,1,14,seed=35); a*=(1+.05*w)[...,None]; a+=np.clip(pnoise(n,1.3,2,40,seed=36)-.6,0,2)[...,None]*[7,3,-4]
li=np.clip((pnoise(n,1.2,4,90,seed=37)-1.35)*2.2,0,1)*np.clip(h*1.6-.3,0,1); a=a*(1-li[...,None]*.5)+li[...,None]*.5*np.array([150,156,120]); a*=(1-gf(cr,1)*.55)[...,None]; a+=rng.normal(0,5,(n,n))[...,None]
put('rock',img(a),quality=80); put('rockN',normal(gf(h,.7),7.5),quality=78)
# ---- bark: elongated plates
n=512; h=np.minimum(np.abs(pnoise(n,1.3,3,60,(1,.28),40)),np.abs(pnoise(n,1.2,4,80,(1,.4),41))); h=np.clip(h*2.2,0,1); f=.15*pnoise(n,.8,20,250,seed=42); g=gf(h,1)+f*.5
put('bark',img(np.stack([48+g*88,34+g*62,26+g*44],-1)),quality=82); put('barkN',normal(gf(h,1.2)+f*.3,5),quality=80)
open('out/tex.js','w').write('window.TEX='+json.dumps(OUT)+';')
