"""Package only release files. Private inputs must stay outside the tree."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from shutil import copyfile

for name in ['methodology.md','integrations.md','research.md']:
    copyfile('docs/'+name,'public/'+name)
for name in ['overview','scenario','mobile']:
    copyfile('docs/screenshots/'+name+'.png','public/'+name+'.png')
files = """
PLAN.md
public/index.html
public/mark.svg
package.json
vercel.json
public/app.js
public/charts.js
public/style.css
check.mjs
package.py
.github/workflows/ci.yml
.gitignore
LICENSE
docs/research.md
README.md
engine/__init__.py
engine/model.sql
engine/synthetic.py
engine/build.py
connectors/__init__.py
connectors/example.csv
connectors/importer.py
connectors/hubspot.py
connectors/__main__.py
tests/test_connectors.py
docs/integrations.md
tests/test_analytics.py
docs/methodology.md
package-lock.json
public/inter.woff2
public/inter-LICENSE.txt
public/data.json
docs/screenshots/overview.png
docs/screenshots/scenario.png
docs/screenshots/mobile.png
""".split()
with ZipFile('public/source.zip','w',ZIP_DEFLATED) as archive:
    for file in files:
        archive.write(file)
print('Packaged', len(files), 'source files')
