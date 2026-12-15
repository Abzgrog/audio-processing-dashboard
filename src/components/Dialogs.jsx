import { useLayoutEffect, useRef } from 'react';
import { SlidersVertical, TriangleAlert, Upload } from 'lucide-react';
import { Button } from './Controls';
import { AdvancedSettings } from './Settings';
import { DEMO_NAME } from '../audio/files';

export default function Dialogs({ view, onClose, choose, loadDemo, testError, message, values, update, finish }) {
  if (!view) return null;
  if (view === 'advanced') {
    return (
      <Modal title="Advanced settings" onClose={onClose} compact
        headerAction={<Button onClick={onClose}>Done</Button>}>
        <AdvancedSettings values={values} update={update} />
      </Modal>
    );
  }
  if (view === 'documentation') {
    return (
      <Modal title="Documentation" onClose={onClose}>
        <dl className="documentation">
          <dt>Waveform</dt><dd>Shows how the signal level changes over time.</dd>
          <dt>Spectrogram</dt><dd>Shows how frequencies change over time. Brighter colors indicate more energy.</dd>
          <dt>Original and Processed</dt><dd>Use the same player position to compare the two versions.</dd>
          <dt>Example recording</dt><dd>The default example uses the reference plots from the Figma prototype. Changing display or processing settings can show plots calculated from the audio.</dd>
        </dl>
        <Button onClick={onClose}>Close</Button>
      </Modal>
    );
  }
  if (view === 'examples') {
    return (
      <Modal title="Choose an example" icon={Upload} onClose={onClose}>
        <p>Try a noisy recording or preview what happens when a file can’t be opened.</p>
        <div className="dialog-actions">
          <Button tone="primary" onClick={loadDemo}>{DEMO_NAME}</Button>
          <Button onClick={testError}>Test file error</Button>
          <Button onClick={onClose}>Cancel</Button>
        </div>
      </Modal>
    );
  }
  if (view === 'upload' || view === 'error') {
    const error = view === 'error';
    return (
      <Modal title={error ? 'File Reading Error' : 'Drop your audio file here'}
        icon={error ? TriangleAlert : Upload} error={error} onClose={onClose}>
        <p>{error ? message : 'Choose an audio file to see its waveform and spectrogram.'}</p>
        <div className="dialog-actions">
          <Button tone="primary" onClick={choose}>{error ? 'Choose Another File' : 'Choose File'}</Button>
          <Button onClick={onClose}>{error ? 'Close' : 'Cancel'}</Button>
        </div>
      </Modal>
    );
  }
  const processing = view === 'processing' || view === 'processed';
  return (
    <Modal title={processing ? 'Processing audio…' : 'Reading audio…'} icon={SlidersVertical}>
      <p role="status">{message}</p>
      {processing && <Button tone="primary" disabled={view !== 'processed'} onClick={finish}>View Result</Button>}
    </Modal>
  );
}

function Modal({ title, icon: Icon, onClose, error, compact, headerAction, children }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="dialog-title" className={`dialog ${error ? 'error' : ''} ${compact ? 'compact' : ''}`}
      onCancel={event => {
        event.preventDefault();
        onClose?.();
      }}>
      <div className="dialog-heading">
        <h2 id="dialog-title" tabIndex={-1}>{title}</h2>
        {Icon && <Icon aria-hidden="true" size={32} />}
        {headerAction}
      </div>
      {children}
    </dialog>
  );
}
