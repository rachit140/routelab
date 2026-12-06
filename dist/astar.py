import math, heapq, json

def distance(a, b):
    lat1, lat2 = math.radians(a[0]), math.radians(b[0])
    dlat, dlon = lat2-lat1, math.radians(b[1]-a[1])
    x = math.sin(dlat/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin(dlon/2)**2
    return 6371000*2*math.asin(min(1, math.sqrt(x)))

def astar(graph, start, goal):
    nodes = graph['nodes']; edges = graph['edges']
    adj = {n: [] for n in nodes}
    for i, e in enumerate(edges):
        adj[e['u']].append((e['v'], e['length'], i))
    queue = [(distance(nodes[start], nodes[goal]), 0, start)]
    costs = {start: 0}; parent = {}; closed = set(); events = []
    while queue:
        f, g, u = heapq.heappop(queue)
        if u in closed or g > costs[u]: continue
        closed.add(u)
        events.append({'node': u, 'edge': parent[u][1] if u in parent else None, 'g': g, 'h': distance(nodes[u], nodes[goal]), 'frontier': len(queue)})
        if u == goal:
            path = []; current = goal
            while current != start:
                prev, edge = parent[current]; path.append(edge); current = prev
            return {'events': events, 'path': path[::-1], 'distance': g, 'found': True}
        for v, length, edge in adj[u]:
            tentative = g + length
            if tentative < costs.get(v, math.inf):
                costs[v] = tentative; parent[v] = (u, edge)
                heapq.heappush(queue, (tentative+distance(nodes[v], nodes[goal]), tentative, v))
    return {'events': events, 'path': [], 'distance': None, 'found': False}
