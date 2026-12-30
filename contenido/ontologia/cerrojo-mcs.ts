import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cerrojo-mcs',
  nombre: 'cerrojo MCS',
  ingles: 'MCS lock',
  variantes: ['cerrojos MCS', 'MCS lock', 'MCS'],
  necesidad:
    'En un cerrojo de tiquetes, al soltar se avisa a todos los que esperan, y solo puede entrar uno. Con cincuenta procesadores se piden cincuenta copias de una línea para que sirva una.',
  definicion:
    '[[cerrojo-giratorio|Cerrojo giratorio]] que guarda a los que esperan en una lista enlazada. Cada uno trae su nodo, gira mirando una variable de ese nodo, y quien sale avisa al siguiente escribiendo en ella.',
  frontera:
    'Hay que llevar un nodo por cada hilo que espera, y tenerlo a mano también al soltar. Como respeta el orden, tiene el mismo punto débil que el de tiquetes si el sistema para a uno de la cola.',
  falsosAmigos: [
    {
      palabra: 'MCS',
      idioma: 'en',
      aclaracion: 'Son las iniciales de Mellor-Crummey y Scott, y no quieren decir nada más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cerrojo-giratorio',
      vinculo: 'es-un',
      explicacion: 'Gira, y cada hilo en su propia línea de caché.',
    },
    {
      termino: 'comparar-e-intercambiar',
      vinculo: 'se-implementa-con',
      explicacion: 'Al soltar hay que saber si uno era el último y vaciar la cola en el mismo paso.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Lo que ahorra son viajes de líneas entre núcleos.',
    },
  ],
  citas: [{ recurso: 'mellor-crummey-scott-1991-mcs', lugar: '§2.4, p. 9 a 11 del PDF' }],
});
