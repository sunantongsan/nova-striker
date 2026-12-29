# Inserts starter.js into both base bundles (before boot) and removes "test version" wording. Safe to run again.
import re,pathlib
root=pathlib.Path(__file__).resolve().parents[2]/'features/duck-base'
here=pathlib.Path(__file__).parent; part=lambda n:(here/n).read_text(encoding='utf8').rstrip()+'\n\n'
src=part('rules.js')+part('looks.js').replace('/*FRAMES*/{}',(here/'frames.json').read_text().strip())+part('starter.js')
END="window.addEventListener('error', function (e) { window.duckError"
for f in ('game.js','native71/game.js'):
    p=root/f; s=p.read_text(encoding='utf8')
    s=re.sub(r"// ---- src/(?:0671-starter-rules|068-starter-duck)\.js ----.*?(?=window\.addEventListener\('error', function \(e\) \{ window\.duckError)",'',s,flags=re.S)
    assert s.count(END)==1,f
    s=s.replace(END,src+END)
    s=s.replace('map(function(i){return KIT_NEED[i]||1;})','map(function(i){return i in KIT_NEED?KIT_NEED[i]:1;})')
    s=s.replace('var v={0:0,19:12,','var v={0:0,90:5,91:8,92:10,19:12,')
    if "if(i>=90){if(!ready(img('kit_starter" not in s:
        a="    function cut(){\n"; assert s.count(a)==1
        s=s.replace(a,a+"      if(i>=90){if(!ready(img('kit_starter.webp')))return null;var sc=document.createElement('canvas');sc.width=150;sc.height=116;kitArt(sc.getContext('2d'),i,75,58,134);return kitIcons[key]=sc;}\n")
        a="id===23||id===3||id===19?.1:0"; assert s.count(a)==1
        s=s.replace(a,"id===23||id===3||id===19||id>=90?.1:0")
    if 'drawHeldGun(ctx' not in s:
        def one(x,y):
            global s
            assert s.count(x)==1,(f,s.count(x),x[:60]); s=s.replace(x,y)
        one("  } else {\n    if (a.wrap) { var cell = dir * a.frames + col; dir","  } else {\n    var heldAt = dir * 21 + col;\n    if (a.wrap) { var cell = dir * a.frames + col; dir")
        one("    else ctx.drawImage(im, col * cw, dir * ch, cw, ch, -a.ax * k, -a.ay * k, cw * k, ch * k);\n","    else ctx.drawImage(im, col * cw, dir * ch, cw, ch, -a.ax * k, -a.ay * k, cw * k, ch * k);\n    if (u.gun) drawHeldGun(ctx, t.kind, heldAt, k);\n")
        one("      if (a.wrap) { var cell = dir * a.frames + col; dir = Math.floor(cell / a.wrap); col = cell % a.wrap; }\n      var lift","      var heldAt = dir * 21 + col; if (a.wrap) { var cell = dir * a.frames + col; dir = Math.floor(cell / a.wrap); col = cell % a.wrap; }\n      var lift")
        one("g.drawImage(sheet, col * cw, dir * ch, cw, ch, -a.ax, -a.ay, cw, ch); g.restore();","g.drawImage(sheet, col * cw, dir * ch, cw, ch, -a.ax, -a.ay, cw, ch); if (u.gun) drawHeldGun(g, kind, heldAt, 1); g.restore();")
        one("    if (far && q > .06 && q < hit) {","    if (u.gun) { if (q > .06 && q < hit + .3) heldShot(g, u.gun, dx + 48, dy - 40, tx - 8, ty - 72, (q - .06) / (hit - .06)); } else if (far && q > .06 && q < hit) {")
        one("kitText('ส้อมเดิม', 'Original fork')","(armPick === 'fork' ? kitText('ส้อมเดิม', 'Original fork') : kitText('อาวุธเดิม', 'Own weapon'))")
        one("kitText('ประชิด ตีไว', 'Close and quick')","(armPick === 'fork' ? kitText('ประชิด ตีไว', 'Close and quick') : kitText('แบบดั้งเดิม', 'As it was'))")
    s=s.replace(" + (info.channel === 'test' ? duckText(' · รุ่นทดสอบ') : '')",'')
    s=s.replace("tr('แบบใหม่อยู่ในรุ่นทดสอบ','New designs are preview-only')","tr('แบบนี้ยังแชร์ไม่ได้ เก็บไว้ใช้ในฐานได้ตามปกติ','This design cannot be shared yet. You can still use it.')")
    p.write_text(s,encoding='utf8')
P=[('รุ่นทดสอบเก็บฐาน','เกมเก็บฐาน'),(' รุ่นทดสอบใช้หน่วยโฆษณาตัวอย่าง',''),
('This test version stores','The game stores'),(' The test version uses sample ad units.',''),
('Versi uji menyimpan','Gim menyimpan'),(' Versi uji memakai unit iklan contoh.',''),
('Esta versión de prueba guarda','El juego guarda'),(' La versión de prueba usa anuncios de muestra.',''),
('Esta versão de teste armazena','O jogo armazena'),(' A versão de teste usa blocos de anúncios de amostra.',''),
('परीक्षण संस्करण आपका अड्डा','गेम आपका अड्डा'),(' परीक्षण संस्करण नमूना विज्ञापन इकाइयाँ इस्तेमाल करता है।',''),
('测试版将基地','游戏将基地'),('测试版使用示例广告单元。',''),('測試版將基地','遊戲將基地'),('測試版使用示例廣告單元。',''),
('テスト版では基地','ゲームは基地'),('テスト版はサンプル広告ユニットを使います。',''),
('يخزن الإصدار التجريبي القاعدة','تخزن اللعبة القاعدة'),(' يستخدم الإصدار التجريبي وحدات إعلانية نموذجية.','')]
for f in ('index.html','bridge.js','native71/index.html','native71/bridge.js'):
    p=root/f; s=p.read_text(encoding='utf8')
    for a,b in P: s=s.replace(a,b)
    p.write_text(s,encoding='utf8'); print(f,'left:',s.count('รุ่นทดสอบ'))
# The native 71 patch only carries files from its own folder; the pictures are not in that APK.
import shutil
for a in ('maker_90.webp','kit_starter.webp'): shutil.copyfile(root/'assets'/a,root/'native71/assets'/a)
