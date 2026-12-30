import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'relajacion',
  nombre: 'relajación',
  ingles: 'relaxation',
  variantes: ['relajar', 'relaxation', 'relax'],
  necesidad:
    'Lo mejor que se sabe de un vértice puede quedarse viejo en cuanto se encuentra algo mejor para uno de sus vecinos.',
  definicion:
    'Mirar una arista y, si por ella se llega al otro extremo por menos de lo que se tenía apuntado, apuntar lo nuevo.',
  frontera:
    'No puede estropear nada. Lo apuntado es siempre lo que cuesta un camino que existe, y por tanto nunca es menos de lo que cuesta el mejor.',
  falsosAmigos: [
    {
      palabra: 'relajación',
      idioma: 'es',
      aclaracion:
        'En optimización y en cálculo numérico se llaman así otras cosas, como quitar una restricción de un problema.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'camino-minimo',
      vinculo: 'presupone',
      explicacion: 'Es el paso que repiten los algoritmos que lo buscan.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6006-2020-lec13',
      lugar: 'p. 3',
    },
    {
      recurso: 'erickson-algorithms-2019',
      lugar: 'p. 276',
    },
  ],
});
