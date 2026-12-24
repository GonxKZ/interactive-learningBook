import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable-viva',
  nombre: 'variable viva',
  ingles: 'live variable',
  variantes: ['variables vivas', 'viva', 'vivo', 'vivos', 'vivacidad', 'liveness'],
  necesidad:
    'Hay menos registros que variables. Para que dos compartan uno hay que saber cuándo ha dejado de hacer falta lo que guarda la primera.',
  definicion:
    'Una variable está viva en un punto si el valor que tiene ahí se puede leer más adelante antes de que reciba otro.',
  frontera:
    'La misma variable puede estar viva en una línea y muerta en la siguiente. Un compilador dice que está viva si hay un camino en el [[grafo-de-flujo-de-control|grafo]] que lleve a una lectura, aunque por ese camino no se vaya nunca. Y que se lea no quiere decir que haga falta.',
  falsosAmigos: [
    {
      palabra: 'tiempo de vida',
      idioma: 'es',
      aclaracion:
        'El tiempo de vida de un objeto es el rato en que existe. Una variable puede existir y estar muerta, si nadie va a leer ya lo que guarda.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asignacion-de-registros',
      vinculo: 'se-distingue-de',
      explicacion: 'Es quien pregunta. Dos variables vivas a la vez no pueden ir en el mismo registro.',
    },
    {
      termino: 'analisis-de-flujo-de-datos',
      vinculo: 'se-implementa-con',
      explicacion: 'Se calcula con uno que va hacia atrás.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-04-liveness-analysis', lugar: '§1 y §2' },
    { recurso: '06-2026-moller-schwartzbach-static-program-analysis', lugar: '§5.4, pág. 62' },
  ],
});
