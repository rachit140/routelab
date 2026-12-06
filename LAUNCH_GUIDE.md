# RouteLab launch kit

## LinkedIn caption
I wanted to see what A* is doing before it finds a route—so I built RouteLab.

It visualizes pathfinding on real OpenStreetMap streets, with a Python A* engine running directly in the browser through Pyodide.

You can choose two points, watch the search explore the network, pause or scrub through it, and export the animation as a landscape or portrait MP4. I also added preloaded neighborhoods, OSM imports, fullscreen mode and a Blender scene export.

The most interesting part was working through practical problems: incomplete street coverage, slow downloads, disconnected graphs, animation performance and browser video export.

I used AI-assisted development to turn the idea into a working prototype, then iterated on the behavior and visual presentation. My next step is to understand and document each module more deeply and compare A* with Dijkstra on the same network.

Try it: https://rachit140.github.io/routelab/
Source: [add your GitHub repository link after uploading]

I'd appreciate feedback on the usability, implementation and what I should improve next.

#BuildInPublic #Python #JavaScript #Pathfinding #OpenStreetMap

## 45–60 second video outline
Record the actual website; insert your own rendered path clip where indicated. Do not claim the prototype provides real-world navigation.

0–5 s: Hook title: “What does A* explore before it finds the shortest route?” Show the website.
5–12 s: Select a preloaded neighborhood. Click A and B. Voiceover: “This is RouteLab, my real-map pathfinding visualizer.”
12–23 s: Press Visualize and Fullscreen. Voiceover: “Python A* runs inside the browser. The golden streets show the search, then the shortest route lights up.”
23–30 s: Demonstrate pause, scrub and speed. Voiceover: “You can inspect the process instead of only seeing the answer.”
30–38 s: Insert your own rendered route clip here.
38–47 s: Show portrait/landscape export options and OSM import. Voiceover: “It also supports imported maps and downloadable videos in two orientations.”
47–55 s: End card: “Built with Python · JavaScript · OpenStreetMap. Try RouteLab. Feedback welcome.” Add the live URL and your GitHub URL.

Keep captions readable, use a quiet background track or voiceover, and avoid playing completion thunder over your speech. Show the actual app rather than claiming benchmark results you have not measured.

## Before posting
- Test the public link in an incognito window.
- Upload the source and replace the caption's GitHub placeholder.
- Explain A*'s g, h, f values and why its heuristic is appropriate in your own words.
- Be ready to discuss the 30 MB / 100,000-edge limit, disconnected networks, and why BFS is not a distance-optimal comparison on weighted roads.

## Ready-made intro/outro asset
`dist/launch-intro-outro.mp4` is an 18-second silent 16:9 title-card clip, not a screen recording. Cut at 6 and 12 seconds. Put your actual website recording and path render between these cards. The final caption should link the site and repository.
