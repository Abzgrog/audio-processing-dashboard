export function quietWav(name = 'quiet-tone.wav', seconds = 1) {
  const rate = 16000;
  const length = rate * seconds;
  const wave = Buffer.alloc(44 + length * 2);
  wave.write('RIFF', 0);
  wave.writeUInt32LE(wave.length - 8, 4);
  wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(rate, 24);
  wave.writeUInt32LE(rate * 2, 28);
  wave.writeUInt16LE(2, 32);
  wave.writeUInt16LE(16, 34);
  wave.write('data', 36);
  wave.writeUInt32LE(length * 2, 40);
  for (let i = 0; i < length; i++) {
    wave.writeInt16LE(Math.round(400 * Math.sin(2 * Math.PI * 180 * i / rate)), 44 + 2 * i);
  }
  return { name, mimeType: 'audio/wav', buffer: wave };
}

export const invalidAudio = {
  name: 'broken.wav', mimeType: 'audio/wav', buffer: Buffer.from('this is not a recording'),
};
