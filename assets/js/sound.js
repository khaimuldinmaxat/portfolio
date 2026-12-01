// Звуки сайта: 8-битные, синтезируются в браузере (Web Audio), без аудиофайлов.
// Играют только при html[data-sound="on"] (кнопка в настройках, по умолчанию выкл.).
// Другие скрипты зовут window.sfx('имя'). Набор: on, day, night, blip, tongue, gulp, plop, paperIn, paperOut, bloom.
(() => {
  const root = document.documentElement;
  let ctx = null, master = null;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.12; // тихо: это фон к реплике, а не игра
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  // Браузер разрешает звук только после действия человека. Пробуем запустить сразу при загрузке:
  // Chrome это разрешает, если человек уже нажимал что-то на сайте (например, пришёл с кейса по ссылке).
  // Если не вышло — звук включится с первого касания, клика или нажатия клавиши, даже посреди печати реплики.
  let pref = null; try { pref = localStorage.getItem('sound'); } catch (e) {}
  if (pref !== 'off') audio();
  ['pointerdown', 'touchend', 'keydown'].forEach((e) => window.addEventListener(e, () => { if (root.dataset.sound === 'on') audio(); }, { passive: true }));

  // Один тон: форма волны, частота от→до, длительность, громкость
  function tone(t0, { type = 'square', f = 440, f2 = f, dur = 0.08, vol = 1, attack = 0.004 }) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  // Шелест бумаги: короткий белый шум через полосовой фильтр, частота скользит вверх (листок вылетает) или вниз (убирается)
  let noiseBuf = null;
  function rustle(t0, { from, to, dur = 0.22, vol = 1, delay = 0 }) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = t0 + delay;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(from, t);
    bp.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.02);
  }
  const N = { C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.5, G4: 392 };

  const SOUNDS = {
    // звук включили — две ноты вверх, чтобы было слышно, что заработало
    on: (t) => { tone(t, { f: N.C6, dur: 0.07, vol: 0.6 }); tone(t + 0.08, { f: N.E6, dur: 0.1, vol: 0.6 }); },
    // тема: день — вверх, ночь — вниз
    day: (t) => { tone(t, { type: 'triangle', f: N.G5, dur: 0.09 }); tone(t + 0.09, { type: 'triangle', f: N.C6, dur: 0.14 }); },
    night: (t) => { tone(t, { type: 'triangle', f: N.C6, dur: 0.09 }); tone(t + 0.09, { type: 'triangle', f: N.G5, dur: 0.16 }); },
    // реплика печатается — короткий «бип» со случайной высотой, как разговор в Animal Crossing
    blip: (t) => tone(t, { f: 480 + Math.random() * 120, dur: 0.035, vol: 0.35, attack: 0.002 }),
    // язык вылетает — короткий свист вверх; глоток — «ам» вниз
    tongue: (t) => tone(t, { f: 260, f2: 900, dur: 0.09, vol: 0.5 }),
    gulp: (t) => tone(t, { type: 'triangle', f: 420, f2: 110, dur: 0.14, vol: 0.9 }),
    // кувшинка — капля по воде
    plop: (t) => tone(t, { type: 'sine', f: 950, f2: 260, dur: 0.11, vol: 0.9 }),
    // листок вылетает из кувшинки — шелест вверх; письмо убирается — такой же шелест вниз
    paperIn: (t) => rustle(t, { from: 900, to: 3800, dur: 0.24, vol: 1.6, delay: 0.04 }),
    paperOut: (t) => rustle(t, { from: 3600, to: 800, dur: 0.22, vol: 1.4 }),
    // цветок распустился — арпеджио
    bloom: (t) => [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(t + i * 0.07, { type: 'triangle', f, dur: 0.16, vol: 0.7 })),
  };

  window.sfx = (name) => {
    if (root.dataset.sound !== 'on' || document.hidden || !SOUNDS[name]) return;
    const a = audio();
    if (!a || a.state !== 'running') return;
    SOUNDS[name](a.currentTime + 0.005);
  };

  document.addEventListener('soundchange', (e) => {
    if (!e.detail) return;
    const a = audio();
    if (a) a.resume().then(() => window.sfx('on')).catch(() => {});
  });
  document.addEventListener('themechange', (e) => window.sfx(e.detail === 'dark' ? 'night' : 'day'));
})();
