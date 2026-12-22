import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const OSTEP = '03-libro-2023-ostep-42-file-journaling';

const tramo = (linea: number, columna: number, columnaFinal: number) =>
  ({ linea, columna, lineaFinal: linea, columnaFinal }) as const;

const diseccion: Diseccion = {
  id: 'dis-dos-bloques-del-diario',
  titulo: 'Cómo empiezan la lista y la confirmación',
  pregunta: '¿En qué se distingue un cambio a medias de uno confirmado?',
  gramatica: 'txt',
  texto: 'c0 3b 39 98 00 00 00 01 00 00 00 01\nc0 3b 39 98 00 00 00 02 00 00 00 01\n',
  seLee:
    'Dos bloques del diario, uno por línea. Los dos empiezan por la misma firma y son del cambio número 1. El primero es de clase 1, una lista. El segundo es de clase 2, una confirmación.',
  tramos: {
    lista: [tramo(1, 1, 36)],
    confirmacion: [tramo(2, 1, 36)],
    'lista/firma': [tramo(1, 1, 12)],
    'lista/clase': [tramo(1, 13, 24)],
    'lista/numero': [tramo(1, 25, 36)],
    'confirmacion/firma': [tramo(2, 1, 12)],
    'confirmacion/clase': [tramo(2, 13, 24)],
    'confirmacion/numero': [tramo(2, 25, 36)],
  },
  fuentes: [{ recurso: OSTEP, lugar: '§42.3, pp. 8-11' }],
  piezas: [
    {
      id: 'lista',
      padre: null,
      nombre: 'La lista',
      categoria: 'implementacion',
      queEs: 'El primer bloque de un cambio. Detrás de estos doce bytes dice a qué sitio va cada copia.',
      porQue: 'Las copias son bloques sueltos, y por sí solas no dicen de dónde son.',
      cita: { recurso: OSTEP, lugar: '§42.3, p. 8' },
    },
    {
      id: 'lista/firma',
      padre: 'lista',
      nombre: 'La firma',
      categoria: 'implementacion',
      queEs: 'Cuatro bytes que llevan todos los bloques con los que se organiza el diario: `c03b3998`.',
      porQue:
        'Al encender hay que distinguir un bloque del diario de los restos que hubiera antes en ese sitio.',
      sinElla:
        'Un bloque cualquiera podría tomarse por una lista, y se copiarían bloques a sitios inventados.',
      detalle: [
        'El byte de mayor peso va delante, al revés que en el resto de un ext4. El diario se escribió pensando en que lo leyera cualquier máquina.',
      ],
    },
    {
      id: 'lista/clase',
      padre: 'lista',
      nombre: 'La clase',
      categoria: 'implementacion',
      queEs: 'Un 1. Es una lista, y detrás vienen las copias.',
      porQue: 'En el diario hay bloques de varias clases, y se leen de maneras distintas.',
      sinElla: 'No se sabría si lo que sigue son copias o es ya otro cambio.',
    },
    {
      id: 'lista/numero',
      padre: 'lista',
      nombre: 'El número del cambio',
      categoria: 'implementacion',
      queEs: 'Un 1. Es el primer cambio que se apunta en este disco.',
      porQue:
        'El diario se reaprovecha dando vueltas, y detrás de lo último que se escribió hay restos de cambios viejos. Con el número se sabe dónde parar.',
    },
    {
      id: 'confirmacion',
      padre: null,
      nombre: 'La confirmación',
      categoria: 'implementacion',
      queEs: 'El último bloque de un cambio. Con él en el disco, el cambio vale.',
      porQue: 'Hace falta un momento exacto en el que se pase de «no ha ocurrido» a «ha ocurrido».',
      cita: { recurso: OSTEP, lugar: '§42.3, pp. 10-11' },
    },
    {
      id: 'confirmacion/firma',
      padre: 'confirmacion',
      nombre: 'La misma firma',
      categoria: 'implementacion',
      queEs: 'Los mismos cuatro bytes que en la lista.',
      porQue: 'Es otro bloque de los que organizan el diario.',
      sinElla: 'El cambio se quedaría sin confirmar, porque nadie reconocería este bloque.',
    },
    {
      id: 'confirmacion/clase',
      padre: 'confirmacion',
      nombre: 'La clase',
      categoria: 'implementacion',
      queEs: 'Un 2. Estos doce bytes solo se distinguen de los de la lista en este.',
      porQue: 'Es lo que convierte un bloque casi vacío en una confirmación.',
      sinElla: 'No habría manera de distinguir un cambio completo de uno cortado a la mitad.',
    },
    {
      id: 'confirmacion/numero',
      padre: 'confirmacion',
      nombre: 'El mismo número',
      categoria: 'implementacion',
      queEs: 'Un 1, como en la lista.',
      porQue: 'Tiene que confirmar ese cambio, y no ser un resto de otro anterior.',
    },
  ],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'lista/numero',
      hacia: 'confirmacion/numero',
      explicacion: 'Si los dos números coinciden, la confirmación es de este cambio.',
    },
    {
      tipo: 'equivale',
      desde: 'lista/firma',
      hacia: 'confirmacion/firma',
      explicacion: 'Es la misma en todos los bloques que organizan un diario.',
    },
    {
      tipo: 'necesita',
      desde: 'lista/clase',
      hacia: 'lista/firma',
      explicacion: 'Un 1 no quiere decir nada si el bloque no es del diario.',
    },
    {
      tipo: 'necesita',
      desde: 'confirmacion/clase',
      hacia: 'confirmacion/firma',
      explicacion: 'Un 2 no quiere decir nada si el bloque no es del diario.',
    },
    {
      tipo: 'protege',
      desde: 'confirmacion',
      hacia: 'lista',
      explicacion: 'Sin ella, la lista y sus copias se descartan enteras y el disco se queda como estaba.',
    },
  ],
  recorridos: [
    {
      id: 'repaso',
      titulo: 'Lo que hace el sistema al encender',
      pasos: [
        { pieza: 'lista/firma', texto: 'Lee el primer bloque del diario y ve que es suyo.' },
        { pieza: 'lista/clase', texto: 'Es una lista. Se salta tantos bloques como copias dice que hay.' },
        { pieza: 'confirmacion/firma', texto: 'El bloque siguiente también es del diario.' },
        { pieza: 'confirmacion/clase', texto: 'Es una confirmación.' },
        {
          pieza: 'confirmacion/numero',
          texto: 'Y es del mismo cambio. Ahora sí, copia cada bloque a su sitio.',
        },
      ],
    },
  ],
};

export default diseccion;
