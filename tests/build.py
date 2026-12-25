import sys,re,json,hashlib,pathlib
r=pathlib.Path(sys.argv[1]); mode=sys.argv[2]
sw=(r/'sw.js').read_text()
m=re.search(r'const ASSETS=(\{.*?\});',sw,re.S); A=json.loads(m[1])
if mode=='check':
    bad=[k for k,v in A.items() if hashlib.sha256((r/k.split('?')[0]).read_bytes()).hexdigest()!=v]
    print('assets',len(A),'bad',bad); sys.exit(bool(bad))
rel=json.loads((r/'version.json').read_text()); n=rel['version'].replace('.','')
N={re.sub(r'v=\d+','v='+n,k):hashlib.sha256((r/k.split('?')[0]).read_bytes()).hexdigest() for k in A}
body=json.dumps(N,indent=2)
h=hashlib.sha256(body.encode()).hexdigest()[:12]
sw=sw.replace(m[0],'const ASSETS='+body+';')
sw=re.sub(r'const RELEASE=.*',lambda _:'const RELEASE='+json.dumps(rel,ensure_ascii=False)+';',sw,count=1)
sw=re.sub(r'const CACHE=.*',f'const CACHE="growbuddy-v{n}-{h}";',sw,count=1)
(r/'sw.js').write_text(sw)
