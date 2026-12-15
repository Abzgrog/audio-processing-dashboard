import { useRef, useState } from 'react';

export default function usePlayback(onFailure) {
  const element = useRef(null);
  const urls = useRef({});
  const [track, setTrack] = useState('original');
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);

  function seek(value) {
    const audio = element.current;
    if (!audio.hasAttribute('src')) return;
    audio.currentTime = value;
    setPosition(value);
  }

  async function play() {
    try {
      await element.current.play();
    } catch (error) {
      if (error.name !== 'AbortError') onFailure('This recording could not be played.');
    }
  }

  function select(kind, fromStart = false) {
    const audio = element.current;
    const url = urls.current[kind];
    const time = fromStart ? 0 : audio.currentTime;
    const resume = !fromStart && !audio.paused;
    audio.pause();
    if (url) {
      audio.src = url;
      audio.currentTime = time;
      if (resume) void play();
    } else {
      audio.removeAttribute('src');
      audio.load();
    }
    setTrack(kind);
    setPosition(time);
    if (!resume) setPlaying(false);
  }

  function replace(kind, url) {
    if (urls.current[kind]) URL.revokeObjectURL(urls.current[kind]);
    urls.current[kind] = url;
  }

  function load(url) {
    replace('original', url);
    replace('processed', undefined);
    select('original', true);
  }

  return {
    track, position, playing, load, select, seek, replace,
    pause: () => element.current.pause(),
    toggle: () => element.current.paused ? void play() : element.current.pause(),
    audioProps: {
      ref: element,
      preload: 'auto',
      onTimeUpdate: event => setPosition(event.currentTarget.currentTime),
      onPlay: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onEnded: () => setPlaying(false),
    },
  };
}
