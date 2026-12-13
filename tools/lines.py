import json,numpy as np
d=json.load(open('figure.json'));d.pop('lines',None)
P=np.array(d['pos']).reshape(-1,3);I=np.array(d['idx']).reshape(-1,3)
SI=np.array(d['si']).reshape(-1,4);SW=np.array(d['sw']).reshape(-1,4)
A,B,C=P[I[:,0]],P[I[:,1]],P[I[:,2]];E1,E2=B-A,C-A
# vertex normals
N=np.zeros_like(P);fn=np.cross(E1,E2)
for k in range(3):np.add.at(N,I[:,k],fn)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
def ray(o,dv):
    h=np.cross(dv,E2);a=(E1*h).sum(1);ok=np.abs(a)>1e-9;f=np.where(ok,1/np.where(ok,a,1),0)
    s=o-A;u=f*(s*h).sum(1);q=np.cross(s,E1);v=f*(q*dv).sum(1);t=f*(E2*q).sum(1)
    m=ok&(u>=0)&(v>=0)&(u+v<=1)&(t>0)
    if not m.any():return None
    i=np.where(m)[0][np.argmin(t[m])];return i,u[i],v[i],o+dv*t[i]
def cr(pts,step=0.06):
    p=[pts[0]]+pts+[pts[-1]];out=[]
    for i in range(1,len(p)-2):
        p0,p1,p2,p3=map(np.array,p[i-1:i+3]);n=max(2,int(np.linalg.norm(p2-p1)/step))
        for j in range(n):
            t=j/n;out.append(0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    out.append(np.array(pts[-1]));return out
FRONT=[ # figure's left side (+x), mirrored automatically; 'c' = centre only
 [[0.15,4.6],[0.8,4.35],[1.4,4.5],[1.75,4.85]],
 [[1.45,5.75],[1.62,5.3],[1.72,4.95]],
 [[0.3,6.2],[1.0,6.12],[1.7,6.02]],
 [[0.15,3.75],[0.45,3.72],[0.72,3.8]],
 [[0.15,3.1],[0.45,3.08],[0.72,3.15]],
 [[0.88,4.15],[0.92,3.3],[0.78,2.25]],
 [[1.36,4.35],[1.18,4.1]],[[1.36,4.0],[1.18,3.78]],
 [[1.3,2.2],[0.95,1.35],[0.45,0.65]],
 [[1.4,0.55],[1.32,-1.4],[1.28,-2.9]],
 [[0.72,-2.2],[0.84,-2.95],[1.12,-3.38]],
 [[1.55,0.9],[1.1,-0.6],[0.8,-2.0]],
 [[1.02,-3.75],[1.24,-3.98],[1.46,-3.78]],
 [[1.38,-4.3],[1.47,-5.5],[1.56,-6.5]],
 [[2.05,5.25],[2.3,4.85]],
 [[2.5,4.55],[2.75,4.1],[2.98,3.7]],
 [[3.45,3.1],[3.85,2.8],[4.2,2.5]],
]
FRONT_C=[[[0,4.35],[0,3.4],[0,2.55]]]
BACK=[
 [[0.6,5.6],[0.7,4.9],[1.0,4.3]],
 [[0.3,5.9],[1.0,5.62],[1.7,5.72]],
 [[1.22,4.4],[1.15,3.5],[0.9,2.9]],
 [[0.25,2.2],[0.9,2.08],[1.5,1.5]],
 [[0.15,0.38],[0.8,0.25],[1.4,0.5]],
 [[0.92,-0.4],[0.96,-2.0],[0.9,-3.2]],
 [[0.95,-4.0],[1.15,-5.0],[1.45,-5.7]],
 [[1.68,-4.0],[1.62,-5.0]],
 [[2.5,5.0],[2.75,4.45],[3.0,3.9]],
]
BACK_C=[[[0,6.0],[0,4.2],[0,2.5]]]
SIDE=[ # (z,y) seen from +x; mirrored to -x
 [[0.55,0.3],[0.5,-1.5],[0.4,-3.1]],
 [[-0.45,0.0],[-0.35,-1.6],[-0.25,-3.2]],
 [[-0.1,-4.1],[0.0,-5.3],[0.05,-6.5]],
 [[-0.45,-4.0],[-0.52,-4.8],[-0.35,-5.6]],
 [[-0.3,2.4],[0.1,1.7],[0.2,1.1]],
 [[0.3,5.75],[0.12,5.1],[0.15,4.6]],
 [[0.0,4.5],[0.05,3.8]],
]
out=[]
def make(ctrl,side):
    pts=cr([[x,y] for x,y in ctrl]);L=[]
    for x,y in pts:
        if side==1:r=ray(np.array([x,y,50.]),np.array([0,0,-1.]))
        elif side==-1:r=ray(np.array([x,y,-50.]),np.array([0,0,1.]))
        elif side==2:r=ray(np.array([50.,y,x]),np.array([-1.,0,0]))
        else:r=ray(np.array([-50.,y,x]),np.array([1.,0,0]))
        if r is None:continue
        i,u,v,p=r;tri=I[i];bw=[1-u-v,u,v]
        acc={}
        for k in range(3):
            for j in range(4):acc[SI[tri[k],j]]=acc.get(SI[tri[k],j],0)+bw[k]*SW[tri[k],j]
        top=sorted(acc.items(),key=lambda t:-t[1])[:4];s=sum(w for _,w in top)
        top+=[(0,0)]*(4-len(top))
        n=sum(bw[k]*N[tri[k]] for k in range(3));n/=np.linalg.norm(n)
        L.append({'p':(p+n*0.015).round(4).tolist(),'n':n.round(3).tolist(),'si':[int(b) for b,_ in top],'sw':[round(w/s,4) for _,w in top]})
    if len(L)>2:out.append(L)
for ctrl in FRONT:
    make(ctrl,1);make([[-x,y] for x,y in ctrl],1)
for ctrl in FRONT_C:make(ctrl,1)
for ctrl in BACK:
    make(ctrl,-1);make([[-x,y] for x,y in ctrl],-1)
for ctrl in BACK_C:make(ctrl,-1)
for ctrl in SIDE:
    make(ctrl,2);make(ctrl,3)
d['lines']=out;json.dump(d,open('figure.json','w'),separators=(',',':'))
print(len(out),'lines',sum(len(l) for l in out),'pts')
