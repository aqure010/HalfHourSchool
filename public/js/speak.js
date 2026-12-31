// Speaks words of a language course with a voice of the learner's own device, if it has one.
const S = globalThis.speechSynthesis; let lang = null, told = false;
export const setVoice = l => { lang = l; S?.getVoices(); };
const voice = () => { const v = S?.getVoices().filter(x => x.lang.toLowerCase().replace('_', '-').split('-')[0] === lang?.split('-')[0] && !(lang === 'zh' && /hk|mo/i.test(x.lang.slice(2)))) ?? []; return v.find(x => /natural|google|premium|enhanced/i.test(x.name)) ?? v[0]; };
export const canSpeak = () => !!voice();
export function speak(text, missing) {
  const v = voice(); if (!v) { if (!told) { told = true; missing?.('Your device has no voice for this language. You can still use the sounds written in Latin letters.'); } return false; }
  S.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[_.…]{2,}/g, ' ')); u.voice = v; u.lang = v.lang; u.rate = .85; S.speak(u); return true;
}
