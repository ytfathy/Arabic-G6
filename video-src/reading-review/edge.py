import json,re,difflib
A=json.load(open('asr.json',encoding='utf8'))
def norm(s):
    s=re.sub(r'[\u064B-\u0652]','',s);s=re.sub('[أإآ]','ا',s).replace('ى','ي').replace('ة','ه');return re.sub(r'[^\u0621-\u064A0-9 ]',' ',s).split()
f=lambda a,b:difflib.SequenceMatcher(None,a,b).ratio()
for i in sorted(map(int,A)):
    t=norm(open(f'wav/s{i:02d}.txt',encoding='utf8').read());h=norm(' '.join(w[0] for w in A[str(i)]))
    if f(t[0],h[0])<.55 or f(t[-1],h[-1])<.55:print(i,'| first',t[0],'/',h[0],'| last',t[-1],'/',h[-1])
