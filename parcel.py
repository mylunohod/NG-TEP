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
