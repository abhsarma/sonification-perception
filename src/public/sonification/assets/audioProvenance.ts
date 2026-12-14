import { useCallback, useState } from 'react';
import { Registry } from '@trrack/core';
import { UseTrrack } from '../../../store/types';

/** What the participant did with the audio plot. */
export type AudioAction = 'init' | 'play' | 'stop' | 'seek' | 'playScales' | 'finished';

export interface AudioInteraction {
  action: AudioAction;
  /** selected data point (0-based) after the action */
  index: number;
}

export interface AudioPlotState extends AudioInteraction {
  /** number of times any audio was started (play, seek, previous/next, scales) */
  playCount: number;
}

export type RecordAudioInteraction = (action: AudioAction, index: number) => void;

const STARTS_AUDIO: AudioAction[] = ['play', 'seek', 'playScales'];

const ACTION_LABELS: Record<AudioAction, (point: number) => string> = {
  init: () => 'Initialize',
  play: (p) => `Play from point ${p}`,
  stop: (p) => `Stop at point ${p}`,
  seek: (p) => `Seek to point ${p}`,
  playScales: () => 'Play scales',
  finished: (p) => `Finished at point ${p}`,
};

/** Trrack definition for the audio plot's interactions. */
export function audioProvenance() {
  const registry = Registry.create();

  // explicit generics: Trrack otherwise infers the payload type as the whole state
  const interact = registry.register<
    'audioInteraction', string, AudioInteraction, unknown, AudioPlotState
  >('audioInteraction', (state: AudioPlotState, value: AudioInteraction) => {
    state.action = value.action;
    state.index = value.index;
    if (STARTS_AUDIO.includes(value.action)) state.playCount += 1;
    return state;
  });

  const initialState: AudioPlotState = { action: 'init', index: 0, playCount: 0 };

  return { registry, initialState, actions: { interact } };
}

/**
 * Records the audio plot's interactions in the stimulus's provenance, so reVISit stores each
 * one (with its timestamp) for analysis and replay. Call once per stimulus and pass the result
 * to `<AudioPlot recordInteraction={...} />`. Use it for a single AudioPlot per trial: a stimulus
 * has one provenance graph, so several plots would share (and mix) the same history.
 */
export function useAudioProvenance(useTrrack: UseTrrack): RecordAudioInteraction {
  const [definition] = useState(audioProvenance);
  const trrack = useTrrack({ registry: definition.registry, initialState: definition.initialState });

  return useCallback((action: AudioAction, index: number) => {
    trrack.apply(ACTION_LABELS[action](index + 1), definition.actions.interact({ action, index }));
  }, [trrack, definition]);
}
