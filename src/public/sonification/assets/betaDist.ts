import { randomBeta } from 'd3-random';

// standard deviation of the generated values, on the [0, 100] scale
const MIN = 1;
const MAX = 100;

/**
 * Draws `n` values from a Beta distribution scaled to [MIN, MAX] with the given
 * mean and standard deviation (method of moments), then shifts the values so the
 * sample's own average equals `mean` exactly. Values pinned at MIN or MAX stay there.
 */
export function sampleBeta(n: number, mean: number, sd: number): number[] {
    const width = MAX - MIN;

    // shape parameters of a Beta distribution on [MIN, MAX] with mean `mean` and standard deviation `sd`
    const k = ((mean - MIN) * (MAX - mean)) / (sd * sd) - 1;
    const alpha = ((mean - MIN) / width) * k;
    const beta = ((MAX - mean) / width) * k;

    if (!(alpha > 0 && beta > 0)) throw new Error(`both alpha and beta must be greater than zero`,);

    const draw = randomBeta(alpha, beta);
    const data = Array.from({ length: n }, () => Math.round(MIN + draw() * width));

    // shift the values so their average is exactly `mean`; values that hit a bound
    // are clamped and excluded from further shifting, so repeat until the mean matches
    for (let i = 0; i < 100; i += 1) {
        const diff = mean - data.reduce((acc, v) => acc + v, 0) / n;
        if (Math.abs(diff) < 1) break;

        // checks to see how many values can be shifted without pushing them outside range
        const movable = data.filter((v) => (diff > 0 ? v < MAX : v > MIN)).length;
        const shift = (diff * n) / movable;

        for (let i = 0; i < n; i += 1) {
            if (diff > 0 ? data[i] < MAX : data[i] > MIN) {
                data[i] = Math.min(MAX, Math.max(MIN, data[i] + shift));
            }
        }
        console.log(i, data);
    }

    return data;
}