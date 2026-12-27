# Writes the sixteen maps of the big update into features/duck-base/game.js and their names into bridge.js. Safe to run again.
import json,re,sys,os
P='/home/claude/nova-striker/features/duck-base/'
MAPS=json.load(open('names.json'))
def J(v): return json.dumps(v,ensure_ascii=False,separators=(',',':'))
g=open(P+'game.js',encoding='utf8').read();sky=json.load(open('sky.json'))
A='  // The big update: sixteen more. `air` marks the open sky beyond the cliffs, which the grid calls water; `weather` is only for show.\n'
rows=[]
for m in MAPS:
    j=json.load(open(f"out_{m['art']}.json"))
    rows.append('  { name: duckText(%s), desc: duckText(%s), art: "%s", sky: "%s",%s size: 90, landing: -52, radius: 5, main: %s, mainCap: 8, cap: 0, gems: %d, videos: %d, royal: false,\n    rivers: [], bridges: [], lakes: [], ridges: [], roads: [], woods: [],\n    points: %s, poles: %s, posts: %s,\n    ground: \'%s\',\n    camps: \'%s\',\n    high: \'%s\'%s }'%(J(m['name'][0]),J(m['desc'][0]),m['art'],sky.get(m['art'],'#ffffff'),(' weather: "%s",'%m['weather']) if m.get('weather') else '',J(j['main']),m.get('gems',150),m.get('videos',5),J(j['points']),J(j['poles']),J(j['posts']),j['ground'],j['camps'],j['high'],(",\n    air: '%s'"%j['void']) if j['void'] else ''))
i=g.index('var CUR = null, POINTS = []');head=g[:i]
if A in head: head=head[:head.index(A)].rstrip().rstrip(',')
else: head=head.rstrip();assert head.endswith('];');head=head[:-2].rstrip()
for n in('pass','canyon','paddy'):                                   # the three earlier maps with open sky
    a=head.index('art: "%s"'%n);k=head.index("high: '",a);e=head.index("'",k+7)+1
    if not head[e:].lstrip(',\n ').startswith('air:'): head=head[:e]+",\n    air: '%s'"%json.load(open(f'out_{n}.json'))['void']+head[e:]
g=head+',\n'+A+',\n'.join(rows)+'\n];\n'+g[i:]
open(P+'game.js','w',encoding='utf8').write(g)
b=open(P+'bridge.js',encoding='utf8').read();anchor='    "ชัยภูมิใหม่ 4 แห่ง!":'
for m in MAPS:
    for k in('name','desc'):
        t=m[k];line='    %s: %s,\n'%(J(t[0]),json.dumps(t[1:],ensure_ascii=False))
        assert len(t)==10,(m['art'],k,len(t))
        if '    %s:'%J(t[0]) in b: continue
        b=b.replace(anchor,line+anchor,1)
open(P+'bridge.js','w',encoding='utf8').write(b);print(len(rows),'maps',len(g))
