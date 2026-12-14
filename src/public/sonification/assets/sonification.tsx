import { useCallback, useEffect, useId, useMemo, useRef, useState} from 'react';
import { Group, Button, Slider, Stack, Text, VisuallyHidden } from '@mantine/core';

// @ts-ignore
import { compileAudioGraph, SequenceStream, TopLevelSpec, ConfigInterface } from 'erie-web';
import { pitchPlot, pitchScales, pitchStep } from './erie/01-pitch';
import { geigerPlot, geigerScales, geigerStep } from './erie/02-geiger';
import { volumePlot, volumeScales, volumeStep } from './erie/03-volume';
import { durationPlot, durationScales, durationStep } from './erie/04-duration';
import { speechPlot, speechScales } from './erie/05-speech';
import { playGeigerTone } from "./erie/geiger";
import { PlayWindow } from './erie/timing';

const AUDIO_PLOTS = {
    pitch: pitchPlot,
    tapping: geigerPlot,
    loudness: volumePlot,
    duration: durationPlot,
    speech: speechPlot
} as const;

const AUDIO_SCALES = {
    pitch: pitchScales,
    tapping: geigerScales,
    loudness: volumeScales,
    duration: durationScales,
    speech: speechScales,
} as const;

// Seconds between consecutive data points, used to move the slider along during playback.
// Speech has no fixed step (speaking time varies), so it follows erie's speech events instead.
const AUDIO_STEPS: Record<Mapping, ((n: number) => number) | null> = {
    pitch: pitchStep,
    tapping: geigerStep,
    loudness: volumeStep,
    duration: durationStep,
    speech: null,
};

// let isSequencePlaying = false

const MIN_DATA = 0;
const MAX_DATA = 100;
const DOMAIN = [MIN_DATA, MAX_DATA];

// the first data point plays this many seconds into a stream (see erie/timing.ts)
const FIRST_POINT_AT = 1;
const PROGRESS_INTERVAL_MS = 100;

// Only one audio plot may play at a time; holds the stop function of the one playing.
let stopActivePlot: (() => Promise<void>) | null = null;

// Compiles a spec into a stream that is safe to pla
async function createErieStream(spec: TopLevelSpec, options: ConfigInterface = {baseUrl: import.meta.env.BASE_URL}) {
    const stream = await compileAudioGraph(spec, options) as SequenceStream;
    return stream;
}

export type Mapping = keyof typeof AUDIO_PLOTS; // "pitch" | "tapping" | "loudness" | "duration" | "speech"

// `indicators` holds the indices of the data points preceded by a marker sound;
// leave it out (or pass []) to play the data without any markers
export default function AudioPlot({data, mapping, indicators = [], label = "Play"} : {
    data: Array<number>,
    mapping: Mapping,
    indicators?: Array<number>,
    label?: string
}) {
    const n = data.length;
    const lastIndex = Math.max(n - 1, 0);
    const marks = useMemo(() => data.map((_, i) => ({ value: i, label: String(i + 1) })), [data]);
    const sliderHintId = useId();

    const streamRef = useRef<SequenceStream | null>(null);
    // cancels the running playback; once aborted, a playback must not touch the state
    const abortRef = useRef<AbortController | null>(null);
    // removes the event listener of the current playback
    const clearProgressRef = useRef<(() => void) | null>(null);
    
    const [status, setStatus] = useState('');
    const [current, setCurrent] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [hasListened, setHasListened] = useState(false);

    // Both overlay streams share the same time domain/range so the marker
    // stream's events line up with the corresponding bar in the data stream.
    const sonData = useMemo(() => data.map((y, i) => ({index: i, y})), [data]);

    // resets the slider position
    const clearProgress = useCallback(() => {
        clearProgressRef.current?.();
        clearProgressRef.current = null;
    }, []);

    // Moves the slider along with the audio of points [start, end] until `signal` is aborted.
    const trackProgress = useCallback((signal: AbortSignal, { start, end }: PlayWindow) => {
        const step = AUDIO_STEPS[mapping];
        const setIfCurrent = (i: number) => {
            if (!signal.aborted) setCurrent(Math.min(i, end));
        };

        if (step === null) {
            // speech: erie fires one speech event per spoken value (empty labels are skipped)
            let spoken = 0;
            const onSpeech = () => {
                setIfCurrent(start + spoken);
                spoken += 1;
            };
            document.body.addEventListener('erieOnPlaySpeech', onSpeech);
            clearProgressRef.current = () => document.body.removeEventListener('erieOnPlaySpeech', onSpeech);
        } else {
            const stepSeconds = step(n);
            const t0 = performance.now();
            const timer = setInterval(() => {
                const elapsed = (performance.now() - t0) / 1000 - FIRST_POINT_AT;
                if (elapsed >= 0) setIfCurrent(start + Math.floor(elapsed / stepSeconds));
            }, PROGRESS_INTERVAL_MS);
            clearProgressRef.current = () => clearInterval(timer);
        }
    }, [mapping, n]);

    // Releases everything tied to the plot's current stream without cancelling the playback or touching `isPlaying`
    // playSpec can use it while starting a new playback.
    const releasePlayback = useCallback(async () => {
        clearProgress();
        const stream = streamRef.current;
        streamRef.current = null;
        await stream?.stopQueue();
        window.speechSynthesis?.cancel();
        // erie may hand one more utterance to the browser right after the first cancel
        setTimeout(() => window.speechSynthesis?.cancel(), 50);
    }, [clearProgress]);

    // Cancels the running playback and stops whatever this plot is playing.
    const stopAudio = useCallback(async () => {
        // marks the playback as cancelled and drops the cancelled controller
        abortRef.current?.abort();
        abortRef.current = null;

        await releasePlayback();

        if (stopActivePlot === stopAudio) stopActivePlot = null;
        setIsPlaying(false);
    }, [clearProgress]);

    // Plays `spec`, interrupting anything already playing. Resolves to true if it played to the end.
    const playSpec = useCallback(async (makeSpec: () => TopLevelSpec, span?: PlayWindow) => {
        // Cancel the previous playback and register this one before the first await, so a call
        // arriving while we wait below cancels this one in turn.
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const { signal } = controller;

        // Release the previous playback
        if (stopActivePlot !== stopAudio) await stopActivePlot?.();
        await releasePlayback();

        stopActivePlot = stopAudio;        
        setIsPlaying(true);

        const stream = await createErieStream(makeSpec());
        streamRef.current = stream;
        const audioQueue = await stream.prerender();

        if (signal.aborted) return false;
        if (span) trackProgress(signal, span);
        try {
            await stream.playQueue();
        } finally {
            if (!signal.aborted) {
                clearProgress();
                streamRef.current = null;
                abortRef.current = null;
                if (stopActivePlot === stopAudio) stopActivePlot = null;
                setIsPlaying(false);
            }
        }

        return !signal.aborted;
    }, [stopAudio, releasePlayback, trackProgress, clearProgress]);

    // plays the whole stream
    const play = async () => {
        setCurrent(0);
        setStatus('Playing');
        const finished = await playWindow({ start: 0, end: lastIndex });
        if (finished) {
            // back to the first point, ready for exploring with the slider
            setCurrent(0);
            if (hasListened) {
                setStatus('Finished');
            } else {
                setHasListened(true);
                setStatus('Finished. You can now use the slider to play individual data points.');
            }
        }
    };

    const playWindow = useCallback((span: PlayWindow) => playSpec(
        () => AUDIO_PLOTS[mapping](sonData, indicators, DOMAIN, span),
        span,
    ), [playSpec, mapping, sonData, indicators]);


    const playScales = async () => {
        const spec = await AUDIO_SCALES[mapping]([MIN_DATA, MAX_DATA]);
        const stream = await createErieStream(spec);
        streamRef.current = stream;

        const audioQueue = await stream.prerender();
        await stream.playQueue();
    };

    const stop = async () => {
        await stopAudio();
        setStatus(`Stopped at point ${current + 1} of ${n}`);
    };

    // plays only point i (slider moves)
    const playPoint = (i: number) => {
        setCurrent(i);
        setStatus(`Point ${i + 1} of ${n}`);
        playWindow({ start: i, end: i });
    };

    return (
        <Stack gap="lg" mb={20}>
        <Group justify="center">
            <Button onClick={isPlaying ? stop : play}>{isPlaying ? 'Stop' : label}</Button>
            <VisuallyHidden role="status" aria-live="polite">{status}</VisuallyHidden>
            <Button onClick={playScales} variant="light">Play Scales</Button>
        </Group>
        <Slider
                min={0}
                max={lastIndex}
                step={1}
                value={current}
                // move the thumb while dragging, but only play once it is released
                onChange={setCurrent}
                onChangeEnd={playPoint}
                marks={marks}
                label={(i) => `Point ${i + 1}`}
                thumbLabel="Data point"
                thumbValueText={(i) => `Point ${i + 1} of ${n}`}
                thumbProps={hasListened ? undefined : { 'aria-describedby': sliderHintId }}
                disabled={!hasListened || n === 0}
            />
        <Text id={sliderHintId} size="sm" c="dimmed" style={{ visibility: hasListened ? 'hidden' : 'visible' }}>
            Play the full sonification once to enable the slider.
        </Text>
        </Stack>
    );
}   