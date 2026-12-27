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
    assert meta['nativeVersion'] == 71 and meta['contentVersion'] == 280
    assert b'duck-player-actions' in archive.read(prefix + 'index.html')
    assert b'duckPlayerSettings' in archive.read(prefix + 'game.js')
    assert b'Game.openDaily340()' in archive.read(prefix + 'services.js')
    assert b'duck-daily-packs' not in archive.read('base/assets/game.js')
    base = json.loads(archive.read(prefix + 'patch-bundled.json'))
    assert base['nativeVersion'] == meta['nativeVersion'] and base['channel'] == 'duck'
    for f in base['files']:
        assert hashlib.sha256(archive.read(prefix + f['path'])).hexdigest() == f['sha256']
    for asset in (root/'features/duck-base/assets').glob('*.webp'):
        assert archive.read(prefix+'assets/'+asset.name) == asset.read_bytes(), asset.name
    assert len(list((root/'features/duck-base/assets').glob('land_*.webp'))) == 140, 'twenty sculpted maps'
    assert not any('before-71' in n for n in archive.namelist())
    assert base['contentVersion'] == 200
    for manifest in (meta,base):
        ident=manifest.pop('id')
        assert ident == hashlib.sha256(json.dumps(manifest,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
        print('Verified manifest',manifest['channel'],ident)
    assert archive.read(prefix+'transition.js') == (root/'features/duck-base/transition.js').read_bytes()
    assert b'pendingDuckInvite' in archive.read(prefix+'transition.js')
    assert archive.read(prefix+'assets/welcome.webp') == (root/'features/duck-base/assets/welcome.webp').read_bytes()
    for script in ['index.html','game.js','transition.js','services.js','bridge.js']:
        assert b'Duck War' not in archive.read(prefix+script),script
    assert b"<title>Duck Clans: War Strategy</title>" in archive.read('base/assets/index.html')
    assert b"document.title = 'Duck Clans'" in archive.read('base/assets/index.html')
    assert b"document.title = 'Nova Duck'" not in archive.read('base/assets/index.html')
    kitchen=root/'art/duck-kitchen/v1/runtime'
    glbs=list(kitchen.rglob('*.glb'))
    assert len(glbs)==35, len(glbs)
    for model in glbs:
        rel=model.relative_to(kitchen).as_posix()
        assert archive.read(prefix+'kitchen-v1/'+rel)==model.read_bytes(), rel
    assert not any(f['path'].startswith('kitchen-v1/') for f in base['files'])
    print('Verified 35 offline GLB prototypes; no OTA downloads for these models')
    dex = b''.join(archive.read(n) for n in archive.namelist() if re.fullmatch(r'base/dex/classes\d*\.dex',n))
    assert b'Nova Duck' not in dex, 'Old native display branding'
    assert b'shareDuckInvite' in dex and b'pendingDuckInvite' in dex and b'loginFacebook' not in dex and b'facebookTestBuild' not in dex
    for required in [b'Lcom/google/ads/mediation/facebook/FacebookMediationAdapter;',
                     b'Lcom/facebook/ads/AudienceNetworkAds;',
                     b'Lcom/facebook/ads/AdView;', b'Lcom/facebook/ads/RewardedVideoAd;']:
        assert required in dex, 'Missing Meta mediation dependency: ' + required.decode()
    assert 'window.DuckAds' in archive.read(prefix + 'bridge.js').decode()
    assert 'duckPlayRaidVideo' in archive.read(prefix + 'transition.js').decode()
    assert 'hireBuilder' in game
    assert b'data-content-version="200"' in archive.read(prefix + 'index.html')
    for suffix in ['9131827435','9387691342']:
        assert ('ca-app-pub-4585492700643566/'+suffix).encode() in dex
    assert b'ca-app-pub-4585492700643566/3978484391' not in dex, 'Interstitial unit must not ship'
    assert b'nova_ad_events_log' in dex
    assert b'ca-app-pub-4585492700643566~3184363195' in archive.read('base/manifest/AndroidManifest.xml')
print('Verified Duck Clans 0.5.0,',len(assets),'original images, 15 HQ levels, production ad IDs, Meta adapter, SDK and wallet assets')
