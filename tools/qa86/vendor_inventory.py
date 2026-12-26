"""Generate read-only runtime vendor FILE inventory, not a complete SBOM or a vulnerability scan."""
import hashlib,json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent if HERE.name=='qa30' else HERE.parents[1]
def inventory(root):
    vendor=root/'dist'/'vendor'
    if not vendor.is_dir() or vendor.is_symlink():raise ValueError('runtime vendor directory missing or symlinked')
    files=[]
    for p in sorted(vendor.rglob('*')):
        if p.is_symlink() or any(q.is_symlink() for q in p.parents if q!=vendor and vendor in q.parents):raise ValueError('symlink in vendor directory')
        if p.is_file():files.append(p)
    evidence=[p for p in files if any(t in p.name.lower() for t in ('license','licence','notice','ofl','copying'))]
    rows=[]
    for p in files:
        h=hashlib.sha256()
        with p.open('rb') as f:
            for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
        rows.append({'file':p.relative_to(vendor).as_posix(),'bytes':p.stat().st_size,'sha256':h.hexdigest(),'nearbyEvidence':[x.relative_to(vendor).as_posix() for x in evidence if x.parent==p.parent],'ownership':'not asserted; inspect notices'})
    return {'format':'local-vendor-file-inventory-v1','scope':'dist/vendor only; no runtime configuration, no secret scan, no OS/container dependency inventory','noticeFiles':[p.relative_to(vendor).as_posix() for p in evidence],'files':rows,'componentLicenseAttribution':'requires review','testOnly':{'axe-core':{'version':'4.10.3','license':'MPL-2.0','runtime':False}} if (HERE/'axe-core'/'axe.min.js').is_file() else {}}
if __name__=='__main__':print(json.dumps(inventory(ROOT),indent=2,ensure_ascii=False))
