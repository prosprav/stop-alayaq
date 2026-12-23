# Head texture atlas: the head island of the MakeHuman UV map, turned upright and stretched so the face gets most of the texels.
import numpy as np
X0,X1,Y0,Y1=1300,2048,290,1760; K=3.0; AW,AH=3072,2048   # crop of the 2048 px skin map; atlas size
def warp(s): return .5+np.tanh(K*s)/(2*np.tanh(K/2))
def unwarp(u): return np.arctanh(np.clip((u-.5)*2*np.tanh(K/2),-.9999,.9999))/K
def crop2uv(x,y): return np.stack([warp(np.asarray(x)/(Y1-Y0)-.5),1-np.asarray(y)/(X1-X0)],-1)          # upright crop pixels -> atlas uv
def uv2crop(uv): return np.stack([(unwarp(uv[...,0])+.5)*(Y1-Y0),(1-uv[...,1])*(X1-X0)],-1)
def hu(uv): return crop2uv(Y1-(1-uv[:,1])*2048,uv[:,0]*2048-X0)                                         # body uv -> atlas uv
def HEADQ(q): return (q[...,0].min(1)>.633)&(q[...,1].min(1)>.139)&(q[...,1].max(1)<.861)
# Hairline of the left half of the crop, from the middle of the forehead round the ear to the nape (mirrored at x=702)
HL=[(702,254),(662,250),(622,245),(588,247),(562,260),(546,284),(535,312),(526,342),(515,370),(501,396),(488,422),(478,440),(458,436),(452,408),(446,380),(432,362),(404,350),(374,352),(350,372),(338,402),(331,440),(322,466),(302,484),(262,492),(200,490),(120,482),(60,470),(8,460)]
def scalp(c):
    """closed polygon of the hair-bearing scalp in crop pixels for character c"""
    h=np.array(HL,float)
    if c==2: h[:9,1]-=np.array([22,22,24,28,28,24,18,10,3]); h[4:8,0]-=np.array([6,10,10,6])
    if c==1: h[:6,1]+=np.array([-4,-3,0,2,0,0])
    r=h[::-1]*[-1,1]+[1404,0]; return np.concatenate([h[::-1],r[::-1][1:],[[1500,-40],[-60,-40]]])
