// @ts-ignore
import { TopLevelSpec } from 'erie-web';
import { PlayWindow, SonDatum, windowData, windowMarkers } from './timing';

const SCALE_TONE = "sine"
const MARKER_TONE = "hithat"
const MIN_DURATION = 0.1;
const MAX_DURATION = 2;
const range = [MIN_DURATION, MAX_DURATION];
const offset = 0.5;

// seconds between consecutive data points: the longest tone plus a gap for the marker
export const durationStep = () => MAX_DURATION + offset;

// `window` limits playback to a range of data points (default: all of them)
export function durationPlot(sonData: Array<SonDatum>, markerIndex: Array<number>, domain: Array<number>, window?: PlayWindow) {
    const timing = windowData(sonData, durationStep(), window);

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
            pitch: { value: 700 },
            loudness: {value: .1},
            duration: {
                field: 'y',
                type: 'quantitative',
                scale: {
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

    const markerData = windowMarkers(markerIndex, timing, offset);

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
                        duration: { value: 0.5 },
                        loudness: { value: 0.4 }
                    }
                }
            ],
            ordering
        } as unknown as TopLevelSpec;
    }

    return spec
}

export function durationScales(domain: Array<number>) {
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
            pitch: {value: 700},
            loudness: {value: .1},
            duration: {
                field: 'y',
                type: 'quantitative',
                scale: {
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
