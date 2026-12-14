// @ts-ignore
import { TopLevelSpec } from 'erie-web';
import { PlayWindow, SonDatum, windowData, windowMarkers } from './timing';

const SCALE_TONE = "sine"
const MARKER_TONE = "hithat"
const MIN_PITCH = 300;
const MAX_PITCH = 3000;
const range = [MIN_PITCH, MAX_PITCH];
// Perceived pitch grows sub-linearly with frequency. Over 300–3000 Hz the mel scale
// is well approximated pow ≈ 1.5 makes perceived, making pitch roughly linear in the data. 
// With erie's pow scale, f = 300 + 2700·(x/100)^PITCH_EXPONENT; Set to 1 for a linear mapping.
const PITCH_EXPONENT = 1.5;

// seconds between consecutive data points
export const pitchStep = (n: number) => (n < 10 ? 1.5 : .3); // < 10 if it is a value comparison task
export const offsetStep = (n: number) => (n < 10 ? 1 : .2); // < 10 if it is a value comparison task

// `window` limits playback to a range of data points (default: all of them)
export function pitchPlot(sonData: Array<SonDatum>, markerIndex: Array<number>, domain: Array<number>, window?: PlayWindow) {
    const offset = offsetStep(sonData.length);
    const DURATION = pitchStep(sonData.length) - offset;

    const timing = windowData(sonData, DURATION + offset, window);
    const markerData = windowMarkers(markerIndex, timing, offset);

    // shared by both the single-stream and overlay cases, so changes only need to be made here
    const dataStream = {
        data: { values: timing.values },
        tone: {type: SCALE_TONE, continued: false},
        encoding: {
            time: {
                field: 't',
                type: 'quantitative',
                scale: timing.timeScale,
            },
            duration: { value: DURATION },
            pitch: {
                field: 'y',
                type: 'quantitative',
                scale: {
                    type: 'pow',
                    exponent: PITCH_EXPONENT,
                    domain: domain,
                    range: range,
                    band: 1,
                    polarity: 'positive',
                    title: 'y',
                    description: 'skip'
                }
            }
        }
    };
    const config = { skipStartSpeech: true };
    const ordering = [{
        specifier: { role: 'sound', stream: { index: 0 } },
        notify: { beforePlay: false, afterPlay: false }
    }];

    let spec: TopLevelSpec;

    if (markerData.length === 0) {
        // only one dataset is being mapped to audio, so no overlay is needed
        spec = {
            config,
            ...dataStream,
            ordering
        } as unknown as TopLevelSpec;
    } else {
        spec = {
            config,
            overlay: [
                { name: 'data', ...dataStream },
                {
                    name: 'marker',
                    data: { values: markerData },
                    tone: {type: MARKER_TONE, continued: false},
                    encoding: {
                        time: {
                            field: 't',
                            type: 'quantitative',
                            scale: timing.timeScale,
                        },
                        duration: { value: DURATION },
                        loudness: { value: 0.4 }
                    }
                }
            ],
            ordering
        } as unknown as TopLevelSpec;
    }

    return spec
}

export function pitchScales(domain: Array<number>) {
    const data = domain.map((d, i) => ({index: i, y: d}));

    const spec: TopLevelSpec = {
        config: { skipStartSpeech: true },
        data: { values: data },
        tone: {type: SCALE_TONE, continued: false},
        encoding: {
            time: {
                field: 'index',
                type: 'quantitative',
                scale: {length: 1, description: 'skip'},
            },
            pitch: {
                field: 'y',
                type: 'quantitative',
                scale: {
                    type: 'pow',
                    exponent: PITCH_EXPONENT,
                    domain: domain,
                    range: range,
                    polarity: 'positive',
                    description: 'skip'
                }
            }
        },
        ordering: [{
            specifier: { role: 'sound', stream: { index: 0 } },
            notify: { beforePlay: false, afterPlay: false }
        }]
    } as TopLevelSpec;

    return spec
}
