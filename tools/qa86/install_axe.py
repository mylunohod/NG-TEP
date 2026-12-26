"""Install the exact reviewed test-only axe-core npm tarball; executes no package scripts."""
import base64, hashlib, io, json, sys, tarfile
from pathlib import Path
EXPECTED="sha512-Xm7bpRXnDSX2YE2YFfBk2FnF0ep6tmG7xPh8iHee8MIcrgq762Nkce856dYtJYLkuIoYZvGfTs/PbZhideTcEg=="
ASSET="880970c081707360e64f34cea25ff91892f5bc95675b0776925b9709dd8a68bb"
FILES=['axe.min.js','LICENSE','LICENSE-3RD-PARTY.txt','package.json','README.md']
def install(source,dest):
    if source.stat().st_size>10_000_000:raise ValueError("unexpected archive size")
    raw=source.read_bytes()
    if 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()!=EXPECTED:raise ValueError('package SRI mismatch')
    found={}
    with tarfile.open(fileobj=io.BytesIO(raw),mode='r:gz') as archive:
        for name in FILES:
            p=archive.getmember('package/'+name)
            if not p.isfile() or p.size>2_000_000:raise ValueError('unexpected member')
            found[name]=archive.extractfile(p).read()
    assert hashlib.sha256(found['axe.min.js']).hexdigest()==ASSET
    dest.mkdir(parents=True,exist_ok=True)
    for name,value in found.items():(dest/name).write_bytes(value)
    (dest/'manifest.json').write_text(json.dumps({'name':'axe-core','version':'4.10.3','license':'MPL-2.0','scope':'test-only','npmIntegrity':EXPECTED,'repository':'https://github.com/dequelabs/axe-core','source':'https://registry.npmjs.org/axe-core/-/axe-core-4.10.3.tgz','files':{n:hashlib.sha256(v).hexdigest() for n,v in found.items()}},indent=2)+'\n')
if __name__=='__main__':
    if len(sys.argv)!=2:sys.exit('usage: install_axe.py axe-core-4.10.3.tgz')
    install(Path(sys.argv[1]),Path(__file__).resolve().parent/'axe-core')
    print('Exact test-only axe package and licenses verified')
