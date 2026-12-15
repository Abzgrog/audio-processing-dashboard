import { useEffect, useRef } from 'react';
import { Activity } from 'lucide-react';
import empty from '../assets/empty.svg';
import demoWave from '../assets/demo-original-wave.svg';
import demoSpectrum from '../assets/demo-original-spectrum.svg';
import resultWave from '../assets/demo-processed-wave.svg';
import resultSpectrum from '../assets/demo-processed-spectrum.svg';
import { formatTime } from '../audio/files';
import { spectrogram, waveform } from '../audio/charts';
import { defaults } from '../audio/processing';

const figures = {
  Waveform: { caption: 'Signal level over time', scale: ['dB', '0', '−30'], draw: waveform },
  Spectrogram: { caption: 'Color shows energy at each frequency', scale: ['8', '4', '0'], draw: spectrogram },
};
const SPECTRUM_KEYS = ['colorMap', 'dynamicRange', 'fftSize', 'windowType', 'windowLength', 'spectralSmoothing', 'temporalSmoothing'];

export default function Analysis({ original, processed, settings, playback, demo, busy, children }) {
  const duration = original?.duration ?? 12;
  const common = { duration, settings, playback };
  const waiting = original && (busy ? 'Processing audio…' : 'Run processing to see the result.');
  return (
    <section className="surface analysis" aria-labelledby="analysis-heading">
      <div className="analysis-heading">
        <Activity aria-hidden="true" size={24} />
        <div>
          <h2 id="analysis-heading">Audio Analysis</h2>
          {original && <p>Click a graph or use its arrow keys to move the playhead.</p>}
        </div>
      </div>
      <div className="comparison">
        <ChartCard title="Before Processing" number={1} tone="original" audio={original} demo={demo.original}
          assets={[demoWave, demoSpectrum]} {...common} />
        <ChartCard title="After Processing" number={2} tone="processed" audio={processed} demo={demo.processed}
          assets={[resultWave, resultSpectrum]} status={!processed && waiting} {...common} />
      </div>
      {children}
    </section>
  );
}

function ChartCard({ title, number, tone, audio, demo, assets, status, ...props }) {
  return (
    <section className={`surface chart-card ${tone}`} aria-label={title}>
      <h3><span className="number" aria-hidden="true">{number}</span>{title}</h3>
      {Object.keys(figures).map((kind, i) => (
        <Plot key={kind} kind={kind} name={title} audio={audio} demoAsset={demo && assets[i]}
          status={i === 0 && status} {...props} />
      ))}
      <p className="time-unit">Time (s)</p>
    </section>
  );
}

function Plot({ kind, name, audio, demoAsset, duration, settings, playback, status }) {
  const canvas = useRef(null);
  const { caption, scale, draw } = figures[kind];
  const isSpectrum = kind === 'Spectrogram';
  const defaultSpectrum = SPECTRUM_KEYS.every(key => settings[key] === defaults[key]);
  const useDemoAsset = settings.grid && (!isSpectrum || defaultSpectrum);
  const image = audio ? useDemoAsset && demoAsset : empty;
  useEffect(() => {
    if (canvas.current && audio) draw(canvas.current, audio, settings);
  }, [audio, settings, draw, image]);
  // Very short clips need decimal ticks to keep every mark meaningful.
  const tick = i => Number((duration * i / 6).toFixed(duration < 6 ? 2 : 1));
  const percentage = audio ? playback.position / audio.duration * 100 : 0;

  return (
    <figure className="plot">
      <figcaption>{kind} · {caption}</figcaption>
      <div className="axis" aria-hidden="true">{scale.map(value => <span key={value}>{value}</span>)}</div>
      <div className={`plot-image ${isSpectrum ? 'spectrum' : ''}`}>
        {image && (audio || settings.grid) ? <img src={image} alt="" draggable="false" /> :
          audio && <canvas ref={canvas} width="420" height="102" aria-hidden="true" />}
        {settings.grid && !image && <div className="plot-grid" />}
        {status && <span className="chart-status">{status}</span>}
        {audio && <>
          <span className="playhead" aria-hidden="true" style={{ left: `${percentage}%` }} />
          <input type="range" className="plot-seek" aria-label={`${name} ${kind} position`}
            aria-valuetext={formatTime(playback.position)} min="0" max={duration} step="any"
            value={playback.position} onChange={event => playback.seek(Number(event.target.value))} />
        </>}
      </div>
      {isSpectrum && <span className="axis-unit" aria-hidden="true">kHz</span>}
      <div className="axis-time" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <span key={i}>{tick(i)}</span>)}</div>
    </figure>
  );
}
