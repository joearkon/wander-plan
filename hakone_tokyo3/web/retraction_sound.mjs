import {liftSample, sealPose} from './lift.mjs';

// The warning uses the selected recording. Machinery follows the animation clock.
export function retractionSound(context) {
 let ctx=context, bus, drive, whine, air, noise;
 let warningBuffer, warningLoad, warningVoice;
 function loadWarning(){
  warningLoad??=fetch(new URL('./retraction-warning.wav',import.meta.url))
   .then(response=>{if(!response.ok)throw Error(response.status);return response.arrayBuffer();})
   .then(bytes=>ctx.decodeAudioData(bytes))
   .then(decoded=>{
    // Keep the short breath between calls in the audio loop, independent of frame rate.
    const length=decoded.length+Math.round(.43*decoded.sampleRate);
    warningBuffer=ctx.createBuffer(decoded.numberOfChannels,length,decoded.sampleRate);
    for(let channel=0;channel<decoded.numberOfChannels;channel++)
     warningBuffer.copyToChannel(decoded.getChannelData(channel),channel);
   })
   .catch(()=>{warningLoad=null;});
 }
 function endWarning(){
  if(warningVoice){warningVoice.stop();warningVoice=null;}
 }
 function oscillator(type,hz,output){
  const node=ctx.createOscillator();
  node.type=type;node.frequency.value=hz;node.connect(output);return node;
 }
 function gain(level,output){
  const node=ctx.createGain();node.gain.value=level;node.connect(output);return node;
 }
 function filter(type,hz,output){
  const node=ctx.createBiquadFilter();node.type=type;node.frequency.value=hz;node.connect(output);return node;
 }
 function start(){
  if(!ctx)ctx=new AudioContext();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  loadWarning();
  if(bus)return;
  bus=gain(.56,ctx.destination);
  drive=gain(0,bus);
  whine=oscillator('triangle',53,drive);
  const body=oscillator('sine',97,gain(.54,drive));
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  air=ctx.createBufferSource();air.buffer=noise;air.loop=true;
  air.connect(filter('lowpass',370,gain(.75,drive)));
  // A slow modulation gives the motor weight while it is under load.
  const tremolo=oscillator('sine',6.8,gain(1.9,whine.frequency));
  for(const node of [whine,body,air,tremolo]){node.start();voices.push(node);}
 }
 const voices=[];
 const launches=new Set();
 function launch(){
  if(!ctx||!noise||ctx.state!=='running')return;
  const now=ctx.currentTime,voice=ctx.createBufferSource();
  const envelope=gain(.001,ctx.destination),sweep=filter('bandpass',2200,envelope);
  sweep.Q.value=.62;sweep.frequency.exponentialRampToValueAtTime(290,now+.44);
  envelope.gain.exponentialRampToValueAtTime(.38,now+.018);
  envelope.gain.exponentialRampToValueAtTime(.001,now+.49);
  voice.buffer=noise;voice.connect(sweep);launches.add(voice);
  voice.onended=()=>{launches.delete(voice);voice.disconnect();sweep.disconnect();envelope.disconnect();};
  voice.start(now,.21);voice.stop(now+.5);
 }
 function stop(){
  for(const voice of launches)voice.stop();
  if(!bus)return;
  const now=ctx.currentTime,old=bus;
  endWarning();
  old.gain.setTargetAtTime(.0001,now,.018);
  for(const node of voices.splice(0))node.stop(now+.12);
  air.onended=()=>old.disconnect();
  bus=null;
 }
 function step(before,p){
  if(!bus||p<=before)return;
  const now=ctx.currentTime;
  const descending=liftSample(p,0,2,1).lower>0 && liftSample(p,1,2,1).lower<1;
  if(!descending)endWarning();
  else if(warningBuffer && !warningVoice){
   const voice=ctx.createBufferSource();voice.buffer=warningBuffer;voice.loop=true;
   const volume=gain(.60,bus);voice.connect(volume);warningVoice=voice;
   voice.onended=()=>{voice.disconnect();volume.disconnect();};
   voice.start();
  }
  const mid=liftSample(p,1,3,1).lower;
  const seals=sealPose(p);
  const travel=Math.sin(Math.PI*mid);
  const closing=Math.max(...Object.values(seals).map(k=>Math.sin(Math.PI*k)));
  drive.gain.setTargetAtTime(.32*travel+.17*closing,now,.09);
  whine.frequency.setTargetAtTime(46+20*travel+29*closing,now,.13);
  if(p===1){
   const old=bus;
   for(const node of voices.splice(0))node.stop(now+.8);
   air.onended=()=>old.disconnect();
   bus=null;
  }
 }
 function lock(){
  if(!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime,envelope=gain(.18,ctx.destination);
  const hit=oscillator('triangle',94,envelope);
  hit.frequency.exponentialRampToValueAtTime(38,now+.26);
  envelope.gain.exponentialRampToValueAtTime(.0001,now+.34);
  launches.add(hit);hit.onended=()=>{launches.delete(hit);hit.disconnect();envelope.disconnect();};
  hit.start(now);hit.stop(now+.35);
 }
 return {start,stop,step,launch,lock};
}
