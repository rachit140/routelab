const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(responses){
 const el={};const element=id=>el[id]??=( {textContent:'',disabled:false,value:'',selectedOptions:[{textContent:'Kanpur'}],classList:{toggle(){},remove(){}},setAttribute(k,v){this[k]=v}});
 const bounds={getSouth:()=>26.44,getWest:()=>80.32,getNorth:()=>26.46,getEast:()=>80.34,getSouthWest:()=>[26.44,80.32],getNorthEast:()=>[26.46,80.34]};
 const layers=new Set(),map={createPane(){return {style:{}}},getPane(){return {style:{}}},setView(){return this},getBounds:()=>bounds,distance:(a,b)=>100,fitBounds(){},on(){},removeLayer:l=>layers.delete(l),hasLayer:l=>layers.has(l),attributionControl:{addAttribution(){}}};
 const layer=()=>({addTo(target){layers.add(this);return this},clearLayers(){},setStyle(){},setLatLng(){},setLatLngs(){}});
 const storage=new Map();let calls=0;
 const ctx=vm.createContext({RouteSound:{stop(){},hush(){},start(){},tick(){},finish(){}},document:{getElementById:element,addEventListener(){}},L:{canvas:()=>({}),map:()=>map,control:{zoom:()=>({addTo(){}})},tileLayer:layer,layerGroup:layer,polyline:layer,circleMarker:layer,marker:layer,divIcon:x=>x,latLngBounds:x=>x},setInterval,clearInterval,setTimeout,cancelAnimationFrame:clearTimeout,requestAnimationFrame:()=>1,URLSearchParams,AbortSignal,Date,console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},fetch:async()=>{const r=responses[calls++];if(r instanceof Error)throw r;return {ok:true,json:async()=>r}}});
 vm.runInContext(fs.readFileSync('dist/app.js','utf8'),ctx);return {ctx,el,layers,calls:()=>calls};
}
const data={elements:[{type:'node',id:1,lat:26.45,lon:80.33},{type:'node',id:2,lat:26.451,lon:80.331},{type:'way',id:10,nodes:[1,2]}]};
(async()=>{
 const a=setup([new Error('Failed to fetch'),data]);
 await vm.runInContext("$('cinema').onclick()",a.ctx);
 assert.equal(a.calls(),2);assert.equal(a.el.cinema.textContent,'◈ Exit cinema');assert.equal(vm.runInContext('map.hasLayer(tiles)',a.ctx),false);
 await vm.runInContext("$('load').onclick()",a.ctx);assert.equal(a.calls(),2);assert.match(a.el.networkBadge.textContent,/saved/);
 await vm.runInContext("$('cinema').onclick()",a.ctx);assert.equal(vm.runInContext('map.hasLayer(tiles)',a.ctx),true);
 const b=setup([new Error('Failed to fetch'),new Error('Failed to fetch')]);await vm.runInContext("$('cinema').onclick()",b.ctx);
 assert.equal(b.calls(),2);assert.equal(vm.runInContext('map.hasLayer(tiles)',b.ctx),true);assert.match(b.el.status.textContent,/Both street services/);assert.equal(b.el.load.disabled,false);assert.match(b.el.load.textContent,/Retry/);
 vm.runInContext("var endings=0;RouteSound.finish=()=>endings++;result={events:[{edge:0,node:'2',frontier:0}],found:true,path:[0],distance:100};index=1;routeProgress=.5;draw();",a.ctx);assert.equal(vm.runInContext('endings',a.ctx),0);vm.runInContext('routeProgress=1;draw()',a.ctx);assert.equal(vm.runInContext('endings',a.ctx),1);
 console.log('PASS: completion sound waits for final route geometry');
 console.log('PASS: backup service, cinema on/off, cached reload, complete failure keeps map and offers retry');
})().catch(e=>{console.error(e);process.exitCode=1});
(async()=>{
 const a=setup([data,new Error('offline'),new Error('offline'),{elements:[{type:'node',id:2,lat:26.451,lon:80.331},{type:'node',id:3,lat:26.48,lon:80.331},{type:'way',id:11,nodes:[2,3],tags:{'oneway:foot':'yes'}}]}]);
 vm.runInContext("var wide={getSouth:()=>26.44,getWest:()=>80.32,getNorth:()=>26.50,getEast:()=>80.34};",a.ctx);
 await assert.rejects(vm.runInContext('loadSections(wide)',a.ctx),/Both street services/);
 assert.equal(vm.runInContext('graph',a.ctx),null,'partial downloads must not replace graph');
 const g=await vm.runInContext('loadSections(wide)',a.ctx);
 assert.equal(a.calls(),4,'retry must reuse successful section');assert.equal(Object.keys(g.nodes).length,3);assert.equal(g.edges.length,3,'respect pedestrian one-way');
 assert.equal(vm.runInContext("streetSections(wide).length",a.ctx),2);
 console.log('PASS: tiled coverage, partial failure, cached retry, pedestrian direction');
})().catch(e=>{console.error(e);process.exitCode=1});
