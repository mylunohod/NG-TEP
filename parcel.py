"""Public Zemelya API protocol. No runtime secrets are stored here."""
import re
import urllib.request
URL = 'https://service.zemelyabot.ru/cn_data'
DEMO = '23:49:0000000:8273'
FIELDS = ('area_data', 'area_geometry', 'area_zouit', 'area_pzz')

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def check(cn):
    if not isinstance(cn, str) or not re.fullmatch(r'[0-9]{2}:[0-9]{2}:[0-9]{6,7}:[0-9]{1,12}', cn):
        raise ValueError('Некорректный кадастровый номер')


def check_point(lat, lon):
    """WGS84 latitude / longitude in decimal degrees, no coercion of strings or bool."""
    if type(lat) not in (int, float) or type(lon) not in (int, float):
        raise ValueError("Некорректные координаты WGS84")
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("Некорректные координаты WGS84")
    return lat, lon


def provider_point(lat, lon, token, *, limit, decode):
    """Exactly one POST, no redirect, no retry. None is the documented 204."""
    import json
    check_point(lat, lon)
    body = json.dumps({"coords": {"lat": lat, "lon": lon}, "fields": list(FIELDS)},
                      separators=(",", ":"), allow_nan=False).encode()
    req = urllib.request.Request(URL, data=body,
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json",
                 "Accept": "application/json"}, method="POST")
    with urllib.request.build_opener(NoRedirect).open(req, timeout=145) as response:
        if response.status == 204:
            return None
        if response.status != 200:
            raise ValueError("Provider response rejected")
        raw = response.read(limit + 1)
    if len(raw) > limit or token.encode() in raw:
        raise ValueError("Provider response rejected")
    return decode(raw)


def point_in_geometry(geom, lat, lon):
    """Check a bounded, simple WGS84 Polygon or MultiPolygon against the point.
    Reject invalid/ambiguous topology rather than assert verification from a bad ring.
    Ring and component intersections are conservative: any touching rings are rejected.
    """
    import math
    check_point(lat, lon)
    if not isinstance(geom, dict) or geom.get("type") not in ("Polygon", "MultiPolygon"):
        raise ValueError("Геометрия точки не подтверждена")
    polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
    # Bound total segment comparisons; never run unrestricted quadratic topology checks.
    MAX_VERTICES = 1200
    if not isinstance(polys, list) or not polys:
        raise ValueError("Пустая геометрия")
    total = 0
    clean = []
    for poly in polys:
        if not isinstance(poly,list) or not poly:
            raise ValueError("Пустая геометрия")
        cleaned=[]
        for ring in poly:
            if not isinstance(ring,list) or len(ring)<4:
                raise ValueError("Недостаточно точек")
            total += len(ring)-1
            if total>MAX_VERTICES:
                raise ValueError("Геометрия превышает предел проверки топологии")
            pts=[]
            for point in ring:
                if not isinstance(point,(list,tuple)) or len(point)<2:
                    raise ValueError("Некорректная вершина")
                x,y=point[:2]
                check_point(y,x)
                pts.append((x,y))
            if pts[0]!=pts[-1] or len(set(pts[:-1]))!=len(pts)-1:
                raise ValueError("Незамкнутая или повторяющаяся геометрия")
            cleaned.append(pts)
        clean.append(cleaned)

    eps=1e-10
    def orientation(a,b,c):
        dx,dy=b[0]-a[0],b[1]-a[1]
        z=dx*(c[1]-a[1])-dy*(c[0]-a[0])
        tol=eps*max(abs(dx),abs(dy),eps)
        return 0 if abs(z)<=tol else (1 if z>0 else -1)

    def within(a,b,c):
        return min(a[0],b[0])-eps <= c[0] <= max(a[0],b[0])+eps and min(a[1],b[1])-eps <= c[1] <= max(a[1],b[1])+eps

    def segment_hit(a,b,c,d):
        # Cheap bounding boxes before orientation.
        if (max(a[0],b[0])+eps < min(c[0],d[0]) or max(c[0],d[0])+eps < min(a[0],b[0]) or
                max(a[1],b[1])+eps < min(c[1],d[1]) or max(c[1],d[1])+eps < min(a[1],b[1])):
            return False
        ab_c,ab_d=orientation(a,b,c),orientation(a,b,d)
        cd_a,cd_b=orientation(c,d,a),orientation(c,d,b)
        return (ab_c*ab_d<0 and cd_a*cd_b<0 or ab_c==0 and within(a,b,c)
                or ab_d==0 and within(a,b,d) or cd_a==0 and within(c,d,a)
                or cd_b==0 and within(c,d,b))

    def location(ring,point):
        x,y=point
        inside=False
        for a,b in zip(ring,ring[1:]):
            if orientation(a,b,point)==0 and within(a,b,point):
                return 2
            if (a[1]>y)!=(b[1]>y) and x < a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]):
                inside=not inside
        return 1 if inside else 0

    def valid_ring(ring):
        n=len(ring)-1
        o=ring[0]
        area=math.fsum((a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]) for a,b in zip(ring,ring[1:]))
        if abs(area)<=1e-15:
            raise ValueError("Вырожденная геометрия")
        for i in range(n):
            a,b=ring[i],ring[i+1]
            c=ring[(i+2)%n]
            if abs(a[0]-b[0])>180 or a==b:
                raise ValueError("Геометрия пересекает антимеридиан или содержит нулевое ребро")
            # Consecutive edges may be collinear when continuing straight, not when reversing.
            if orientation(a,b,c)==0 and (a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1])>0:
                raise ValueError("Наложение соседних рёбер")
            for j in range(i+2,n):
                if i==0 and j==n-1:
                    continue
                if segment_hit(a,b,ring[j],ring[j+1]):
                    raise ValueError("Самопересечение кольца")

    def rings_hit(a,b):
        return any(segment_hit(u,v,x,y) for u,v in zip(a,a[1:]) for x,y in zip(b,b[1:]))

    def polygon_location(poly,point):
        outer=location(poly[0],point)
        if outer==0:return 0
        if outer==2:return 2
        for h in poly[1:]:
            q=location(h,point)
            if q==2:return 2
            if q==1:return 0
        return 1

    for p in clean:
        for r in p:valid_ring(r)
        for i,h in enumerate(p[1:]):
            if location(p[0],h[0])!=1 or rings_hit(p[0],h):
                raise ValueError("Отверстие не содержится строго внутри внешнего кольца")
            for prior in p[1:i+1]:
                if rings_hit(h,prior) or location(h,prior[0])!=0 or location(prior,h[0])!=0:
                    raise ValueError("Отверстия пересекаются или вложены")
    for i,p in enumerate(clean):
        for other in clean[:i]:
            if any(rings_hit(a,b) for a in p for b in other) or polygon_location(p,other[0][0])!=0 or polygon_location(other,p[0][0])!=0:
                raise ValueError("Компоненты полигона пересекаются")
    return any(polygon_location(poly,(lon,lat))!=0 for poly in clean)

# Separate optional extended paid request, always explicit, single POST.
CONTEXT_FIELDS = ('area_neighbors', 'area_surroundings', 'area_relief', 'area_tp_docs', 'area_docs')

def context_params(q):
    if (not isinstance(q, dict) or set(q) != {'cad','fields','radius','consent'}
            or q['consent'] is not True):
        raise ValueError('Consent required')
    check(q['cad'])
    fields, radius = q['fields'], q['radius']
    if (not isinstance(fields,list) or not fields or len(fields)>len(CONTEXT_FIELDS)
            or any(not isinstance(f,str) or f not in CONTEXT_FIELDS for f in fields)
            or len(set(fields)) != len(fields) or type(radius) is not int or not 0 <= radius <= 100):
        raise ValueError('Invalid field selection')
    return q['cad'], tuple(f for f in CONTEXT_FIELDS if f in fields), radius

def provider_context(cad, token, fields, radius, *, limit, decode):
    import json
    cad, fields, radius = context_params({'cad':cad,'fields':list(fields),'radius':radius,'consent':True})
    body = {'cad_num':cad, 'fields':['area_data','area_geometry',*fields]}
    if 'area_neighbors' in fields:
        body['neighbors_radius'] = radius
    req = urllib.request.Request(URL, data=json.dumps(body,separators=(',',':'),allow_nan=False).encode(),
        headers={'Authorization':'Bearer '+token,'Content-Type':'application/json','Accept':'application/json'},method='POST')
    with urllib.request.build_opener(NoRedirect).open(req, timeout=145) as response:
        if response.status != 200:
            raise ValueError('Provider response rejected')
        raw = response.read(limit+1)
    if len(raw)>limit or token != 'demo' and token.encode() in raw:
        raise ValueError('Provider response rejected')
    return decode(raw)
