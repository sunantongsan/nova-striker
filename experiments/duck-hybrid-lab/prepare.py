"""Unpack the exact, signed v70 AAB to the offline lab. Never patches a live app."""
from pathlib import Path
from zipfile import ZipFile
import sys,json,hashlib
root=Path(__file__).resolve().parent/'game'
p=Path(sys.argv[1]);sha=hashlib.sha256(p.read_bytes()).hexdigest()
with ZipFile(p) as z:
    prefix='base/assets/duck/'
    manifest=json.loads(z.read(prefix+'patch-bundled.json'))
    assert manifest['nativeVersion']==70 and manifest['contentVersion']==172
    for n in z.namelist():
        if not n.startswith(prefix) or n.endswith('/'):continue
        rel=n[len(prefix):]
        if rel=='index.html':continue # isolated lab shell, not the app's normal launcher
        data=z.read(n)
        if rel=='game.js':
            text=data.decode();assert text.count('\nboot();')==1
            text=text.replace('\nboot();','\n// Lab: normal boot disabled.').replace('if (FIELD_MOVED !== null) writeSave();','// Lab: no persistent save.')
            data=text.encode()
        dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
print('Prepared',p.name,sha,'native70/base172')
