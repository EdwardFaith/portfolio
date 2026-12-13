/* tools/tailwind-sito.config.cjs — le classi Tailwind del sito classico, preparate una volta sola
   (prima le componeva il browser a ogni visita, con il programma di Tailwind scaricato dal CDN).
   La usa tools/build-sito.mjs per scrivere sito/stile.css. */
const path = require('path');
const r = (p) => path.join(__dirname, '..', p);
const mono = ['Consolas', '"Lucida Console"', 'Inconsolata', 'ui-monospace', 'Menlo', 'monospace'];
module.exports = {
  content: [r('sito/app.jsx'), r('sito.html'), r('sito/teatro.js'), r('sito/sigillo.js'), r('museo/radio*.js')],
  theme: { extend: { fontFamily: { sans: mono, serif: mono, mono: mono, display: ['Consolas', '"Lucida Console"', 'Inconsolata', 'monospace'] } } },
};
