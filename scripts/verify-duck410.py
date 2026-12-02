"""Check the actual release bundle against the pinned Duck War game."""
from pathlib import Path
from zipfile import ZipFile
import hashlib
import json
import re
import sys

root = Path(__file__).resolve().parents[1]
source = root / 'vendor/duck-war/web'
with ZipFile(sys.argv[1]) as archive:
    prefix = 'base/assets/duck/'
    assets = list((source / 'assets').glob('*.webp'))
    assert len(assets) > 400
    for asset in assets:
        assert archive.read(prefix + 'assets/' + asset.name) == asset.read_bytes(), asset.name
    assert len(list((source / 'assets').glob('b_hq_[1-5]*.webp'))) == 15
    game = archive.read(prefix + 'game.js').decode()
    assert 'var TEST = false;' in game and "'duckwar.save.v1.'" in game
    assert '"label":"0.4.10"' in game and '"channel":"live"' in game
    assert 'levelArt(' in game and 'https://game.guardscan.xyz/duck-war/v1' in game
    assert "SAVE_KEY + '.raid-device'" in game
    assert archive.read(prefix + 'bridge.js') == (root/'features/duck-war/bridge.js').read_bytes()
    assert b'bridge.js' in archive.read(prefix + 'index.html')
    assert b'duck-services' in archive.read('base/assets/index.html')
    meta = json.loads(archive.read('base/assets/patch-bundled.json'))
    assert meta['nativeVersion'] == 54 and meta['contentVersion'] >= 269
    assert b'duck-player-actions' in archive.read(prefix + 'index.html')
    assert b'window.duckPlayerSettings(body)' in archive.read(prefix + 'game.js')
    assert b'Game.openDaily340()' in archive.read(prefix + 'services.js')
    assert b'duck-daily-packs' not in archive.read('base/assets/game.js')
    base = json.loads(archive.read(prefix + 'patch-bundled.json'))
    assert base['nativeVersion'] == meta['nativeVersion'] and base['channel'] == 'duck'
    for f in base['files']:
        assert hashlib.sha256(archive.read(prefix + f['path'])).hexdigest() == f['sha256']
    dex = b''.join(archive.read(n) for n in archive.namelist() if re.fullmatch(r'base/dex/classes\d*\.dex',n))
    assert b'shareDuckInvite' in dex
    for suffix in ['9131827435','9387691342','3978484391']:
        assert ('ca-app-pub-4585492700643566/'+suffix).encode() in dex
    assert b'ca-app-pub-4585492700643566~3184363195' in archive.read('base/manifest/AndroidManifest.xml')
print('Verified Duck War 0.4.10,',len(assets),'original images, 15 HQ levels, live ads and wallet')
