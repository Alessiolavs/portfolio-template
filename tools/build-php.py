#!/usr/bin/env python3
"""Builds a PHP version of the site in build/ (shared header/footer, minified CSS/JS, .htaccess, sitemap).
Usage: python3 tools/build-php.py   (needs Python 3 and Node.js for npx esbuild)"""
import os,re,shutil,subprocess,glob
src=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out=os.path.join(src,'build')
if os.path.exists(out): shutil.rmtree(out)
os.makedirs(out+'/inc')
shutil.copytree(f'{src}/assets',f'{out}/assets',ignore=shutil.ignore_patterns('.DS_Store'))
C='Template by Alessio Lavigna (https://alessiolavigna.com) – MIT'
link=re.compile(r'(?<![/\w])(index|about|privacy|impressum|project)\.html')
pages=sorted(glob.glob(f'{src}/*.html'))
def part(h,tag):
    m=re.search(f'<{tag}>.*?</{tag}>',h,re.S); return m.group(0) if m else None
H={};F={}
for p in pages:
    h=link.sub(r'\1.php',open(p).read()); H[p]=h
from collections import Counter
fc=Counter(part(h,'footer') for h in H.values()).most_common(1)[0][0]
hc=part(H[f'{src}/index.html'],'header')
open(out+'/inc/footer.php','w').write(f'<?php /* {C} */ ?>\n'+fc+'\n')
open(out+'/inc/header.php','w').write(f'<?php /* {C} */ ?>\n'+hc+'\n')
for p,h in H.items():
    if part(h,'footer')==fc: h=h.replace(fc,"<?php include __DIR__.'/inc/footer.php'; ?>")
    if part(h,'header')==hc: h=h.replace(hc,"<?php include __DIR__.'/inc/header.php'; ?>")
    name=os.path.basename(p)[:-5]+'.php'
    open(f'{out}/{name}','w').write(f'<?php /* {C} */ ?>\n'+h)
eb='npx'
for f in glob.glob(f'{src}/*.js')+glob.glob(f'{src}/*.css'):
    code=link.sub(r'\1.php',open(f).read())
    loader='css' if f.endswith('.css') else 'js'
    r=subprocess.run([eb,'-y','esbuild@0.24.0','--minify',f'--loader={loader}','--legal-comments=none',f'--banner=/*! {C} */'],input=code,capture_output=True,text=True)
    if r.returncode: print('ERR',f,r.stderr); continue
    open(f'{out}/{os.path.basename(f)}','w').write(r.stdout)
open(out+'/.htaccess','w').write('''# © 2026 Alessio Lavigna – All rights reserved.
DirectoryIndex index.php
Options -Indexes
RewriteEngine On
# I vecchi indirizzi .html portano alle nuove pagine .php
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^(index|about|privacy|impressum|project)\\.html$ /$1.php [R=301,L,QSA]
# La cartella inc contiene solo parti di pagina
RewriteRule ^inc/ - [F,L]
''')
base='https://example.com/'  # your domain
urls=['','about.php','privacy.php','impressum.php']
open(out+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{base}{u}</loc></url>\n' for u in urls)+'</urlset>\n')
open(out+'/robots.txt','w').write('User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n')
print('ok')
