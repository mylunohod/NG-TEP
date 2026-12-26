"""Optional explicit CRS control and safe offline OGC capabilities inspection.
No outbound calls, no discovery of new endpoints, no automatic normative approval.
"""
import ctypes as C
import ctypes.util
import importlib.util
import math
import ipaddress
import re
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

def crs_control(source,target,controls,provenance,tolerance_m):
    if not isinstance(provenance,str) or not provenance.strip():raise ValueError('control provenance required')
    if not isinstance(controls,list) or not 3<=len(controls)<=100 or not 0<tolerance_m<=10:raise ValueError('three controls and tolerance required')
    if not all(isinstance(s,str) and re.fullmatch(r'EPSG:[0-9]{4,6}',s) for s in (source,target)):raise ValueError('explicit EPSG only; custom local CRS remains unverified')
    # Deliberately only WGS84 geographic, WebMercator and WGS84 UTM metres;
    # no local cadastral CRS guessed and no online grid retrieval.
    supported=lambda s:s in ('EPSG:4326','EPSG:3857') or 32601<=int(s[5:])<=32660 or 32701<=int(s[5:])<=32760
    if not supported(source) or not supported(target) or target=='EPSG:4326' or source==target:raise ValueError('unsupported explicit transformation to metres')
    if any(not isinstance(p,list) or len(p)!=4 or not all(type(v) in (float,int) and math.isfinite(v) for v in p) for p in controls):raise ValueError('bad controls')
    points={(p[0],p[1]) for p in controls}
    if len(points)<3:raise ValueError('duplicate control points')
    x0,y0=controls[0][:2]; dx,dy=controls[1][0]-x0,controls[1][1]-y0
    if all(abs(dx*(p[1]-y0)-dy*(p[0]-x0))<1e-10 for p in controls[2:]):raise ValueError('control points collinear')
    if importlib.util.find_spec('pyproj'):
        from pyproj import Transformer,network,__version__
        network.set_network_enabled(False)
        t=Transformer.from_crs(source,target,always_xy=True,allow_ballpark=False,only_best=True)
        predictions=[t.transform(p[0],p[1],errcheck=True) for p in controls]
        backend='pyproj '+__version__
    else:
        path=ctypes.util.find_library('proj')
        if not path:raise RuntimeError('No PROJ backend')
        l=C.CDLL(path);v=C.c_void_p
        class Coord(C.Union):_fields_=[('v',C.c_double*4)]
        for n,args,r in [('proj_context_create',[],v),('proj_context_destroy',[v],v),('proj_context_set_enable_network',[v,C.c_int],C.c_int),('proj_create_crs_to_crs',[v,C.c_char_p,C.c_char_p,v],v),('proj_normalize_for_visualization',[v,v],v),('proj_destroy',[v],v),('proj_trans',[v,C.c_int,Coord],Coord)]:
            f=getattr(l,n);f.argtypes=args;f.restype=r
        ctx=l.proj_context_create()
        if not ctx:raise RuntimeError('PROJ context failed')
        raw=None;t=None
        try:
            l.proj_context_set_enable_network(ctx,0)
            raw=l.proj_create_crs_to_crs(ctx,source.encode(),target.encode(),None)
            if not raw:raise ValueError('projection unavailable offline')
            t=l.proj_normalize_for_visualization(ctx,raw)
            if not t:raise ValueError('projection unavailable for visualization')
            predictions=[]
            for x,y,*_ in controls:
                p=Coord();p.v[:]=(x,y,0,0);r=l.proj_trans(t,1,p);predictions.append((r.v[0],r.v[1]))
        finally:
            if t:l.proj_destroy(t)
            if raw:l.proj_destroy(raw)
            l.proj_context_destroy(ctx)
        backend='system PROJ C API'
    residuals=[math.hypot(x-p[2],y-p[3]) for (x,y),p in zip(predictions,controls)]
    if not all(math.isfinite(x) for x in residuals):raise ValueError('projection failed')
    return dict(controlPassed=max(residuals)<=tolerance_m,maxResidualM=max(residuals),controlCount=len(residuals),backend=backend,note='Control comparison against supplied reference; separate legal and source verification required')

def capabilities(xml_bytes,endpoint,layer,registry):
    """Registry is locally configured verified sources only. XML is supplied
    out of band and never causes this function to follow a link."""
    if not isinstance(xml_bytes,bytes) or len(xml_bytes)>2_000_000 or re.search(br'<!\s*(DOCTYPE|ENTITY)',xml_bytes,re.I):raise ValueError('unsafe XML')
    if b'\x00' in xml_bytes:raise ValueError('UTF-8 XML only')
    u=urlsplit(endpoint)
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.fragment or u.query or u.port not in (443,None):raise ValueError('unsafe endpoint')
    try:
        ipaddress.ip_address(u.hostname)
        raise ValueError('IP literals not accepted')
    except ValueError as exc:
        if str(exc)=='IP literals not accepted':raise
    if '.' not in u.hostname or u.hostname.endswith(('.local','.localhost','.internal')):raise ValueError('not a public hostname')
    item=registry.get(endpoint,{}).get(layer)
    if not isinstance(item,dict) or item.get('verified') is not True or not item.get('source') or not item.get('edition'):raise ValueError('source not in verified registry')
    if not re.fullmatch(r'[A-Za-z0-9_.:-]{1,128}',layer):raise ValueError('bad layer name')
    root=ET.fromstring(xml_bytes);tag=lambda t:t.rsplit('}',1)[-1]
    kind=tag(root.tag);version=root.get('version')
    wms=kind in ('WMS_Capabilities','WMT_MS_Capabilities') and version in ('1.1.1','1.3.0')
    wfs=kind=='WFS_Capabilities' and version in ('1.0.0','1.1.0','2.0.0')
    if not (wms or wfs):raise ValueError('unsupported capabilities')
    if item.get('kind')!=('WMS' if wms else 'WFS'):raise ValueError('service mismatch')
    found=[]
    for e in root.iter():
        if tag(e.tag)!=('Layer' if wms else 'FeatureType'):continue
        names=[z.text.strip() for z in e if tag(z.tag)=='Name' and z.text]
        if names==[layer]:
            found.append([z.text.strip() for z in e if tag(z.tag) in ('CRS','SRS','DefaultCRS','DefaultSRS','OtherCRS','OtherSRS') and z.text])
    if len(found)!=1 or item.get('crs') not in found[0]:raise ValueError('exact layer / explicit CRS not found')
    return dict(kind=item['kind'],version=version,crs=item['crs'],disposition='visual-only' if wms else 'candidate-vector-needs-review',sourceVerifiedRegistry=True,normative=False,networkRequests=0)
