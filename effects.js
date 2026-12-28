"use strict";
// Original short feedback tones; PCM WAV media playback first, Web Audio as fallback.
// PCM gain is baked into the clip because iOS does not reliably allow element.volume.
let effectsContext, effectNodes = [], effectAudio, effectJob;
const effectWavs = new Map();
function normalizeEffects(saved = {}) {
  saved ??= {};
  return { correct: saved.correct !== false, stage: saved.stage !== false, daily: saved.daily !== false,
    volume: Number.isFinite(Number(saved.volume)) && saved.volume != null ? Math.min(100, Math.max(0, Number(saved.volume))) : 50 };
}
const effectTones = {
  correct: [[660,0,.13],[880,.16,.23]],
  stage: [[520,0,.15],[660,.19,.15],[780,.38,.29]],
  daily: [[520,0,.17],[660,.21,.17],[780,.42,.17],[1040,.63,.37]]
};
function effectNotes(names, settings) {
  const notes = [];
  let offset = 0;
  for (const name of names) {
    if (!settings[name] || !effectTones[name]) continue;
    notes.push(...effectTones[name].map(([f,t,d])=>[f,t+offset,d]));
    offset += Math.max(...effectTones[name].map(([,t,d])=>t+d))+.15;
  }
  return {notes, seconds:offset};
}
function effectWav(notes, seconds, volume) {
  const key = JSON.stringify([notes,volume]);
  if (effectWavs.has(key)) return effectWavs.get(key);
  const rate = 22050, count = Math.ceil(seconds*rate);
  const bytes = new Uint8Array(44+count*2), view = new DataView(bytes.buffer);
  const tag=(offset,value)=>{for(let i=0;i<value.length;i++)bytes[offset+i]=value.charCodeAt(i);};
  tag(0,"RIFF"); view.setUint32(4,bytes.length-8,true); tag(8,"WAVE");
  tag(12,"fmt "); view.setUint32(16,16,true); view.setUint16(20,1,true);
  view.setUint16(22,1,true); view.setUint32(24,rate,true); view.setUint32(28,rate*2,true);
  view.setUint16(32,2,true); view.setUint16(34,16,true); tag(36,"data"); view.setUint32(40,count*2,true);
  for(const [freq,start,duration] of notes){
    const begin=Math.round(start*rate), end=Math.min(count,begin+Math.round(duration*rate));
    for(let i=begin;i<end;i++){
      const t=(i-begin)/rate;
      const fade=Math.max(0,Math.min(1,t/.012,(duration-t)/.065));
      const envelope=fade*(.66+.34*Math.exp(-4*t));
      const wave=.82*Math.sin(2*Math.PI*freq*t)+.18*Math.sin(2*Math.PI*freq*2*t);
      const sample=view.getInt16(44+i*2,true)+Math.round(wave*envelope*volume*.0063*32767);
      view.setInt16(44+i*2,Math.max(-32767,Math.min(32767,sample)),true);
    }
  }
  let binary="";
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const uri="data:audio/wav;base64,"+btoa(binary);
  if(effectWavs.size>=8)effectWavs.delete(effectWavs.keys().next().value);
  effectWavs.set(key,uri);
  return uri;
}
function unlockEffects() {
  // Native HTMLAudioElement.play is itself called in the user's click/submit handler.
  if (typeof window.Audio === "function") return;
  try {
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context) return;
    effectsContext??=new Context();
    if(effectsContext.state!=="running") effectsContext.resume().catch(()=>{});
  } catch {}
}
function silenceEffectOutput() {
  if (effectAudio) {
    effectAudio.onplaying=effectAudio.onended=effectAudio.onerror=null;
    try {effectAudio.pause();effectAudio.currentTime=0;} catch {}
  }
  for(const node of effectNodes) {try{node.stop();}catch{}}
  effectNodes=[];
}
function stopEffects() {
  const job=effectJob;
  effectJob=undefined;
  if(job)clearTimeout(job.timer);
  silenceEffectOutput();
}
function finishEffect(job, result) {
  if(effectJob!==job)return;
  effectJob=undefined;
  clearTimeout(job.timer);
  silenceEffectOutput();
  job.report?.(result);
  for(const callback of job.callbacks)callback();
}
function afterEffect(callback) {
  if(effectJob) effectJob.callbacks.push(callback);
  else callback();
}
function playEffectSequence(names, rawSettings, report) {
  stopEffects();
  const settings=normalizeEffects(rawSettings);
  const {notes,seconds}=effectNotes(names,settings);
  if(!settings.volume||!notes.length){report?.("muted");return 0;}
  const job={callbacks:[],report,timer:undefined};
  effectJob=job;
  function watchdog(ms,callback){
    clearTimeout(job.timer);
    job.timer=setTimeout(()=>{if(effectJob===job)callback();},ms);
  }
  function fallback(){
    if(effectJob!==job||job.fallback)return;
    job.fallback=true;
    silenceEffectOutput();
    try {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)throw Error("audio unavailable");
      if(!effectsContext||effectsContext.state==="closed")effectsContext=new Context();
      const ctx=effectsContext;
      function begin(){
        if(effectJob!==job)return;
        try {
          if(ctx.state!=="running")throw Error("audio context not running");
          const start=ctx.currentTime+.025;
          for(const [freq,onset,duration] of notes){
            const osc=ctx.createOscillator(),gain=ctx.createGain(),t=start+onset;
            osc.type="sine";osc.frequency.value=freq;
            gain.gain.setValueAtTime(.0001,t);
            gain.gain.exponentialRampToValueAtTime(Math.max(.0002,settings.volume/100*.5),t+.012);
            gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
            osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+duration+.01);
            effectNodes.push(osc);
            osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch{}effectNodes=effectNodes.filter(n=>n!==osc);};
          }
          report?.("playing");
          watchdog(Math.ceil(seconds*1000)+50,()=>finishEffect(job,"ended"));
        } catch {finishEffect(job,"failed");}
      }
      if(ctx.state==="running")begin();
      else {
        watchdog(1800,()=>finishEffect(job,"failed"));
        Promise.resolve(ctx.resume()).then(begin,()=>finishEffect(job,"failed"));
      }
    } catch {finishEffect(job,"failed");}
  }
  if(typeof window.Audio!=="function"){fallback();return Math.ceil(seconds*1000);}
  try{
    effectAudio??=document.getElementById?.("effect-player")||new window.Audio();
    const player=effectAudio;
    player.preload="auto";player.muted=false;
    try{player.volume=1;}catch{}
    player.onplaying=()=>{
      if(effectJob!==job||job.fallback)return;
      report?.("playing");
      watchdog(Math.ceil(seconds*1000)+1200,()=>finishEffect(job,"failed"));
    };
    player.onended=()=>{if(!job.fallback)finishEffect(job,"ended");};
    player.onerror=fallback;
    player.src=effectWav(notes,seconds,settings.volume);
    // Start before yielding to the event loop, while user activation is valid.
    const playback=player.play();
    if(playback?.catch)playback.catch(fallback);
    // Error / interrupted media must not silently block speech or the next task.
    if(!job.fallback&&effectJob===job)watchdog(1500,fallback);
  }catch{fallback();}
  return Math.ceil(seconds*1000);
}
function playEffect(name,settings,report){return playEffectSequence([name],settings,report);}
