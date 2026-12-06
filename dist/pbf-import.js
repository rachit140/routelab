// File data stays on the device; terminate the worker to cancel immediately.
function importPBF(file,bounds){return new Promise((resolve,reject)=>{
 const worker=new Worker('pbf-worker.js'),cancel=$('cancelImport');cancel.hidden=false;
 const finish=(error,graph)=>{worker.terminate();cancel.hidden=true;cancel.onclick=null;error?reject(error):resolve(graph)};
 cancel.onclick=()=>finish(Error('Import cancelled. Previous map retained.'));
 worker.onerror=()=>finish(Error('PBF reader failed. Try a smaller extract or a current browser.'));
 worker.onmessage=({data})=>{if(data.error)finish(Error(data.error));else if(data.graph)finish(null,data.graph);else if(data.progress){const p=data.progress;const message=(p.pass===1?'Reading map nodes':'Building walkable roads')+' · '+p.percent+'%';status(message);$('importStatus').textContent=message;}};
 worker.postMessage({file,bounds});
})}
$('import').onchange=async e=>{
 const file=e.target.files[0];if(!file||busy){e.target.value='';return}
 const pbf=/\.pbf$/i.test(file.name),crop=$('pbfScope').value==='visible',b=map.getBounds(),bounds=crop?[b.getSouth(),b.getWest(),b.getNorth(),b.getEast()]:null;
 if(pbf&&bounds&&(bounds[3]-bounds[1]>180||bounds[3]>180||bounds[1]<-180)){status('Move the map away from the date line before importing.');e.target.value='';return}
 busy=true;stop();RouteSound.hush();const controls=['import','run','load','city','loadMode','goPlace','reset','pbfScope'];const previous=controls.map(id=>[id,$(id).disabled]);for(const id of controls)$(id).disabled=true;
 $('importStatus').textContent='Reading '+file.name+' locally…';
 try{
  if(file.size>(pbf?2*1024**3:30000000))throw Error(pbf?'PBF files up to 2 GiB are supported. Extract a smaller region first.':'XML and JSON imports must be under 30 MB.');
  let g;if(pbf)g=await importPBF(file,bounds);else {const text=await file.text();g=text.trimStart().startsWith('<')?parseOSM(text):JSON.parse(text)}
  const oldPoints=pendingPoints;pendingPoints={};try{install(g)}catch(error){pendingPoints=oldPoints;throw error}fit();$('area').textContent=pbf?'Imported PBF network':'Imported street network';
  const message=Object.keys(g.nodes).length.toLocaleString()+' road nodes imported'+(pbf&&crop?' · clipped to your selected view':'');$('importStatus').textContent=message;status(message);$('tip').textContent='Select A and B inside the imported streets';
 }catch(error){$('importStatus').textContent=error.message;status('Import: '+error.message)}
 finally{busy=false;for(const [id,disabled] of previous)$(id).disabled=disabled;$('run').disabled=!(chosen.start&&chosen.goal);e.target.value='';}
};
