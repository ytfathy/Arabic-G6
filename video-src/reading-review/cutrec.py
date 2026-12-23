"""Recordings that read voice-over.md with its headings: aligns every heard word to the file, keeps only the scene bodies.
python cutrec.py voice-over.md rec1 rec2 ...   -> wav/sNN.wav + asr.json (words of each scene)"""
import json,re,sys,os,wave
import numpy as np
SR=24000
def norm(s):return re.sub('[^\u0621-\u064A]','',re.sub('[أإآ]','ا',re.sub('[\u064B-\u0652]','',s)).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي'))
def load(p):
    with wave.open(p) as w:assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2);return np.frombuffer(w.readframes(w.getnframes()),np.int16)
def save(p,a):
    with wave.open(p,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(a.tobytes())
# reference: (char, scene or 0 for headings)
ref=[];n=0
for l in open(sys.argv[1],encoding='utf8').read().split('\n'):
    if re.match(r'\*\*مشهد',l):n+=1;ref+=[(c,0) for c in norm(l)]
    elif l.startswith('#') or n==0:ref+=[(c,0) for c in norm(l)]
    else:ref+=[(c,n) for c in norm(l)]
W=[];aud=[]
for r in sys.argv[2:]:
    a=load(r+'.wav')
    for w,x,y in json.load(open(r+'.json',encoding='utf8')):
        if norm(w):W.append((w,x,y,len(aud)))
    aud.append(a)
H=[(c,k) for k,w in enumerate(W) for c in norm(w[0])]
R=np.array([ord(c) for c,_ in ref]);h=np.array([ord(c) for c,_ in H])
# global alignment, free at both ends of the reference (not everything may be recorded yet)
N,M=len(R),len(h);tb=np.zeros((N+1,M+1),np.uint8);prev=-1.*np.arange(M+1);tb[0,1:]=2;last=np.zeros(N+1);last[0]=prev[M];idx=np.arange(M+1)
for i in range(1,N+1):
    d=np.empty(M+1);d[0]=0;d[1:]=prev[:-1]+np.where(h==R[i-1],2,-1.5);u=prev-1;b=np.maximum(d,u);b[0]=0
    run=np.maximum.accumulate(b+idx)-idx  # insertions cost 1 each
    tb[i]=np.where(run>b+1e-9,2,np.where(d>=u,0,1));prev=run;last[i]=run[M]
i=int(last.argmax());j=M;match={}
print('reference used',i,'of',N)
while i>0 and j>0:
    t=tb[i,j]
    if t==0:
        if R[i-1]==h[j-1]:match[i-1]=H[j-1][1]
        i-=1;j-=1
    elif t==1:i-=1
    else:j-=1
os.makedirs('wav',exist_ok=True);votes={}
for p,k in match.items():votes.setdefault(k,[]).append(ref[p][1])
own=[max(set(v),key=v.count) if (v:=votes.get(k)) else None for k in range(len(W))]
A={}
for s in range(1,n+1):
    ks=[k for k,o in enumerate(own) if o==s];tot=sum(1 for c,x in ref if x==s);hit=sum(1 for p in match if ref[p][1]==s)
    if not ks:print('MISSING',s);continue
    a,b=ks[0],ks[-1];f=W[a][3]
    if W[b][3]!=f:print('SPLIT ACROSS FILES',s)
    x=aud[f].astype(np.float32);loud=np.convolve(np.abs(x),np.ones(1440)/1440,'same')
    def quiet(lo,hi):
        lo=max(0,int(lo*SR));hi=min(len(x),max(lo+1,int(hi*SR)));m=lo+int(np.argmin(loud[lo:hi]));return m,float(loud[m])
    # same rule as recut.py: the transcriber counts the pause as part of the next word
    def border(k):
        if k<=0 or W[k-1][3]!=W[min(k,len(W)-1)][3] or k>=len(W):return None
        return quiet(max(W[k-1][2]-.25,W[k-1][1]),min(W[k][1]+.9,W[k][2]))
    p=border(a) or (0,0);q=border(b+1) or (len(x),0)
    if max(p[1],q[1])>60:print('CHECK scene',s,'loud border',round(p[1]),round(q[1]))
    if hit/tot<.8:print('LOW MATCH',s,round(hit/tot,2),' '.join(W[k][0] for k in range(a,b+1)))
    odd=[W[k][0] for k in range(a,b+1) if own[k] not in(s,None)]
    if odd:print('HEADING INSIDE',s,odd)
    save(f'wav/s{s:02d}.wav',aud[f][p[0]:q[0]]);t0=p[0]/SR
    A[str(s)]=[[W[k][0],round(max(0,W[k][1]-t0),2),round(min(W[k][2],q[0]/SR)-t0,2)] for k in range(a,b+1)]
json.dump(A,open('asr.json','w',encoding='utf8'),ensure_ascii=False);print('scenes cut',len(A),'of',n)
