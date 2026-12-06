// Original uploaded soundtrack plus a non-looping instrumental continuation.
const RouteSound=(()=>{
 let ctx=null,master=null,output=null,enabled=true,volume=.25,active=false,lastTick=0,beat=0,loop=null,nodes=new Set();
 try{enabled=localStorage.getItem('routelab-sound')!=='off'}catch{}
 let referenceBuffer=null,referencePromise=null,referenceNode=null,referenceOffset=0,referenceBegan=0,referencePhase=null,referenceGain=null,lastContinuation=-1;
 // The intro ends before the buildup; the final impact starts at 12.77s.
 const cue=11.3,impactCue=12.77;
 const isReference=()=>document.getElementById('searchTone').value==='reference';
 async function prepare(){unlock();if(!enabled||!ctx||!isReference())return;if(!referencePromise)referencePromise=fetch('audio/reference.m4a').then(r=>{if(!r.ok)throw Error('Reference audio could not load');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>{referenceBuffer=b}).catch(e=>{referencePromise=null;throw e});await referencePromise}
 function referencePlay(offset,tail=false){if(!referenceBuffer||!ctx||!enabled)return;referenceBegan=ctx.currentTime;referencePhase=tail?'tail':'search';if(!tail&&offset>=cue)return;const n=track(ctx.createBufferSource()),g=ctx.createGain();n.buffer=referenceBuffer;n.loop=false;n.connect(g).connect(master);referenceNode=n;referenceGain=g;const duration=tail?referenceBuffer.duration-offset:cue-offset;const now=ctx.currentTime;g.gain.setValueAtTime(tail?1:.0001,now);if(!tail)g.gain.exponentialRampToValueAtTime(1,now+.025);if(!tail){g.gain.setValueAtTime(1,now+Math.max(.03,duration-.6));g.gain.exponentialRampToValueAtTime(.0001,now+duration)}n.start(now,offset,duration);n.stop(now+duration)}
 function continuation(){if(!ctx||!active||referencePhase!=='search')return;const elapsed=referenceOffset+ctx.currentTime-referenceBegan;if(elapsed<cue-.5)return;if(ctx.currentTime-lastContinuation<.65)return;lastContinuation=ctx.currentTime;const t=ctx.currentTime,k=Math.floor((elapsed-cue+.5)/.65),scale=[220,246.94,261.63,293.66,329.63,392,440];const pitch=scale[Math.abs(Math.floor(Math.sin(k*1.4142)*101))%scale.length];tone(pitch,t,1.4,.025);tone(pitch/2,t,1.8,.016);}
 const button=document.getElementById('soundToggle'),slider=document.getElementById('soundVolume');
 function ui(){button.textContent=enabled?'Sound on':'Sound off';button.setAttribute('aria-pressed',String(enabled));slider.disabled=!enabled}
 function unlock(){if(!enabled)return;try{if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC){enabled=false;ui();return}ctx=new AC();master=ctx.createGain();master.gain.value=volume;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=15;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.25;master.connect(limiter);limiter.connect(ctx.destination);output=limiter}ctx.resume().catch(()=>{})}catch{enabled=false;ui()}}
 function track(node){nodes.add(node);node.onended=()=>{nodes.delete(node);node.disconnect()};return node}
 function noise(seconds){const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;return b}
 function stop(){active=false;if(referencePhase==='search'){referenceOffset+=ctx.currentTime-referenceBegan;for(const n of nodes){try{n.stop()}catch{}}nodes.clear();referenceNode=null;referencePhase=null}if(loop){try{loop.stop()}catch{}loop=null}}
 function hush(){stop();referenceNode=null;referencePhase=null;referenceOffset=0;for(const n of nodes){try{n.stop()}catch{}}nodes.clear()}
 function start(restart=false){const offset=restart?0:referenceOffset;hush();referenceOffset=offset;active=true;lastTick=0;beat=0;lastContinuation=-1;if(isReference())referencePlay(offset)}
 function tone(f,t,duration,level,type='sine',end=f){const o=track(ctx.createOscillator()),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(master);o.start(t);o.stop(t+duration+.03)}
 function tick(n){const style=document.getElementById('searchTone').value;if(style==='reference'){continuation();return}if(style==='quiet'||!active||!enabled||!ctx||ctx.state!=='running'||ctx.currentTime-lastTick<(style==='storm'?.16:.23))return;lastTick=ctx.currentTime;const t=ctx.currentTime;
  if(style==='storm'){const notes=[220,261.63,329.63,440,329.63,261.63,392,440],f=notes[beat%notes.length];tone(f,t,.32,.065,'triangle');tone(f*2,t+.06,.4,.018);if(beat%4===0){tone(100,t,.35,.18,'sine',45);tone(55,t,.65,.055)}beat++;}
  else tone(440+[0,55,110,220][n%4],t,.16,.025);
 }
 function thunder(t,duration,level,cutoff){const n=track(ctx.createBufferSource()),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noise(duration);f.type='lowpass';f.frequency.setValueAtTime(cutoff,t);f.frequency.exponentialRampToValueAtTime(90,t+duration-.05);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.012);g.gain.exponentialRampToValueAtTime(level*.3,t+.16);g.gain.exponentialRampToValueAtTime(.0001,t+duration-.02);n.connect(f).connect(g).connect(master);n.start(t);n.stop(t+duration)}
 function finish(){if(!active)return;stop();if(!ctx||!enabled||ctx.state!=='running')return;if(isReference()){referenceOffset=0;referencePlay(impactCue,true);return}const t=ctx.currentTime;
  // Lightning crack, two rolling echoes, sub-bass impact and a resolving chord.
  thunder(t,.26,.75,6500);thunder(t+.06,3.5,.55,1400);thunder(t+.45,2.9,.28,650);
  tone(105,t,2.7,.34,'sine',27);tone(55,t+.3,2.8,.12,'sine',32);
  [220,277.18,329.63,440].forEach((f,i)=>tone(f,t+.18+i*.035,1.8,.035));
 }
 button.onclick=()=>{enabled=!enabled;if(!enabled)hush();else {prepare().then(()=>{if(typeof timer!=='undefined'&&timer)start()}).catch(()=>{button.title='Audio could not load. Try again.'})}try{localStorage.setItem('routelab-sound',enabled?'on':'off')}catch{}ui()};
 slider.oninput=()=>{volume=Number(slider.value);if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.03)};
 for(const id of ['run','quickRun','pause'])document.getElementById(id)?.addEventListener('click',unlock,true);
 for(const id of ['reset','city','import','presets'])document.getElementById(id)?.addEventListener(id==='city'||id==='import'?'change':'click',hush,true);
 document.getElementById('searchTone').addEventListener('change',()=>{hush();prepare().then(()=>{if(typeof timer!=='undefined'&&timer)start()}).catch(()=>{})});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('pagehide',hush);ui();
 function capture(){unlock();if(!ctx||!enabled)return null;const dest=ctx.createMediaStreamDestination();output.connect(dest);return {stream:dest.stream,release(){output.disconnect(dest);dest.stream.getTracks().forEach(t=>t.stop())}}}
 return {start,stop,hush,tick,finish,capture,prepare};
})();
