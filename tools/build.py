"""sentences.txt から音声と data.js を作る。  python3 tools/build.py <kokoroモデルのフォルダ> <whisperのフォルダ>
文ごとに内容のハッシュを見て、変わった文だけ音声を作り直す。"""
import sys,os,re,json,base64,hashlib,subprocess,tempfile,difflib
sys.path.insert(0,os.path.dirname(__file__))
import ipa as _ipa
from ipa import native
_ipa.FIX.update(json.load(open(os.path.dirname(os.path.abspath(__file__))+'/fix.json')))  # 発音記号の手直し
from concurrent.futures import ProcessPoolExecutor
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));M,W=sys.argv[1:3]
REV=3;SLOW,FAST=.5,1.2;VO={'f':('af_heart',1.12),'m':('am_michael',1.2)};PREF={38:'f'}
def load():
  out=[];pat=None;L=[]
  for l in open(ROOT+'/tools/sentences.txt').read().split('\n'):
    if l.startswith('@'): pat=l[1:]
    elif l and l[0]!='#': L.append((pat,l))
  for i in range(0,len(L),4):
    p,h=L[i];en,jp,nv,ja,why=h.split('|')
    out.append(dict(id=i//4+1,p=p,en=en,jp=jp,nv=nv,ja=ja,why=why.split(';'),d=[x[1].split('|') for x in L[i+1:i+4]]))
  return more(out)
PRO='i you he she it we they me him her us them my your his its our their an a'.split()
def steps(items):
  by={s['id']:s for s in items};s=None
  for l in open(ROOT+'/tools/steps.txt').read().split('\n'):
    if l.isdigit(): s=by.get(int(l));S=s and (s['x']['v'] if 'x' in s else s['d'])
    elif not l or l[0]=='#' or not s: continue
    elif l[0]=='T':
      for i,d in enumerate(S): d.append(int(l[2+i]) if i<3 else 1 if len(d)>3 and d[3]=='+' else 3)
      s['ch']=[]
    elif l[0]=='c': s['ch'].append(l[2:].split('|'))
    elif l[0]=='w': s.setdefault('w',[]).append(l[2:].split('|'))
    elif l[0]=='h': s['hn']=l[2:]
    else:
      x=l[2:].split('|');assert len(x)==3,l
      S.append(x+([int(l[0])] if 'x' in s else ['-',int(l[0])]))
  for s in items:
    S=s['x']['v'] if 'x' in s else s['d'];t=[d[-1] for d in S];assert t.count(1)>=2 and t.count(2)>=1 and s['ch'] and (not 'x' in s or s.get('w') and s.get('hn')),(s['id'],t)
    k=s['d'][s['x']['k']] if 'x' in s else [s['en'].replace('_',' '),s['nv'],s['ja']]
    for f in range(3):
      c=[k[f]]+[d[f] for d in S];assert len(set(c))==len(c),(s['id'],[x for x in c if c.count(x)>1])
def chunks(s,v,P,log):
  import soundfile as sf
  for i,c in enumerate(s['ch']):
    a,sr=k.create(native(c[0],lambda x:k.tokenizer.phonemize(x,'en-us')),voice=VO[v][0],speed=VO[v][1]*.95,is_phonemes=True);w=tempfile.mktemp('.wav');sf.write(w,a,sr)
    P[f'h{i}n'],P[f'h{i}s']=ff(w,1),ff(w,SLOW);os.remove(w);h=hear(P[f'h{i}n'])
    if sim(c[0],h)<.99:log.append(f'   塊{i} {c[0]} → [{h}]')
def bare(t): return [re.sub(r"^("+'|'.join(PRO)+r")(?='|$)",'#',w) for w in re.sub(r"[^a-z' ]",'',t.lower().replace('_',' ')).split()]
def more(out):
  for s in out:
    for d in s['d']: d.append('*' if bare(d[0])==bare(s['en']) else '-')
  n=None
  for l in open(ROOT+'/tools/more.txt').read().split('\n'):
    if l.isdigit(): n=int(l)
    elif l and l[0] in '*~+': out[n-1]['d'].append(l[1:].split('|')+[l[0]])
  for s in out:
    A=[[s['en'].replace('_',' '),s['nv'],s['ja'],'']]+s['d']
    for f in range(3):
      c=[x[f] for x in A]; assert len(set(c))==len(c),(s['id'],[x for x in c if c.count(x)>1])
    assert all(len(x)==4 for x in A),s['id']
  steps(out)
  return out
def talks():
  out=[];
  for l in open(ROOT+'/tools/talks.txt').read().split('\n'):
    if not l or l[0]=='#': continue
    m=re.match(r'(\d+) ([kg]) (.+)\|(.+)$',l)
    if m: out.append(dict(id=int(m[1]),p=m[2],c=1,nv=m[3],sc=m[4],d=[],why=[]));continue
    t=out[-1]
    if l[0]=='?': t['q'],*t['a']=l[1:].split('|');assert len(set(t['a']))==4,l
    elif l[0]=='=': t['x']=dict(k=int(l[1:]),v=[])
    elif l[0]=='~': t['x']['v'].append(l[1:].split('|'))
    elif l[0]=='!': t['why'].append(l[1:])
    else:
      w,en,jp,nv,ja=l.split('|');t['d'].append([en,nv,ja,'L',jp,w])
  for t in out: t['en']=t['d'][0][0]+(' …' if len(t['d'])>1 else '');assert t['q'] and t['why'] and len(t['x']['v'])==3
  steps(out)
  return out
def split(t): return [x.strip() for x in re.findall(r'[^.?!]+[.?!]',t)]
def talk(t):
  import numpy as np,soundfile as sf
  P={};W=[];log=[];key=t['d'][t['x']['k']]
  for i,d in list(enumerate(t['d']))+[(f'v{j}',[x[0],'','','','',key[5]]) for j,x in enumerate(t['x']['v'])]:
    v=d[5].lower();ipa=' '.join(native(x,lambda s:k.tokenizer.phonemize(s,'en-us')) for x in split(d[0]))
    bad=set(ipa)-set(k.tokenizer.vocab);assert not bad,(d[0],ipa,bad)
    a,sr=k.create(ipa,voice=VO[v][0],speed=VO[v][1],is_phonemes=True);w=tempfile.mktemp('.wav');sf.write(w,a,sr)
    P[f'{i}n'],P[f'{i}s']=ff(w,1),ff(w,SLOW);h=hear(P[f'{i}n'])
    if sim(d[0],h)<.99:log.append(f'{t["id"]}-{i} {d[0]} → [{h}]   {ipa}')
    if i==t['x']['k']:P[f'{i}q']=ff(w,FAST)
    if isinstance(i,str):os.remove(w);continue
    n=w+'n.wav';subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af','loudnorm=I=-17:TP=-2','-ar','24000',n],check=True)
    W+=[sf.read(n)[0],np.zeros(int(24000*.3))];os.remove(w);os.remove(n)
  w=tempfile.mktemp('.wav');sf.write(w,np.concatenate(W[:-1]),24000)
  P.update(cn=ff(w,1),cs=ff(w,SLOW),cq=ff(w,FAST));os.remove(w)
  chunks(t,key[5].lower(),P,log)
  return t['id'],{a:base64.b64encode(b).decode() for a,b in P.items()},log
def init():
  global k,rec
  import onnxruntime as ort,sherpa_onnx
  from kokoro_onnx import Kokoro
  o=ort.SessionOptions();o.intra_op_num_threads=1
  k=Kokoro.from_session(ort.InferenceSession(M+'/kokoro.onnx',o,providers=['CPUExecutionProvider']),M+'/voices.bin')
  d=W+'/base.en-';rec=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',tokens=d+'tokens.txt',num_threads=1)
def ff(wav,tempo):
  f=f'rubberband=tempo={tempo}:formant=preserved:window=long,' if tempo!=1 else ''
  return subprocess.run(['ffmpeg','-v','error','-i',wav,'-af',f+'loudnorm=I=-17:TP=-2,adelay=80,apad=pad_dur=0.15','-ar','24000','-b:a','40k','-f','mp3','-'],capture_output=True,check=True).stdout
def hear(mp3):
  import numpy as np
  x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ar','16000','-ac','1','-f','f32le','-'],input=mp3,capture_output=True).stdout,dtype=np.float32)
  s=rec.create_stream();s.accept_waveform(16000,np.concatenate([x,np.zeros(8000,np.float32)]));rec.decode_stream(s);return s.result.text.strip()
def norm(t):
  t=t.lower().replace('’',"'")
  for a,b in [('gonna','going to'),('wanna','want to'),('gotta','got to'),('kinda','kind of'),('outta','out of'),('lemme','let me'),('gimme','give me'),('dunno',"don't know"),('shoulda','should have'),('coulda','could have'),('hafta','have to'),('alright','all right'),("i've got",'i got')]: t=t.replace(a,b)
  return re.sub(r"[^a-z' ]",'',t)
def sim(a,b): return difflib.SequenceMatcher(None,norm(a).split(),norm(b).split()).ratio()
def make(en,v,slow=True,fast=True):
  import soundfile as sf
  t=native(en,lambda s:k.tokenizer.phonemize(s,'en-us'))
  bad=set(t)-set(k.tokenizer.vocab); assert not bad,(en,t,bad)
  s,sr=k.create(t,voice=VO[v][0],speed=VO[v][1],is_phonemes=True)
  w=tempfile.mktemp('.wav');sf.write(w,s,sr);r={'n':ff(w,1),'s':ff(w,SLOW)}
  if fast:r['q']=ff(w,FAST)
  os.remove(w);return r
def one(s):
  en=s['en'].replace('_',' ');first=PREF.get(s['id']) or 'fm'[s['id']%2];log=[];best=None
  for v in [first,'m' if first=='f' else 'f']:
    r=make(en,v);hn,hs=hear(r['n']),hear(r['s']);sc=min(sim(en,hn),sim(en,hs)+.1)
    log.append(f'{v} {sc:.2f} [{hn}] [{hs}]')
    if not best or sc>best[0]+.01:best=(sc,v,r)
    if sc>=.99 or s['id'] in PREF:break
  sc,v,r=best;P={'c'+a:b for a,b in r.items()}
  for i,d in enumerate(s['d']):
    q=make(d[0],v,fast=False);h=hear(q['n'])
    if sim(d[0],h)<.99:log.append(f'   外れ{i} {d[0]} → [{h}]')
    P.update({f'{i}{a}':b for a,b in q.items()})
  chunks(s,v,P,log)
  return s['id'],v,{a:base64.b64encode(b).decode() for a,b in P.items()},log
if __name__=='__main__':
  S=load();ipa=open(ROOT+'/tools/ipa.py').read();A=ROOT+'/app/a';idx=ROOT+'/tools/voices.json'
  vo=json.load(open(idx)) if os.path.exists(idx) else {}
  for s in S: s['h']=hashlib.md5(json.dumps([REV,s['ch'],ipa,PREF.get(s['id']),s['en'],[d[0] for d in s['d']]]+[[d[0],_ipa.FIX[d[0]]] for d in s['d'] if d[0] in _ipa.FIX]).encode()).hexdigest()[:8]
  T=talks()
  for t in T: t['h']=hashlib.md5(json.dumps([1,t['ch'],ipa,[[d[0],d[5],[_ipa.FIX.get(x) for x in split(d[0])]] for d in t['d']]+[t['x']['k']]+[[x[0],[_ipa.FIX.get(y) for y in split(x[0])]] for x in t['x']['v']]]).encode()).hexdigest()[:8]
  todo=[s for s in S if not os.path.exists(f"{A}/{s['id']}-{s['h']}.json")]
  with ProcessPoolExecutor(2,initializer=init) as ex:
    for i,v,P,log in ex.map(one,todo):
      s=S[i-1];json.dump(P,open(f"{A}/{i}-{s['h']}.json",'w'));vo[str(i)]=v
      if v+' 1' not in log[0] or len(log)>1:print(i,s['en'],'\n  ','\n   '.join(log),flush=True)
  tt=[t for t in T if not os.path.exists(f"{A}/{t['id']}-{t['h']}.json")]
  if tt:
    with ProcessPoolExecutor(2,initializer=init) as ex:
      for i,P,log in ex.map(talk,tt):
        json.dump(P,open(f"{A}/{i}-{next(t for t in tt if t['id']==i)['h']}.json",'w'))
        if log:print('\n'.join(log),flush=True)
  S+=T
  keep={f"{s['id']}-{s['h']}.json" for s in S}
  # 更新前のスマホがまだ使うので、公開済みの直近3つの版の音声は消さない
  for c in subprocess.run(['git','log','-3','--format=%H','--','app/data.js'],cwd=ROOT,capture_output=True,text=True).stdout.split():
    t=subprocess.run(['git','show',c+':app/data.js'],cwd=ROOT,capture_output=True,text=True).stdout
    keep|={f'{i}-{h}.json' for i,h in re.findall(r'^\{"id": (\d+),.*?"h": "(\w+)"',t,re.M)}
  for f in os.listdir(A):
    if f not in keep:os.remove(f'{A}/{f}')
  json.dump(vo,open(idx,'w'))
  for s in S:s['v']=vo.get(str(s['id']),'')
  open(ROOT+'/app/data.js','w').write('// tools/build.py が作るファイル。直すときは tools/sentences.txt を直す\nconst DATA=[\n'+',\n'.join(json.dumps(s,ensure_ascii=False) for s in S)+'\n];\n')
