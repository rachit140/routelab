# RouteLab — A* on real streets
An interactive walking-network pathfinding visualizer built with Python, Pyodide, JavaScript, Leaflet and OpenStreetMap data.

Live demo: https://rachit140.github.io/routelab/

## Features
- Python A* running in the browser with Pyodide.
- Ten preloaded neighborhood snapshots, live Overpass street loading, OSM XML and JSON import.
- Click to choose endpoints, pause/replay, timeline scrub and speed controls.
- Golden cinema visualization, fullscreen display and optional audio.
- MP4 export in landscape 1280×720 and portrait 720×1280; native browser encoding support required.
- Blender animation script export. Blender runs separately on your computer.

## Run locally
Install Python 3, open a terminal in this folder and run:

```sh
python -m http.server 8000 --directory dist
```
Open http://localhost:8000. Do not double-click index.html: Python source and preset data are fetched over HTTP.
Internet is needed for CDN libraries, the first Python runtime load, live maps and street downloads. Preset roads are bundled, but the entire application is not offline.

## Source layout
- dist/app.js: map interaction and search playback
- dist/astar.py: A* implementation
- dist/gallery.js + presets.json: ready-to-use neighborhoods
- dist/sound.js: audio controls and generated effects
- dist/video.js: MP4 canvas recording
- dist/fullscreen.js: fullscreen and expanded-view fallback
- dist/osmnx_export.py: city/radius download and OSM XML conversion
- dist/blender_template.py: exported Blender scene template
- tests/: cinema/network recovery and preset path correctness
- .github/workflows/pages.yml: static GitHub Pages deployment

## Publish to GitHub
1. Create an empty public repository named `routelab` on GitHub. Do not initialize it with another README.
2. Extract this source archive, then open a terminal in its root (the folder containing this README).
3. Run the following, replacing rachit140 with your GitHub username:

```sh
git init
git add .
git commit -m "Release RouteLab pathfinding visualizer"
git branch -M main
git remote add origin https://github.com/rachit140/routelab.git
git push -u origin main
```
4. In the repository, select Settings → Pages → Source → GitHub Actions. Run/re-run the Deploy RouteLab workflow if the initial run failed before enabling Pages.
5. Open the URL shown by the successful workflow. Add that URL and a short description under the repository's About section.

For future updates: `git add .`, `git commit -m "Describe your change"`, then `git push`.
The archive contains application source, not private hosting credentials or Git history.

## Download a larger map
Install the local helper dependency:

```sh
py -m pip install osmnx
py dist/osmnx_export.py --place "Kanpur, Uttar Pradesh, India" --output kanpur.json
```
Then use Import .osm map in RouteLab and select `kanpur.json`; that input accepts JSON too.
City downloads may take several minutes or fail if the map service is busy. Download once and reuse the file. If the city is too large, try a 3 km radius:

```sh
py dist/osmnx_export.py --lat 26.4499 --lon 80.3319 --radius 3000 --output kanpur-area.json
```
Convert an existing XML extract:

```sh
py dist/osmnx_export.py --xml map.osm --output roads.json
```
The XML converter preserves the ways in the supplied file; supply a walking-road extract if you need walking-only routing. The website's direct OSM import filters walking roads.

### Limits and download sources
The browser currently accepts files up to 30 MB and graphs up to 100,000 directed edges. These are safeguards, not a promise of smooth performance at the limit. Start small and increase the area gradually. Country-scale datasets cannot be imported directly.
- https://www.openstreetmap.org/export — small XML map extracts.
- https://download.geofabrik.de/asia/india.html — regional PBF downloads; `.osm.pbf` is NOT `.osm` XML. Renaming does not convert it. Crop and convert with an OSM tool before importing, or use the city/radius helper above.
- https://osmnx.readthedocs.io/en/stable/user-reference.html — OSMnx API documentation.

## Validation
```sh
node tests/cinema.test.cjs
python tests/verify_presets.py
```
A* minimizes edge distance within the loaded graph. Live/imported graphs can be disconnected. This is an educational visualization, not a navigation or emergency-routing service.

## Attribution and licensing
Map data © OpenStreetMap contributors, under ODbL: https://www.openstreetmap.org/copyright
Bundled presets are derived from OpenStreetMap; preserve attribution and applicable ODbL obligations when redistributing them. Third-party libraries retain their own licenses. No blanket open-source license for the original application code is selected yet; the repository owner can choose one before release.

## Development
Built by Rachit Sharma with AI-assisted implementation and iterative testing. See LAUNCH_GUIDE.md for a demo outline and LinkedIn caption.

Live loading downloads small sections sequentially (up to 36 sections and 40 km across), using POST requests with an 18-second per-service timeout. Both selected points must be set before automatic downloading starts. Successful sections are cached for seven days and reused on retry; incomplete areas never replace the current graph. The coordinate field accepts latitude, longitude for locations worldwide (Web Mercator latitude range ±85°). Routing is for mapped walking streets, not global cross-country navigation. Public Overpass outages, browser/network restrictions and disconnected OSM roads can still prevent a route. A dedicated routing/data backend is required for guaranteed service and larger regions.

### Importing binary OSM PBF maps

Choose **Import OSM / PBF map** for `.osm.pbf` or `.pbf`. No conversion or upload is required. The browser reads the file locally in a Web Worker, block by block, in two passes (nodes, then roads). Progress and Cancel import are available. Existing XML/JSON import remains supported.

For a large regional file, first navigate to an area contained in that file, then choose **Visible map area**. Only road segments whose two nodes are inside that view are retained, so routes that leave the view are unavailable. Include a generous margin around A and B. Choose **Whole extract** only for small local extracts. Both modes enforce 250,000 selected nodes and 100,000 directed road edges. Input limit: 2 GiB for PBF, 30 MB for XML/JSON. The 2 GiB value is an input guard, not a benchmark or a guarantee of fast processing; large files require two full scans and can take minutes. A continent-sized network is not rendered at once.

Supports standard raw/zlib PBF blocks, ordinary/dense nodes, 64-bit node IDs, coordinate offsets, and pedestrian one-way tags. History files and optional LZ4/ZSTD/LZMA compression are rejected with an explanation. A modern browser supporting Workers, BigInt, and DecompressionStream is required. Files are not cached automatically after import; reimport after refreshing.

Validation: `node tests/pbf.test.cjs` checks binary decoding, crop boundaries, ordering, directed roads, malformed files, and unsupported history. A small generated zlib fixture was also imported successfully through the browser UI. Multi-gigabyte files have not been benchmarked.
