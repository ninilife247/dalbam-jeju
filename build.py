from pathlib import Path
import mimetypes,base64,json,re,zipfile
p=Path(__file__).resolve().parent
def data(f):return 'data:'+mimetypes.guess_type(str(f))[0]+';base64,'+base64.b64encode(f.read_bytes()).decode()
imgs={f.name:data(f) for f in p.glob('*.webp')}
(p/'local.js').write_text("const imagesInline=location.protocol==='file:'?"+json.dumps(imgs)+":{};function asset(src){return imagesInline[src]||src}")
h=(p/'index.html').read_text(encoding='utf-8')
h=re.sub('<link rel="stylesheet" href="(.*?)">',lambda m:'<style>'+(p/m[1]).read_text(encoding='utf-8')+'</style>',h)
h=re.sub(r'url\(([\w.-]+\.webp)\)',lambda m:'url('+imgs[m[1]]+')',h)
h=re.sub(r'src="([\w.-]+\.(?:png|mp4))"',lambda m:'src="'+data(p/m[1])+'"',h)
h=re.sub('<script src="(.*?)"></script>',lambda m:'<script>'+(p/m[1]).read_text(encoding='utf-8').replace("location.protocol==='file:'?",'true?')+'</script>',h)
out=p/'dist';out.mkdir(exist_ok=True)
(out/'Dalbam-Moodbook.html').write_text(h,encoding='utf-8')
