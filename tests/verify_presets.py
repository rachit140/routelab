import json,sys,heapq
sys.path.insert(0,'dist')
from astar import astar,distance
graphs=json.load(open('dist/presets.json'));assert len(graphs)==10
for g in graphs:
 n=g['nodes'];adj={u:[] for u in n}
 for e in g['edges']:adj[e['u']].append((e['v'],e['length']))
 a=min(n);b=max(n,key=lambda u:distance(n[a],n[u]));r=astar(g,a,b);cost={a:0};q=[(0,a)]
 while q:
  d,u=heapq.heappop(q)
  if d>cost[u]:continue
  for v,w in adj[u]:
   if d+w<cost.get(v,float('inf')):cost[v]=d+w;heapq.heappush(q,(d+w,v))
 assert len(cost)==len(n)
 assert r['found'] and abs(r['distance']-cost[b])<.01
 print(g['name']+': connected, A* matches Dijkstra')
