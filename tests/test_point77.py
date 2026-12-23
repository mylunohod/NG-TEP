"""Private server point lookup: no real upstream calls, no real token."""
import json
import unittest
from unittest.mock import patch, MagicMock

import parcel
import server
import test_server as runtime
CAD, KEY = runtime.CAD, runtime.KEY

POLY = {"type":"Polygon", "coordinates":[[[35,56],[36,56],[36,57],[35,57],[35,56]]]}
POINT = {"lat":56.25,"lon":35.25,"consent":True}

class PointTests(unittest.TestCase):
    req=runtime.RuntimeTests.req
    tearDown=runtime.RuntimeTests.tearDown
    def setUp(self):
        runtime.RuntimeTests.setUp(self)
        self.point_calls = []
        self.result = {"area_number":CAD,"private":"not allowed","data":{
            "area_data":{"cad_num":CAD,"specified_area":1000,"owner":"not allowed"},
            "area_geometry":POLY}}
        def point(lat,lon,key):
            self.point_calls.append((lat,lon,key))
            if isinstance(self.result,Exception): raise self.result
            return self.result
        self.s.lookup_point=point

    def post(self,body=POINT,**kw):
        return self.req("POST","/api/parcel/point",body,**kw)

    def test_point_auth_and_consent(self):
        self.assertEqual(self.post(auth=False)[0],401)
        self.assertEqual(self.post()[0],403)
        self.assertEqual(self.post(csrf=True,origin="https://other.invalid")[0],403)
        self.assertEqual(self.post(dict(POINT,consent=False),csrf=True)[0],422)
        self.assertEqual(self.point_calls,[])

    def test_point_validation_before_paid_request(self):
        for q in (dict(POINT,lat="56.25"),dict(POINT,lat=True),dict(POINT,lat=91),
                  dict(POINT,lon=-181),dict(POINT,lon=None),dict(POINT,cad=CAD),
                  dict(POINT,lat=float("nan")),b'{"lat":1,"lat":2,"lon":3,"consent":true}',
                  {"lat":1,"consent":True},[],None):
            self.assertEqual(self.post(q,csrf=True)[0],422,repr(q))
        self.assertEqual(self.point_calls,[])

    def test_point_key_missing_and_busy(self):
        token=self.s.config.api_token
        self.s.config.api_token=""
        self.assertEqual(self.post(csrf=True)[0],409)
        self.s.config.api_token=token
        with self.s.busy:
            self.assertEqual(self.post(csrf=True)[0],429)
        self.assertEqual(self.point_calls,[])

    def test_point_one_sanitized_request(self):
        status,raw,_=self.post(csrf=True)
        self.assertEqual(status,200)
        self.assertEqual(self.point_calls,[(56.25,35.25,KEY)])
        self.assertEqual(self.calls,[])
        obj=json.loads(raw)
        self.assertEqual(obj["area_number"],CAD)
        self.assertEqual(obj["data"]["area_data"],{"cad_num":CAD,"specified_area":1000})
        self.assertNotIn(KEY.encode(),raw)
        self.assertNotIn(b"not allowed",raw)

    def test_point_no_parcel(self):
        self.result=None
        status,raw,headers=self.post(csrf=True)
        self.assertEqual((status,raw),(204,b""))
        self.assertEqual(headers["Content-Length"],"0")
        self.assertEqual(len(self.point_calls),1)

    def test_point_mismatch_invalid_geometry_and_exception(self):
        for result in (
            {"area_number":CAD,"data":{"area_data":{"cad_num":"69:99:9999999:992"}}},
            {"area_number":"invalid","data":{}},
            {"area_number":CAD,"data":{"area_geometry":{"type":"Polygon","coordinates":[[[0,0],[1,0],[1,1],[0,0]]]}}},
            {"area_number":CAD,"data":{"area_geometry":{"type":"Point","coordinates":[35.25,56.25]}}},
            {"area_number":CAD,"data":{"area_geometry":{"type":"Polygon","coordinates":[[[35,56],[36,56],[36,57],[35,57]]]}}},
            {"area_number":CAD,"not_found":True,"data":{}},
            RuntimeError(KEY)):
            self.result=result
            status,raw,_=self.post(csrf=True)
            self.assertEqual(status,502)
            self.assertNotIn(KEY.encode(),raw)
        self.assertEqual(len(self.point_calls),7)

    def test_point_without_geometry_card_only(self):
        self.result={"area_number":CAD,"data":{"area_data":{"cad_num":CAD}}}
        status,raw,_=self.post(csrf=True)
        self.assertEqual(status,200)
        self.assertNotIn("area_geometry",json.loads(raw)["data"])

    def test_point_provider_payload_and_204(self):
        # Mock opener, only original body/whitelist, no auth to a real network.
        response=MagicMock()
        response.__enter__.return_value=response
        response.status=204
        opener=MagicMock()
        opener.open.return_value=response
        with patch("urllib.request.build_opener",return_value=opener) as factory:
            self.assertIsNone(parcel.provider_point(56.25,35.25,KEY,limit=500,decode=server.strict_load))
            self.assertEqual(opener.open.call_count,1)
            req=opener.open.call_args.args[0]
            self.assertEqual(req.full_url,parcel.URL)
            self.assertEqual(req.get_method(),"POST")
            self.assertEqual(json.loads(req.data),{"coords":{"lat":56.25,"lon":35.25},"fields":list(parcel.FIELDS)})
            self.assertIsInstance(factory.call_args.args[0](),parcel.NoRedirect)
            response.read.assert_not_called()

    def test_invalid_point_geometry_topology_http(self):
        outer=POLY["coordinates"][0]
        invalid=[
            [[35.25,56.25]]*4,
            [[35,56.25],[35.25,56.25],[36,56.25],[35,56.25]],
            [[35,56],[36,57],[35,57],[36,56],[35,56]],
            [[35,56],[36,56],[35.4,56.5],[35.8,56.5],[35,56]],
        ]
        for ring in invalid:
            self.result={"area_number":CAD,"data":{"area_geometry":{"type":"Polygon","coordinates":[ring]}}}
            self.assertEqual(self.post(csrf=True)[0],502)
        # Hole crosses exterior; hole overlaps another; excessive vertices.
        hole=[[35.1,56.1],[35.9,56.1],[35.9,56.9],[35.1,56.9],[35.1,56.1]]
        crossed=[[35.2,56.2],[36.2,56.2],[36.2,56.3],[35.2,56.3],[35.2,56.2]]
        overlap=[[35.2,56.2],[35.4,56.2],[35.4,56.4],[35.2,56.4],[35.2,56.2]]
        for coords in ([outer,crossed],[outer,hole,overlap]):
            self.result={"area_number":CAD,"data":{"area_geometry":{"type":"Polygon","coordinates":coords}}}
            self.assertEqual(self.post(csrf=True)[0],502)
        self.result={"area_number":CAD,"data":{"area_geometry":{"type":"Polygon","coordinates":[[[35,56]]*1202]}}}
        self.assertEqual(self.post(csrf=True)[0],502)
        self.assertEqual(len(self.point_calls),7)

    def test_point_geometry_holes_boundaries_multi(self):
        outer=POLY["coordinates"][0]
        hole=[[35.1,56.1],[35.4,56.1],[35.4,56.4],[35.1,56.4],[35.1,56.1]]
        polygon={"type":"Polygon","coordinates":[outer,hole]}
        self.assertFalse(parcel.point_in_geometry(polygon,56.25,35.25))
        self.assertTrue(parcel.point_in_geometry(polygon,56.5,35.5))
        self.assertTrue(parcel.point_in_geometry(polygon,56,35.5))
        self.assertFalse(parcel.point_in_geometry(polygon,55.99,35.5))
        island=[[40,56],[41,56],[41,57],[40,57],[40,56]]
        multi={"type":"MultiPolygon","coordinates":[[outer,hole],[island]]}
        self.assertTrue(parcel.point_in_geometry(multi,56.5,40.5))
        self.assertFalse(parcel.point_in_geometry(multi,56.25,35.25))


if __name__=="__main__":
    unittest.main()
