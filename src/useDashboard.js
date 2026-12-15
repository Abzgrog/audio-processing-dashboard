import { useRef, useState } from 'react';
import { audioUrl, readRecording } from './audio/files';
import { defaults, processRecording } from './audio/processing';
import usePlayback from './audio/usePlayback';

const FILE_ERROR = 'This file could not be read. Choose another audio file and try again.';
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

export default function useDashboard(onResult) {
  const [recording, setRecording] = useState(null);
  const [result, setResult] = useState(null);
  const [settings, setSettings] = useState(defaults);
  const [parametersOpen, setParametersOpen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const autoFinish = useRef(null);
  const playback = usePlayback(setNotice);
  const busy = ['reading', 'processing', 'processed'].includes(dialog);

  function fileError(text = FILE_ERROR) {
    setMessage(text);
    setDialog('error');
  }

  async function load(file) {
    playback.pause();
    setDialog('reading');
    setMessage('Preparing the recording for preview.');
    try {
      const next = await readRecording(file);
      playback.load(audioUrl(next.audio));
      setRecording({ ...next, example: !file });
      setResult(null);
      setSettings(defaults);
      setParametersOpen(true);
      setTranscriptOpen(false);
      setNotice(`${next.name} loaded.`);
      setDialog(null);
      return true;
    } catch (error) {
      fileError(error instanceof Error ? error.message : FILE_ERROR);
      return false;
    }
  }

  function remove() {
    playback.load(undefined);
    setRecording(null);
    setResult(null);
    setParametersOpen(false);
    setTranscriptOpen(false);
    setSettings(defaults);
    setNotice('File removed from the dashboard.');
  }

  function finish() {
    clearTimeout(autoFinish.current);
    setDialog(null);
    setNotice('Processing complete. Original and processed audio are ready to compare.');
    requestAnimationFrame(onResult);
  }

  async function process() {
    playback.pause();
    setParametersOpen(false);
    setTranscriptOpen(false);
    setMessage(settings.enabled ? 'Applying noise reduction. Your comparison will appear shortly.' :
      'Preparing the comparison with noise reduction disabled.');
    setDialog('processing');
    await wait(240);
    try {
      const audio = processRecording(recording.audio, settings);
      playback.select('original', true);
      playback.replace('processed', audioUrl(audio));
      setResult({ audio, settings });
      setMessage('Your comparison is ready.');
      setDialog('processed');
      autoFinish.current = setTimeout(finish, 650);
    } catch {
      setDialog(null);
      setParametersOpen(true);
      setNotice('The audio could not be processed. Adjust the settings and try again.');
    }
  }

  return {
    recording, result, settings, parametersOpen, setParametersOpen, transcriptOpen, setTranscriptOpen,
    dialog, setDialog, message, notice, setNotice, playback, busy, load, remove, fileError, process, finish,
    update: (key, value) => {
      setSettings(previous => ({ ...previous, [key]: value }));
      setNotice('Settings updated. Ready to process.');
    },
    reset: () => {
      setSettings(defaults);
      setNotice('Defaults restored. Ready to process.');
    },
  };
}
