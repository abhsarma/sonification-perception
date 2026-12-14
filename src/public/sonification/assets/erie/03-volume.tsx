// @ts-ignore
import { TopLevelSpec } from 'erie-web';
import { PlayWindow, SonDatum, windowData, windowMarkers } from './timing';

const SCALE_TONE = "sine"
const MARKER_TONE = "hithat"
const MIN_VOLUME = 0.01;
const MAX_VOLUME = 0.9;
const range = [MIN_VOLUME, MAX_VOLUME];

// seconds between consecutive data points
const offset = 1;
export const volumeStep = (n: number) => (n < 10 ? 1.5 : .3); // < 10 if it is a value comparison task
export const offsetStep = (n: number) => (n < 10 ? 1 : .2); // < 10 if it is a value comparison task

// `window` limits playback to a range of data points (default: all of them)
export function volumePlot(sonData: Array<SonDatum>, markerIndex: Array<number>, domain: Array<number>, window?: PlayWindow) {
    const offset = offsetStep(sonData.length);
    const DURATION = volumeStep(sonData.length) - offset;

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
            pitch: {value: 1000},
            duration: { value: DURATION },
            loudness: {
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

export function volumeScales(domain: Array<number>) {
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
            pitch: {value: 1000},
            loudness: {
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
