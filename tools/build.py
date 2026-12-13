import json,numpy as np,sys
D=sys.argv[1]; OUT=sys.argv[2]
V=[];faces=[];grp=None
for l in open(D+'/3dobjs/base.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):grp=l.split()[1]
    elif l.startswith('f ') and grp=='body':faces.append([int(t.split('/')[0])-1 for t in l.split()[1:]])
V=np.array(V)
def tgt(name,w):
    for l in open(D+'/targets/macrodetails/'+name):
        if l[0]=='#' or not l.strip():continue
        i,x,y,z=l.split();V[int(i)]+=w*np.array([float(x),float(y),float(z)])
# athletic young male: ethnic avg, high muscle, low weight
for e in ['african','asian','caucasian']:tgt(f'{e}-male-young.target',1/3)
tgt('universal-male-young-maxmuscle-minweight.target',0.55)
tgt('universal-male-young-maxmuscle-averageweight.target',0.25)
sk=json.load(open(D+'/rigs/default.mhskel'))
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones=sk['bones'];names=list(bones)
# order parents first
order=[];seen=set()
def add(n):
    if n in seen:return
    p=bones[n]['parent']
    if p:add(p)
    seen.add(n);order.append(n)
for n in names:add(n)
B=[{'name':n,'parent':(order.index(bones[n]['parent']) if bones[n]['parent'] else -1),'head':J[bones[n]['head']].round(4).tolist(),'tail':J[bones[n]['tail']].round(4).tolist()} for n in order]
used=sorted({i for f in faces for i in f});remap={o:i for i,o in enumerate(used)}
W=json.load(open(D+'/rigs/default_weights.mhw'))['weights']
inf=[[] for _ in used]
for b,lst in W.items():
    bi=order.index(b)
    for v,w in lst:
        if v in remap:inf[remap[v]].append((w,bi))
si=[];sw=[]
for l in inf:
    l=sorted(l,reverse=True)[:4];s=sum(w for w,_ in l) or 1
    l+= [(0,0)]*(4-len(l))
    si+= [b for _,b in l];sw+= [round(w/s,4) for w,_ in l]
# smooth face/head into a featureless mannequin head
import collections
nb=collections.defaultdict(set)
for f in faces:
    for i in range(len(f)):
        a,b=f[i],f[(i+1)%len(f)];nb[a].add(b);nb[b].add(a)
hw=collections.defaultdict(float)
for b,lst in W.items():
    if b in ('head','jaw') or any(k in b for k in ('oculi','orbic','oris','levator','temporalis','risorius','special','eye','tongue')):
        for v,w in lst:hw[v]+=w
sel=[v for v in used if hw[v]>0.3]
P=V.copy()
for it in range(25):
    Q=P.copy()
    for v in sel:
        n=list(nb[v]);m=P[n].mean(0);a=min(1,hw[v])*0.6;Q[v]=P[v]*(1-a)+m*a
    P=Q
V=P
idx=[]
for f in faces:
    f=[remap[i] for i in f]
    idx+= [f[0],f[1],f[2]]+([f[0],f[2],f[3]] if len(f)==4 else [])
json.dump({'pos':V[used].round(4).ravel().tolist(),'idx':idx,'si':si,'sw':sw,'bones':B},open(OUT,'w'),separators=(',',':'))
print(len(used),'verts',len(idx)//3,'tris',len(B),'bones')
