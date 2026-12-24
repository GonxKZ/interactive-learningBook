import type { Lamina } from '#dominio/anatomia/lamina.ts';

const langmead = (lugar: string) => ({ recurso: 'jhu-langmead-2015-bwt', lugar });

/** Las siete vueltas de «patata$», ordenadas, y lo que une la última columna con la primera. */
const lamina: Lamina = {
  id: 'lam-matriz-de-burrows-wheeler',
  titulo: 'Las vueltas de «patata$», en orden',
  pregunta: '¿Cómo se sabe qué letra de la primera columna es cada letra de la última?',
  omite: [
    'Las columnas de en medio se dibujan y no se guardan nunca.',
    'El orden de las vueltas se saca del array de sufijos, sin escribirlas.',
  ],
  fuentes: [langmead('pp. 2-6, 13-20 y 24-30')],
  piezas: [
    {
      id: 'matriz',
      padre: null,
      nombre: 'Las siete vueltas',
      categoria: 'ilustracion',
      queEs: 'El texto empezado en cada una de sus letras, dando la vuelta al llegar al final.',
      porQue: 'Puestas en orden alfabético quedan en el mismo orden que los finales.',
      termino: 'transformada-de-burrows-wheeler',
    },
    {
      id: 'matriz/dolar',
      padre: 'matriz',
      nombre: 'La fila del $',
      categoria: 'ilustracion',
      queEs: '«$patata», la fila 0.',
      porQue:
        'El $ va delante de todas las letras. Su última letra es la última del texto, y por ella se empieza a volver.',
    },
    {
      id: 'matriz/medio',
      padre: 'matriz',
      nombre: 'Las columnas de en medio',
      categoria: 'ilustracion',
      queEs: 'Cinco letras por fila.',
      porQue: 'Han servido para ordenar y ya no hacen falta.',
    },
    {
      id: 'primera',
      padre: null,
      nombre: 'La primera columna, F',
      categoria: 'implementacion',
      queEs:
        '$, a, a, a, p, t, t. Las letras del texto en orden. Está otra vez detrás de L, porque cada fila da la vuelta y a su última letra le sigue la primera.',
      porQue: 'Como está ordenada, basta saber cuántas hay de cada una para saber dónde empiezan las suyas.',
    },
    {
      id: 'primera/aes',
      padre: 'primera',
      nombre: 'Las tres aes',
      categoria: 'implementacion',
      queEs: 'Las filas 1, 2 y 3.',
      porQue: 'Están ordenadas entre ellas por lo que viene detrás de cada una, «$», «ta$» y «tata$».',
    },
    {
      id: 'primera/tes',
      padre: 'primera',
      nombre: 'Las dos tes',
      categoria: 'implementacion',
      queEs: 'Las filas 5 y 6.',
      porQue: 'Detrás de la primera viene «a$», y de la segunda, «ata$».',
    },
    {
      id: 'primera/pe',
      padre: 'primera',
      nombre: 'La pe',
      categoria: 'implementacion',
      queEs: 'La fila 4, que es el texto entero.',
      porQue: 'Solo hay una, y no hay que decidir cuál es.',
    },
    {
      id: 'ultima',
      padre: null,
      nombre: 'La última columna, L',
      categoria: 'implementacion',
      queEs: 'a, t, t, p, $, a, a. Las mismas letras en otro orden.',
      porQue: 'Cada una es la que va en el texto justo delante de su fila. Es lo que se guarda.',
      sinElla:
        'No se podría volver al texto ni buscar en él. F sola dice cuántas letras hay de cada una y nada de su orden.',
      termino: 'transformada-de-burrows-wheeler',
    },
    {
      id: 'ultima/aes',
      padre: 'ultima',
      nombre: 'Las tres aes de L',
      categoria: 'implementacion',
      queEs: 'En las filas 0, 5 y 6.',
      porQue: 'Detrás de ellas viene su propia fila, y las filas están en orden. Por eso van igual que en F.',
    },
    {
      id: 'ultima/tes',
      padre: 'ultima',
      nombre: 'Las dos tes de L',
      categoria: 'implementacion',
      queEs: 'En las filas 1 y 2.',
      porQue: 'La primera es la que va delante de «a$», y la segunda, la que va delante de «ata$».',
    },
    {
      id: 'ultima/dolar',
      padre: 'ultima',
      nombre: 'El $ de L',
      categoria: 'implementacion',
      queEs: 'En la fila 4.',
      porQue: 'Delante de esa fila no hay nada, porque es el principio del texto. Aquí se acaba de volver.',
      sinElla: 'Se seguiría dando vueltas al mismo texto.',
    },
    {
      id: 'salto',
      padre: null,
      nombre: 'De L a F',
      categoria: 'implementacion',
      queEs:
        'La primera a de L es la primera a de F, la segunda es la segunda, y así con cada letra. Por eso los hilos de una misma letra no se cruzan.',
      porQue: 'Lleva de una fila a la que empieza una letra antes en el texto.',
      termino: 'busqueda-hacia-atras',
    },
    {
      id: 'intervalo',
      padre: null,
      nombre: 'Las filas que quedan',
      categoria: 'ilustracion',
      queEs:
        'Las que empiezan por lo que se lleva leído del patrón. Están seguidas, y antes de empezar son todas.',
      porQue: 'Con dos números, la primera y la que sigue a la última, se sabe cuántas son.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'ultima',
      hacia: 'primera',
      explicacion: 'En el texto, la letra de L va justo delante de la de F de su misma fila.',
    },
    {
      tipo: 'equivale',
      desde: 'ultima/aes',
      hacia: 'primera/aes',
      explicacion: 'Son las mismas aes del texto y en el mismo orden.',
    },
    {
      tipo: 'equivale',
      desde: 'ultima/tes',
      hacia: 'primera/tes',
      explicacion: 'Con las tes pasa lo mismo.',
    },
    {
      tipo: 'necesita',
      desde: 'salto',
      hacia: 'ultima',
      explicacion: 'Hay que contar cuántas letras iguales hay por encima en L.',
    },
    {
      tipo: 'apunta',
      desde: 'salto',
      hacia: 'primera',
      explicacion: 'Esa cuenta dice cuál de las de F es.',
    },
    {
      tipo: 'transforma',
      desde: 'salto',
      hacia: 'intervalo',
      explicacion: 'Con cada letra del patrón se mueven los dos extremos.',
    },
    {
      tipo: 'alimenta',
      desde: 'matriz/medio',
      hacia: 'primera/aes',
      explicacion: 'Las letras de en medio deciden el orden de las filas que empiezan igual.',
    },
    {
      tipo: 'precede',
      desde: 'matriz/dolar',
      hacia: 'ultima/dolar',
      explicacion: 'Se empieza a volver en la fila del $ y se acaba cuando aparece en L.',
    },
    {
      tipo: 'apunta',
      desde: 'ultima/dolar',
      hacia: 'primera/pe',
      explicacion: 'Su fila es la que empieza por la pe, la primera letra del texto.',
    },
  ],
  recorridos: [
    {
      id: 'volver',
      titulo: 'Recuperar el texto',
      pasos: [
        {
          pieza: 'matriz/dolar',
          texto: 'La fila 0 empieza por $. Su última letra, una a, es la última del texto.',
        },
        {
          pieza: 'ultima/aes',
          texto:
            'Es la primera a de L. Detrás de ella la fila vuelve a empezar, y por eso a la derecha está F otra vez.',
        },
        { pieza: 'primera/aes', texto: 'Y la primera a de F está en la fila 1. Allí se va.' },
        {
          pieza: 'ultima/tes',
          texto: 'La fila 1 acaba en t, así que delante de esa a había una t. Van «ta».',
        },
        { pieza: 'primera/tes', texto: 'Es la primera t, y en F está en la fila 5.' },
        { pieza: 'salto', texto: 'De la 5 se va a la 2, de la 2 a la 6 y de la 6 a la 3. Van «atata».' },
        { pieza: 'primera/pe', texto: 'La fila 3 acaba en p, y la única p de F está en la fila 4.' },
        { pieza: 'ultima/dolar', texto: 'La fila 4 acaba en $. Ha salido «patata», de atrás adelante.' },
      ],
    },
    {
      id: 'buscar-ata',
      titulo: 'Buscar «ata»',
      pasos: [
        {
          pieza: 'primera/aes',
          texto: 'Se empieza por la última letra. Las que empiezan por a son las filas 1, 2 y 3.',
        },
        { pieza: 'ultima/tes', texto: 'De esas tres, la 1 y la 2 llevan delante una t. La 3 no.' },
        { pieza: 'primera/tes', texto: 'Esas dos tes son en F las filas 5 y 6, que empiezan por «ta».' },
        { pieza: 'ultima/aes', texto: 'Las dos llevan delante una a, la segunda y la tercera de L.' },
        { pieza: 'intervalo', texto: 'En F son las filas 2 y 3. Empiezan por «ata», y son dos apariciones.' },
      ],
    },
  ],
};

export default lamina;
