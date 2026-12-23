import type { Lamina } from '#dominio/anatomia/lamina.ts';

const MIT = (lugar: string) => ({ recurso: 'mit-6172-2018-lec14', lugar });

const lamina: Lamina = {
  id: 'lam-transponer-por-teselas',
  titulo: 'Transponer con una caché en la que no cabe una columna',
  pregunta: '¿Dónde van a parar las líneas de una columna, y qué arreglan las teselas y el relleno?',
  omite: [
    'Las matrices son de 16 por 16 y en cada línea hay cuatro números, para que se puedan contar en el dibujo.',
    'Hay una sola caché, con cuatro conjuntos de cuatro vías. Al llenarse un conjunto sale la línea que lleva más tiempo sin usarse.',
    'No aparecen las páginas ni la TLB. Con ellas pasa algo parecido, porque cada fila de una matriz grande está en otra página.',
  ],
  fuentes: [MIT('pp. 6 a 8')],
  piezas: [
    {
      id: 'leida',
      padre: null,
      nombre: 'La matriz que se lee',
      categoria: 'ilustracion',
      queEs: 'Dieciséis filas de cuatro líneas. Se recorre fila a fila.',
      porQue: 'Con un orden u otro hay que leerla entera, y así cada línea se aprovecha.',
      sinElla: 'No habría nada que transponer.',
      detalle: ['Cuesta 64 líneas, y en los cuatro casos son las mismas.'],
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
      sinElla: 'Una columna cabría, justa, y no habría nada que explicar.',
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
      sinElla: 'Por muchos huecos libres que hubiera, la columna seguiría yendo a uno solo.',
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
        { pieza: 'leida/linea', texto: 'Se trae una línea, y se leen cuatro números seguidos.' },
        {
          pieza: 'escrita/columna',
          texto: 'El primero se escribe en la fila 0, el segundo en la 1, y así hasta la 15.',
        },
        {
          pieza: 'cache/conjunto',
          texto: 'Las dieciséis van al mismo conjunto. La quinta ya echa a la primera.',
        },
        {
          pieza: 'escrita',
          texto:
            'En la columna siguiente hacen falta las mismas dieciséis y no queda ninguna. Son 256 viajes.',
        },
      ],
    },
    {
      id: 'dos-remedios',
      titulo: 'Los dos remedios',
      pasos: [
        {
          pieza: 'tesela',
          texto: 'Cuatro filas y cuatro columnas cada vez. Entre las dos matrices son 176 líneas.',
        },
        { pieza: 'relleno', texto: 'O una línea de más por fila, y ningún cambio en los bucles. Son 293.' },
        {
          pieza: 'cache',
          texto:
            'Con las dos cosas a la vez, las ocho líneas de cada tesela caben siempre. Son 128, cada línea una vez.',
        },
      ],
    },
  ],
};

export default lamina;
