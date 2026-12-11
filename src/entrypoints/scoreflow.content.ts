declare global {
  function SetScoreFlowZoom(canvas: HTMLCanvasElement, zl: number, zr: number): void;
  interface HTMLCanvasElement {
    _labs?: {
      ctx: CanvasRenderingContext2D;
      zl: number;
      zr: number;
      settings: { padding: { left: number; right: number; } };
    };
  }
}

export default defineContentScript({
  matches: ['https://ch.tetr.io/u/*/league'],
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    window.addEventListener('wheel', (e) => {
      const canvas = e.target;
      if (!(canvas instanceof HTMLCanvasElement) || canvas.dataset.tagged !== "scoreflow" || !canvas._labs) { return; }

      e.stopPropagation();
      e.preventDefault();

      const l = canvas._labs;

      let { deltaX, deltaY } = e;
      if (e.shiftKey && deltaX === 0) { deltaX = deltaY; deltaY = 0; }

      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        const width = l.zr - l.zl;
        const zl = Math.max(0, Math.min(1 - width, l.zl + deltaX / (canvas.width - l.settings.padding.left - l.settings.padding.right) * width));
        SetScoreFlowZoom(canvas, zl, zl + width);
        return;
      }

      const pointed = Math.max(0, Math.min(1, (e.offsetX - l.settings.padding.left) / (canvas.width - l.settings.padding.left - l.settings.padding.right)));
      const pointedZ = l.zl + (l.zr - l.zl) * pointed;
      const currentLeftDistance = pointedZ - l.zl;
      const currentRightDistance = l.zr - pointedZ;
      const amt = Math.exp(deltaY / 400);
      const wantedLeftDistance = currentLeftDistance * amt;
      const wantedRightDistance = currentRightDistance * amt;
      const zl = Math.max(0, pointedZ - wantedLeftDistance);
      const zr = Math.min(1, pointedZ + wantedRightDistance);
      if (zr - zl > 1e-7) { SetScoreFlowZoom(canvas, zl, zr); }
    }, { capture: true, passive: false });
  },
});
