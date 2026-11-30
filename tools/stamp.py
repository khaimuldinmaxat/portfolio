# Подставляет ?v=<время> к site.css и скриптам, чтобы браузер не брал старые файлы из кэша после выкладки
import re, time, sys
v = time.strftime('%Y%m%d%H%M')
for p in ['index.html', 'spots/index.html']:
    s = open(p).read()
    s = re.sub(r'((?:href|src)="(?:\.\./)?assets/(?:css|js)/[\w-]+\.(?:css|js))(?:\?v=\d+)?"', r'\1?v=' + v + '"', s)
    open(p, 'w').write(s)
print(v)
