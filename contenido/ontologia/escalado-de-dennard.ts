import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'escalado-de-dennard',
  nombre: 'escalado de Dennard',
  ingles: 'Dennard scaling',
  variantes: ['Dennard scaling'],
  necesidad:
    'Durante décadas, cada generación de chips tenía más transistores, iba más deprisa y no gastaba más. Hacía falta explicar por qué las tres cosas iban juntas, y por qué dejaron de ir.',
  definicion:
    'Regla descrita por Robert Dennard y otros en 1974. Si se reducen en la misma proporción las medidas de un transistor y su tensión, la potencia por unidad de superficie no cambia, aunque haya más transistores y conmuten más deprisa.',
  frontera:
    'Exige bajar la tensión en cada generación. Cuando ya no se pudo bajar más sin que las fugas se dispararan, los transistores siguieron encogiendo y la potencia por milímetro cuadrado empezó a crecer con la frecuencia.',
  falsosAmigos: [
    {
      palabra: 'ley de Moore',
      idioma: 'es',
      aclaracion:
        'Habla de cuántos transistores caben en un chip al mejor precio. Siguió cumpliéndose años después de que el escalado de Dennard se acabara.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'nucleo-de-procesador',
      vinculo: 'se-distingue-de',
      explicacion: 'Su final empujó a poner varios núcleos por chip en vez de uno más rápido.',
    },
  ],
  citas: [
    { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: '§1.7.1.1, p. 53' },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§1, p. 11' },
  ],
});
