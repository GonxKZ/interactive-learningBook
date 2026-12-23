import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expansion-en-linea',
  nombre: 'expansión en línea',
  ingles: 'inlining',
  variantes: ['expandir en línea', 'inlining', 'inline expansion'],
  necesidad:
    'Una función corta puede costar menos que llamarla. Y mientras está al otro lado de una llamada, ningún análisis de los que miran una función sola puede ver lo que hace.',
  definicion:
    'Sustituir una llamada por una copia del cuerpo de la función, con los argumentos en el lugar de los parámetros.',
  frontera:
    'El programa crece con cada copia. La decisión es del compilador, que la toma con reglas aproximadas, y no de la palabra `inline`. Sin ver el cuerpo no se puede hacer, y por eso se para en el borde de cada archivo si no se optimiza al enlazar.',
  falsosAmigos: [
    {
      palabra: 'macro',
      idioma: 'es',
      aclaracion:
        'Una macro copia texto antes de compilar y puede evaluar dos veces un argumento. La expansión en línea copia una función ya entendida, y cada argumento se calcula una vez.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-inline',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una regla sobre definiciones repetidas, y no obliga a expandir nada.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing',
      lugar: '«-finline-small-functions» y «-finline-functions»',
    },
    { recurso: '06-2026-llvm-analysis-and-transform-passes', lugar: '«inline»' },
  ],
});
