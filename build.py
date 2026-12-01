"""Inline src/core.js and src/app.js into src/template.html -> index.html (one self-contained page)."""
t = open('src/template.html').read()
core = open('src/core.js').read()
app = open('src/app.js').read()
out = t.replace('/*CORE*/', core).replace('/*APP*/', app)
open('index.html', 'w').write(out)
print(len(out.splitlines()), 'lines', len(out), 'bytes')
