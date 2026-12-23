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
HL=[(702,258),(662,254),(624,253),(592,263),(568,283),(552,307),(541,331),(530,355),(518,379),(503,401),(488,422),(478,440),(458,436),(452,408),(446,380),(432,362),(404,350),(374,352),(350,372),(338,402),(331,440),(322,466),(302,484),(262,492),(200,490),(120,482),(60,470),(8,460)]
def scalp(c):
    """closed polygon of the hair-bearing scalp in crop pixels for character c"""
    h=np.array(HL,float)
    if c==2: h[:9,1]-=np.array([22,22,24,28,28,24,18,10,3]); h[4:8,0]-=np.array([6,10,10,6])
    if c==3: h[:9,1]+=np.array([-4,-2,3,7,9,9,8,5,2])                      # softer, rounder forehead
    if c==1: h[:6,1]+=np.array([-4,-3,0,2,0,0])
    r=h[::-1]*[-1,1]+[1404,0]; return np.concatenate([h[::-1],r[::-1][1:],[[1500,-40],[-60,-40]]])
# Brows: centre line from the nose outwards and half-height along it, crop px, per character
BR={0:([(728,386.5),(752,379),(782,375),(812,377.5),(842,390)],[4.2,6.6,6.4,4.4,.6]),1:([(728,385),(752,377),(784,371),(816,372),(848,383)],[4.0,6.3,6.3,4.3,.5]),2:([(728,390),(752,381.5),(782,378),(810,385),(838,399)],[4.2,6.6,7.0,5.8,2.6]),
 3:([(732,380),(754,376.5),(782,374.3),(812,373.5),(846,379.5)],[2.3,3.6,3.6,2.7,.4])}
