export type Color = 'blue' | 'green' | 'white' | 'orange';

const FAMILY: Record<string, Color> = {
  kick: 'orange',
  snare: 'white',
  clap: 'white',
  rim: 'white',
  'hihat-closed': 'blue',
  'hihat-open': 'blue',
  ride: 'blue',
  crash: 'blue',
};

/** Kicks orange, snares and claps white, cymbals blue, everything else green. */
export const colorOf = (instrumentId: string): Color => FAMILY[instrumentId] ?? 'green';
