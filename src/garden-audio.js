import { createGardenPiano } from './garden-piano.js';

// Sound starts after a visitor interaction.
const BIRD_RECORDING='/audio/garden-birds.ogg';

export function createGardenAudio() {
  let context, master, music, nature, rain, birds, piano, birdPlayer, pianoSource, birdSource, synth;
  let enabled=false, mode='garden', musicLevel=.48, natureLevel=.55, fileUrl=null;
  const noiseSources=[];
  function gain(value,parent) {
    const node=context.createGain();node.gain.value=value;
    if(parent) node.connect(parent);
    return node;
  }
  function connectPiano(url) {
    if(piano){piano.pause();piano.removeAttribute('src');piano.load();pianoSource?.disconnect();}
    piano=new Audio(url);piano.loop=true;piano.preload='auto';
    pianoSource=context.createMediaElementSource(piano);pianoSource.connect(music);
    piano.addEventListener('error',()=>window.dispatchEvent(new CustomEvent('garden-audio-error',{
      detail:'The piano recording could not be played in this browser.'
    })));
  }
  function initialize() {
    if(context) return true;
    const AudioContext=window.AudioContext || window.webkitAudioContext;
    if(!AudioContext) return false;
    try {
      context=new AudioContext();
      master=gain(0,context.destination);
      music=gain(musicLevel,master);nature=gain(natureLevel,master);
      rain=gain(0,nature);birds=gain(.28,nature);
      synth=createGardenPiano(context,music);
      birdPlayer=new Audio(BIRD_RECORDING);birdPlayer.loop=true;birdPlayer.preload='auto';
      birdSource=context.createMediaElementSource(birdPlayer);birdSource.connect(birds);
      // A quiet filtered noise bed adds wind and rain beneath the field recording.
      const noise=context.createBuffer(2,context.sampleRate*5,context.sampleRate);
      for(let channel=0;channel<2;channel++){
        const data=noise.getChannelData(channel);let last=0;
        for(let i=0;i<data.length;i++){
          const white=Math.random()*2-1;last=(last+.025*white)/1.025;
          data[i]=last*3.4+white*.12;
        }
      }
      function noiseLayer(destination,type,frequency,q,volume) {
        const source=context.createBufferSource();source.buffer=noise;source.loop=true;
        const filter=context.createBiquadFilter();filter.type=type;filter.frequency.value=frequency;filter.Q.value=q;
        source.connect(filter);filter.connect(gain(volume,destination));source.start();noiseSources.push(source);
        return filter;
      }
      noiseLayer(nature,'lowpass',470,.6,.19);
      noiseLayer(rain,'highpass',720,.7,.24);
      return true;
    } catch {
      context?.close().catch(()=>{});context=null;return false;
    }
  }
  function levels() {
    if(!context) return;
    const now=context.currentTime;
    master.gain.setTargetAtTime(enabled?1:0,now,.1);
    music.gain.setTargetAtTime(mode==='garden'?musicLevel:0,now,.18);
    nature.gain.setTargetAtTime(natureLevel,now,.18);
    rain.gain.setTargetAtTime(mode==='bench'?1:0,now,.3);
    birds.gain.setTargetAtTime(mode==='bench'?.85:.30,now,.25);
  }
  function play(media) {
    media?.play().catch(error=>{
      // A pause during a scene transition can interrupt an outstanding play request.
      if(error.name!=='AbortError' && error.name!=='NotAllowedError') {
        window.dispatchEvent(new CustomEvent('garden-audio-error',{detail:'An audio file could not be played.'}));
      }
    });
  }
  function playback() {
    if(!context) return;
    if(enabled){
      play(birdPlayer);
      if(mode==='garden' && !piano) synth?.start(); else synth?.stop();
      if(mode==='garden' && piano) play(piano);else piano?.pause();
    }else{
      birdPlayer?.pause();piano?.pause();synth?.stop();
    }
  }
  async function setEnabled(on) {
    if(on && !initialize()) return false;
    enabled=on;
    if(!context) return false;
    levels();playback();
    if(on){
      try {await context.resume();}catch {enabled=false;levels();playback();return false;}
    }
    return enabled;
  }
  function setMode(value) {
    mode=value;levels();playback();
  }
  function setVolumes(m,n) {
    musicLevel=Math.max(0,Math.min(1,m));natureLevel=Math.max(0,Math.min(1,n));levels();
  }
  function loadFile(file) {
    if(!file || !initialize()) return false;
    const old=fileUrl;fileUrl=URL.createObjectURL(file);
    connectPiano(fileUrl);if(old) URL.revokeObjectURL(old);
    playback();return true;
  }
  function useDefault() {
    if(!context && !initialize()) return;
    const old=fileUrl;fileUrl=null;
    piano?.pause();piano?.removeAttribute('src');piano?.load();pianoSource?.disconnect();
    piano=pianoSource=null;
    if(old) URL.revokeObjectURL(old);
    playback();
  }
  function dispose() {
    synth?.stop();piano?.pause();birdPlayer?.pause();pianoSource?.disconnect();birdSource?.disconnect();
    noiseSources.forEach(source=>{try{source.stop();}catch{}});noiseSources.length=0;
    if(fileUrl) URL.revokeObjectURL(fileUrl);
    context?.close().catch(()=>{});
    context=piano=birdPlayer=pianoSource=birdSource=null;fileUrl=null;enabled=false;
  }
  return {setEnabled,setMode,setVolumes,loadFile,useDefault,dispose,
    get enabled(){return enabled;},get mode(){return mode;},get custom(){return Boolean(fileUrl);}};
}
