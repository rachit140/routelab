const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const elements={},listeners={};let buffers=0,oscillators=0;const sourceStarts=[];
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
const node=()=>({gain:param(),frequency:param(),Q:param(),connect(){return this},disconnect(){},start(){},stop(){}});
class AudioContext{constructor(){AudioContext.last=this;this.currentTime=1;this.state='running';this.sampleRate=100;this.destination={}}resume(){return Promise.resolve()}createDynamicsCompressor(){return {threshold:{},knee:{},ratio:{},attack:{},release:{},connect(){}}}createGain(){return node()}createBuffer(){buffers++;return {getChannelData:()=>new Float32Array(10)}}decodeAudioData(){return Promise.resolve({duration:18})}createBufferSource(){const n=node();n.start=(...args)=>sourceStarts.push(args);return n}createBiquadFilter(){return node()}createOscillator(){oscillators++;return node()}}
const get=id=>elements[id]??=( {value:id==='searchTone'?'quiet':'.25',setAttribute(){},addEventListener(type,fn){listeners[id]=fn}});
const c=vm.createContext({window:{AudioContext,addEventListener(){}},document:{getElementById:get,addEventListener(){}},fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}),localStorage:{getItem(){},setItem(){}},Math});vm.runInContext(fs.readFileSync('dist/sound.js','utf8'),c);
listeners.run();vm.runInContext('RouteSound.start();RouteSound.tick(2)',c);assert.equal(buffers,0);assert.equal(oscillators,0);
get('searchTone').value='soft';vm.runInContext('RouteSound.tick(3)',c);assert.equal(buffers,0);assert.equal(oscillators,1);
vm.runInContext('RouteSound.finish();RouteSound.finish()',c);assert.equal(buffers,3);assert.equal(oscillators,7);
console.log('PASS: quiet search creates no audio, soft tones use no noise, completion plays once');

get('searchTone').value='storm';vm.runInContext('RouteSound.start();RouteSound.tick(1)',c);assert.equal(buffers,3);assert.equal(oscillators,11);console.log('PASS: cinematic pulse creates pitched layers without a noise loop');

(async()=>{get('searchTone').value='reference';await vm.runInContext('RouteSound.prepare()',c);vm.runInContext('RouteSound.start(true);RouteSound.tick(3)',c);assert.equal(sourceStarts.at(-1)[1],0);const before=buffers;const sources=sourceStarts.length;AudioContext.last.currentTime+=40;vm.runInContext('RouteSound.tick(100);RouteSound.stop();RouteSound.start(false);RouteSound.tick(101)',c);assert.equal(sourceStarts.length,sources,'Long playback and resume must not restart the original music');vm.runInContext('RouteSound.finish();RouteSound.stop()',c);assert.equal(sourceStarts.at(-1)[1],12.77);assert.equal(buffers,before);console.log('PASS: original soundtrack starts at zero and uses original ending without synthetic thunder')})().catch(e=>{console.error(e);process.exitCode=1});
