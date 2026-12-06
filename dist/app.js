const $=id=>document.getElementById(id);const map=L.map('map',{zoomControl:false}).setView([26.4499,80.3319],15);L.control.zoom({position:'topright'}).addTo(map);const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
map.attributionControl.addAttribution('© OpenStreetMap contributors');
let graph=null,chosen={start:null,goal:null},markers={},mode='start',lines=[],result=null,index=0,timer=null,pyPromise=null,busy=false,loading=false,pendingPoints={},cinemaRequested=false;const roads=L.layerGroup().addTo(map),overlay=L.layerGroup().addTo(map);const status=t=>$('status').textContent=t;
function setMode(m){mode=m;['start','goal'].forEach(x=>$(x).classList.toggle('active',x===m));$('tip').textContent=m==='start'?'Click a street to set your starting point':'Click a street to set your destination'}
function stop(){RouteSound.stop();cancelAnimationFrame(timer);timer=null;$('pause').textContent='▶'}
function reset(){$('map').classList.remove('route-complete');RouteSound.hush();pendingPoints={};stop();result=null;index=0;overlay.clearLayers();Object.values(markers).forEach(m=>map.removeLayer(m));markers={};chosen={start:null,goal:null};$('startLabel').textContent='Click a street on the map';$('goalLabel').textContent='Choose where to go';$('run').disabled=true;$('export').disabled=true;$('pause').disabled=true;$('scrub').value=0;$('scrub').max=0;$('distance').textContent='—';$('explored').textContent='0';$('frontier').textContent='0';$('counter').textContent='0 / 0 nodes';status('Ready to explore');setMode('start')}
function install(g){if(!g||!g.nodes||!Array.isArray(g.edges)||!g.edges.length||Object.keys(g.nodes).length<2||g.edges.length>100000)throw Error('Expected a graph with nodes and edges (maximum 100,000 edges).');for(const n of Object.values(g.nodes)){if(!Array.isArray(n)||n.length!==2||!n.every(Number.isFinite)||Math.abs(n[0])>90||Math.abs(n[1])>180)throw Error('Invalid node coordinates.')}for(const e of g.edges){if(!g.nodes[e.u]||!g.nodes[e.v]||!Number.isFinite(e.length)||e.length<0)throw Error('Invalid edge.');e.coords=e.coords||[g.nodes[e.u],g.nodes[e.v]];if(!Array.isArray(e.coords)||e.coords.length<2||!e.coords.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw Error('Invalid edge geometry.');e.length=Math.max(e.length,map.distance(g.nodes[e.u],g.nodes[e.v]));}const savedPoints={...pendingPoints};reset();graph=g;roads.clearLayers();const seenRoads=new Set();lines=g.edges.filter(e=>{const key=[e.u,e.v].sort().join(':');if(seenRoads.has(key))return false;seenRoads.add(key);return true}).map(e=>L.polyline(e.coords,{renderer:roadRenderer,color:'#49232a',weight:.7,opacity:.5,interactive:false}).addTo(roads));$('networkBadge').textContent=Object.keys(g.nodes).length.toLocaleString()+' nodes · walking';status('Network loaded · select two points');$('tip').textContent='Click a street to set your starting point';for(const [kind,point] of Object.entries(savedPoints))selectPoint(point,kind);if(!Object.keys(savedPoints).length)fit();updateCinema();}
function fit(){if(graph)map.fitBounds(L.latLngBounds(Object.values(graph.nodes)),{padding:[30,30]})}
$('fit').onclick=fit;$('start').onclick=()=>setMode('start');$('goal').onclick=()=>setMode('goal');$('reset').onclick=reset;$('guide').onclick=()=>$('help').showModal();$('closeHelp').onclick=()=>$('help').close();$('city').onchange=()=>{const c=$('city').value.split(',').map(Number);map.setView(c,15);$('area').textContent=$('city').selectedOptions[0].textContent;reset();roads.clearLayers();graph=null;updateCinema();$('networkBadge').textContent='Load this area to begin'};
function clearSearch(){$('map').classList.remove('route-complete');RouteSound.hush();stop();result=null;index=0;overlay.clearLayers();$('export').disabled=true;$('pause').disabled=true;$('scrub').value=0;$('scrub').max=0;$('distance').textContent='—';$('explored').textContent='0';$('frontier').textContent='0';$('counter').textContent='0 / 0 nodes'}
function placeMarker(kind,p,pending){if(markers[kind])map.removeLayer(markers[kind]);markers[kind]=L.marker(p,{bubblingMouseEvents:true,icon:L.divIcon({className:'',html:'<div class="marker '+(kind==='start'?'start':'goal')+'" style="width:30px;height:30px">'+(kind==='start'?'A':'B')+'</div>',iconSize:[30,30],iconAnchor:[15,15]})}).addTo(map);$(kind+'Label').textContent=p.map(n=>n.toFixed(5)).join(', ')+(pending?' · loading streets':'');}
function selectPoint(point,kind=mode){
  clearSearch();const p=[point.lat??point[0],point.lng??point[1]];
  if(!graph||loading){pendingPoints[kind]=p;chosen[kind]=null;placeMarker(kind,p,true);$('run').disabled=true;if(kind==='start')setMode('goal');status('Point saved · select both A and B to load their streets.');return;}
  let nearest=null,best=Infinity;
  for(const [id,coords] of Object.entries(graph.nodes)){const d=map.distance(p,coords);if(d<best){best=d;nearest=id}}
  const outside=graph.bounds&&(p[0]<graph.bounds[0]||p[0]>graph.bounds[2]||p[1]<graph.bounds[1]||p[1]>graph.bounds[3]);if(best>500||outside){if(kind==='start')setMode('goal');chosen[kind]=null;pendingPoints[kind]=p;placeMarker(kind,p,true);$(kind+'Label').textContent='Outside loaded streets · load this area';$('run').disabled=true;status(graph.preloaded?'Choose both points inside this preset, or switch to a live map.':'Expanding streets to cover both selected points…');$('tip').textContent='Load streets around your selected point';return;}
  chosen[kind]=nearest;pendingPoints[kind]=p;placeMarker(kind,graph.nodes[nearest],false);
  if(kind==='start')setMode('goal');$('run').disabled=!(chosen.start&&chosen.goal);
  status(chosen.start&&chosen.goal?'Two points set · ready to search':'Starting point set · click your destination');
}
map.on('click',e=>{if(busy){status('Please wait for the current operation to finish.');return;}selectPoint(e.latlng);if($('loadMode').value==='auto'&&pendingPoints.start&&pendingPoints.goal&&(!chosen.start||!chosen.goal))$('load').onclick();});
const streetServices=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];
function cacheKey(b){return 'routelab-streets-v1:'+ [b.getSouth(),b.getWest(),b.getNorth(),b.getEast()].map(n=>n.toFixed(4)).join(',')}
function cachedGraph(key){try{const entry=JSON.parse(localStorage.getItem(key));return entry&&Date.now()-entry.saved<7*86400000?entry.graph:null}catch{return null}}
function saveGraph(key,g){try{localStorage.setItem(key,JSON.stringify({saved:Date.now(),graph:g}));localStorage.setItem('routelab-last-network',JSON.stringify({saved:Date.now(),graph:g}))}catch{/* Storage may be full or disabled; live graphs still work. */}}
// Fetch modest sections, cache successful sections, and never install a partial area.
async function fetchStreets(query){
  const errors=[];
  for(let i=0;i<streetServices.length;i++){
    try{
      const r=await fetch(streetServices[i],{method:'POST',body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(18000)});
      if(!r.ok)throw Error('HTTP '+r.status);
      const data=await r.json();if(data.remark||!Array.isArray(data.elements))throw Error('Incomplete street response');return data;
    }catch(e){errors.push(e.name==='TimeoutError'?'timed out':e.message)}
  }
  throw Error('Both street services are unavailable ('+errors.join('; ')+'). Completed sections are saved; retry later or import .osm.');
}
function streetSections(b){
  const south=b.getSouth(),west=b.getWest(),north=b.getNorth(),east=b.getEast();
  if(east-west>180)throw Error('For routes across the date line, import a local OSM network.');
  const rows=Math.max(1,Math.ceil((north-south)/.04)),cols=Math.max(1,Math.ceil((east-west)*Math.max(.1,Math.cos((south+north)*Math.PI/360))/.04));
  if(rows*cols>36)throw Error('This area needs too many sections. Zoom in or import a larger .osm file.');
  return Array.from({length:rows*cols},(_,i)=>{const r=Math.floor(i/cols),c=i%cols;return [south+(north-south)*r/rows,west+(east-west)*c/cols,south+(north-south)*(r+1)/rows,west+(east-west)*(c+1)/cols]});
}
async function loadSections(b){
  const sections=streetSections(b),elements=new Map();let complete=0;
  // Sequential requests respect public Overpass capacity; retries reuse completed sections.
  for(const box of sections){
    const key='routelab-section-v2:'+box.map(n=>n.toFixed(6)).join(',');let data=cachedGraph(key);
    status('Loading street section '+(complete+1)+' / '+sections.length+' · both points will be covered');
    if(!data){data=await fetchStreets(`[out:json][timeout:12];way[highway][highway!~"^(motorway|motorway_link|trunk|trunk_link|construction|proposed|raceway)$"][access!~"^(private|no)$"][foot!="no"](${box.join(',')});out body;>;out skel qt;`);try{localStorage.setItem(key,JSON.stringify({saved:Date.now(),graph:data}))}catch{}}
    for(const e of data.elements)elements.set(e.type+':'+e.id,e);complete++;
    $('load').textContent='Loading '+complete+' / '+sections.length;
  }
  const all={},nodes={},edges=[];
  for(const e of elements.values())if(e.type==='node')all[e.id]=[e.lat,e.lon];
  for(const w of elements.values())if(w.type==='way')for(let i=1;i<w.nodes.length;i++){
    const u=String(w.nodes[i-1]),v=String(w.nodes[i]);
    if(!all[u]||!all[v])throw Error('Street response is missing geometry. Retry this area.');
    nodes[u]=all[u];nodes[v]=all[v];const length=map.distance(nodes[u],nodes[v]),direction=w.tags?.['oneway:foot'];
    if(direction!=='-1')edges.push({u,v,length});if(direction!=='yes'&&direction!=='1')edges.push({u:v,v:u,length});
    if(edges.length>100000)throw Error('This network is too dense. Zoom in to a smaller area.');
  }
  if(!edges.length)throw Error('No walkable streets in this area. Try a nearby mapped road.');
  return {nodes,edges,bounds:[b.getSouth(),b.getWest(),b.getNorth(),b.getEast()],name:'Live OSM streets'};
}
$('load').onclick=async()=>{
  if(busy)return;const points=$('loadMode').value==='area'?[]:Object.values(pendingPoints);const b=points.length===2?L.latLngBounds(points).pad(.25):map.getBounds();
  if(points.length===2){const c=b.getCenter();if(b.getNorth()-b.getSouth()<.012)b.extend([c.lat-.006,c.lng]).extend([c.lat+.006,c.lng]);if(b.getEast()-b.getWest()<.012)b.extend([c.lat,c.lng-.006]).extend([c.lat,c.lng+.006]);}
  if(map.distance(b.getSouthWest(),b.getNorthEast())>40000){status('Choose a local area up to 40 km across, anywhere in the world. Import OSM for larger networks.');return}
  busy=true;loading=true;for(const id of ['load','city','loadMode','import','goPlace'])$(id).disabled=true;$('load').textContent='Loading streets…';updateCinema();
  let success=false;
  try{
    const key=cacheKey(b);let g=cachedGraph(key);const fromCache=!!g;
    if(!g)g=await loadSections(b);
    loading=false;install(g);saveGraph(key,g);success=true;
    $('networkBadge').textContent=Object.keys(g.nodes).length.toLocaleString()+' nodes · '+(fromCache?'saved streets':'all sections loaded');
  }catch(e){status(e.message);$('tip').textContent='No partial network installed. Retry reuses saved sections, or import .osm.';$('networkBadge').textContent=graph?'Previous network retained':'Street download failed';}
  finally{busy=false;loading=false;for(const id of ['load','city','loadMode','import','goPlace'])$(id).disabled=false;$('load').textContent=success?($('loadMode').value==='area'?'↓ Load entire visible area':'↻ Load streets around A + B'):'↻ Retry streets';updateCinema();}
};
$('goPlace').onclick=()=>{
 if(busy)return;const parts=$('coordinates').value.trim().split(/[,\s]+/).map(Number);
 if(parts.length!==2||!parts.every(Number.isFinite)||Math.abs(parts[0])>85||Math.abs(parts[1])>180){status('Enter latitude, longitude (for example: 48.8566, 2.3522).');return;}
 reset();graph=null;roads.clearLayers();cinemaRequested=false;map.setView(parts,15);updateCinema();$('loadMode').value='auto';$('loadMode').onchange();$('area').textContent='Custom location';$('networkBadge').textContent='Select A and B to load streets';
};
async function python(){if(!pyPromise)pyPromise=(async()=>{if(typeof loadPyodide==='undefined')throw Error('Python download blocked. Check your connection and reload.');const p=await loadPyodide();const r=await fetch('astar.py');if(!r.ok)throw Error('Could not load Python source.');await p.runPythonAsync(await r.text());return p})().catch(e=>{pyPromise=null;throw e});return pyPromise}
$('run').onclick=async()=>{if(!graph||busy||!chosen.start||!chosen.goal)return;busy=true;stop();$('run').disabled=true;status('Loading Python and calculating A*…');try{await RouteSound.prepare();const p=await python();p.globals.set('graph_json',JSON.stringify(graph));p.globals.set('start_id',chosen.start);p.globals.set('goal_id',chosen.goal);result=JSON.parse(await p.runPythonAsync('json.dumps(astar(json.loads(graph_json), start_id, goal_id))'));index=0;$('scrub').max=result.events.length;$('export').disabled=false;$('pause').disabled=false;play()}catch(e){status('Search failed: '+e.message)}finally{busy=false;$('run').disabled=false}};
let drawnResult=null,drawnCount=0,searchLines=[],head=null,routeLine=null,routeProgress=0;
const roadRenderer=L.canvas({padding:.3});
map.createPane('searchGlow');map.getPane('searchGlow').style.pointerEvents='none';map.getPane('searchGlow').style.zIndex=420;
const searchRenderer=L.canvas({padding:.3,pane:'searchGlow'});
function draw(){
 if(!result)return;
 if(drawnResult!==result||index<drawnCount||index===0){overlay.clearLayers();drawnResult=result;drawnCount=0;searchLines=[];head=null;routeLine=null;}
 for(let j=drawnCount;j<index;j++){const e=result.events[j];if(e.edge!==null)searchLines[j]=L.polyline(graph.edges[e.edge].coords,{renderer:searchRenderer,color:'#ffd52a',weight:1.5,opacity:1,interactive:false}).addTo(overlay);}
 for(let j=Math.max(0,drawnCount-25);j<index-25;j++)if(searchLines[j])searchLines[j].setStyle({color:'#b47915',weight:.8,opacity:.65});
 RouteSound.tick(index);drawnCount=index;const last=result.events[index-1];
 if(last){if(!head)head=L.circleMarker(graph.nodes[last.node],{radius:2.5,color:'#ffdf46',fillColor:'#fff3ab',fillOpacity:1,className:'glow',interactive:false}).addTo(overlay);else head.setLatLng(graph.nodes[last.node]);$('frontier').textContent=last.frontier;}
 const done=index===result.events.length;const complete=done&&result.found&&routeProgress>=result.path.length;$('map').classList.toggle('route-complete',complete);if(complete)RouteSound.finish();
 if(done&&result.found){const coords=[],count=Math.min(result.path.length,Math.floor(routeProgress));for(let i=0;i<count;i++)coords.push(...graph.edges[result.path[i]].coords);
 if(count<result.path.length){const segment=graph.edges[result.path[count]].coords,at=(routeProgress-count)*(segment.length-1),k=Math.floor(at);coords.push(...segment.slice(0,k+1));if(k+1<segment.length)coords.push([segment[k][0]+(segment[k+1][0]-segment[k][0])*(at-k),segment[k][1]+(segment[k+1][1]-segment[k][1])*(at-k)]);}
 if(coords.length){if(!routeLine)routeLine=L.polyline(coords,{color:'#fff3b0',weight:2.4,className:'premium-route',interactive:false}).addTo(overlay);else routeLine.setLatLngs(coords);if(head)head.setLatLng(coords[coords.length-1]);}
 $('distance').innerHTML=(result.distance/1000).toFixed(2)+'<small> km</small>';
 }else $('distance').textContent='—';
 $('scrub').value=index;$('explored').textContent=index;$('counter').textContent=index+' / '+result.events.length+' nodes';
 status(done?(result.found?(routeProgress<result.path.length?'Tracing the shortest route…':'Route found · shortest distance in loaded network'):'No route · choose points on connected streets'):'Exploring streets · f(n) = g(n) + h(n)');
 $('tip').textContent=done?(result.found?'✓ Shortest route · luminous trace':'No connected path between these points'):'Following the most promising streets';
}
function play(){stop();if(!result)return;$('map').classList.remove('route-complete');if(index>=result.events.length&&routeProgress>=result.path.length){index=0;routeProgress=0;}if(index===0)routeProgress=0;RouteSound.start(index===0);let previous=null,fraction=index;$('pause').textContent='Ⅱ';
 const frame=now=>{if(previous===null)previous=now;const dt=Math.min((now-previous)/1000,.1);previous=now;if(index<result.events.length){fraction+=dt*Number($('speed').value)*25;index=Math.min(result.events.length,Math.floor(fraction));}else routeProgress=Math.min(result.path.length,routeProgress+dt*Math.max(result.path.length/2.4,1));draw();if(index===result.events.length&&(!result.found||routeProgress>=result.path.length)){stop();return;}timer=requestAnimationFrame(frame);};timer=requestAnimationFrame(frame);
}
$('pause').onclick=()=>timer?stop():play();$('scrub').oninput=()=>{stop();index=Number($('scrub').value);routeProgress=index===result?.events.length?result.path.length:0;draw()};
$('export').onclick=async()=>{try{const template=await(await fetch('blender_template.py')).text();const payload=JSON.stringify({graph,result,start:chosen.start,goal:chosen.goal});const script=template.replace('PAYLOAD_JSON',JSON.stringify(payload));const url=URL.createObjectURL(new Blob([script],{type:'text/x-python'}));const a=document.createElement('a');a.href=url;a.download='routelab_animation.py';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Blender script downloaded · open it in Blender’s Scripting workspace')}catch(e){status('Export failed: '+e.message)}};

function updateCinema(){
  const active=cinemaRequested&&!!graph;
  $('map').classList.toggle('cinematic',active);
  $('cinema').setAttribute('aria-pressed',String(cinemaRequested));
  if(active){map.removeLayer(tiles);$('cinema').textContent='◈ Exit cinema';}
  else{if(!map.hasLayer(tiles))tiles.addTo(map);$('cinema').textContent=cinemaRequested?(loading?'◈ Loading cinema…':'◈ Cancel cinema'):'◈ Cinema view';}
  for(const line of lines)line.setStyle({color:active?'#49232a':'#693c2e',weight:active?.7:1,opacity:active?.5:.65});
}
$('cinema').onclick=async()=>{
  cinemaRequested=!cinemaRequested;updateCinema();
  if(cinemaRequested&&!graph){$('tip').textContent='Cinema needs streets · loading the visible area';await $('load').onclick();}
  else if(cinemaRequested){$('tip').textContent=result?'Cinema view · play or replay the route':'Cinema ready · select A and B, then Find a path';}
};

function parseOSM(text){
 const xml=new DOMParser().parseFromString(text,'application/xml');
 if(xml.querySelector('parsererror')||xml.documentElement.tagName!=='osm')throw Error('Invalid OSM XML. Choose a .osm file, not .osm.pbf.');
 const all={},nodes={},edges=[];
 for(const n of xml.querySelectorAll('osm > node'))all[n.getAttribute('id')]=[Number(n.getAttribute('lat')),Number(n.getAttribute('lon'))];
 for(const w of xml.querySelectorAll('osm > way')){
  const tags=Object.fromEntries([...w.querySelectorAll('tag')].map(t=>[t.getAttribute('k'),t.getAttribute('v')]));
  if(!tags.highway||/^(motorway|motorway_link|trunk|trunk_link|construction|proposed|raceway)$/.test(tags.highway)||['private','no'].includes(tags.access)||tags.foot==='no')continue;
  const refs=[...w.querySelectorAll('nd')].map(n=>n.getAttribute('ref'));
  for(let i=1;i<refs.length;i++){const u=refs[i-1],v=refs[i];if(!all[u]||!all[v])continue;nodes[u]=all[u];nodes[v]=all[v];const length=map.distance(all[u],all[v]);
   if(tags['oneway:foot']!=='-1')edges.push({u,v,length});
   if(tags['oneway:foot']!=='yes'&&tags['oneway:foot']!=='1')edges.push({u:v,v:u,length});
  }
 }
 if(!edges.length)throw Error('No complete walkable streets found. Export OSM data including its referenced nodes.');
 return {nodes,edges,name:'Imported OSM walking network'};
}

// Restore the last successful network without another external download.
try{const saved=JSON.parse(localStorage.getItem('routelab-last-network'));if(saved&&Date.now()-saved.saved<7*86400000){install(saved.graph);$('area').textContent=saved.graph.name||'Saved street network';$('networkBadge').textContent=Object.keys(saved.graph.nodes).length.toLocaleString()+' nodes · saved streets';}}catch{}

$('loadMode').onchange=()=>{
 const area=$('loadMode').value==='area';
 $('load').textContent=area?'↓ Load entire visible area':'↻ Load streets in view';
 $('loadHint').textContent=area?'1. Pan and zoom to choose your area. 2. Load all walkable streets in view. 3. Select A and B inside that network and run A*. Large areas take longer; maximum 40 km across.':'Click the map to select A and B. Streets load automatically around your points.';
 status(area?'Load area first selected · pan and zoom, then click the load button.':'Automatic street loading enabled');
};

// Keep audio and animation paused together when switching tabs.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer)stop()});
