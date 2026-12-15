import FFT from 'fft.js';
import { windowWeights } from './processing';

const WIDTH = 420;
const HEIGHT = 102;
const PALETTES = {
  Inferno: ['#100f27', '#270b53', '#630e71', '#ae2863', '#e9653e', '#f9ab38', '#fcffa4'],
  Viridis: ['#440154', '#443983', '#31688e', '#21918c', '#35b779', '#90d743', '#fde725'],
};

function mixChannels(audio) {
  if (audio.numberOfChannels === 1) return audio.getChannelData(0);
  const mixed = new Float32Array(audio.length);
  for (let channel = 0; channel < audio.numberOfChannels; channel++) {
    const data = audio.getChannelData(channel);
    for (let i = 0; i < data.length; i++) mixed[i] += data[i] / audio.numberOfChannels;
  }
  return mixed;
}

export function waveform(canvas, audio) {
  const samples = mixChannels(audio);
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  const center = height / 2;
  context.clearRect(0, 0, width, height);
  context.strokeStyle = getComputedStyle(canvas).color;
  context.beginPath();
  for (let x = 0; x < width; x++) {
    const start = Math.floor(x * samples.length / width);
    const end = Math.max(start + 1, Math.floor((x + 1) * samples.length / width));
    let low = 0;
    let high = 0;
    for (let i = start; i < end; i++) {
      low = Math.min(low, samples[i]);
      high = Math.max(high, samples[i]);
    }
    context.moveTo(x + 0.5, center - high * center);
    context.lineTo(x + 0.5, center - low * center + 0.25);
  }
  context.stroke();
}

function palette(name) {
  const colors = PALETTES[name].map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  return Array.from({ length: 256 }, (_, i) => {
    const position = i / 255 * (colors.length - 1);
    const left = Math.floor(position);
    const right = Math.min(left + 1, colors.length - 1);
    return colors[left].map((value, channel) =>
      value + (colors[right][channel] - value) * (position - left));
  });
}

export function spectrogram(canvas, audio, settings) {
  const samples = mixChannels(audio);
  const context = canvas.getContext('2d');
  const image = context.createImageData(WIDTH, HEIGHT);
  const size = settings.fftSize;
  const length = Math.min(size, Math.round(settings.windowLength * audio.sampleRate / 1000));
  const fft = new FFT(size);
  const bins = fft.createComplexArray();
  const frame = new Float32Array(size);
  const window = windowWeights(length, settings.windowType);
  const colors = palette(settings.colorMap);
  const previous = new Float32Array(HEIGHT);

  for (let x = 0; x < WIDTH; x++) {
    const start = Math.round(x * samples.length / WIDTH - length / 2);
    for (let i = 0; i < length; i++) frame[i] = (samples[start + i] ?? 0) * window[i];
    fft.realTransform(bins, frame);
    let priorFrequency = 0;
    for (let y = HEIGHT - 1; y >= 0; y--) {
      const bin = Math.round((HEIGHT - 1 - y) / (HEIGHT - 1) * size / 2);
      const magnitude = 4 * Math.hypot(bins[2 * bin], bins[2 * bin + 1]) / length;
      const smooth = magnitude * (1 - settings.spectralSmoothing) + priorFrequency * settings.spectralSmoothing;
      priorFrequency = smooth;
      const level = previous[y] * settings.temporalSmoothing + smooth * (1 - settings.temporalSmoothing);
      previous[y] = level;
      const decibels = 20 * Math.log10(Math.max(level, 1e-8));
      const color = colors[Math.round(255 * Math.max(0, Math.min(1, 1 + decibels / settings.dynamicRange)))];
      image.data.set([...color, 255], 4 * (y * WIDTH + x));
    }
  }
  context.putImageData(image, 0, 0);
}
