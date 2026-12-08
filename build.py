"""Inline src/core.js and src/app.js into src/template.html -> index.html (one self-contained page)."""
t = open('src/template.html').read()
core = open('src/core.js').read()
app = open('src/app.js').read()
import datetime
out = t.replace('/*CORE*/', core).replace('/*APP*/', app.replace('__BUILD__', datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')))
open('index.html', 'w').write(out)
print(len(out.splitlines()), 'lines', len(out), 'bytes')
