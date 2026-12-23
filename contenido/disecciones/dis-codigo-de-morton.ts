import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const KARRAS = '15_pap_2012_karras_parallel_bvh_octree_kdtree_nvidia';

const texto = `x = 5     1   0   1
y = 3      0   1   1
z = 1       0   0   1
código    100 010 111
`;

const diseccion: Diseccion = {
  id: 'dis-codigo-de-morton',
  titulo: 'Tres coordenadas trenzadas en un número',
  pregunta: '¿Por qué dos puntos cercanos suelen tener códigos parecidos?',
  gramatica: 'text',
  texto,
  seLee:
    'Los tres bits de cada coordenada, y debajo los nueve juntos. Se coge el primero de x, el primero de y y el primero de z. Luego los segundos, y luego los terceros. Los espacios son para leerlo.',
  tramos: {
    x: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 19 }],
    y: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 20 }],
    z: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 21 }],
    codigo: [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 21 }],
    'codigo/alto': [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 13 }],
    'codigo/medio': [{ linea: 4, columna: 15, lineaFinal: 4, columnaFinal: 17 }],
    'codigo/bajo': [{ linea: 4, columna: 19, lineaFinal: 4, columnaFinal: 21 }],
  },
  piezas: [
    {
      id: 'x',
      padre: null,
      nombre: 'La x',
      categoria: 'ilustracion',
      queEs:
        'Un número del 0 al 7. En binario son tres bits, y el primero dice en qué mitad de la escena está.',
      porQue: 'Cada bit parte por la mitad lo que dejaba el anterior.',
      sinElla:
        'Los puntos se ordenarían por las otras dos, y uno de la izquierda podría caer junto a otro de la derecha.',
    },
    {
      id: 'y',
      padre: null,
      nombre: 'La y',
      categoria: 'ilustracion',
      queEs: 'Lo mismo, con arriba y abajo.',
      porQue: 'Sus bits van uno detrás de cada bit de la x.',
      sinElla: 'La torre y el sótano saldrían juntos.',
    },
    {
      id: 'z',
      padre: null,
      nombre: 'La z',
      categoria: 'ilustracion',
      queEs: 'Lo mismo, con delante y detrás.',
      porQue: 'Cierra cada grupo de tres.',
      sinElla: 'El código serviría para un mapa plano.',
    },
    {
      id: 'codigo',
      padre: null,
      nombre: 'El código',
      ingles: 'Morton code',
      categoria: 'implementacion',
      queEs: 'Un entero. Aquí mide 9 bits, y con diez bits por coordenada mide 30.',
      porQue: 'Con un solo número por punto, ordenar en tres dimensiones es ordenar una lista de enteros.',
      sinElla: 'Habría que elegir una coordenada para ordenar y perder las otras dos.',
      termino: 'codigo-de-morton',
      cita: { recurso: KARRAS, lugar: 'p. 2' },
    },
    {
      id: 'codigo/alto',
      padre: 'codigo',
      nombre: 'En qué octavo de la escena',
      categoria: 'implementacion',
      queEs: 'El primer bit de cada coordenada. Derecha, abajo, delante.',
      porQue: 'Pesan más que todos los de detrás, y por eso cada octavo queda seguido en la lista.',
      sinElla: 'No se sabría por dónde partir la raíz.',
    },
    {
      id: 'codigo/medio',
      padre: 'codigo',
      nombre: 'En qué octavo de ese octavo',
      categoria: 'implementacion',
      queEs: 'El segundo bit de cada una.',
      porQue: 'Repiten la pregunta en una caja que mide la mitad.',
      sinElla: 'Todo lo que cayera en el mismo octavo valdría lo mismo.',
    },
    {
      id: 'codigo/bajo',
      padre: 'codigo',
      nombre: 'Y otra vez',
      categoria: 'implementacion',
      queEs: 'El último bit de cada una. Entre los tres señalan una celda.',
      porQue: 'Dos triángulos con los nueve bits iguales están en la misma celda.',
      sinElla: 'La celda más pequeña sería ocho veces mayor.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'x', hacia: 'codigo', explicacion: 'Pone el primer bit de cada grupo.' },
    { tipo: 'alimenta', desde: 'y', hacia: 'codigo', explicacion: 'Pone el segundo.' },
    { tipo: 'alimenta', desde: 'z', hacia: 'codigo', explicacion: 'Pone el tercero.' },
    {
      tipo: 'precede',
      desde: 'codigo/alto',
      hacia: 'codigo/medio',
      explicacion: 'Al comparar dos códigos, los de aquí solo importan si los de arriba son iguales.',
    },
    { tipo: 'precede', desde: 'codigo/medio', hacia: 'codigo/bajo', explicacion: 'Y así hasta el final.' },
  ],
  recorridos: [
    {
      id: 'bajar',
      titulo: 'Leer un código es bajar por un árbol',
      pasos: [
        { pieza: 'codigo/alto', texto: '100. En la mitad derecha, en la de abajo y en la de delante.' },
        { pieza: 'codigo/medio', texto: '010. Dentro de ese octavo, a la izquierda, arriba y delante.' },
        { pieza: 'codigo/bajo', texto: '111. Y dentro de ese, a la derecha, arriba y detrás.' },
        { pieza: 'codigo', texto: 'Quien empiece por los mismos bits está en la misma caja.' },
      ],
    },
  ],
  fuentes: [{ recurso: KARRAS, lugar: 'p. 2' }],
};

export default diseccion;
