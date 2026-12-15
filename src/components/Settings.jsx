import { Button, Disclosure } from './Controls';

const methods = ['Spectral Subtraction', 'Noise Gate'];
const colorMaps = ['Inferno', 'Viridis'];

export default function Settings({ values, update, available, hasResult, open, setOpen, process, reset, advanced }) {
  return (
    <section className={`surface accordion ${open ? 'is-open' : ''}`} aria-label="Parameter Control">
      <div className="accordion-bar">
        <Disclosure title="Parameter Control" id="parameters" open={open} disabled={!available}
          onToggle={() => setOpen(!open)} />
        {open && <div className="accordion-actions">
          <Button onClick={reset}>Reset to Default</Button>
          <Button tone="primary" onClick={process}>{hasResult ? 'Process Again' : 'Process Audio'}</Button>
        </div>}
      </div>
      <div className="settings-grid" id="parameters" hidden={!open}>
        <fieldset className="settings-card surface">
          <legend className="visually-hidden">Noise Reduction</legend>
          <h3 aria-hidden="true">Noise Reduction</h3>
          <Switch label="Enable Noise Reduction" value={values.enabled} update={value => update('enabled', value)} />
          <Select label="Method" options={methods} value={values.method} disabled={!values.enabled}
            update={value => update('method', value)} />
          <div className="settings-pair">
            <Range label="Threshold" value={values.threshold} min={-60} max={0} unit=" dB"
              disabled={!values.enabled} update={value => update('threshold', value)} />
            <Range label="Sensitivity" value={values.sensitivity} min={0} max={1} step={0.05} digits={2}
              disabled={!values.enabled} update={value => update('sensitivity', value)} />
          </div>
          <Range label="Reduction Strength" value={values.strength} min={0} max={100} unit="%"
            disabled={!values.enabled} update={value => update('strength', value)} />
        </fieldset>
        <fieldset className="settings-card surface">
          <legend className="visually-hidden">Display Options</legend>
          <h3 aria-hidden="true">Display Options</h3>
          <Select label="Color Map" options={colorMaps} value={values.colorMap}
            update={value => update('colorMap', value)} />
          <Range label="Dynamic Range" value={values.dynamicRange} min={20} max={110} unit=" dB"
            update={value => update('dynamicRange', value)} />
          <Switch label="Show Grid Lines" value={values.grid} update={value => update('grid', value)} />
        </fieldset>
        <Button onClick={advanced}>Advanced settings</Button>
      </div>
    </section>
  );
}

export function AdvancedSettings({ values, update }) {
  return (
    <fieldset className="surface settings-card">
      <legend className="visually-hidden">Analysis Settings</legend>
      <h3 aria-hidden="true">Analysis Settings</h3>
      <div className="settings-pair">
        <Select label="FFT Size" options={[1024, 2048]} value={values.fftSize}
          update={value => update('fftSize', Number(value))} />
        <Select label="Window Type" options={['Hann', 'Hamming']} value={values.windowType}
          update={value => update('windowType', value)} />
      </div>
      <Range label="Window Length" value={values.windowLength} min={10} max={70} unit=" ms"
        update={value => update('windowLength', value)} />
      <Range label="Spectral Smoothing" value={values.spectralSmoothing} min={0} max={1} step={0.05}
        digits={2} update={value => update('spectralSmoothing', value)} />
      <Range label="Temporal Smoothing" value={values.temporalSmoothing} min={0} max={1} step={0.05}
        digits={2} update={value => update('temporalSmoothing', value)} />
    </fieldset>
  );
}

function Select({ label, options, value, update, disabled }) {
  return (
    <label className="select-field">
      {label}<select value={value} disabled={disabled} onChange={event => update(event.target.value)}>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function Range({ label, value, min, max, step = 1, unit = '', digits = 0, update, disabled }) {
  const display = `${value.toFixed(digits)}${unit}`;
  return (
    <label className="range-field">
      <span>{label}</span><span className="range-value" aria-hidden="true">{display}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={display}
        disabled={disabled} onChange={event => update(Number(event.target.value))}
        style={{ '--progress': `${100 * (value - min) / (max - min)}%` }} />
    </label>
  );
}

function Switch({ label, value, update }) {
  return (
    <label className="switch">
      {label}
      <input type="checkbox" role="switch" checked={value} onChange={event => update(event.target.checked)} />
    </label>
  );
}
