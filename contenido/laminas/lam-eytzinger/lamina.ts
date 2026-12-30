import type { Lamina } from '#dominio/anatomia/lamina.ts';

const slotin = (lugar: string) => ({ recurso: 'slotin-2022-alg-10_binary_search_eytzinger', lugar });

const lamina: Lamina = {
  id: 'lam-eytzinger',
  titulo: 'Quince claves en orden y por pisos',
  pregunta: '¿Dónde va a parar cada clave de un array ordenado al colocarlo como un árbol?',
  omite: [
    'Son las quince claves de `arboles-para-la-cache/eytzinger`, los pares del 2 al 30.',
    'Con claves de 4 bytes, el array entero cabe en una línea y pedirla por adelantado no serviría de nada. La línea que se pide se dibuja para un árbol más alto.',
  ],
  fuentes: [slotin('de «Optimizing the Layout» a «Removing the Last Branch»')],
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
        { pieza: 'pisos/uno', texto: 'El 16 pasa a la casilla 1.' },
        { pieza: 'pisos/dos', texto: 'Los centros de las dos mitades, el 8 y el 24, a la 2 y a la 3.' },
        { pieza: 'pisos/tres', texto: 'Los de los cuartos, detrás.' },
        { pieza: 'pisos/cuatro', texto: 'Y al final las ocho que quedan.' },
      ],
    },
    {
      id: 'como-lo-llena',
      titulo: 'En qué orden las coloca el programa',
      pasos: [
        {
          pieza: 'pisos/cuatro',
          texto:
            'Antes de rellenar una casilla, rellena lo que cuelga a su izquierda. De la 1 baja a la 2, a la 4 y a la 8, y ahí deja la primera clave, el 2.',
        },
        {
          pieza: 'pisos/tres',
          texto: 'Vuelve a la 4 y deja el 4. Después, lo que cuelga a su derecha, que es la 9, con el 6.',
        },
        {
          pieza: 'pisos/dos',
          texto: 'La rama de la 4 está completa. Le toca a la casilla 2, y la clave siguiente es el 8.',
        },
        {
          pieza: 'pisos/uno',
          texto: 'Cuando vuelve a la 1 ya ha gastado las siete claves menores. La octava es el 16.',
        },
        {
          pieza: 'pisos/cuatro',
          texto:
            'Con la otra mitad hace lo mismo. Las claves han salido siempre en orden, y lo que ha ido saltando es la casilla.',
        },
      ],
    },
    {
      id: 'buscar',
      titulo: 'Buscar el 13',
      pasos: [
        {
          pieza: 'pisos/uno',
          texto: 'En el cartel va lo que se busca. Empieza en la casilla 1, donde está el 16.',
        },
        { pieza: 'pisos/uno', texto: 'El 16 no es menor que 13. Se va a la izquierda, a la casilla 2.' },
        { pieza: 'pisos/dos', texto: 'El 8 sí es menor. A la derecha, a la 5, que es 2 · 2 + 1.' },
        { pieza: 'pisos/tres', texto: 'El 12 también. A la 11.' },
        {
          pieza: 'pisos/cuatro',
          texto: 'El 14 no es menor. Tocaría la 22, que ya no existe, y ahí se acaba.',
        },
        {
          pieza: 'pisos/cuatro',
          texto:
            'El 22 en binario es 10110. Se quita el último cero y queda 1011, que es la casilla 11. La respuesta es el 14.',
        },
      ],
    },
    {
      id: 'buscar-el-12',
      titulo: 'Buscar el 12, que está a mitad de camino',
      pasos: [
        { pieza: 'pisos/uno', texto: 'El 12 está en la casilla 5. Se empieza por la 1, como siempre.' },
        { pieza: 'pisos/uno', texto: 'El 16 no es menor que 12. A la izquierda.' },
        { pieza: 'pisos/dos', texto: 'El 8 sí. A la derecha.' },
        {
          pieza: 'pisos/tres',
          texto:
            'Aquí está el 12, y la búsqueda no se entera. Solo pregunta si es menor que 12, y como no lo es, se va a la izquierda.',
        },
        {
          pieza: 'pisos/cuatro',
          texto: 'El 10 es menor. Se va a la derecha y sale por la 21, que es 10101.',
        },
        {
          pieza: 'pisos/tres',
          texto:
            'Se quita el uno del final, que es ese paso a la derecha, y el cero de antes. Queda 101, la casilla 5, donde estaba el 12.',
        },
      ],
    },
    {
      id: 'buscar-el-31',
      titulo: 'Buscar el 31, que es mayor que todas',
      pasos: [
        { pieza: 'pisos/uno', texto: 'La mayor de las quince es la 30. Se empieza por la casilla 1.' },
        { pieza: 'pisos/uno', texto: 'El 16 es menor que 31. A la derecha.' },
        { pieza: 'pisos/dos', texto: 'El 24 también.' },
        { pieza: 'pisos/tres', texto: 'Y el 28.' },
        { pieza: 'pisos/cuatro', texto: 'Y el 30. Se sale por la 31, que en binario es 11111.' },
        {
          pieza: 'pisos/uno',
          texto:
            'Al quitar los unos no queda nada, y el resultado es la casilla 0. No hay ninguna clave que sirva.',
        },
      ],
    },
    {
      id: 'en-el-ordenado',
      titulo: 'La misma búsqueda en el array ordenado',
      pasos: [
        {
          pieza: 'orden/centro',
          texto:
            'Buscando el 13 se mira primero el 16. No es menor, y la siguiente está cuatro sitios a la izquierda.',
        },
        { pieza: 'orden', texto: 'El 8 sí es menor. Dos sitios a la derecha.' },
        { pieza: 'orden', texto: 'El 12 también. Uno a la derecha.' },
        {
          pieza: 'orden',
          texto:
            'El 14 no es menor, y es la respuesta. Son las mismas cuatro preguntas que en el otro array, hechas en otros sitios.',
        },
      ],
    },
    {
      id: 'las-que-mas-se-miran',
      titulo: 'Cuántas veces se mira cada clave',
      pasos: [
        {
          pieza: 'orden',
          texto:
            'Cuanto más color, más se mira. El 16 sale en todas las búsquedas, el 8 y el 24 en la mitad, y a cada lado de los tres hay claves que salen en una de cada ocho.',
        },
        {
          pieza: 'pisos/tres',
          texto: 'En el otro array las que más se miran van delante, y las que menos, al final.',
        },
      ],
    },
    {
      id: 'diez-claves',
      titulo: 'Con diez claves en lugar de quince',
      pasos: [
        {
          pieza: 'pisos/cuatro',
          texto: 'Con quince claves están llenos los cuatro pisos. En el último hay ocho.',
        },
        {
          pieza: 'pisos',
          texto:
            'Con diez, en el último quedan tres, sin huecos en medio. Y en la casilla 1 ya no está la del centro, porque el 14 tiene seis menores y tres mayores.',
        },
        {
          pieza: 'pisos/tres',
          texto: 'Buscando el 17 se acaba en el tercer piso. De la 6 tocaría ir a la 13, que no existe.',
        },
        {
          pieza: 'pisos/cuatro',
          texto: 'Buscando el 9 hay que mirar una clave más. Unas búsquedas dan tres pasos y otras cuatro.',
        },
      ],
    },
    {
      id: 'meter-una',
      titulo: 'Una clave más, la mayor de todas',
      pasos: [
        { pieza: 'pisos/tres', texto: 'Diez claves, del 2 al 20.' },
        {
          pieza: 'pisos/tres',
          texto:
            'Entra el 22. En el array ordenado va al final y no molesta a nadie. Aquí cambian de casilla el 14, el 16, el 18 y el 20.',
        },
      ],
    },
    {
      id: 'pedir-la-linea',
      titulo: 'Pedir la línea antes de que haga falta',
      pasos: [
        {
          pieza: 'linea',
          texto:
            'Se busca en un array mucho mayor. Estando en la casilla 1 se pide la línea que va de la 16 a la 31, y se sigue sin esperarla.',
        },
        { pieza: 'linea', texto: 'En la 2, la que va de la 32 a la 47.' },
        {
          pieza: 'linea',
          texto: 'En la 5, la que va de la 80 a la 95. Son ya tres las que vienen de camino.',
        },
        {
          pieza: 'linea',
          texto:
            'En la 11 se pide otra, y el paso siguiente es a la 22. Está en la primera que se pidió, que ha tenido cuatro pasos para llegar.',
        },
      ],
    },
    {
      id: 'mal-alineado',
      titulo: 'Si el array no empieza donde una línea',
      pasos: [
        {
          pieza: 'linea',
          texto:
            'Todo está corrido cuatro casillas. La línea en la que cae la 16 empieza en la 12 y acaba en la 27.',
        },
        {
          pieza: 'linea',
          texto:
            'Buscando el 29 se llega a la 30, que está en la línea siguiente. Nadie la ha pedido, y hay que esperarla entera.',
        },
      ],
    },
  ],
};

export default lamina;
