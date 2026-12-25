"""Independent geometry differential test; Shapely if installed, GEOS C API fallback.

Only synthetic planar metre coordinates. No native projection, cadastral precision,
legal/normative conclusion or production dependency is implied.
"""
import ctypes as C
import ctypes.util
import importlib.util
import json
import math
import os
from pathlib import Path
import random
import subprocess
import unittest

ROOT=Path(__file__).resolve().parents[1]
SEED=832512

def ring(points):
    return [*points,points[0]] if points[0]!=points[-1] else points

def box(x,y,w,h):
    return ring([[x,y],[x+w,y],[x+w,y+h],[x,y+h]])

def polygon(r,*holes):
    return [[r,*holes]]

def wkt(mp):
    if not mp:
        return b'MULTIPOLYGON EMPTY'
    return ('MULTIPOLYGON('+','.join('('+','.join('('+','.join(f'{x:.12g} {y:.12g}' for x,y in ring(r))+')' for r in p)+')' for p in mp)+')').encode('ascii')

class GEOSOracle:
    """Independent GEOS C binding. Test-only, no GEOS source/binary shipped."""
    def __init__(self):
        if importlib.util.find_spec('shapely'):
            from shapely import from_wkt, geos_version_string
            self.from_wkt=from_wkt
            self.backend='Shapely / GEOS '+geos_version_string
            self.lib=None
            return
        path=ctypes.util.find_library('geos_c')
        if not path:
            raise OSError('Shapely or system GEOS C API required for independent geometry tests')
        self.lib=C.CDLL(path)
        v=C.c_void_p
        self.fn('GEOS_init_r',[],v);self.fn('GEOS_finish_r',[v],None)
        self.fn('GEOSversion',[],C.c_char_p)
        self.fn('GEOSWKTReader_create_r',[v],v)
        self.fn('GEOSWKTReader_destroy_r',[v,v],None)
        self.fn('GEOSWKTReader_read_r',[v,v,C.c_char_p],v)
        self.fn('GEOSGeom_destroy_r',[v,v],None)
        self.fn('GEOSisValid_r',[v,v],C.c_byte)
        self.fn('GEOSArea_r',[v,v,C.POINTER(C.c_double)],C.c_int)
        for op in ('Union','Intersection','Difference'):
            self.fn('GEOS'+op+'_r',[v,v,v],v)
        self.ctx=self.lib.GEOS_init_r()
        if not self.ctx:raise RuntimeError('GEOS_init_r')
        self.reader=self.lib.GEOSWKTReader_create_r(self.ctx)
        if not self.reader:raise RuntimeError('GEOSWKTReader_create_r')
        self.backend='system GEOS C API '+self.lib.GEOSversion().decode('ascii')
    def fn(self,n,a,r):
        f=getattr(self.lib,n);f.argtypes=a;f.restype=r
    def close(self):
        if self.lib:
            self.lib.GEOSWKTReader_destroy_r(self.ctx,self.reader)
            self.lib.GEOS_finish_r(self.ctx)
    def calc(self,a,b,outputs):
        if self.lib is None:
            x,y=[self.from_wkt(wkt(z).decode()) for z in (a,b)]
            assert x.is_valid and y.is_valid, 'invalid synthetic input'
            result=dict(a=x.area,b=y.area,union=x.union(y).area,intersection=x.intersection(y).area,difference=x.difference(y).area)
            for name,p in outputs.items():
                z=self.from_wkt(wkt(p).decode());assert z.is_valid, f'clip {name} invalid'
            return result
        handles=[]
        def read(p):
            x=self.lib.GEOSWKTReader_read_r(self.ctx,self.reader,wkt(p));assert x,'GEOS WKT read failed';handles.append(x);assert self.lib.GEOSisValid_r(self.ctx,x)==1,'GEOS invalid source or result';return x
        def area(x):
            z=C.c_double();assert self.lib.GEOSArea_r(self.ctx,x,C.byref(z))==1,'GEOSArea';return z.value
        try:
            x,y=read(a),read(b)
            result={'a':area(x),'b':area(y)}
            for op in ('Union','Intersection','Difference'):
                z=getattr(self.lib,'GEOS'+op+'_r')(self.ctx,x,y);assert z,op;handles.append(z);result[op.lower()]=area(z)
            for p in outputs.values():read(p)
            return result
        finally:
            for x in reversed(handles):self.lib.GEOSGeom_destroy_r(self.ctx,x)

def fixtures():
    R=random.Random(SEED)
    cases=[]
    # Distinct exact topologies: overlap, point/edge touches, containment, polygon hole, multipolygon, concavity and offsets.
    cases.extend([
        dict(a=polygon(box(0,0,10,10)),b=polygon(box(10,0,10,10)),analyze=True),
        dict(a=polygon(box(0,0,10,10)),b=polygon(box(10,10,10,10)),analyze=True),
        dict(a=polygon(box(0,0,10,10)),b=polygon(box(2,2,3,3)),analyze=True),
        dict(a=polygon(box(0,0,10,10),box(3,3,4,4)),b=polygon(box(2,2,6,6))),
        dict(a=[*polygon(box(0,0,10,10)),*polygon(box(20,0,10,10))],b=polygon(box(5,2,20,6))),
        dict(a=polygon(ring([[0,0],[20,0],[20,5],[5,5],[5,20],[0,20]])),b=polygon(box(3,3,15,15))),
    ])
    for i in range(90):
        x,y=R.randint(-2000,2000)+500000,R.randint(-2000,2000)+6200000
        w,h=R.randint(5,300),R.randint(5,300)
        b=polygon(box(x+R.randint(-w,w),y+R.randint(-h,h),R.randint(5,300),R.randint(5,300)))
        a=polygon(box(x,y,w,h))
        cases.append(dict(a=a,b=b,analyze=i%3==0))
    for _ in range(45):
        x,y=R.randint(-200,200),R.randint(-200,200)
        # Rectangular hole wholly inside exterior. Another rectangle may touch / intersect either.
        cases.append(dict(a=polygon(box(x,y,60,55),box(x+10,y+10,20,15)),b=polygon(box(x+R.randint(-10,60),y+R.randint(-10,55),R.randint(5,30),R.randint(5,30)))))
    for _ in range(30):
        # Rotated convex polygon inputs independent of clip's rectangle formula.
        x,y=R.randint(-20,20),R.randint(-20,20)
        a=R.random()*math.pi
        pts=[[x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)] for u,v in [(0,0),(30,0),(30,20),(0,20)]]
        cases.append(dict(a=polygon(ring(pts)),b=polygon(box(x+R.randint(-10,20),y+R.randint(-10,20),20,20))))
    return cases

class GeoOracleTests(unittest.TestCase):
    def test_polygon_clipping_geo76_against_independent_geos(self):
        try: oracle=GEOSOracle()
        except (OSError,ImportError) as e:
            if os.environ.get('NG_QA_REQUIRE_GEOS')=='1': raise
            self.skipTest(str(e))
        cases=fixtures()
        try:
            print(f'QA83 oracle: {oracle.backend}; {len(cases)} independent cases, seed {SEED}',flush=True)
            cp=subprocess.run(['node',str(ROOT/'tests/geo83-candidate.cjs')],input=json.dumps(cases),text=True,capture_output=True,check=True,timeout=60,cwd=ROOT)
            actual=json.loads(cp.stdout)
            self.assertEqual(len(actual),len(cases))
            for n,(case,out) in enumerate(zip(cases,actual)):
                with self.subTest(case=n):
                    expected=oracle.calc(case['a'],case['b'],out['shapes'])
                    for k,v in expected.items(): self.assertAlmostEqual(out[k],v,delta=max(0.002,abs(v)*1e-8),msg=f'{k}; seed {SEED}; case {n}')
                    if case.get('analyze'):
                        self.assertAlmostEqual(out['geo76']['sum'],expected['a']+expected['b'],delta=.002)
                        self.assertAlmostEqual(out['geo76']['union'],expected['union'],delta=.002)
                        self.assertAlmostEqual(out['geo76']['overlap'],expected['intersection'],delta=.002)
        finally: oracle.close()
