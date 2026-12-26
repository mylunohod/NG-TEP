import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import time
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from tools.concept86_qa import audit,choose
from tools.concept86_sources import crs_control,capabilities
class TestQA(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        js="""const E=require('./dist/concept796-engine'),Q=require('./dist/quarter800-engine');console.log(JSON.stringify([E,Q].map(e=>{let p=e.build({},e.demoInput,{demo:true});return e.exportDraft(p).scenes})))"""
        cls.scenes=json.loads(subprocess.check_output(['node','-e',js],cwd=ROOT))
    def test_geometry(self):
        for scenes in self.scenes:
            for scene in scenes:
                r=audit(scene);self.assertTrue(r['eligible'],r);self.assertAlmostEqual(r['outsideM2'],0)
                bad=json.loads(json.dumps(scene));bad['objects'][1]['parts'][0]['x']+=100000
                self.assertFalse(audit(bad)['eligible'])
                self.assertFalse(audit(scene,1,10000)['eligible'])
        print('Backend:',audit(self.scenes[0][0])['backend'])
    def test_solver(self):
        rows=[dict(eligible=True,housing=1),dict(eligible=False,housing=100),dict(eligible=True,housing=2),dict(eligible=True,housing=2)]
        if not importlib.util.find_spec('scipy'):self.skipTest('SciPy/HiGHS unavailable')
        self.assertEqual(choose(rows,'housing')['index'],2)
        self.assertIsNone(choose([rows[1]],'housing')['index'])
        many=[dict(eligible=i%3!=0,housing=i) for i in range(1000)]
        result=choose(many,'housing');self.assertEqual(result['index'],998);print('1000 candidates HiGHS:',result)
    def test_crs(self):
        c=[[0,0,0,0],[1,0,111319.49079327357,0],[0,1,0,111325.1428663851]]
        self.assertTrue(crs_control('EPSG:4326','EPSG:3857',c,'analytic synthetic',.001)['controlPassed'])
        c[-1][-1]+=20;self.assertFalse(crs_control('EPSG:4326','EPSG:3857',c,'analytic synthetic',.01)['controlPassed'])
        with self.assertRaises(ValueError):crs_control('EPSG:4326','EPSG:3857',c[:2],'analytic synthetic',.01)
        with self.assertRaises(ValueError):crs_control('EPSG:4326','EPSG:9999',c,'analytic synthetic',.01)
    def test_capabilities(self):
        endpoint='https://maps.example.org/geoserver/wms';layer='test:visual'
        registry={endpoint:{layer:dict(verified=True,source='synthetic only',edition='1',kind='WMS',crs='EPSG:3857')}}
        body=b'<WMS_Capabilities version="1.3.0"><Capability><Layer><Layer><Name>test:visual</Name><CRS>EPSG:3857</CRS></Layer></Layer></Capability></WMS_Capabilities>'
        r=capabilities(body,endpoint,layer,registry);self.assertEqual(r['disposition'],'visual-only');self.assertFalse(r['normative'])
        for b,e,l in [(b'<!DOCTYPE foo>'+body,endpoint,layer),(body,endpoint+'?x=1',layer),(body,endpoint,'test:missing'),(body.replace(b'3857',b'4326'),endpoint,layer)]:
            with self.assertRaises(ValueError):capabilities(b,e,l,registry)
    def test_optional_pvlib_oracle(self):
        if not importlib.util.find_spec('pvlib'):self.skipTest('pvlib not available; existing SPA reference and independent ray tests remain active')
        import pandas as pd
        from pvlib.solarposition import get_solarposition
        points=[['2025-03-20T08:30:00Z',56.,36.],['2025-06-21T11:00:00Z',60.,30.],['2025-12-21T11:00:00Z',55.,38.],['2025-09-22T15:00:00Z',40.,-105.]]
        js="const E=require('./dist/solar82-engine');console.log(JSON.stringify("+json.dumps(points)+".map(p=>E.solarPosition(Date.parse(p[0]),p[1],p[2]))))"
        browser=json.loads(subprocess.check_output(['node','-e',js],cwd=ROOT))
        for (t,lat,lon),r in zip(points,browser):
            ref=get_solarposition(pd.DatetimeIndex([t]),lat,lon,method='nrel_numpy').iloc[0]
            self.assertLess(abs(ref.elevation-r['altitudeDeg']),.08)
            self.assertLess(abs((ref.azimuth-r['azimuthDeg']+180)%360-180),.08)
if __name__=='__main__':unittest.main()
