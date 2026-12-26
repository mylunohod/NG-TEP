"""Optional, local-only geometry and candidate-choice QA. No production dependency."""
import argparse
import ctypes as C
import ctypes.util
import importlib.util
import json
import math
from pathlib import Path
import time

def number(x):
    try:return type(x) in (float,int) and math.isfinite(x)
    except OverflowError:return False

def ring_wkt(r):
    if not isinstance(r,list) or not 3<=len(r)<=4000: raise ValueError('bad ring')
    if not all(isinstance(p,list) and len(p)==2 and all(number(x) and abs(x)<=1e8 for x in p) for p in r): raise ValueError('bad vertex')
    if r[0]!=r[-1]:r=[*r,r[0]]
    return '('+','.join(f'{x:.15g} {y:.15g}' for x,y in r)+')'

def multi_wkt(mp):
    if not isinstance(mp,list) or not mp or len(mp)>200 or sum(len(r) for p in mp for r in p)>20000:raise ValueError('bad multipolygon')
    if any(not isinstance(p,list) or not p for p in mp):raise ValueError('bad polygon')
    return 'MULTIPOLYGON('+','.join('('+','.join(ring_wkt(r) for r in p)+')' for p in mp)+')'

def rect(x,y,w,h):
    return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]

class Geos:
    """Shapely when installed, otherwise GEOS C API; no copied native sources."""
    def __init__(self):
        if importlib.util.find_spec('shapely'):
            import shapely
            from shapely import wkt
            self.read=wkt.loads;self.backend='Shapely/GEOS '+str(shapely.geos_version_string);self.lib=None
            self.area=lambda x:x.area
            self.valid=lambda x:x.is_valid
            self.diff=lambda x,y:x.difference(y)
            self.union=lambda x:x.union_all() if hasattr(x,'union_all') else shapely.union_all(list(x.geoms))
            return
        path=ctypes.util.find_library('geos_c')
        if not path:raise RuntimeError('No GEOS backend')
        self.lib=C.CDLL(path);v=C.c_void_p
        for n,args,r in [('init',[],v),('finish',[v],None),('WKTReader_create',[v],v),('WKTReader_destroy',[v,v],None),('WKTReader_read',[v,v,C.c_char_p],v),('Geom_destroy',[v,v],None),('isValid',[v,v],C.c_byte),('Area',[v,v,C.POINTER(C.c_double)],C.c_int),('Difference',[v,v,v],v),('UnaryUnion',[v,v],v)]:
            f=getattr(self.lib,'GEOS'+('_' if n in ('init','finish') else '')+n+'_r');f.argtypes=args;f.restype=r
            setattr(self,'_'+n,f)
        self.lib.GEOSversion.restype=C.c_char_p
        self.backend='GEOS C API '+self.lib.GEOSversion().decode()
        self.ctx=self._init();self.reader=self._WKTReader_create(self.ctx);self.handles=[]
        if not self.ctx or not self.reader:raise RuntimeError('GEOS initialization failed')
    def keep(self,x):
        if not x:raise ValueError('GEOS operation failed')
        self.handles.append(x);return x
    def read(self,s):return self.keep(self._WKTReader_read(self.ctx,self.reader,s.encode()))
    def area(self,x):
        r=C.c_double()
        if self._Area(self.ctx,x,C.byref(r))!=1:raise ValueError('GEOS area failed')
        return r.value
    def valid(self,x):return self._isValid(self.ctx,x)==1
    def union(self,x):return self.keep(self._UnaryUnion(self.ctx,x))
    def diff(self,x,y):return self.keep(self._Difference(self.ctx,x,y))
    def close(self):
        if self.lib:
            for x in reversed(self.handles):self._Geom_destroy(self.ctx,x)
            self._WKTReader_destroy(self.ctx,self.reader);self._finish(self.ctx)

def tol(n):return min(.05,max(.005,abs(n)*1e-8))
def audit(scene, footprint_lock=None, parking_min=None):
    g=Geos()
    try:
        free=g.read(multi_wkt(scene['free']));boundary=g.read(multi_wkt(scene['boundary']))
        if not g.valid(free) or not g.valid(boundary):raise ValueError('invalid polygon topology')
        seen=set(); polygons=[]; occupied=foot=gross=green=0.; parking=mgn=buildings=0
        if not isinstance(scene['objects'],list) or not 1<=len(scene['objects'])<=2000:raise ValueError('object count')
        for o in scene['objects']:
            if o.get('kind')=='yard' and o.get('outlineOnly') is True:continue
            if not isinstance(o['id'],str) or not o['id'] or o['id'] in seen:raise ValueError('duplicate or absent ID')
            seen.add(o['id']);kind=o['kind']
            buildings+=kind=='building';parking+=kind in ('parking','mgn');mgn+=kind=='mgn'
            if not isinstance(o['parts'],list) or not o['parts']:raise ValueError('no parts')
            for p in o['parts']:
                x,y,w,h=[p[k] for k in ('x','y','w','h')]
                if not all(number(v) and abs(v)<=1e8 for v in (x,y,w,h)) or min(w,h)<0:raise ValueError('invalid rectangle')
                if w*h==0:
                    if kind=='path':continue
                    raise ValueError('empty object')
                if len(polygons)>=4000:raise ValueError('part count')
                polygons.append('POLYGON('+ring_wkt(rect(x,y,w,h))+')');occupied+=w*h
                if kind=='building':
                    floors=o.get('floors')
                    if type(floors)!=int or not 1<=floors<=500:raise ValueError('unknown floors')
                    foot+=w*h;gross+=w*h*floors
                elif kind=='green':green+=w*h
        if not polygons or not buildings:raise ValueError('no buildings')
        union=g.union(g.read('GEOMETRYCOLLECTION('+','.join(polygons)+')'))
        outside=g.area(g.diff(union,free));overlap=max(0.,occupied-g.area(union));free_outside=g.area(g.diff(free,boundary))
        failures=[];unknown=[]
        if outside>tol(occupied):failures.append('outside')
        if overlap>tol(occupied):failures.append('overlap')
        if free_outside>tol(g.area(free)):failures.append('free outside boundary')
        if not isinstance(scene['metrics'],list) or len(scene['metrics'])>200:raise ValueError('bad metrics')
        metrics={m['id']:m.get('value') for m in scene['metrics']}
        if len(metrics)!=len(scene['metrics']):raise ValueError('duplicate metric')
        land=metrics.get('land')
        if not number(land) or land<=0:raise ValueError('land denominator')
        for k,v in dict(footprint=foot,gfa=gross,used=occupied,parking=parking,mgn=mgn,buildings=buildings,kz=foot/land*100,kpd=gross/land).items():
            if not number(metrics.get(k)):unknown.append(k)
            elif abs(metrics[k]-v)>tol(v):failures.append('metric '+k)
        for k,v in [('kzLimit',foot/land*100),('kpdLimit',gross/land)]:
            if not number(metrics.get(k)) or metrics[k]<0:unknown.append(k)
            elif v>metrics[k]+1e-8:failures.append(k)
        if footprint_lock is not None and (not number(footprint_lock) or abs(footprint_lock-foot)>.005):failures.append('fixed footprint')
        if parking_min is not None and (not number(parking_min) or parking<parking_min):failures.append('fixed parking')
        if scene.get('conditional'):unknown.append('historical or incomplete sources')
        return dict(eligible=not failures and not unknown,errors=failures,unknown=unknown,backend=g.backend,footprint=foot,gfa=gross,parking=parking,green=green,outsideM2=outside,overlapM2=overlap,housing=metrics.get('housing') if number(metrics.get('housing')) else None,coverage=metrics.get('priority:coverage') if number(metrics.get('priority:coverage')) else None)
    finally:g.close()

def choose(rows,key,timeout=1.):
    """One-hot MILP, candidate selection only. Reject unsafe/unknown candidates;
    timeout or any unexplained result returns no recommendation."""
    try:
        import numpy as np
        from scipy.optimize import milp, Bounds, LinearConstraint
    except ImportError:return dict(index=None,status='solver unavailable')
    if key not in ('housing','coverage','parking','green') or not 0<timeout<=10:raise ValueError('invalid objective or time')
    eligible=[i for i,r in enumerate(rows) if r.get('eligible') and number(r.get(key))]
    if not eligible:return dict(index=None,status='no eligible candidates')
    scores=np.array([rows[i][key] for i in eligible],dtype=float)
    start=time.monotonic()
    # Deterministic tie handling after exact optimum validated against finite candidates.
    try:
        res=milp(-scores,integrality=np.ones(len(scores)),bounds=Bounds(0,1),constraints=LinearConstraint(np.ones((1,len(scores))),1,1),options={'time_limit':timeout})
        if res.status!=0 or res.x is None:return dict(index=None,status='not proven optimal')
        chosen=int(np.argmax(res.x))
        if abs(sum(res.x)-1)>1e-6 or res.x[chosen]<.999999 or abs(scores[chosen]-max(scores))>1e-7:return dict(index=None,status='solver verification failed')
        best=next(i for i in eligible if rows[i][key]==max(scores))
        return dict(index=best,status='optimal among eligible given candidates only',elapsedMs=round((time.monotonic()-start)*1000,3),solver='SciPy HiGHS')
    except Exception:return dict(index=None,status='solver unavailable')

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('draft',type=Path);p.add_argument('--objective',choices=['housing','coverage','parking','green'],default='coverage');p.add_argument('--fixed-footprint',type=float);p.add_argument('--fixed-parking-min',type=int);p.add_argument('--confirmed-no-locks',action='store_true');args=p.parse_args()
    if args.draft.stat().st_size>8*1024*1024:raise SystemExit('draft too large')
    d=json.loads(args.draft.read_bytes())
    if d.get('kind') not in ('ng-tep-concept-draft','ng-tep-quarter-draft') or not 1<=len(d.get('scenes',[]))<=25:raise SystemExit('not an internal concept draft')
    rows=[]
    for s in d['scenes']:
        try:rows.append(audit(s,args.fixed_footprint,args.fixed_parking_min))
        except (ValueError,TypeError,KeyError,RuntimeError) as e:rows.append(dict(eligible=False,errors=[type(e).__name__],unknown=[]))
    locks_known=args.confirmed_no_locks or (args.fixed_footprint is not None and args.fixed_parking_min is not None)
    if args.confirmed_no_locks and (args.fixed_footprint is not None or args.fixed_parking_min is not None):raise SystemExit('conflicting lock declaration')
    choice=choose(rows,args.objective) if locks_known else dict(index=None,status='lock state needs explicit confirmation')
    print(json.dumps(dict(note='Local read-only audit; source and normative validity not certified',rows=rows,selection=choice),ensure_ascii=False,allow_nan=False))
if __name__=='__main__':main()
