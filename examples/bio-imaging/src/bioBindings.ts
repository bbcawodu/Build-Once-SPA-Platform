import type { ColormapLut, SliceViewerSettings } from './bioTypes.ts';
import { MUTATION_PRESETS } from './dnaCodec.ts';

/** Callbacks coordinating slice shader controls, mutation presets, and 100K-base race triggers. */
export interface BioControlCallbacks {
  readonly onSliceLiveUpdate: (regeneratePhantom: boolean) => void;
  readonly onLutChange: (lut: ColormapLut) => void;
  readonly onMutationPreset: (presetId: string) => void;
  readonly onRunBenchmark: (scrollIntoView: boolean) => void;
}

/** Wires WW/WL/Z sliders, colormap LUT tabs, Mutate 1 DNA Letter buttons, and Speed Race actions. */
export function bindBioControls(
  rootEl: HTMLElement,
  settings: SliceViewerSettings,
  cb: BioControlCallbacks,
): void {
  const wwSlider = rootEl.querySelector<HTMLInputElement>('#slider-ww');
  const wlSlider = rootEl.querySelector<HTMLInputElement>('#slider-wl');
  const zSlider = rootEl.querySelector<HTMLInputElement>('#slider-z');

  const onWw = (): void => {
    if (!wwSlider) return;
    const next = Number(wwSlider.value);
    settings.windowWidth = Number.isFinite(next) ? Math.max(1000, next) : 42000;
    const out = rootEl.querySelector('#val-ww');
    if (out) out.textContent = String(settings.windowWidth);
    cb.onSliceLiveUpdate(false);
  };

  const onWl = (): void => {
    if (!wlSlider) return;
    const next = Number(wlSlider.value);
    settings.windowLevel = Number.isFinite(next) ? Math.max(0, next) : 26000;
    const out = rootEl.querySelector('#val-wl');
    if (out) out.textContent = String(settings.windowLevel);
    cb.onSliceLiveUpdate(false);
  };

  const onZ = (): void => {
    if (!zSlider) return;
    const next = Number(zSlider.value);
    settings.sliceZ = Number.isFinite(next) ? Math.min(1, Math.max(0, next)) : 0.5;
    const out = rootEl.querySelector('#val-z');
    if (out) out.textContent = settings.sliceZ.toFixed(2);
    cb.onSliceLiveUpdate(true);
  };

  wwSlider?.addEventListener('input', onWw);
  wwSlider?.addEventListener('change', onWw);
  wlSlider?.addEventListener('input', onWl);
  wlSlider?.addEventListener('change', onWl);
  zSlider?.addEventListener('input', onZ);
  zSlider?.addEventListener('change', onZ);

  rootEl.querySelectorAll<HTMLButtonElement>('[data-lut-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset['lutMode'] as ColormapLut | undefined;
      if (next) cb.onLutChange(next);
    });
  });

  rootEl.querySelectorAll<HTMLButtonElement>('[data-mutation-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset['mutationPreset'] ?? '';
      if (MUTATION_PRESETS.some((p) => p.id === id)) cb.onMutationPreset(id);
    });
  });

  rootEl.querySelector('#btn-run-dna-race')?.addEventListener('click', () => cb.onRunBenchmark(false));
  rootEl.querySelector('#btn-hero-race')?.addEventListener('click', () => cb.onRunBenchmark(true));
}
