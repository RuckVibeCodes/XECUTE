/**
 * Sound effects for workout app
 * Uses Web Audio API to generate sounds programmatically
 */

type AudioContextType = typeof AudioContext;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  try {
    const AudioContextClass = window.AudioContext ||
      (window as unknown as { webkitAudioContext: AudioContextType }).webkitAudioContext;
    return new AudioContextClass();
  } catch {
    return null;
  }
}

function createTone(
  context: AudioContext,
  frequency: number,
  duration: number,
  startTime: number,
  volume: number = 0.3,
  type: OscillatorType = 'sine'
) {
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);

  oscillator.frequency.value = frequency;
  oscillator.type = type;

  gainNode.gain.setValueAtTime(volume, startTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}

/**
 * Subtle click sound for set completion
 */
export function playSetCompleteSound() {
  const context = getAudioContext();
  if (!context) return;

  // Subtle double tap
  createTone(context, 800, 0.05, context.currentTime, 0.15);
  createTone(context, 1000, 0.05, context.currentTime + 0.06, 0.1);
}

/**
 * Triumphant sound for PR
 */
export function playPRSound() {
  const context = getAudioContext();
  if (!context) return;

  // Rising fanfare: C, E, G, High C
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    createTone(context, freq, 0.2, context.currentTime + i * 0.12, 0.25);
  });
}

/**
 * Celebratory sound for workout complete
 */
export function playWorkoutCompleteSound() {
  const context = getAudioContext();
  if (!context) return;

  // Victory fanfare
  const melody = [
    { freq: 523, time: 0, dur: 0.15 },      // C
    { freq: 659, time: 0.1, dur: 0.15 },    // E
    { freq: 784, time: 0.2, dur: 0.15 },    // G
    { freq: 1047, time: 0.3, dur: 0.3 },    // High C
    { freq: 784, time: 0.5, dur: 0.15 },    // G
    { freq: 1047, time: 0.6, dur: 0.4 },    // High C (sustained)
  ];

  melody.forEach(note => {
    createTone(context, note.freq, note.dur, context.currentTime + note.time, 0.2);
  });
}

/**
 * Rest timer warning beep
 */
export function playTimerWarningSound() {
  const context = getAudioContext();
  if (!context) return;

  createTone(context, 660, 0.1, context.currentTime, 0.3);
}

/**
 * Rest timer complete sound
 */
export function playTimerCompleteSound() {
  const context = getAudioContext();
  if (!context) return;

  createTone(context, 880, 0.15, context.currentTime, 0.4);
  createTone(context, 880, 0.2, context.currentTime + 0.2, 0.4);
}

/**
 * Error/cancel sound
 */
export function playErrorSound() {
  const context = getAudioContext();
  if (!context) return;

  createTone(context, 200, 0.2, context.currentTime, 0.2, 'sawtooth');
}

/**
 * Tap/button sound
 */
export function playTapSound() {
  const context = getAudioContext();
  if (!context) return;

  createTone(context, 600, 0.03, context.currentTime, 0.1);
}
