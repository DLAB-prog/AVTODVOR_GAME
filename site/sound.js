'use strict';

const gameSound = (() => {
  const preference = 'avtodvor.sound.enabled';
  const cues = {
    message: [[880, 0, 0.095, 0.023], [1175, 0.065, 0.13, 0.019]],
    click: [[510, 0, 0.045, 0.018]],
    purchase: [[523, 0, 0.12, 0.047], [784, 0.082, 0.17, 0.042]],
    sale: [[587, 0, 0.10, 0.04], [392, 0.071, 0.15, 0.035]]
  };
  let context;
  let enabled = true;
  try {
    enabled = localStorage.getItem(preference) !== 'false';
  } catch {
    // Sound settings still work for this session.
  }

  function play(cue) {
    if (!enabled || document.hidden || !context || context.state !== 'running') return;
    try {
      const start = context.currentTime;
      for (const [frequency, offset, duration, volume] of cues[cue]) {
        const note = context.createOscillator();
        const gain = context.createGain();
        const time = start + offset;
        note.type = 'sine';
        note.frequency.value = frequency;
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(volume, time + 0.007);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        note.connect(gain).connect(context.destination);
        note.start(time);
        note.stop(time + duration);
        note.onended = () => {
          note.disconnect();
          gain.disconnect();
        };
      }
    } catch {
      // Audio feedback must never interrupt a game action.
    }
  }

  async function click() {
    if (!enabled || document.hidden) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      context ??= new Audio();
      if (context.state !== 'running') await context.resume();
      play('click');
    } catch {
      // Unavailable audio stays silent.
    }
  }

  document.addEventListener('click', event => {
    if (!event.isTrusted) return;
    const button = event.target.closest?.('button, [role="button"]');
    if (!button || button.matches(':disabled, [aria-disabled="true"]') || button.id === 'soundToggle') return;
    void click();
  }, true);

  function bindToggle(button) {
    const update = () => {
      button.setAttribute('aria-pressed', String(enabled));
      button.textContent = enabled ? 'Звуки игры · вкл.' : 'Звуки игры · выкл.';
    };
    update();
    button.onclick = () => {
      enabled = !enabled;
      update();
      try {
        localStorage.setItem(preference, String(enabled));
      } catch {
        // Keep the new setting in memory.
      }
      if (enabled) void click();
    };
  }

  return {play, bindToggle};
})();
