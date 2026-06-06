const DEFAULT_MINIMUM_LOADING_MS = 600;

export async function waitForLoadingOverlayPaint() {
  if (typeof window === "undefined") {
    return;
  }

  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

export async function waitForMinimumLoadingTime(
  startedAt: number,
  minimumDurationMs = DEFAULT_MINIMUM_LOADING_MS,
) {
  const elapsed = performance.now() - startedAt;
  const remaining = minimumDurationMs - elapsed;

  if (remaining <= 0) {
    return;
  }

  await new Promise((resolve) => window.setTimeout(resolve, remaining));
}
