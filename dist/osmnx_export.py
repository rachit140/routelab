"""Download a walking network or convert local OSM XML for RouteLab.
Install: py -m pip install osmnx
Example: py osmnx_export.py --place "Kanpur, Uttar Pradesh, India"
"""
import argparse
import json
from pathlib import Path
import osmnx as ox

def main():
    p = argparse.ArgumentParser(description=__doc__)
    source = p.add_mutually_exclusive_group()
    source.add_argument('--place', help='City/area name; download its walking network')
    source.add_argument('--xml', help='Local .osm XML file (not .osm.pbf)')
    p.add_argument('--lat', type=float, default=26.4499)
    p.add_argument('--lon', type=float, default=80.3319)
    p.add_argument('--radius', type=int, default=1500, help='Metres around lat/lon; used without --place/--xml')
    p.add_argument('--output', default='osmnx_graph.json')
    a = p.parse_args()
    ox.settings.use_cache = True
    if a.xml:
        if a.xml.lower().endswith('.pbf'):
            p.error('Convert/crop PBF to OSM XML first; renaming the extension does not convert it.')
        g = ox.graph_from_xml(a.xml, simplify=True)
    elif a.place:
        g = ox.graph_from_place(a.place, network_type='walk', simplify=True)
    else:
        if a.radius < 100:
            p.error('Use a radius of at least 100 metres.')
        g = ox.graph_from_point((a.lat, a.lon), dist=a.radius, network_type='walk', simplify=True)
    nodes = {str(n): [float(d['y']), float(d['x'])] for n, d in g.nodes(data=True)}
    edges = []
    for u,v,k,d in g.edges(keys=True,data=True):
        coords = [[y,x] for x,y in d['geometry'].coords] if 'geometry' in d else [nodes[str(u)], nodes[str(v)]]
        # Orient geometry to match the directed edge, including its reverse.
        if sum((coords[-1][i]-nodes[str(u)][i])**2 for i in range(2)) < sum((coords[0][i]-nodes[str(u)][i])**2 for i in range(2)):
            coords.reverse()
        edges.append({'u':str(u),'v':str(v),'length':float(d['length']),'coords':coords})
    payload = json.dumps({'nodes':nodes,'edges':edges,'name':a.place or 'OSMnx walking network'}, separators=(',',':')).encode()
    if len(edges)>100000 or len(payload)>30000000:
        p.error('This area exceeds RouteLab limits (30 MB / 100,000 directed edges). Use a smaller --radius or district name.')
    Path(a.output).write_bytes(payload)
    print(f'Saved {a.output}: {len(nodes):,} nodes, {len(edges):,} edges, {len(payload)/1000000:.1f} MB. Import this JSON in RouteLab.')
if __name__ == '__main__':
    main()
