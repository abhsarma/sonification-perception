// @ts-ignore
import { TopLevelSpec } from 'erie-web';
import { PlayWindow, SonDatum, windowData, windowMarkers } from './timing';

// const SCALE_TONE = "triangle"
// name of the sampled instrument built from geiger.tsx's click
const TAP_TONE = "geiger"
const MARKER_TONE = "hithat"
const MIN_TAPS = 1;
const MAX_TAPS = 100;
const range = [MIN_TAPS, MAX_TAPS];
// tap speed = y taps per TAP_SECONDS (i.e. y / TAP_SECONDS taps per second)
const TAP_SECONDS = 5;
// how long each value actually taps for, at that speed.
// Erie's `band` is the tapping duration and is independent of the speed set by `range`.
const SOUND_SECONDS = 2;
// silence between consecutive values; the marker sound plays in this gap
const GAP_SECONDS = 1;
// seconds from the start of one value to the start of the next
const STEP_SECONDS = SOUND_SECONDS + GAP_SECONDS;
// the marker starts this long before its value (so it fills the gap)
const offset = GAP_SECONDS;
// gap between taps, as a fraction of a tap's length
const PAUSE_RATE = 0.5;
// erie-web's default cap on a single tap's length (MAX_TAPPING_DUR)
const ERIE_MAX_TAPPING_LENGTH = 0.3;

// Erie prefixes sample URLs with the baseUrl passed to compileAudioGraph, so this is relative to
// BASE_URL (public/). Regenerate the file with `node scripts/make-geiger-sample.mjs`.
// Erie only reads `sampling` from the top level of the spec (not from inside an overlay item).
const sampling = [{
    name: TAP_TONE,
    sample: { mono: 'audio_sample/geiger.wav' }
}];

// seconds between consecutive data points
export const geigerStep = () => STEP_SECONDS;

// `window` limits playback to a range of data points (default: all of them)
export function geigerPlot(
    sonData: Array<SonDatum>,
    markerIndex: Array<number>,
    domain: Array<number>,
    window?: PlayWindow
) {
    // const sonData2 = [
    //     {"index": 0, "y": 70},
    //     {"index": 1, "y": 85},
    //     {"index": 2, "y": 99},
    //     {"index": 3, "y": 10},
    //     {"index": 4, "y": 40},
    // ]
    // // test data for now — switch back to `sonData` here
    const plotData = sonData;
    const timing = windowData(plotData, geigerStep(), window);

    // Erie sizes each tap from the largest value in the data it is given:
    //   tappingUnit = band / (maxTaps + (maxTaps - 1) * pauseRate), capped at maxTappingLength,
    //   where maxTaps = speed * band = y * SOUND_SECONDS / TAP_SECONDS.
    // When only a subset of points is played (slider), that would make the taps longer than in
    // the full playback, so cap it at the unit of the *full* data to keep the sounds identical.
    const maxTaps = Math.round(Math.max(...plotData.map(d => d.y)) * SOUND_SECONDS / TAP_SECONDS);
    const fullTappingUnit = SOUND_SECONDS / (maxTaps + (maxTaps - 1) * PAUSE_RATE);
    const maxTappingLength = Math.min(fullTappingUnit, ERIE_MAX_TAPPING_LENGTH);

    // shared by both the single-stream and overlay cases, so changes only need to be made here
    const dataStream = {
        data: { values: timing.values },
        tone: {type: 'geiger', continued: false},
        encoding: {
            time: {
                field: 't',
                type: 'quantitative',
                scale: timing.timeScale,
            },
            // tapSpeed range is in taps/second and band is the tapping duration (s), so
            // #taps = speed * band = y * SOUND_SECONDS / TAP_SECONDS
            tapSpeed: {
                field: 'y',
                type: 'quantitative',
                scale: {
                    domain: domain,
                    range: domain.map(d => d / TAP_SECONDS),
                    band: SOUND_SECONDS,
                    title: 'y',
                    description: 'skip',
                    pauseRate: PAUSE_RATE,
                    maxTappingLength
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
            sampling,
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
            sampling,
            ordering
        } as unknown as TopLevelSpec;
    }

    return spec
}

// plays the domain endpoints with the same geiger sample and tap mapping as geigerPlot
export function geigerScales(domain: Array<number>) {
    const data = domain.map((d, i) => ({index: i, y: d}));
    const timeLength = data.length;

    // one STEP_SECONDS slot per value so the tapping windows don't overlap
    const timeDomain: [number, number] = [0, timeLength - 1];
    const timeRange: [number, number] = [0, STEP_SECONDS * (timeLength - 1)];

    const spec = {
        config: { skipStartSpeech: true },
        data: { values: data },
        tone: {type: TAP_TONE, continued: false},
        encoding: {
            time: {
                field: 'index',
                type: 'quantitative',
                scale: {domain: timeDomain, range: timeRange, length: timeLength, description: 'skip'},
            },
            tapSpeed: {
                field: 'y',
                type: 'quantitative',
                scale: {
                    domain: domain,
                    range: domain.map(d => d / TAP_SECONDS),
                    band: SOUND_SECONDS,
                    description: 'skip',
                    pauseRate: PAUSE_RATE
                }
            }
        },
        sampling,
        ordering: [{
            specifier: { role: 'sound', stream: { index: 0 } },
            notify: { beforePlay: false, afterPlay: false }
        }]
    } as unknown as TopLevelSpec;

    return spec
}
