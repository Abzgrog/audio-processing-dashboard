import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import { invalidAudio, quietWav } from './audio-fixture';

const transcript = 'This is a short voice recording with background noise. Compare the original with the processed version.';
const test = base.extend({
  pageErrors: [async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

async function loadExample(page) {
  await page.getByRole('button', { name: 'Examples', exact: true }).click();
  await page.getByRole('button', { name: 'Voice with Background Noise' }).click();
  await expect(page.getByRole('button', { name: 'Process Audio' })).toBeVisible();
}

async function runProcessing(page, button = 'Process Audio') {
  await page.getByRole('button', { name: button, exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Processing audio…');
  await expect(page.getByRole('button', { name: 'Processed', exact: true })).toBeEnabled();
}

function signalPeak(page) {
  return page.locator('audio').evaluate(async ({ src }) => {
    const decoder = new OfflineAudioContext(1, 1, 16000);
    const bytes = await fetch(src).then(response => response.arrayBuffer());
    const signal = await decoder.decodeAudioData(bytes);
    return signal.getChannelData(0).slice(8000).reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Audio Processing Dashboard');
});

test('empty controls and documentation work by keyboard', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Delete File' })).toBeDisabled();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Drop File' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Documentation');
  await expect(dialog.getByText('Original and Processed')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Documentation' })).toBeFocused();
});

test('example plays, seeks, switches versions and exports its transcript', async ({ page, context, browserName }) => {
  await loadExample(page);
  await expect(page.getByRole('button', { name: 'Processed', exact: true })).toBeDisabled();
  const wave = page.getByRole('slider', { name: 'Before Processing Waveform position' });
  await wave.focus();
  await wave.press('End');
  await expect(page.getByRole('slider', { name: 'Playback position' })).toHaveAttribute('aria-valuetext', /00:12/);
  await wave.press('Home');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  const audio = page.locator('audio');
  await expect.poll(() => audio.evaluate(element => element.currentTime)).toBeGreaterThan(0.1);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await runProcessing(page);
  await expect.poll(() => page.locator('.plot-image img').evaluateAll(images =>
    images.filter(image => image.naturalWidth === 596 && image.naturalHeight === 102).length)).toBe(4);
  const assetNames = await page.locator('.plot-image img').evaluateAll(images => images.map(image => image.src));
  expect(assetNames).toEqual([
    expect.stringContaining('demo-original-wave'), expect.stringContaining('demo-original-spectrum'),
    expect.stringContaining('demo-processed-wave'), expect.stringContaining('demo-processed-spectrum'),
  ]);
  await page.getByRole('button', { name: 'Processed', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Processed', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const timeline = page.getByRole('slider', { name: 'Playback position' });
  await timeline.focus();
  await timeline.press('ArrowRight');
  const position = await audio.evaluate(element => element.currentTime);
  await page.getByRole('button', { name: 'Original', exact: true }).click();
  await expect.poll(() => audio.evaluate(element => element.currentTime)).toBeCloseTo(position, 1);
  await page.getByRole('button', { name: 'Transcription', exact: true }).click();
  await expect(page.getByText(transcript)).toBeVisible();
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copy', exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(transcript);
  }
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('transcript.txt');
  expect(await readFile(await download.path(), 'utf8')).toBe(transcript);
  await page.getByRole('button', { name: 'Delete File' }).click();
  await expect(page.getByRole('heading', { name: 'Drop your audio file here' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Drop File' })).toBeFocused();
});

test('file error can recover through retry and keeps a previous good recording', async ({ page }) => {
  const picker = page.locator('input[type="file"]');
  await picker.setInputFiles(invalidAudio);
  await expect(page.getByRole('dialog')).toHaveAccessibleName('File Reading Error');
  const selection = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose Another File' }).click();
  await (await selection).setFiles(quietWav());
  await expect(page.getByRole('status')).toHaveText('quiet-tone.wav loaded.');
  await picker.setInputFiles(invalidAudio);
  await expect(page.getByRole('dialog')).toHaveAccessibleName('File Reading Error');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Examples', exact: true }).click();
  await page.getByRole('button', { name: 'Test file error' }).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('File Reading Error');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('upload picker validates file size and duration', async ({ page }) => {
  await page.getByRole('button', { name: 'Drop File' }).click();
  const selection = page.waitForEvent('filechooser');
  await page.getByRole('dialog').getByRole('button', { name: 'Choose File' }).click();
  await (await selection).setFiles(quietWav('long.wav', 121));
  await expect(page.getByRole('dialog')).toContainText('Choose an audio file up to 2 minutes long.');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  const data = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    const bytes = new Uint8Array(25 * 1024 * 1024 + 1);
    transfer.items.add(new File([bytes], 'large.wav', { type: 'audio/wav' }));
    return transfer;
  });
  await page.getByRole('heading', { name: 'Drop your audio file here' }).dispatchEvent('drop', { dataTransfer: data });
  await expect(page.getByRole('dialog')).toContainText('Choose an audio file smaller than 25 MB.');
});

test('dropped audio uses real signal data and noise gate reduces the output', async ({ page }) => {
  const fixture = quietWav('dropped.wav');
  const data = await page.evaluateHandle(({ bytes, name }) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(bytes)], name, { type: 'audio/wav' }));
    return transfer;
  }, { bytes: [...fixture.buffer], name: fixture.name });
  const target = page.getByRole('heading', { name: 'Drop your audio file here' });
  await target.dispatchEvent('dragover', { dataTransfer: data });
  await target.dispatchEvent('drop', { dataTransfer: data });
  await expect(page.getByRole('status')).toHaveText('dropped.wav loaded.');
  await expect(page.locator('canvas')).toHaveCount(2);
  await page.getByRole('combobox', { name: 'Method' }).selectOption('Noise Gate');
  await page.getByRole('slider', { name: 'Reduction Strength' }).press('End');
  await runProcessing(page);
  await expect(page.locator('canvas')).toHaveCount(4);
  await expect(page.getByText('Available for the example recording only')).toBeVisible();
  const original = await signalPeak(page);
  await page.getByRole('button', { name: 'Processed', exact: true }).click();
  expect(await signalPeak(page)).toBeLessThan(original * 0.1);
});

test('spectral subtraction reduces a steady tone while bypass preserves it', async ({ page }) => {
  await page.locator('input[type="file"]').setInputFiles(quietWav());
  const original = await signalPeak(page);
  await page.getByRole('slider', { name: 'Reduction Strength' }).press('End');
  await page.getByRole('slider', { name: 'Sensitivity' }).press('End');
  await page.getByRole('slider', { name: 'Threshold' }).press('End');
  await runProcessing(page);
  await page.getByRole('button', { name: 'Processed', exact: true }).click();
  expect(await signalPeak(page)).toBeLessThan(original * 0.3);
  await page.getByRole('button', { name: 'Parameter Control', exact: true }).click();
  await page.getByRole('switch', { name: 'Enable Noise Reduction' }).uncheck();
  await runProcessing(page, 'Process Again');
  await page.getByRole('button', { name: 'Processed', exact: true }).click();
  expect(await signalPeak(page)).toBe(original);
});

test('settings drive the plots and can be reset and applied again', async ({ page }) => {
  await loadExample(page);
  const strength = page.getByRole('slider', { name: 'Reduction Strength' });
  await strength.press('ArrowRight');
  await expect(strength).toHaveAttribute('aria-valuetext', '31%');
  await page.getByRole('combobox', { name: 'Color Map' }).selectOption('Viridis');
  await page.getByRole('slider', { name: 'Dynamic Range' }).press('ArrowLeft');
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.getByRole('switch', { name: 'Show Grid Lines' }).uncheck();
  await expect(page.locator('canvas')).toHaveCount(2);
  await page.getByRole('button', { name: 'Advanced settings', exact: true }).click();
  await page.getByRole('combobox', { name: 'FFT Size' }).selectOption('2048');
  await page.getByRole('combobox', { name: 'Window Type' }).selectOption('Hamming');
  await page.getByRole('slider', { name: 'Window Length' }).press('End');
  await page.getByRole('slider', { name: 'Spectral Smoothing' }).press('Home');
  await page.getByRole('slider', { name: 'Temporal Smoothing' }).press('Home');
  await page.getByRole('button', { name: 'Done' }).click();
  await runProcessing(page);
  await page.getByRole('button', { name: 'Parameter Control', exact: true }).click();
  await page.getByRole('switch', { name: 'Enable Noise Reduction' }).uncheck();
  await expect(strength).toBeDisabled();
  await runProcessing(page, 'Process Again');
  await page.getByRole('button', { name: 'Parameter Control', exact: true }).click();
  await page.getByRole('button', { name: 'Reset to Default' }).click();
  await expect(strength).toHaveAttribute('aria-valuetext', '30%');
  await expect(page.getByRole('switch', { name: 'Show Grid Lines' })).toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Color Map' })).toHaveValue('Inferno');
  await page.getByRole('button', { name: 'Advanced settings', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'FFT Size' })).toHaveValue('1024');
});

test('desktop, mobile, result and error states pass automated accessibility checks', async ({ page }) => {
  const audit = async () => {
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
  };
  await audit();
  await page.setViewportSize({ width: 320, height: 740 });
  await loadExample(page);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const cards = page.getByRole('region', { name: /Before Processing|After Processing/ });
  expect((await cards.nth(1).boundingBox()).y).toBeGreaterThan((await cards.nth(0).boundingBox()).y);
  await audit();
  await runProcessing(page);
  await audit();
  await page.locator('input[type="file"]').setInputFiles(invalidAudio);
  await expect(page.getByRole('dialog')).toHaveAccessibleName('File Reading Error');
  await audit();
});
