// @ts-ignore
import { TopLevelSpec } from 'erie-web';
import { PlayWindow, SonDatum, resolveWindow } from './timing';

const MARKER_TONE = "hithat"

const ordering = [{
    specifier: { role: 'sound', stream: { index: 0 } },
    notify: { beforePlay: false, afterPlay: false }
}];

const formatValue = (y: number) => String(Math.round(y));

// Reads each data value aloud using erie's `speechBefore` channel (Web Speech API).
// `speechAfter` is not used because erie drops it for non-repeated streams.
//
// The marker must sound *before* the marked value, but `speechBefore` speaks before its own
// row's tone. So the rows are shifted by one: row j speaks value j-1 and then plays the
// marker for value j (silent if value j is not marked):
//   [marker 0] -> "v0" -> [marker 1] -> "v1" -> ... -> "v(n-1)" -> [silent]
// The empty label on the first row is skipped by erie.
//
// `window` limits playback to a range of data points (default: all of them). For a window
// [start, end] the rows are start..end+1: row `start` only plays the marker for `start`, and
// row end+1 only speaks value `end`.
export function speechPlot(sonData: Array<SonDatum>, markerIndex: Array<number>, _domain?: Array<number>, window?: PlayWindow) {
    const n = sonData.length;
    const { start, end } = resolveWindow(n, window);

    const SPEECH_SPEED = n < 10 ? 1.5 : 3; // < 10 if it is a value comparison task
    const DURATION = n < 10 ? .5 : .1; // < 10 if it is a value comparison task

    const rows = Array.from({ length: end - start + 2 }, (_, k) => {
        const j = start + k;
        return {
            // identity time scale below, starting 1 s in like the other mappings
            t: k * DURATION + 1,
            label: j === start ? '' : formatValue(sonData[j - 1].y),
            marker: j <= end && markerIndex.includes(j) ? 1 : 0
        };
    });
    const maxTime = rows[rows.length - 1].t;

    const spec = {
        config: { skipStartSpeech: true, "speechRate": SPEECH_SPEED },
        data: { values: rows },
        tone: { type: MARKER_TONE, continued: false },
        encoding: {
            time: {
                field: 't',
                type: 'quantitative',
                scale: { domain: [0, maxTime], range: [0, maxTime], description: 'skip' },
            },
            speechBefore: { field: 'label', type: 'nominal' },
            loudness: {
                field: 'marker',
                type: 'quantitative',
                scale: { domain: [0, 1], range: [0, 0.4], description: 'skip' }
            },
            duration: { value: DURATION }
        },
        ordering
    } as unknown as TopLevelSpec;

    return spec;
}

export function speechScales(domain: Array<number>) {
    const rows = domain.map((d, i) => ({ index: i, label: formatValue(d) }));

    const SPEECH_SPEED = 1.5;
    const DURATION = .5;

    const spec = {
        config: { skipStartSpeech: true, "speechRate": SPEECH_SPEED },
        data: { values: rows },
        tone: { type: MARKER_TONE, continued: false },
        encoding: {
            time: {
                field: 'index',
                type: 'quantitative',
                scale: { timing: 'relative', description: 'skip' },
            },
            speechBefore: { field: 'label', type: 'nominal' },
            loudness: { value: 0 },
            duration: { value: DURATION }
        },
        ordering
    } as unknown as TopLevelSpec;

    return spec;
}
