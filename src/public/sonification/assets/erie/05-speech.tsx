// @ts-ignore
import { TopLevelSpec } from 'erie-web';

const MARKER_TONE = "hithat"
const MARKER_LOUDNESS = 0.4;
// length of the (possibly silent) tone between spoken values; doubles as the gap between values
const TONE_DURATION = 0.4;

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
// The empty label on row 0 is skipped by erie.
export function speechPlot(sonData: Array<{index: number, y: number}>, markerIndex: Array<number>) {
    const n = sonData.length;

    const SPEECH_SPEED = n < 10 ? 1.5 : 2; // < 10 if it is a value comparison task
    const DURATION = n < 10 ? 1 : .3; // < 10 if it is a value comparison task
    const offset = DURATION * 0.5;

    const timeDomain = [0, n - 1];
    // subtracting `offset` from index 0 could lead to a time before the stream starts so push the range out
    const timeRange = [0, n - 1].map(d => d*DURATION + 1);

    const rows = Array.from({ length: n + 1 }, (_, j) => ({
        index: j,
        label: j === 0 ? '' : formatValue(sonData[j - 1].y),
        marker: j < n && markerIndex.includes(j) ? 1 : 0
    }));

    const spec = {
        config: { skipStartSpeech: true, "speechRate": SPEECH_SPEED },
        data: { values: rows },
        tone: { type: MARKER_TONE, continued: false },
        encoding: {
            time: {
                field: 'index',
                type: 'quantitative',
                scale: {domain: timeDomain, range: timeRange, description: 'skip' },
            },
            speechBefore: { field: 'label', type: 'nominal' },
            loudness: {
                field: 'marker',
                type: 'quantitative',
                scale: { domain: [0, 1], range: [0, MARKER_LOUDNESS], description: 'skip' }
            },
            duration: { value: TONE_DURATION }
        },
        ordering
    } as unknown as TopLevelSpec;

    return spec;
}

export function speechScales(domain: Array<number>) {
    const rows = domain.map((d, i) => ({ index: i, label: formatValue(d) }));

    const spec = {
        config: { skipStartSpeech: true },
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
            duration: { value: TONE_DURATION }
        },
        ordering
    } as unknown as TopLevelSpec;

    return spec;
}
