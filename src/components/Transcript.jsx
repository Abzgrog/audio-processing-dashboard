import { Check, Copy, Download, FileText } from 'lucide-react';
import { Button, Disclosure } from './Controls';
import { DEMO_TRANSCRIPT } from '../audio/files';

export default function Transcript({ ready, example, open, onToggle, announce }) {
  const available = ready && example;
  const status = ready ? 'Available for the example recording only' : 'Available after processing';

  async function copy() {
    try {
      await navigator.clipboard.writeText(DEMO_TRANSCRIPT);
      announce('Transcript copied.');
    } catch {
      announce('Copy failed. Download the transcript instead.');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([DEMO_TRANSCRIPT], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'transcript.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Transcript downloaded.');
  }

  return (
    <section className="surface accordion transcript" aria-label="Transcription">
      <div className="accordion-bar">
        <Disclosure title="Transcription" icon={FileText} id="transcript" open={open}
          onToggle={onToggle} disabled={!available} />
        <div className="accordion-actions">
          {available ? <>
            <Check aria-label="Transcript available" role="img" size={20} />
            <Button icon={Copy} onClick={copy}>Copy</Button>
            <Button icon={Download} onClick={download}>Download</Button>
          </> : <span className="muted">{status}</span>}
        </div>
      </div>
      <div id="transcript" className="transcript-text" hidden={!open || !available}>
        <span className="muted">00:00–00:12</span>
        <p>{DEMO_TRANSCRIPT}</p>
      </div>
    </section>
  );
}
