import { useRef } from 'react';
import { Activity, BookOpen, Code, Trash2, Upload } from 'lucide-react';
import Analysis from './components/Analysis';
import { Button, Player } from './components/Controls';
import Dialogs from './components/Dialogs';
import Settings from './components/Settings';
import Transcript from './components/Transcript';
import { defaults } from './audio/processing';
import useDashboard from './useDashboard';

const PROCESSING_KEYS = ['enabled', 'strength', 'method', 'threshold', 'sensitivity', 'fftSize', 'windowType', 'windowLength'];
const acceptsAudio = 'audio/*,.wav,.mp3,.ogg,.flac,.m4a,.aac,.opus,.aiff';

export default function App() {
  const picker = useRef(null);
  const dropButton = useRef(null);
  const analysisArea = useRef(null);
  const focusAnalysis = () => analysisArea.current?.focus();
  const dashboard = useDashboard(focusAnalysis);
  const { recording, result, playback, settings, busy, dialog, setDialog, load } = dashboard;
  const choose = () => picker.current.click();
  const original = recording?.audio;
  const processed = result?.audio;
  const demo = {
    original: recording?.example,
    processed: recording?.example && result &&
      PROCESSING_KEYS.every(key => result.settings[key] === defaults[key]),
  };

  async function loadAndFocus(file) {
    if (await load(file)) requestAnimationFrame(focusAnalysis);
  }

  function onDragOver(event) {
    if (event.dataTransfer.types.includes('Files')) {
      event.preventDefault();
      event.dataTransfer.dropEffect = busy ? 'none' : 'copy';
    }
  }

  function onDrop(event) {
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    if (!busy) void loadAndFocus(event.dataTransfer.files[0]);
  }

  function onChoose(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (file && !busy) void loadAndFocus(file);
  }

  return (
    <div className="dashboard" onDragOver={onDragOver} onDrop={onDrop}>
      <header className="surface dashboard-header">
        <h1><Activity aria-hidden="true" size={25} />Audio Processing Dashboard</h1>
        <div className="header-actions">
          <Button icon={Upload} tone="primary" ref={dropButton} onClick={() => setDialog('upload')}>Drop File</Button>
          <Button icon={BookOpen} onClick={() => setDialog('documentation')}>Documentation</Button>
          <Button icon={Code} onClick={() => setDialog('examples')}>Examples</Button>
          <Button icon={Trash2} tone="danger" disabled={!original} onClick={() => {
            dashboard.remove();
            dropButton.current?.focus();
          }}>Delete File</Button>
        </div>
      </header>
      <main>
        <input hidden ref={picker} type="file" accept={acceptsAudio} onChange={onChoose} />
        <div ref={analysisArea} tabIndex={-1} aria-label="Audio Analysis">
          <Analysis original={original} processed={processed} settings={settings} playback={playback} demo={demo} busy={busy}>
            {!original && <section className="surface upload-card" aria-labelledby="upload-heading">
              <div className="dialog-heading">
                <h2 id="upload-heading">Drop your audio file here</h2><Upload aria-hidden="true" size={32} />
              </div>
              <p>Choose an audio file to see its waveform and spectrogram.</p>
              <Button tone="primary" onClick={choose}>Choose File</Button>
            </section>}
            <Player original={original} processed={processed} playback={playback} busy={busy} />
          </Analysis>
        </div>
        <Settings values={settings} update={dashboard.update} available={Boolean(original)}
          hasResult={Boolean(result)} open={dashboard.parametersOpen} setOpen={dashboard.setParametersOpen}
          process={dashboard.process} reset={dashboard.reset} advanced={() => setDialog('advanced')} />
        <Transcript ready={Boolean(result)} example={recording?.example} open={dashboard.transcriptOpen}
          onToggle={() => dashboard.setTranscriptOpen(!dashboard.transcriptOpen)} announce={dashboard.setNotice} />
        <p className="notice" role="status">{dashboard.notice}</p>
      </main>
      <Dialogs key={dialog === 'processed' ? 'processing' : dialog} view={dialog}
        onClose={() => setDialog(null)} choose={choose} loadDemo={() => void loadAndFocus()}
        testError={() => dashboard.fileError()} message={dashboard.message} values={settings}
        update={dashboard.update} finish={dashboard.finish} />
    </div>
  );
}
