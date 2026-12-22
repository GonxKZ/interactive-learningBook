import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'microcodigo',
  nombre: 'microcódigo',
  ingles: 'microcode',
  variantes: ['microcode'],
  necesidad:
    'Construir con puertas una instrucción que copia un bloque entero de memoria es caro, y un error en el dibujo no se puede corregir en un chip ya vendido.',
  definicion:
    'Programa guardado dentro del procesador que lleva a cabo una instrucción complicada como una serie de pasos más sencillos. El sistema operativo puede cargar una revisión nueva al arrancar.',
  frontera:
    'En los procesadores de hoy, la mayoría de las instrucciones no pasa por él. Y una actualización no puede arreglarlo todo: lo que está hecho solo con puertas se queda como salió de la fábrica.',
  falsosAmigos: [
    {
      palabra: 'firmware',
      idioma: 'en',
      aclaracion:
        'Es cualquier programa que viene grabado en un aparato, como el que arranca la placa base. El microcódigo es el que hay dentro del procesador, por debajo de las instrucciones.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'microoperacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'El microcódigo es el programa; las microoperaciones son lo que sale de él y lo que se ejecuta.',
    },
    {
      termino: 'cisc',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un repertorio complejo es más fácil de construir con microcódigo, pero son dos decisiones separadas.',
    },
  ],
  citas: [
    { recurso: 'patterson-ditzel-1980-case-for-risc', lugar: 'págs. 26 y 28' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.3, pág. 14' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§21.1.8' },
  ],
});
