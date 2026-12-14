// Shared timing for playing a subset ("window") of the data points, so participants can
// step through the sonification point by point or play it from any point.
//
// Erie can't seek inside a stream, so to play from point k (or only point k) we compile a
// spec that contains just those points. Times are computed explicitly into a `t` field with
// an identity time scale, so point k sounds the same whether playback starts at 0 or at k.

export type SonDatum = { index: number, y: number };

/** Inclusive range of data indices to play. */
export type PlayWindow = { start: number, end: number };

// The first point starts 1s into the stream: markers play `offset` s *before* their point,
// and a negative time would fall before the stream starts.
const START_INDEX = 1;

export function resolveWindow(n: number, window?: PlayWindow): PlayWindow {
  if (!window) return { start: 0, end: n - 1 };
  const start = Math.max(0, Math.min(window.start, n - 1));
  const end = Math.max(start, Math.min(window.end, n - 1));
  return { start, end };
}

/**
 * @param n total number of data points, used to clamp the window. Callers must choose `step`
 *          from this full length (not the window's) so a subset sounds like the full playback.
 * @param step seconds between consecutive data points
 */
export function windowTiming(n: number, step: number, window?: PlayWindow) {
  const { start, end } = resolveWindow(n, window);
  const timeOf = (i: number) => (i - start) * step + START_INDEX;

  // Identity scale from 0 so a single point (start === end) doesn't give a degenerate domain.
  const maxTime = timeOf(end);
  const timeScale = { domain: [0, maxTime], range: [0, maxTime], description: 'skip' };

  const inWindow = (i: number) => i >= start && i <= end;

  return {
    start, end, timeOf, timeScale, inWindow,
  };
}

/** Data points in the window, with their play time in `t`. */
export function windowData(sonData: Array<SonDatum>, step: number, window?: PlayWindow) {
  const timing = windowTiming(sonData.length, step, window);

  const values = sonData
    .filter((d) => timing.inWindow(d.index))
    .map((d) => ({ ...d, t: timing.timeOf(d.index) }));
  return { ...timing, values };
}

/** Marker events for the marked points in the window, `offset` s before their point. */
export function windowMarkers(markerIndex: Array<number>, timing: ReturnType<typeof windowTiming>, offset: number) {
  return markerIndex
    .filter(timing.inWindow)
    .map((i) => ({ t: timing.timeOf(i) - 0.5 }));
}
