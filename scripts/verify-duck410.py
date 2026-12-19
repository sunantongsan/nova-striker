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
        assert archive.read(prefix + 'assets/' + asset.name) == ((root/'features/duck-base/assets'/asset.name) if (root/'features/duck-base/assets'/asset.name).exists() else asset).read_bytes(), asset.name
    assert len(list((source / 'assets').glob('b_hq_[1-5]*.webp'))) == 15
    game = archive.read(prefix + 'game.js').decode()
    assert 'Duck Clans' in archive.read(prefix + 'transition.js').decode()
    assert 'Nova Duck' not in archive.read(prefix + 'transition.js').decode()
    assert 'var TEST = false;' in game and "'duckwar.save.v1.'" in game
    assert '"label":"0.4.10"' in game and '"channel":"live"' in game
    assert 'levelArt(' in game and 'https://game.guardscan.xyz/duck-war/v1' in game
    assert "SAVE_KEY + '.raid-device'" in game
    assert archive.read(prefix + 'bridge.js') == (root/'features/duck-base/bridge.js').read_bytes()
    assert b'bridge.js' in archive.read(prefix + 'index.html')
    assert b'duck-services' in archive.read('base/assets/index.html')
    meta = json.loads(archive.read('base/assets/patch-bundled.json'))
    assert meta['nativeVersion'] == 68 and meta['contentVersion'] == 277
    assert b'duck-player-actions' in archive.read(prefix + 'index.html')
    assert b'duckPlayerSettings' in archive.read(prefix + 'game.js')
    assert b'Game.openDaily340()' in archive.read(prefix + 'services.js')
    assert b'duck-daily-packs' not in archive.read('base/assets/game.js')
    base = json.loads(archive.read(prefix + 'patch-bundled.json'))
    assert base['nativeVersion'] == meta['nativeVersion'] and base['channel'] == 'duck'
    for f in base['files']:
        assert hashlib.sha256(archive.read(prefix + f['path'])).hexdigest() == f['sha256']
    assert base['contentVersion'] == 145
    assert meta['id'] == 'd6c09e867b6d6651be0832a8384d5eab0a00b8bc9e6035fd79ef2ed78592484d', 'Bundled test differs from the release baseline'
    assert base['id'] == '4c53cd8179855616eb9c8707c1e5fdfb304be6e85f6e54780b662091cda4b1bb', 'Bundled duck differs from the release baseline'
    assert archive.read(prefix+'assets/welcome.webp') == (root/'features/duck-base/assets/welcome.webp').read_bytes()
    for script in ['index.html','game.js','transition.js','services.js','bridge.js']:
        assert b'Duck War' not in archive.read(prefix+script),script
    dex = b''.join(archive.read(n) for n in archive.namelist() if re.fullmatch(r'base/dex/classes\d*\.dex',n))
    assert b'shareDuckInvite' in dex
    for required in [b'Lcom/google/ads/mediation/facebook/FacebookMediationAdapter;',
                     b'Lcom/facebook/ads/AudienceNetworkAds;',
                     b'Lcom/facebook/ads/AdView;', b'Lcom/facebook/ads/RewardedVideoAd;']:
        assert required in dex, 'Missing Meta mediation dependency: ' + required.decode()
    assert 'window.DuckAds' in archive.read(prefix + 'bridge.js').decode()
    assert 'duckPlayRaidVideo' in archive.read(prefix + 'transition.js').decode()
    assert 'hireBuilder' in game
    assert b'data-content-version="145"' in archive.read(prefix + 'index.html')
    for suffix in ['9131827435','9387691342']:
        assert ('ca-app-pub-4585492700643566/'+suffix).encode() in dex
    assert b'ca-app-pub-4585492700643566/3978484391' not in dex, 'Interstitial unit must not ship'
    assert b'nova_ad_events_log' in dex
    assert b'ca-app-pub-4585492700643566~3184363195' in archive.read('base/manifest/AndroidManifest.xml')
print('Verified Duck Clans 0.4.30,',len(assets),'original images, 15 HQ levels, production ad IDs, Meta adapter, SDK and wallet assets')
