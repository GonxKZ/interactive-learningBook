import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-de-arriba-abajo',
  nombre: 'análisis de arriba abajo',
  ingles: 'top-down microarchitecture analysis',
  variantes: ['TMA'],
  necesidad:
    'Un procesador puede contar cientos de sucesos distintos, y mirar uno al azar casi nunca dice qué frena al programa.',
  definicion:
    'Una manera de repartir en cuatro clases los huecos por los que el núcleo puede meter microoperaciones en cada ciclo. Las que se retiran, las que se tiran por una mala predicción, los huecos vacíos porque no llegan instrucciones y los vacíos porque los de detrás no dan abasto. Después se baja solo por la clase que más se lleva.',
  frontera:
    'Dice qué parte del procesador limita y no en qué línea del programa. Tampoco dice que un programa con casi todo retirado vaya bien, porque puede estar retirando trabajo inútil.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'contador-del-procesador',
      vinculo: 'presupone',
      explicacion:
        'Los porcentajes salen de unos cuantos contadores y una fórmula distinta en cada procesador.',
    },
    {
      termino: 'microoperacion',
      vinculo: 'presupone',
      explicacion: 'Lo que se cuenta son huecos para microoperaciones, y no instrucciones.',
    },
  ],
  citas: [{ recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§6.1, pp. 130 a 138' }],
});
