import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tiempo-de-vida',
  nombre: 'tiempo de vida',
  ingles: 'lifetime',
  variantes: ['tiempos de vida', 'lifetimes', 'parámetro de tiempo de vida'],
  necesidad:
    'Una función recibe dos referencias y devuelve una. Quien la llama tiene que saber de cuál ha salido, para no destruir ese valor mientras use el resultado, y no puede mirar dentro de la función.',
  definicion:
    "El conjunto de puntos del programa en los que una referencia tiene que servir. En una firma se le pone un nombre con apóstrofo, como `'a`, y dos sitios con el mismo nombre quedan atados. Lo que se devuelve con `'a` sale de lo que se recibió con `'a`.",
  frontera:
    'No se mide en segundos ni existe al ejecutar. Escribirlo no hace que nada dure más, porque los valores se siguen destruyendo donde les toca. Solo sirve para que el compilador compare.',
  falsosAmigos: [
    {
      palabra: 'lifetime',
      idioma: 'en',
      aclaracion:
        'En C y en C++ es la vida de un objeto, desde que se crea hasta que se destruye. En Rust es de la referencia que lo mira, y tiene que caber dentro de la otra.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'La página del manual dice de dónde sale el puntero que devuelve una función y hasta cuándo sirve. El compilador no lo sabe.',
    },
    cpp: {
      noExiste:
        'Se explica en la documentación. Algunos compiladores tienen atributos propios para avisar de casos sencillos.',
    },
    java: {
      noExiste: 'Un objeto dura mientras se pueda llegar a él, así que no hace falta decir hasta cuándo.',
    },
    python: {
      noExiste: 'Un objeto dura mientras se pueda llegar a él, así que no hace falta decir hasta cuándo.',
    },
    rust: {
      como: 'Lo tiene cualquier referencia. Se escribe solo cuando la firma no deja claro de dónde sale lo que devuelve.',
      codigo: "fn la_primera<'a>(a: &'a str, b: &str) -> &'a str",
    },
    cuda: { noExiste: 'Es C++, y además hay que saber si un puntero sirve en la CPU o en la GPU.' },
  },
  vecinos: [
    {
      termino: 'prestamo',
      vinculo: 'presupone',
      explicacion: 'Un tiempo de vida dice dónde tiene que seguir en pie un préstamo.',
    },
    {
      termino: 'tiempo-de-vida-no-lexico',
      vinculo: 'presupone',
      explicacion: 'Es la manera de calcularlo dentro de una función, siguiendo los caminos y no las llaves.',
    },
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que se tendría si una referencia se pudiera usar fuera de ese conjunto de puntos.',
    },
  ],
  citas: [
    { recurso: '10-2026-rustonomicon-print', lugar: '«Lifetimes»' },
    { recurso: '10-2017-rfc-2094-nll', lugar: '«What is a lifetime?»' },
  ],
});
