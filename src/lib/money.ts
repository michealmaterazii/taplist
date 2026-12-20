/** FCFA has no minor unit; every amount is a whole number of francs. */
export const fcfa = (n: number) => `${Math.round(n).toLocaleString('en-GB')} F`;
export const num = (n: number) => Math.round(n).toLocaleString('en-GB');
