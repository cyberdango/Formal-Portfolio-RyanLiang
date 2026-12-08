"""Build an offline preview using only the public media in v1/assets."""
from pathlib import Path
import base64,json
root=Path(__file__).parent
items={}
for path in (root/'assets').iterdir():
    if path.suffix not in ['.png','.jpg']:continue
    mime='image/png' if path.suffix=='.png' else 'image/jpeg'
    items['assets/'+path.name]='data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()
html=(root/'index.html').read_text()
js=(root/'app.js').read_text().replace("const media=path=>path;", "const files="+json.dumps(items)+";\nconst media=path=>files[path];")
out=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>').replace('<script src="app.js"></script>','<script>'+js+'</script>')
(root/'Ryan-Liang.html').write_text(out)
