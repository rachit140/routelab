/* Record a purpose-built cinema canvas, avoiding cross-origin map tiles. */
(()=>{
 const button=$('videoExport'),dialog=$('videoDialog'),canvas=$('videoCanvas'),message=$('videoStatus'),download=$('videoDownload'),cancel=$('videoCancel');
 let running=false,recorder=null,raf=0,stream=null,audio=null,url=null,aborted=false;
 const sync=()=>{button.disabled=$('export').disabled||!result?.found||running};
 new MutationObserver(sync).observe($('export'),{attributes:true,attributeFilter:['disabled']});sync();
 function cleanup(){cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());audio?.release();audio=null;stream=null;RouteSound.hush();running=false;sync()}
 function abort(reason){if(!running){dialog.close();return}aborted=true;if(recorder?.state!=='inactive')recorder.stop();cleanup();message.textContent=reason;cancel.textContent='Close';}
 cancel.onclick=()=>abort('Export cancelled. You can try again.');
 dialog.addEventListener('cancel',e=>{e.preventDefault();abort('Export cancelled. You can try again.')});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)abort('Export stopped because the tab was hidden. Keep this tab visible and try again.')});
 window.addEventListener('pagehide',()=>{if(running)abort('Export stopped.');if(url)URL.revokeObjectURL(url)});
 button.onclick=async()=>{
  if(running||!graph||!result?.found)return;
  const mime=typeof MediaRecorder==='undefined'?null:['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
  dialog.showModal();download.hidden=true;cancel.textContent='Cancel export';$('videoProgress').value=0;
  if(!mime||!canvas.captureStream){message.textContent='MP4 recording is unavailable in this browser. Open RouteLab in a current Chrome, Edge or Safari browser to export.';cancel.textContent='Close';return}
  if(url){URL.revokeObjectURL(url);url=null}stop();RouteSound.hush();running=true;aborted=false;sync();
  try{
   message.textContent='Preparing soundtrack…';await RouteSound.prepare();if(aborted)return;
   const duration=$('searchTone').value==='reference'?20:16;
   const portrait=$('videoRatio').value==='portrait',w=portrait?720:1280,h=portrait?1280:720;canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d'),g=graph,r=result,title=($('videoTitle').value.trim()||$('area').textContent).replace(/\s+/g,' ').slice(0,80),from=chosen.start,to=chosen.goal;
   // Mercator coordinates preserve road shapes at any latitude; fit both dimensions.
   const world=p=>[p[1]*Math.PI/180,-Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,p[0]))*Math.PI/360))];
   let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
   for(const e of g.edges)for(const p of e.coords){const [x,y]=world(p);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
   const pad=54,top=125,bottom=h-110,scale=Math.min((w-2*pad)/Math.max(maxX-minX,1e-8),(bottom-top)/Math.max(maxY-minY,1e-8));
   const point=p=>{const [x,y]=world(p);return [w/2+(x-(minX+maxX)/2)*scale,(top+bottom)/2+(y-(minY+maxY)/2)*scale]};
   const edges=g.edges.map(e=>e.coords.map(point));
   function line(c,pts,color,width){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
   const base=document.createElement('canvas');base.width=w;base.height=h;const b=base.getContext('2d');b.fillStyle='#14050e';b.fillRect(0,0,w,h);for(const e of edges)line(b,e,'#30131d',.7);
   const explored=document.createElement('canvas');explored.width=w;explored.height=h;const x=explored.getContext('2d');let visited=0,thunder=false;
   const route=r.path.flatMap(i=>edges[i]);if(!route.length)route.push(point(g.nodes[from]));
   const lengths=[0];for(let i=1;i<route.length;i++)lengths[i]=lengths[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]);const total=lengths.at(-1);
   function partial(f){const distance=total*f,pts=[route[0]];for(let i=1;i<route.length;i++){if(lengths[i]<=distance)pts.push(route[i]);else{const t=(distance-lengths[i-1])/(lengths[i]-lengths[i-1]||1);pts.push([route[i-1][0]+(route[i][0]-route[i-1][0])*t,route[i-1][1]+(route[i][1]-route[i-1][1])*t]);break}}return pts}
   function marker(id,label,color){const p=point(g.nodes[id]);ctx.beginPath();ctx.arc(...p,4,0,Math.PI*2);ctx.shadowColor='#ffb600';ctx.shadowBlur=14;ctx.fillStyle='#ffdf55';ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#172019';ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffdf55';ctx.font='12px sans-serif';ctx.fillText(label,p[0],p[1]-12)}
   function render(t){
    const count=Math.min(r.events.length,Math.floor(Math.max(0,t-1)/8*r.events.length));
    while(visited<count){const e=r.events[visited++];if(e.edge!==null)line(x,edges[e.edge],'#8c5c13',.8)}
    ctx.drawImage(base,0,0);if(t>=12){ctx.fillStyle='rgba(85,28,57,'+(0.38+0.2*Math.exp(-(t-12)*2))+')';ctx.fillRect(0,0,w,h)}ctx.save();ctx.globalAlpha=t>=12?.08:1;ctx.drawImage(explored,0,0);ctx.restore();
    if(t<12){ctx.save();ctx.shadowColor='#ffb600';ctx.shadowBlur=9;for(let j=Math.max(0,count-Math.max(25,Math.floor(r.events.length*.04)));j<count;j++){const e=r.events[j];if(e.edge!==null)line(ctx,edges[e.edge],'#ffd52a',1.4)}ctx.restore()}
    const progress=Math.max(0,Math.min(1,(t-9)/3));
    if(t>=9){const pts=partial(progress);ctx.save();const bloom=t>=12?1+Math.exp(-(t-12)*2):1;ctx.shadowColor='#e98300';ctx.shadowBlur=36*bloom;line(ctx,pts,'#ad60002b',12);ctx.shadowColor='#ffae00';ctx.shadowBlur=22*bloom;line(ctx,pts,'#ffc62a',3.8);ctx.shadowColor='#ffdc37';ctx.shadowBlur=9*bloom;line(ctx,pts,'#ffe679',2.8);ctx.shadowColor='#fff2a3';ctx.shadowBlur=3;line(ctx,pts,'#fff3b0',1.8);ctx.restore()}
    else if(count){const e=r.events[count-1];line(ctx,e.edge===null?[point(g.nodes[e.node])]:edges[e.edge],'#ffe68c',3)}
    marker(from,'A','#c9ee87');marker(to,'B','#aab3ff');ctx.textAlign='left';ctx.fillStyle='#c9ee87';ctx.font='bold 17px sans-serif';ctx.fillText('ROUTELAB / A* PATHFINDING',40,42);ctx.fillStyle='#fff7fb';ctx.font='bold 26px sans-serif';ctx.fillText(title,40,83,w-80);ctx.font='18px sans-serif';ctx.fillText(t<9?'Exploring the street network':t<12?'Tracing the shortest route':'Route found · '+(r.distance/1000).toFixed(2)+' km',40,h-65);ctx.fillStyle='#a9a2a8';ctx.font='14px sans-serif';ctx.fillText('© OpenStreetMap contributors · '+count+' nodes explored',40,h-32);
    return count;
   }
   render(0);stream=canvas.captureStream(30);audio=RouteSound.capture();if(audio)for(const track of audio.stream.getAudioTracks())stream.addTrack(track);
   recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000,audioBitsPerSecond:128000});const chunks=[];
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   recorder.onerror=()=>abort('Encoding failed. Please try again or use another browser.');
   recorder.onstop=()=>{cleanup();if(aborted)return;const blob=new Blob(chunks,{type:'video/mp4'});if(!blob.size){message.textContent='No video was recorded. Please try again.';cancel.textContent='Close';return}url=URL.createObjectURL(blob);download.href=url;download.download=(title.replace(/[^\p{L}\p{N} _-]/gu,'').trim().replace(/\s+/g,'-').slice(0,70)||'routelab')+'-'+(portrait?'9x16':'16x9')+'.mp4';download.hidden=false;$('videoProgress').value=100;message.textContent='MP4 ready · '+w+' × '+h+' · '+duration+' seconds';cancel.textContent='Close'};
   recorder.start(250);RouteSound.start(true);const began=performance.now();
   const frame=now=>{if(!running)return;const t=Math.min(duration,(now-began)/1000),count=render(t);if(t<12)RouteSound.tick(count);if(t>=12&&!thunder){thunder=true;RouteSound.finish()}$('videoProgress').value=t/duration*100;message.textContent='Recording '+Math.round(t/duration*100)+'% · keep this tab visible';if(t>=duration){recorder.stop();return}raf=requestAnimationFrame(frame)};raf=requestAnimationFrame(frame);
  }catch(e){aborted=true;if(recorder&&recorder.state!=='inactive')recorder.stop();cleanup();message.textContent='Export failed: '+e.message;cancel.textContent='Close'}
 };
})();
