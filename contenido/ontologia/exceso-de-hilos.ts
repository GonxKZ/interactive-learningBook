import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'exceso-de-hilos',
  nombre: 'exceso de hilos',
  ingles: 'oversubscription',
  variantes: ['oversubscription', 'sobresuscripción'],
  necesidad:
    'Se añaden hilos para ir más deprisa, y a partir de cierto número el programa va más despacio, a veces cien veces más.',
  definicion: 'Situación en la que hay más hilos con trabajo que procesadores para ejecutarlos.',
  frontera:
    'Los hilos dormidos no cuentan. Un programa puede tener mil esperando a la red y no pasarse. Y cuentan los de los demás programas, que quieren los mismos procesadores.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hilo-hardware',
      vinculo: 'presupone',
      explicacion: 'Es el número con el que se compara el de los hilos del programa.',
    },
    {
      termino: 'planificador',
      vinculo: 'presupone',
      explicacion: 'Reparte los procesadores por ratos, sin saber quién espera a quién.',
    },
  ],
  citas: [{ recurso: 'mckenney-2026-perfbook', lugar: '§7.3.2, p. 133 del PDF' }],
});
