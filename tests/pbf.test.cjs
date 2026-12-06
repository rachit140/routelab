const assert=require('node:assert/strict'),{deflateSync}=require('node:zlib'),{parsePBF}=require('../dist/pbf-worker.js');
const cat=(...xs)=>Buffer.concat(xs.map(x=>Buffer.from(x)));
function v(n){n=BigInt.asUintN(64,BigInt(n));const a=[];do{let b=Number(n&127n);n>>=7n;a.push(b|(n?128:0))}while(n);return Buffer.from(a)}
const zig=n=>{n=BigInt(n);return n>=0n?2n*n:-2n*n-1n};
const field=(k,n)=>cat(v(k*8),v(n));const bytes=(k,b)=>cat(v(k*8+2),v(b.length),b);
const packed=(k,ns,signed=false)=>bytes(k,cat(...ns.map(n=>v(signed?zig(n):n))));
const str=(k,s)=>bytes(k,Buffer.from(s));
function block(type,payload,compressed=true){const blob=compressed?cat(field(2,payload.length),bytes(3,deflateSync(payload))):bytes(1,payload),h=cat(str(1,type),field(3,blob.length)),len=Buffer.alloc(4);len.writeUInt32BE(h.length);return cat(len,h,blob)}
const header=block('OSMHeader',cat(str(4,'OsmSchema-V0.6'),str(4,'DenseNodes')));
const table=bytes(1,cat(...['','highway','residential','oneway:foot','yes','access','private'].map(s=>str(1,s))));
const id=9007199254740993n;
const dense=cat(packed(1,[id,1n,1n],true),packed(8,[10000000,1000,1000],true),packed(9,[-20000000,1000,1000],true));
const nodeBlock=block('OSMData',cat(table,bytes(2,bytes(2,dense))));
const way=(refs,keys=[1],vals=[2])=>cat(field(1,100),packed(2,keys),packed(3,vals),packed(8,refs,true));
const wayBlock=block('OSMData',cat(table,bytes(2,cat(bytes(3,way([id,1n])),bytes(3,way([id+1n,1n],[1,3],[2,4]))))));
(async()=>{
 const data=cat(header,nodeBlock,wayBlock),events=[];
 const graph=await parsePBF(new Blob([data]),null,p=>events.push(p));
 assert.equal(graph.edges.length,3);assert.equal(Object.keys(graph.nodes).length,3);assert.deepEqual(graph.nodes[String(id)],[1,-2]);assert.equal(graph.edges[2].u,String(id+1n));assert.equal(events.at(-1).percent,100);
 const cropped=await parsePBF(new Blob([data]),[.999,-2.001,1.00015,-1.999]);assert.equal(cropped.edges.length,2);assert.equal(Object.keys(cropped.nodes).length,2);
 // Ways before nodes must work because scans are independent of entity order.
 assert.equal((await parsePBF(new Blob([header,wayBlock,nodeBlock]),null)).edges.length,3);
 const ordinary=cat(field(1,zig(id)),field(8,zig(-5000)),field(9,zig(6000)));
 const ordinary2=cat(field(1,zig(id+1n)),field(8,zig(-4000)),field(9,zig(7000)));
 const simple=block('OSMData',cat(table,field(17,1000),field(19,-1000000000),field(20,2000000000),bytes(2,cat(bytes(1,ordinary),bytes(1,ordinary2))),bytes(2,bytes(3,way([id,1n])))),false);
 const g2=await parsePBF(new Blob([header,simple]),null);assert.deepEqual(g2.nodes[String(id)],[-1.0050000000000001,2.0060000000000002]);
 await assert.rejects(parsePBF(new Blob([data.subarray(0,data.length-3)]),null),/Truncated/);
 await assert.rejects(parsePBF(new Blob([block('OSMHeader',str(4,'HistoricalInformation'))]),null),/HistoricalInformation/);
 await assert.rejects(parsePBF(new Blob([data]),[40,40,41,41]),/No nodes/);
 const privateWay=block('OSMData',cat(table,bytes(2,bytes(3,way([id,1n],[1,5],[2,6])))));
 await assert.rejects(parsePBF(new Blob([header,nodeBlock,privateWay]),null),/No walkable/);
 require('node:fs').writeFileSync('tests/sample.osm.pbf',data);
 console.log('PASS PBF: zlib/raw, dense/ordinary nodes, signed offsets, 64-bit IDs, cropping, unordered blocks, pedestrian direction, private-road exclusion, corruption and history rejection');
})().catch(e=>{console.error(e);process.exitCode=1});
