import type { Lamina } from '#dominio/anatomia/lamina.ts';

const MIT = (lugar: string) => ({ recurso: 'mit-6172-2018-lec14', lugar });

const lamina: Lamina = {
  id: 'lam-transponer-por-teselas',
  titulo: 'Transponer con una caché en la que no cabe una columna',
  pregunta: '¿Dónde van a parar las líneas de una columna, y qué arreglan las teselas y el relleno?',
  omite: [
    'Las matrices son de 16 por 16 y en cada línea hay cuatro números, para que se puedan contar en el dibujo.',
    'Hay una sola caché, con cuatro conjuntos de cuatro vías menos en los dos casos que la cambian. Al llenarse un conjunto sale la línea que lleva más tiempo sin usarse.',
    'No aparecen las páginas ni la TLB. Con ellas pasa algo parecido, porque cada fila de una matriz grande está en otra página.',
  ],
  fuentes: [
    MIT('pp. 3 y 6 a 8'),
    { recurso: 'drepper-2007-memory', lugar: '§3.2, §3.3.1, §3.3.3, §6.1 y §6.2.1' },
  ],
  piezas: [
    {
      id: 'leida',
      padre: null,
      nombre: 'La matriz que se lee',
      categoria: 'ilustracion',
      queEs: 'Dieciséis filas de cuatro líneas. Se recorre fila a fila.',
      porQue: 'Con un orden u otro hay que leerla entera, y así cada línea se aprovecha.',
      sinElla: 'Se podría transponer en su sitio, cambiando los números de dos en dos.',
      detalle: ['Leerla fila a fila cuesta 64 viajes, uno por línea, y no pueden ser menos.'],
    },
    {
      id: 'leida/linea',
      padre: 'leida',
      nombre: 'Una línea de una fila',
      categoria: 'implementacion',
      queEs: 'Cuatro números seguidos que se usan uno detrás de otro.',
      porQue: 'Se trae una vez y sirve para cuatro lecturas.',
      sinElla: 'No se vería por qué leer por filas sale barato.',
      termino: 'linea-de-cache',
    },
    {
      id: 'escrita',
      padre: null,
      nombre: 'La matriz que se escribe',
      categoria: 'ilustracion',
      queEs: 'Otras dieciséis filas. Mientras la primera avanza por una fila, aquí se baja por una columna.',
      porQue: 'Lo que en una es una fila, en la otra es una columna. No se puede ir por filas en las dos.',
      sinElla: 'La transpuesta no tendría dónde ir.',
      detalle: ['Fila a fila y sin relleno cuesta 256 líneas, una por número.'],
    },
    {
      id: 'escrita/columna',
      padre: 'escrita',
      nombre: 'Las líneas de una columna',
      categoria: 'implementacion',
      queEs: 'Dieciséis líneas, una de cada fila. De cada una se escribe un número y se pasa a la siguiente.',
      porQue:
        'Para aprovechar las líneas hay que volver a ellas en la columna de al lado, y seguir teniéndolas.',
      sinElla: 'No se vería cuántas líneas hacen falta a la vez.',
      detalle: ['Entre una y otra hay cuatro líneas, tantas como conjuntos. Las dieciséis van al mismo.'],
      cita: MIT('p. 8'),
    },
    {
      id: 'cache',
      padre: null,
      nombre: 'La caché',
      categoria: 'implementacion',
      queEs: 'Dieciséis huecos en cuatro conjuntos. El conjunto sale del número de la línea.',
      porQue: 'Mirar en cuatro sitios es mucho más barato que mirar en dieciséis.',
      sinElla: 'Cada número costaría un viaje a la memoria, también al leer.',
      termino: 'asociatividad-de-cache',
      cita: MIT('p. 6'),
    },
    {
      id: 'cache/conjunto',
      padre: 'cache',
      nombre: 'El conjunto al que van todas',
      categoria: 'implementacion',
      queEs: 'Cuatro huecos para las dieciséis líneas de una columna.',
      porQue: 'Las líneas que están a la misma distancia que el número de conjuntos comparten el suyo.',
      sinElla:
        'Una línea podría ir a cualquier hueco. Fila a fila daría igual, y a las teselas ya no les haría falta el relleno.',
      detalle: ['Mientras se pelean por él, los otros tres están casi vacíos.'],
      termino: 'fallo-de-conflicto',
    },
    {
      id: 'tesela',
      padre: null,
      nombre: 'Una tesela de cuatro por cuatro',
      ingles: 'tile',
      categoria: 'implementacion',
      queEs: 'Un trozo de la matriz leída y su sitio en la escrita. Son cuatro líneas en cada una.',
      porQue: 'Se escriben los cuatro números de una línea en cuatro filas seguidas, y ya no hay que volver.',
      sinElla: 'Entre un uso de una línea y el siguiente se pasaría por toda la columna.',
      detalle: [
        'Baja de 320 líneas a 176. El mínimo son 128.',
        'En las teselas de la diagonal, las cuatro líneas leídas y las cuatro escritas van al mismo conjunto, y no caben.',
      ],
      termino: 'teselado',
    },
    {
      id: 'relleno',
      padre: null,
      nombre: 'Una línea de más en cada fila',
      ingles: 'padding',
      categoria: 'implementacion',
      queEs: 'Cuatro números que no usa nadie al final de cada fila. La fila pasa a tener cinco líneas.',
      porQue:
        'Cada fila empieza en un conjunto distinto que la anterior, y la columna se reparte entre los cuatro.',
      sinElla: 'Por muchos huecos libres que hubiera, la columna seguiría yendo a un solo conjunto.',
      detalle: [
        'Sin teselas baja solo a 293. La columna llena justo la caché, y las líneas que se leen la van echando.',
        'Con teselas y relleno se llega a 128.',
      ],
      cita: MIT('p. 8'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'leida/linea',
      hacia: 'escrita/columna',
      explicacion: 'Los cuatro números de una línea van a cuatro filas distintas, cada uno a otra línea.',
    },
    {
      tipo: 'compite',
      desde: 'escrita/columna',
      hacia: 'cache/conjunto',
      explicacion: 'Dieciséis líneas para cuatro huecos. Cuando se vuelve a una, ya la han echado.',
    },
    {
      tipo: 'transforma',
      desde: 'leida',
      hacia: 'escrita',
      explicacion: 'El número de la fila 2, columna 5, acaba en la fila 5, columna 2.',
    },
    {
      tipo: 'necesita',
      desde: 'tesela',
      hacia: 'cache',
      explicacion: 'Mientras dura, sus ocho líneas tienen que estar dentro.',
    },
    {
      tipo: 'protege',
      desde: 'relleno',
      hacia: 'escrita/columna',
      explicacion: 'Reparte sus líneas entre todos los conjuntos.',
    },
  ],
  recorridos: [
    {
      id: 'fila-a-fila',
      titulo: 'Fila a fila',
      pasos: [
        {
          pieza: 'leida/linea',
          texto: 'Se lee el primer número. Su línea no está en la caché, y se trae entera.',
        },
        {
          pieza: 'escrita/columna',
          texto:
            'Los cuatro que vienen en ella van a cuatro filas distintas. Para escribirlos se traen cuatro líneas.',
        },
        {
          pieza: 'cache/conjunto',
          texto:
            'Con la fila entera van 20 viajes, y las dieciséis líneas que se han escrito han ido al conjunto 0.',
        },
        {
          pieza: 'escrita/columna',
          texto:
            'La fila 1 se escribe al lado, en las mismas dieciséis. Ninguna ha aguantado, y se traen otra vez.',
        },
        {
          pieza: 'cache',
          texto: 'Al acabar son 320 viajes. 64 para leer, que es lo menos posible, y 256 para escribir.',
        },
      ],
    },
    {
      id: 'dos-remedios',
      titulo: 'Los dos remedios',
      pasos: [
        {
          pieza: 'tesela',
          texto:
            'De cuatro en cuatro filas y columnas. En esta tesela entran cuatro líneas de cada matriz, una sola vez.',
        },
        { pieza: 'cache', texto: 'Con las dieciséis teselas son 176 viajes, en vez de 320.' },
        { pieza: 'relleno', texto: 'Fila a fila, y con una línea de más al final de cada una, son 293.' },
        { pieza: 'cache', texto: 'Con las dos cosas a la vez son 128. No se trae ninguna línea dos veces.' },
      ],
    },
    {
      id: 'adonde-va',
      titulo: 'Adónde va cada número',
      pasos: [
        { pieza: 'leida', texto: 'Se lee el de la fila 2, columna 5. Está en la segunda línea de su fila.' },
        { pieza: 'escrita', texto: 'En la otra matriz le toca la fila 5, columna 2.' },
        { pieza: 'escrita', texto: 'Cuando se acaba de leer la fila 2, está escrita toda la columna 2.' },
      ],
    },
    {
      id: 'por-columnas',
      titulo: 'Leer por columnas',
      pasos: [
        {
          pieza: 'leida',
          texto:
            'Se baja por la primera columna. Cada número está en otra línea, y las dieciséis van al conjunto 0.',
        },
        {
          pieza: 'escrita',
          texto:
            'En la que se escribe, ahora se avanza por una fila. Cada línea se trae una vez y se llena entera.',
        },
        { pieza: 'cache', texto: 'Al acabar son 256 para leer y 64 para escribir. Otra vez 320.' },
      ],
    },
    {
      id: 'un-viaje',
      titulo: 'Cuatro lecturas con un viaje',
      pasos: [
        { pieza: 'leida/linea', texto: 'Se pide el primer número, y llega su línea con otros tres.' },
        {
          pieza: 'leida/linea',
          texto: 'El segundo ya está en la caché. Para leerlo no hay que ir a la memoria.',
        },
        {
          pieza: 'leida/linea',
          texto: 'El tercero y el cuarto, tampoco. Los otros tres viajes que van son para escribir.',
        },
        { pieza: 'leida', texto: 'El quinto está en la línea siguiente, y hay que traerla.' },
      ],
    },
    {
      id: 'la-cuarta-echa',
      titulo: 'La cuarta echa a la primera',
      pasos: [
        {
          pieza: 'cache/conjunto',
          texto:
            'Aquí están la línea que se está leyendo y las de las filas 0, 1 y 2. El conjunto está lleno.',
        },
        {
          pieza: 'cache/conjunto',
          texto:
            'La de la fila 3 va al mismo sitio, y sale la que lleva más tiempo sin usarse, que es la de la fila 0.',
        },
        {
          pieza: 'cache',
          texto:
            'Al acabar la columna quedan las cuatro últimas. En los otros tres conjuntos sobran nueve huecos.',
        },
        {
          pieza: 'cache/conjunto',
          texto:
            'Lo siguiente se escribe en la fila 0, que fue la primera en salir. Hay que traerla otra vez.',
        },
      ],
    },
    {
      id: 'hay-que-devolverla',
      titulo: 'Lo que se escribe tiene que volver',
      pasos: [
        {
          pieza: 'cache/conjunto',
          texto:
            'Se ha escrito el primer número, en la copia que hay en la caché. En la memoria sigue estando el viejo.',
        },
        {
          pieza: 'escrita/columna',
          texto:
            'Al echarla hay que llevarla a la memoria. Es un viaje más, aunque solo haya cambiado un número.',
        },
        { pieza: 'cache', texto: 'Fila a fila son 256 viajes de vuelta, además de los 320 de ida.' },
        {
          pieza: 'cache',
          texto: 'Con los dos remedios, 64. Cada línea vuelve una sola vez, con sus cuatro números escritos.',
        },
      ],
    },
    {
      id: 'una-vez-cada-una',
      titulo: 'Lo menos que se puede traer',
      pasos: [
        {
          pieza: 'leida',
          texto: 'Al empezar, la caché no tiene nada de estas matrices. La que se lee son 64 líneas.',
        },
        { pieza: 'escrita', texto: 'Y la que se escribe, otras 64. En menos de 128 viajes no se puede.' },
        {
          pieza: 'cache',
          texto: 'Fila a fila son 320. Los otros 192 son a por líneas que ya habían estado en la caché.',
        },
      ],
    },
    {
      id: 'con-el-doble',
      titulo: 'Con el doble de huecos',
      pasos: [
        {
          pieza: 'cache/conjunto',
          texto:
            'Ahora caben ocho líneas en cada conjunto, y la columna son dieciséis. Siguen yendo todas al 0.',
        },
        { pieza: 'cache', texto: 'Al acabar son 320, las mismas que con la mitad.' },
        {
          pieza: 'relleno',
          texto:
            'Con una línea de más por fila, a cada conjunto le tocan cinco, y caben. Son 128 sin poner teselas.',
        },
      ],
    },
    {
      id: 'sin-conjuntos',
      titulo: 'Una caché sin conjuntos',
      pasos: [
        {
          pieza: 'cache',
          texto:
            'Cada línea puede ir a cualquier hueco, y no queda ninguno vacío. Pero una fila necesita veinte.',
        },
        {
          pieza: 'cache',
          texto:
            'La siguiente que se escribe es la de la fila 0, que ya ha salido. A las demás les pasa lo mismo.',
        },
        { pieza: 'cache', texto: 'Al acabar son 320, igual que con conjuntos.' },
        {
          pieza: 'cache',
          texto: 'Con 21 huecos caben todas las que se usan entre una vez y la siguiente. De golpe, 128.',
        },
      ],
    },
    {
      id: 'la-diagonal',
      titulo: 'Las teselas de la diagonal',
      pasos: [
        {
          pieza: 'tesela',
          texto:
            'Aquí las filas y las columnas son las mismas, y las ocho líneas van al conjunto 0. Son 20 viajes.',
        },
        {
          pieza: 'tesela',
          texto:
            'En la de al lado, las que se leen van al 1 y las que se escriben, al 0. Caben todas. Son 8.',
        },
        { pieza: 'cache', texto: 'Hay cuatro como la primera y doce como la segunda. 80 y 96 son 176.' },
      ],
    },
    {
      id: 'tesela-de-dos',
      titulo: 'Teselas de dos por dos',
      pasos: [
        {
          pieza: 'tesela',
          texto: 'Dos filas y dos columnas. Son cuatro líneas, y caben aunque vayan todas al mismo conjunto.',
        },
        {
          pieza: 'escrita/columna',
          texto: 'Al acabar las filas 0 y 1, de cada línea que se escribe solo se han llenado dos números.',
        },
        { pieza: 'escrita/columna', texto: 'Para los otros dos hay que traerla otra vez.' },
        { pieza: 'cache', texto: 'Al acabar son 200, más que con las de cuatro.' },
      ],
    },
    {
      id: 'tesela-de-ocho',
      titulo: 'Teselas de ocho por ocho',
      pasos: [
        {
          pieza: 'cache/conjunto',
          texto:
            'En ocho columnas se escriben ocho líneas antes de volver a la primera. Van todas al conjunto 0.',
        },
        {
          pieza: 'cache',
          texto: 'Se echan unas a otras, como las dieciséis. Al acabar son 320, igual que sin teselas.',
        },
        { pieza: 'relleno', texto: 'Con la línea de más se reparten entre los cuatro conjuntos, y son 128.' },
      ],
    },
    {
      id: 'una-linea-mas',
      titulo: 'Una línea de más en cada fila',
      pasos: [
        {
          pieza: 'escrita/columna',
          texto:
            'La fila 1 empieza una línea más allá, y la suya va al conjunto 1. Las siguientes, al 2 y al 3.',
        },
        {
          pieza: 'cache',
          texto:
            'Con la fila entera ya no sobra ningún hueco. Pero tocan cinco líneas por conjunto, y caben cuatro.',
        },
        { pieza: 'cache', texto: 'Por eso baja poco, de 320 a 293.' },
        { pieza: 'cache', texto: 'Con teselas hacen falta ocho líneas a la vez, dos por conjunto. Son 128.' },
      ],
    },
    {
      id: 'otros-rellenos',
      titulo: 'Con dos, tres o cuatro líneas de más',
      pasos: [
        {
          pieza: 'escrita/columna',
          texto:
            'Con dos, las filas pares van al conjunto 0 y las impares, al 2. Se usa la mitad de la caché.',
        },
        { pieza: 'cache', texto: 'Al acabar son 320. No ha servido de nada.' },
        { pieza: 'cache', texto: 'Con tres se vuelven a usar los cuatro conjuntos, y son 311.' },
        {
          pieza: 'relleno',
          texto: 'Con cuatro hay ocho líneas de una fila a la siguiente, y van todas otra vez al mismo. 320.',
        },
      ],
    },
    {
      id: 'rellenar-una',
      titulo: 'Rellenar solo una de las dos',
      pasos: [
        {
          pieza: 'relleno',
          texto: 'Con teselas y la línea de más solo en la que se lee son 212 viajes. Sin ella eran 176.',
        },
        {
          pieza: 'relleno',
          texto:
            'Solo en la que se escribe, 128. Son las suyas las que tienen que estar las cuatro a la vez.',
        },
      ],
    },
    {
      id: 'con-la-cuenta-vieja',
      titulo: 'Rellenar y no cambiar la cuenta',
      pasos: [
        {
          pieza: 'escrita',
          texto:
            'Cada fila ocupa ahora 20 sitios. El de la fila 5, columna 2, está en el 5 · 20 + 2, que es el 102.',
        },
        {
          pieza: 'escrita',
          texto:
            'Quien siga multiplicando por 16 escribe en el 82. Está en la fila 4, y ahí tenía que ir otro.',
        },
      ],
    },
  ],
};

export default lamina;
