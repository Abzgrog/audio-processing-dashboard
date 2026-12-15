import { ChevronDown, Pause, Play } from 'lucide-react';
import { formatTime } from '../audio/files';

export function Button({ icon: Icon, tone = 'secondary', children, ...props }) {
  return (
    <button type="button" className={`button ${tone}`} {...props}>
      {Icon && <Icon aria-hidden="true" size={16} />}
      {children}
    </button>
  );
}

export function Disclosure({ title, icon: Icon, id, open, onToggle, disabled }) {
  return (
    <button className="disclosure" type="button" aria-expanded={open} aria-controls={id}
      disabled={disabled} onClick={onToggle}>
      {Icon && <Icon aria-hidden="true" size={23} />}
      {title}
      <ChevronDown className="chevron" aria-hidden="true" size={21} />
    </button>
  );
}

export function Player({ original, processed, playback, busy }) {
  const disabled = !original || busy;
  const duration = original?.duration ?? 0;
  const position = Math.min(playback.position, duration);
  const time = original ? `${formatTime(position)} / ${formatTime(duration)}` : '--:-- / --:--';
  return (
    <div className="player" aria-label="Audio player">
      <audio {...playback.audioProps} />
      <Button icon={playback.playing ? Pause : Play} disabled={disabled} onClick={playback.toggle}>
        {playback.playing ? 'Pause' : 'Play'}
      </Button>
      <span className="player-time">{time}</span>
      <input type="range" className="timeline" aria-label="Playback position"
        min="0" max={duration || 1} step="any" value={position} aria-valuetext={time}
        disabled={disabled} onChange={event => playback.seek(Number(event.target.value))}
        style={{ '--progress': `${duration ? 100 * position / duration : 0}%` }} />
      <div className="track-switch" role="group" aria-label="Audio version">
        <button type="button" disabled={disabled} aria-pressed={playback.track === 'original'}
          onClick={() => playback.track !== 'original' && playback.select('original')}>Original</button>
        <button type="button" className="processed-track" disabled={!processed || busy}
          aria-pressed={playback.track === 'processed'}
          onClick={() => playback.track !== 'processed' && playback.select('processed')}>Processed</button>
      </div>
    </div>
  );
}
