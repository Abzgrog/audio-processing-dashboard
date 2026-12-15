import demoUrl from '../assets/voice-with-background-noise.mp3';

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_SECONDS = 120;
export const DEMO_NAME = 'Voice with Background Noise';
export const DEMO_TRANSCRIPT = 'This is a short voice recording with background noise. Compare the original with the processed version.';

export async function readRecording(file) {
  if (file?.size > MAX_FILE_BYTES) {
    throw new Error('Choose an audio file smaller than 25 MB.');
  }
  const bytes = file ? await file.arrayBuffer() : await fetch(demoUrl).then(async response => {
    if (!response.ok) throw new Error('The example recording is unavailable.');
    return response.arrayBuffer();
  });
  const decoder = new OfflineAudioContext(1, 1, 16000);
  let audio;
  try {
    audio = await decoder.decodeAudioData(bytes);
  } catch {
    throw new Error('This file could not be read. Choose another audio file and try again.');
  }
  if (audio.duration > MAX_SECONDS) {
    throw new Error('Choose an audio file up to 2 minutes long.');
  }
  return { audio, name: file?.name ?? DEMO_NAME };
}

export function audioUrl(audio) {
  const { numberOfChannels: channels, length, sampleRate } = audio;
  const samples = Array.from({ length: channels }, (_, i) => audio.getChannelData(i));
  const data = new ArrayBuffer(44 + length * channels * 2);
  const view = new DataView(data);
  const text = (offset, value) => new Uint8Array(data, offset, value.length).set(new TextEncoder().encode(value));
  const word = (offset, value) => view.setUint16(offset, value, true);
  const integer = (offset, value) => view.setUint32(offset, value, true);

  text(0, 'RIFF');
  integer(4, data.byteLength - 8);
  text(8, 'WAVEfmt ');
  integer(16, 16);
  word(20, 1);
  word(22, channels);
  integer(24, sampleRate);
  integer(28, sampleRate * channels * 2);
  word(32, channels * 2);
  word(34, 16);
  text(36, 'data');
  integer(40, data.byteLength - 44);

  let offset = 44;
  for (let frame = 0; frame < length; frame++) {
    for (const channel of samples) {
      const sample = Math.max(-1, Math.min(1, channel[frame]));
      view.setInt16(offset, sample * 32767, true);
      offset += 2;
    }
  }
  return URL.createObjectURL(new Blob([data], { type: 'audio/wav' }));
}

export function formatTime(seconds) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map(value => String(value).padStart(2, '0')).join(':');
}
