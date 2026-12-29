# Inserts smooth.js into both base bundles (before boot). Safe to run again.
import re,pathlib
here=pathlib.Path(__file__).parent; root=here.parents[1]/'features/duck-base'
src=(here/'smooth.js').read_text(encoding='utf8').rstrip()+'\n\n'
END="window.addEventListener('error', function (e) { window.duckError"
for f in ('game.js','native71/game.js'):
    p=root/f; s=p.read_text(encoding='utf8')
    s=re.sub(r"// ---- src/0675-smooth\.js ----.*?(?=// ---- src/|window\.addEventListener\('error', function \(e\) \{ window\.duckError)",'',s,flags=re.S)
    at='// ---- src/0671-starter-rules.js ----' if '// ---- src/0671-starter-rules.js ----' in s else END
    assert s.count(at)==1,(f,at); s=s.replace(at,src+at)
    if 'smoothSample();\n' not in s:
        a="function tuneSceneResolution() {\n"; assert s.count(a)==1; s=s.replace(a,a+"  smoothSample();\n")
        a="  if (scenePixelRatio !== ratio) {\n"; assert s.count(a)==1; s=s.replace(a,"  ratio = Math.min(ratio, smoothRatio());\n"+a)
        s=s.replace("(home || screen === 'raid') && quality !== 'low'","(home || screen === 'raid' && !crowdedRaid) && !SMOOTH.level && quality !== 'low'")
    p.write_text(s,encoding='utf8'); print(f,'!SMOOTH.level' in s)
