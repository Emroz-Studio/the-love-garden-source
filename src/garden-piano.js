// An original, lightweight piano-like accompaniment synthesized in the browser.
// No external recordings or samples are required.
export function createGardenPiano(context, output) {
  const chords = [
    [48, 55, 60, 64, 67], [45, 52, 57, 60, 64],
    [41, 48, 55, 60, 64], [43, 50, 55, 59, 62]
  ];
  const pattern = [0, 2, 3, 4, 2, 3, 4, 2];
  const beat = .31;
  let timer, nextTime = 0, step = 0;
  function note(midi, time, strength) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(strength, time + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + 1.65);
    envelope.connect(output);
    [1, 2, 3, 4].forEach((harmonic, index) => {
      const oscillator = context.createOscillator(), partial = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency * harmonic * (1 + index * .0007);
      partial.gain.value = [1, .24, .085, .035][index];
      oscillator.connect(partial); partial.connect(envelope);
      oscillator.start(time); oscillator.stop(time + 1.7);
      oscillator.onended = () => { oscillator.disconnect(); partial.disconnect(); };
    });
    setTimeout(() => envelope.disconnect(), Math.max(0, (time - context.currentTime + 1.8) * 1000));
  }
  function schedule() {
    while (nextTime < context.currentTime + .24) {
      const chord = chords[Math.floor(step / pattern.length) % chords.length];
      note(chord[pattern[step % pattern.length]], nextTime, step % 4 === 0 ? .055 : .035);
      nextTime += beat; step++;
    }
  }
  return {
    start() {
      if (timer) return;
      nextTime = context.currentTime + .06;
      schedule(); timer = setInterval(schedule, 100);
    },
    stop() { if (timer) clearInterval(timer); timer = null; },
  };
}
