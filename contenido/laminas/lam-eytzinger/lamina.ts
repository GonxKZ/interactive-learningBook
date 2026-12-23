import type { Lamina } from '#dominio/anatomia/lamina.ts';

const slotin = (lugar: string) => ({ recurso: 'slotin-2022-alg-10_binary_search_eytzinger', lugar });

const lamina: Lamina = {
  id: 'lam-eytzinger',
  titulo: 'Quince claves en orden y por pisos',
  pregunta: '¿Dónde va a parar cada clave de un array ordenado al colocarlo como un árbol?',
  omite: [
    'Son las quince claves de `arboles-para-la-cache/eytzinger`, los pares del 2 al 30.',
    'Con quince, los cuatro pisos están llenos. Con otro número, al último le faltan claves por la derecha.',
    'Con claves de 4 bytes, el array entero cabe en una línea y pedirla por adelantado no serviría de nada. La línea que se pide se dibuja para un árbol más alto.',
  ],
  fuentes: [slotin('«Eytzinger Layout»')],
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'El array ordenado',
      categoria: 'ilustracion',
      queEs: '2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28 y 30.',
      porQue: 'La búsqueda binaria empieza por el centro y salta, cada vez la mitad de lejos.',
    },
    {
      id: 'orden/centro',
      padre: 'orden',
      nombre: 'El centro',
      categoria: 'ilustracion',
      queEs: 'El 16, en la octava casilla.',
      porQue: 'Se mira en todas las búsquedas. Sus vecinas en la memoria, el 14 y el 18, casi en ninguna.',
    },
    {
      id: 'pisos',
      padre: null,
      nombre: 'Las mismas, por pisos',
      categoria: 'ilustracion',
      queEs: '16, 8, 24, 4, 12, 20, 28, 2, 6, 10, 14, 18, 22, 26 y 30.',
      porQue: 'Las que más se miran quedan juntas al principio.',
      cita: slotin('«Eytzinger Layout»'),
      termino: 'disposicion-de-eytzinger',
    },
    {
      id: 'pisos/uno',
      padre: 'pisos',
      nombre: 'El primer piso',
      categoria: 'ilustracion',
      queEs: 'La casilla 1, con el 16.',
      porQue: 'Es la primera que se mira. La casilla 0 no se usa, y así las cuentas salen con 2k y 2k + 1.',
      ocupa: { regla: 'casillas del array', desde: 1, hasta: 1 },
    },
    {
      id: 'pisos/dos',
      padre: 'pisos',
      nombre: 'El segundo',
      categoria: 'ilustracion',
      queEs: 'Las casillas 2 y 3, con el 8 y el 24.',
      porQue: 'De la casilla 1 se pasa a una de estas dos, que están una al lado de la otra.',
      ocupa: { regla: 'casillas del array', desde: 2, hasta: 3 },
    },
    {
      id: 'pisos/tres',
      padre: 'pisos',
      nombre: 'El tercero',
      categoria: 'ilustracion',
      queEs: 'De la 4 a la 7, con el 4, el 12, el 20 y el 28.',
      porQue: 'Son los cuatro nietos de la casilla 1, y también van seguidos.',
      ocupa: { regla: 'casillas del array', desde: 4, hasta: 7 },
    },
    {
      id: 'pisos/cuatro',
      padre: 'pisos',
      nombre: 'El último',
      categoria: 'ilustracion',
      queEs: 'De la 8 a la 15, con las ocho claves que en el array ordenado están en los sitios impares.',
      porQue: 'La mitad de las claves están en el último piso, y a cada búsqueda le toca una.',
      ocupa: { regla: 'casillas del array', desde: 8, hasta: 15 },
    },
    {
      id: 'linea',
      padre: null,
      nombre: 'La línea que se pide',
      categoria: 'ilustracion',
      queEs: 'Dieciséis casillas, de la 16k a la 16k + 15.',
      porQue:
        'Son todos los descendientes de k que hay cuatro pisos más abajo. Por donde se siga, dentro de cuatro pasos se mirará una de ellas.',
      sinElla: 'Habría que esperar a cada línea en el momento de necesitarla.',
      cita: slotin('«Prefetching»'),
      termino: 'prebusqueda-por-software',
    },
  ],
  relaciones: [
    {
      tipo: 'copia',
      desde: 'orden/centro',
      hacia: 'pisos/uno',
      explicacion: 'La clave del centro va a la primera casilla.',
    },
    {
      tipo: 'equivale',
      desde: 'orden',
      hacia: 'pisos',
      explicacion: 'Las mismas claves y las mismas preguntas en el mismo orden. Cambia dónde está cada una.',
    },
    {
      tipo: 'precede',
      desde: 'pisos/uno',
      hacia: 'pisos/dos',
      explicacion: 'De la casilla k se va a la 2k o a la 2k + 1.',
    },
    {
      tipo: 'precede',
      desde: 'pisos/dos',
      hacia: 'pisos/tres',
      explicacion: 'De la 2, a la 4 o a la 5. De la 3, a la 6 o a la 7.',
    },
    {
      tipo: 'precede',
      desde: 'pisos/tres',
      hacia: 'pisos/cuatro',
      explicacion: 'Y así en cada piso, sin guardar ningún puntero.',
    },
    {
      tipo: 'alimenta',
      desde: 'pisos/uno',
      hacia: 'linea',
      explicacion:
        'Estando en la casilla 1 ya se sabe que dentro de cuatro pasos hará falta una de las 16 a 31.',
    },
  ],
  recorridos: [
    {
      id: 'colocar',
      titulo: 'De un array al otro',
      pasos: [
        { pieza: 'orden/centro', texto: 'La búsqueda binaria empieza por aquí.' },
        { pieza: 'pisos/uno', texto: 'Pasa a la casilla 1.' },
        { pieza: 'pisos/dos', texto: 'Los centros de las dos mitades, el 8 y el 24, a la 2 y a la 3.' },
        { pieza: 'pisos/tres', texto: 'Los de los cuartos, detrás.' },
        { pieza: 'pisos/cuatro', texto: 'Y al final las ocho que quedan.' },
      ],
    },
    {
      id: 'buscar',
      titulo: 'Buscar el 13',
      pasos: [
        { pieza: 'pisos/uno', texto: 'El 16 no es menor que 13. Se va a la casilla 2.' },
        { pieza: 'pisos/dos', texto: 'El 8 sí es menor. A la 5, que es 2 · 2 + 1.' },
        { pieza: 'pisos/tres', texto: 'El 12 también. A la 11.' },
        { pieza: 'pisos/cuatro', texto: 'El 14 no es menor, y ya no hay más pisos. Es la respuesta.' },
        {
          pieza: 'linea',
          texto: 'En un árbol más alto, en cada uno de esos pasos se habría pedido una línea.',
        },
      ],
    },
  ],
};

export default lamina;
