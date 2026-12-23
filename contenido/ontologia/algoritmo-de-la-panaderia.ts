import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-de-la-panaderia',
  nombre: 'algoritmo de la panadería',
  ingles: 'bakery algorithm',
  variantes: ['panadería de Lamport', 'bakery algorithm'],
  necesidad:
    'Los protocolos con una variable en la que escriben todos se paran si falla el sitio donde está esa variable. Y con muchos hilos hace falta saber a quién le toca sin que nadie reparta los turnos.',
  definicion:
    'Protocolo de [[exclusion-mutua|exclusión mutua]] para N hilos en el que cada uno se pone un número mayor que todos los que ve y entra el que tenga el menor. Los empates los gana quien tenga el nombre más bajo.',
  frontera:
    'No necesita que las lecturas y las escrituras sean indivisibles, porque en cada variable solo escribe su dueño. Los números crecen mientras haya cola, así que con un entero corto dan la vuelta y deja de funcionar.',
  falsosAmigos: [
    {
      palabra: 'ticket lock',
      idioma: 'en',
      aclaracion:
        'El cerrojo de tiquetes también reparte números, pero los saca de un contador común con una instrucción indivisible, y no hay empates.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'exclusion-mutua',
      vinculo: 'presupone',
      explicacion: 'Es el problema que resuelve, para tantos hilos como se quiera.',
    },
    {
      termino: 'espera-acotada',
      vinculo: 'presupone',
      explicacion:
        'Se entra por orden de número, así que a quien ya tiene el suyo cada uno de los otros se le puede adelantar una vez.',
    },
  ],
  citas: [{ recurso: 'lamport-1974-bakery', lugar: 'pp. 453 a 455' }],
});
