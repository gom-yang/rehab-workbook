"use strict";
// Self-contained, original short feedback tones. No media or network dependency.
let effectsContext, effectNodes = [];
function normalizeEffects(saved = {}) {
  saved ??= {};
  return { correct: saved.correct !== false, stage: saved.stage !== false, daily: saved.daily !== false,
    volume: Number.isFinite(Number(saved.volume)) && saved.volume != null ? Math.min(100, Math.max(0, Number(saved.volume))) : 50 };
}
function unlockEffects() {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    effectsContext ??= new Context();
    if (effectsContext.state !== "running") effectsContext.resume().catch(()=>{});
  } catch {}
}
function stopEffects() {
  for(const node of effectNodes) { try {node.stop();} catch {} }
  effectNodes = [];
}
const effectTones = {
  correct: [[660,0,.10],[880,.115,.17]],
  stage: [[520,0,.12],[660,.15,.12],[780,.30,.25]],
  daily: [[520,0,.15],[660,.18,.15],[780,.36,.15],[1040,.54,.37]]
};
function playEffectSequence(names, settings) {
  stopEffects();
  if (!settings.volume || !names.some(name=>settings[name])) return 0;
  unlockEffects();
  if (!effectsContext) return 0;
  let offset=0;
  try {
    const ctx=effectsContext, start=ctx.currentTime+.015;
    for(const name of names) {
      if(!settings[name] || !effectTones[name]) continue;
      for(const [freq, onset, duration] of effectTones[name]){
        const osc=ctx.createOscillator(), gain=ctx.createGain(), t=start+offset+onset;
        osc.type="sine";osc.frequency.value=freq;
        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(Math.max(.0002,settings.volume/100*.19),t+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
        osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+duration+.01);
        effectNodes.push(osc);osc.onended=()=>{osc.disconnect();gain.disconnect();effectNodes=effectNodes.filter(n=>n!==osc);};
      }
      offset+=Math.max(...effectTones[name].map(([,o,d])=>o+d))+.15;
    }
    return Math.ceil(offset*1000);
  } catch { return 0; }
}
function playEffect(name, settings) { return playEffectSequence([name], settings); }
