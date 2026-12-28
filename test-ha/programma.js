/* Stampa il programma generato dalla guida, per provarlo dentro Chronos vero. Argomento: JSON con i dati. */
const C = require('../guida-solare/src/chronos.js'); console.log(JSON.stringify(C.programma(JSON.parse(process.argv[2]))));
