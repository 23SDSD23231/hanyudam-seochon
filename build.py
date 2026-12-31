"""Render the four static, shareable pages. Requires Python 3 and beautifulsoup4."""
from pathlib import Path
from html import escape as esc
import json
import hashlib
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'docs'
HOST = 'https://23sdsd23231.github.io/hanyudam-seochon'
langs = {'ko': ('한국어','ko','ko_KR','KO'), 'en': ('English','en','en_US','EN'),
         'zh': ('中文','zh-Hans','zh_CN','中文'), 'ja': ('日本語','ja','ja_JP','日本語')}
house = json.loads((DIST/'content.js').read_text(encoding='utf-8').strip().removeprefix('window.HOUSE=').removesuffix(';'))
previews = json.loads((ROOT/'previews.json').read_text(encoding='utf-8'))
template = (ROOT/'template.html').read_text(encoding='utf-8')

def path(k):
    return '' if k=='ko' else k+'/'

def url(k):
    return HOST+'/'+path(k)

def append(el,markup):
    el.append(BeautifulSoup(markup,'html.parser'))

for lang,(_,code,region,short) in langs.items():
    t = house['locales'][lang]
    prefix = '../' if lang!='ko' else ''
    doc = BeautifulSoup(template,'html.parser')
    one = doc.select_one
    doc.html['lang']=code
    doc.html['data-page']=lang
    doc.title.string=t['pageTitle']
    # Keep previously printed ?lang= links, plus browser language detection on the main URL.
    routing=doc.new_tag('script')
    routing.string="""(function(){
 const u=new URL(location.href), page=document.documentElement.dataset.page;
 let saved;
 try{saved=localStorage.getItem('hanyudam-locale')}catch{}
 const valid=k=>['ko','en','zh','ja'].includes(k);
 const requested=u.searchParams.get('lang');
 const k=valid(requested)?requested:page==='ko'?[saved,navigator.language.slice(0,2),'ko'].find(valid):page;
 if(k!==page){
   const dest=new URL((page==='ko'?'':'../')+(k==='ko'?'':k+'/')+(u.protocol==='file:'?'index.html':''),u);
   u.searchParams.delete('lang');
   if(k==='ko')u.searchParams.set('lang','ko');
   dest.search=u.search; dest.hash=u.hash; location.replace(dest);
 }
})();"""
    one('meta[name=viewport]').insert_after(routing)
    def meta(attr, name, value):
        doc.head.append(doc.new_tag('meta',attrs={attr:name,'content':str(value)}))
    meta('name','description',t['description'])
    for key,value in {'title':t['pageTitle'],'description':t['description'],'site_name':'한유담 서촌 · Hanyudam Seochon',
                      'type':'website','url':url(lang),'locale':region,'image':HOST+'/assets/share.jpg',
                      'image:secure_url':HOST+'/assets/share.jpg','image:type':'image/jpeg','image:width':1200,
                      'image:height':630,'image:alt':t['alts']['night']}.items():
        meta('property','og:'+key,value)
    for key,value in {'card':'summary_large_image','title':t['pageTitle'],'description':t['description'],
                      'image':HOST+'/assets/share.jpg','image:alt':t['alts']['night']}.items():
        meta('name','twitter:'+key,value)
    doc.head.append(doc.new_tag('link',rel='canonical',href=url(lang)))
    for k,(_,loc,reg,_) in langs.items():
        doc.head.append(doc.new_tag('link',rel='alternate',hreflang=loc,href=url(k)))
        if k!=lang: meta('property','og:locale:alternate',reg)
    doc.head.append(doc.new_tag('link',rel='alternate',hreflang='x-default',href=url('ko')))
    ld=doc.new_tag('script',type='application/ld+json')
    ld.string=json.dumps({'@context':'https://schema.org','@type':'LodgingBusiness','@id':HOST+'/#hanyudam',
      'name':'한유담 서촌','alternateName':'Hanyudam Seochon','url':url(lang),'description':t['description'],
      'image':HOST+'/assets/share.jpg','checkinTime':'15:00','checkoutTime':'11:00',
      'address':{'@type':'PostalAddress','addressLocality':'종로구','addressRegion':'서울','addressCountry':'KR'},
      'sameAs':[house['bookingUrl'],one('.social')['href']]},ensure_ascii=False)
    doc.head.append(ld)
    for el in doc.select('[data-t]'): el.string=t[el['data-t']]
    for el in doc.select('[data-label]'): el['aria-label']=t[el['data-label']]
    for el in doc.select('[data-alt]'): el['alt']=t['alts'][el['data-alt']]
    for el in doc.select('[data-photo]'): el['aria-label']=t['alts'][el['data-photo']]+' · '+t['expand']
    for el in doc.select('[data-gallery], [data-photo], #zoom'): el['aria-haspopup']='dialog'
    for el in doc.select('[data-stay-link]'):
        el['href']=house['bookingUrl']+('' if lang=='ko' else '?locale='+lang)
        label=el.get_text(strip=True)
        if label==t['book']: label+=' · Airbnb'
        el['aria-label']=label+' · '+t['newTab']
    for el in doc.select('button[data-photo]'):
        el.name='a'
        el['href']='assets/'+el['data-photo']+'.webp'
    one('#title')['aria-label']='한유담 Hanyudam'
    one('#locale').string=short
    one('#lang')['aria-label']=t['language']+' · '+langs[lang][0]
    one('#rooms')['aria-label']=t['spaceTitle']
    for el in doc.select('#languages,#footlangs,#fallback-langs'):
        for k,(name,loc,_,_) in langs.items():
            link=doc.new_tag('a',href=prefix+path(k)+('' if k!='ko' else '?lang=ko'),lang=loc,hreflang=loc)
            link['data-locale']=k
            if k==lang: link['aria-current']='page'
            link.string=name
            el.append(link)
    for i,row in enumerate(t['guide']):
        html='<div><dt>'+esc(row['title'])+'</dt><dd>'+esc(row['body'])
        if i==5:
            html+='<br><a class="inline-address" href="#walk">'+esc(t['address'])+'</a>'
        append(one('#guide'),html+'</dd></div>')
    append(one('.social'),'<span class="sr"> · '+t['newTab']+'</span>')
    for r in t['rooms']:
        pictures=' '.join(f'<a href="{prefix}assets/{key}.webp">{esc(t["alts"][key])}</a>' for key in r['photos'])
        append(one('#static-rooms'),'<details><summary>'+r['name']+'</summary><p>'+r['body']+'</p>'+pictures+'</details>')
    one('.slide')['alt']=t['alts']['night']
    # Use native lazy loading and same-photo previews, including when scripts are delayed.
    for el in doc.select('img[data-load]'):
        key=el['data-alt']
        el['src']=el.attrs.pop('data-load')
        el['loading']='lazy'
        el['decoding']='async'
        if 'data-sources' in el.attrs: el['srcset']=el.attrs.pop('data-sources')
        if key in ['sun','teaview','twin','bath','stoneview','lane','welcome','dusk','garden','pond']:
            small=680 if key=='lane' else 900
            large={'lane':864}.get(key,1800)
            el['srcset']=f'assets/{key}-m.webp {small}w, assets/{key}.webp {large}w'
            el['sizes']={'twin':'(max-width:760px) 90vw, 60vw','teaview':'(max-width:760px) 58vw, 32vw','stoneview':'(max-width:760px) 60vw, 33vw','sun':'(max-width:760px) 100vw, 58vw','bath':'(max-width:760px) 100vw, 61vw','lane':'(max-width:760px) 27vw, 17vw','welcome':'(max-width:760px) 64vw, 42vw'}.get(key,'100vw')
    for attr in ['src','href','srcset']:
        for el in doc.select(f'[{attr}]'):
            val=el[attr]
            if val.startswith('assets/'): el[attr]=val.replace('assets/',prefix+'assets/')
            elif val in ['style.css','content.js','app.js']:
                revision=hashlib.sha256((DIST/val).read_bytes()).hexdigest()[:10]
                el[attr]=prefix+val+'?v='+revision
    rules=[f'[data-alt="{key}"]{{background-image:url({previews[key]})}}' for key in sorted({el['data-alt'] for el in doc.select('[data-alt]')})]
    rules.extend(['.slides{background-image:url('+previews['night']+')}',
      '@media(max-aspect-ratio:3/5){.slides{background-image:url('+previews['night-phone']+')}}'])
    style=doc.new_tag('style')
    style.string='\n'.join(rules)
    doc.head.append(style)
    dest=DIST/path(lang)
    dest.mkdir(exist_ok=True)
    (dest/'index.html').write_text(str(doc),encoding='utf-8')
    print(lang,t['pageTitle'])
(DIST/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
    ''.join(f'  <url><loc>{url(k)}</loc></url>\n' for k in langs)+'</urlset>\n',encoding='utf-8')
(DIST/'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {HOST}/sitemap.xml\n',encoding='utf-8')
# Small previews for dynamically selected photos. Visible only while the real file loads.
(DIST/'previews.css').write_text('\n'.join(f'[data-preview="{key}"]{{background-image:url({uri})}}' for key,uri in previews.items() if '-phone' not in key),encoding='utf-8')

