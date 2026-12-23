import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'drf-sc',
  nombre: 'sin carreras, consistencia secuencial',
  ingles: 'data-race-free, sequentially consistent',
  variantes: ['DRF-SC', 'DRF', 'data-race-free'],
  necesidad:
    'Nadie puede escribir programas pensando en todo lo que mueven el compilador y el procesador, y nadie quiere que dejen de moverlo.',
  definicion:
    'Trato entre quien programa y la máquina. Si el programa no tiene ninguna [[carrera-de-datos|carrera de datos]], se comporta como si todos sus accesos fueran en una sola fila.',
  frontera:
    'En C++ hace falta además que las atómicas vayan en su orden por omisión, `seq_cst`. No dice nada del programa que tiene una sola carrera, ni promete que el que no la tiene esté bien.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'consistencia-secuencial', vinculo: 'presupone', explicacion: 'Es lo que se da a cambio.' },
    { termino: 'carrera-de-datos', vinculo: 'presupone', explicacion: 'Es lo que hay que evitar.' },
  ],
  citas: [
    { recurso: 'adve-hill-1990-weak-ordering-drf0', lugar: '§4' },
    { recurso: 'adve-boehm-2010-cacm', lugar: '§3' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.10.2.2, nota 18' },
  ],
});
