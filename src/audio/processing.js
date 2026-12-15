import FFT from 'fft.js';

export const defaults = {
  enabled: true, method: 'Spectral Subtraction', threshold: -30, sensitivity: 0.5,
  strength: 30, colorMap: 'Inferno', dynamicRange: 80, grid: true,
  fftSize: 1024, windowType: 'Hann', windowLength: 25,
  spectralSmoothing: 0.6, temporalSmoothing: 0.4,
};

export function windowWeights(length, type) {
  const base = type === 'Hamming' ? 0.54 : 0.5;
  return Float32Array.from({ length }, (_, i) =>
    base - (1 - base) * Math.cos(2 * Math.PI * i / Math.max(1, length - 1)));
}

function noiseGate(input, rate, settings) {
  const threshold = 10 ** (settings.threshold / 20) * (0.5 + settings.sensitivity);
  const decay = Math.exp(-1 / (0.045 * rate));
  let peak = 0;
  let gain = 1;
  return input.map(sample => {
    peak = Math.max(Math.abs(sample), peak * decay);
    const target = peak < threshold ? 1 - settings.strength / 100 : 1;
    gain += (target - gain) * 0.015;
    return sample * gain;
  });
}

function subtractSpectrum(input, rate, settings) {
  const size = settings.fftSize;
  const length = Math.min(size, Math.round(settings.windowLength * rate / 1000));
  const window = windowWeights(length, settings.windowType);
  const hop = Math.floor(length / 2);
  const fft = new FFT(size);
  const bins = fft.createComplexArray();
  const inverse = fft.createComplexArray();
  const frame = new Float32Array(size);
  const output = new Float32Array(input.length);
  const overlap = new Float32Array(input.length);

  function transform(start) {
    for (let i = 0; i < length; i++) frame[i] = (input[start + i] ?? 0) * window[i];
    fft.realTransform(bins, frame);
  }

  // Use quiet frames spread across the recording to estimate its noise floor.
  const candidates = Array.from({ length: 32 }, (_, i) => {
    const start = Math.floor(Math.max(0, input.length - length) * i / 31);
    let energy = 0;
    for (let j = 0; j < length; j++) energy += (input[start + j] ?? 0) ** 2;
    return { start, energy: energy / length };
  }).sort((a, b) => a.energy - b.energy).slice(0, 5);
  const floor = new Float32Array(size / 2 + 1);
  for (const { start } of candidates) {
    transform(start);
    for (let bin = 0; bin < floor.length; bin++) {
      floor[bin] += Math.hypot(bins[2 * bin], bins[2 * bin + 1]) / candidates.length;
    }
  }

  const strength = settings.strength / 100;
  const intensity = strength * (0.5 + settings.sensitivity) * 10 ** ((settings.threshold + 30) / 40);
  for (let start = -hop; start < input.length; start += hop) {
    transform(start);
    for (let bin = 0; bin < floor.length; bin++) {
      const index = 2 * bin;
      const magnitude = Math.hypot(bins[index], bins[index + 1]);
      const gain = Math.max(1 - strength, 1 - intensity * floor[bin] / (magnitude || 1));
      bins[index] *= gain;
      bins[index + 1] *= gain;
    }
    fft.completeSpectrum(bins);
    fft.inverseTransform(inverse, bins);
    for (let i = Math.max(0, -start); i < length && start + i < input.length; i++) {
      output[start + i] += inverse[2 * i] * window[i];
      overlap[start + i] += window[i] ** 2;
    }
  }
  return output.map((sample, i) => overlap[i] > 0.00001 ? sample / overlap[i] : input[i]);
}

export function processRecording(audio, settings) {
  if (!settings.enabled || settings.strength === 0) return audio;
  const processed = new AudioBuffer({
    numberOfChannels: audio.numberOfChannels, length: audio.length, sampleRate: audio.sampleRate,
  });
  const process = settings.method === 'Noise Gate' ? noiseGate : subtractSpectrum;
  for (let i = 0; i < audio.numberOfChannels; i++) {
    processed.copyToChannel(process(audio.getChannelData(i), audio.sampleRate, settings), i);
  }
  return processed;
}
