import type { Lamina } from '#dominio/anatomia/lamina.ts';

const kmp = (lugar: string) => ({ recurso: 'knuth-morris-pratt-1977-kmp', lugar });

/** Los comienzos de «abacabab» que tienen algo que salvar, y cuánto salvan. */
const lamina: Lamina = {
  id: 'lam-funcion-de-fallo',
  titulo: 'A dónde se cae desde cada letra de «abacabab»',
  pregunta: 'Cuando la letra que llega no es la que se esperaba, ¿qué parte de lo leído sigue valiendo?',
  omite: [
    'Desde cada estado sale una flecha por cada letra posible. Solo se dibujan la que avanza y la que cae.',
    'Las caídas son las de la tabla sin afinar. La del artículo se salta las que van a fallar otra vez con la misma letra.',
  ],
  fuentes: [kmp('pp. 3-6'), { recurso: 'laaksonen-2018-cph', lugar: 'p. 254' }],
  piezas: [
    {
      id: 'patron',
      padre: null,
      nombre: 'El patrón',
      categoria: 'ilustracion',
      queEs: 'Las ocho letras que se buscan, «abacabab».',
      porQue: 'La tabla se calcula solo con él, antes de abrir el texto.',
      termino: 'busqueda-de-patrones',
    },
    {
      id: 'patron/principio',
      padre: 'patron',
      nombre: 'Las tres primeras',
      categoria: 'ilustracion',
      queEs: '«aba».',
      porQue: 'Son las que se vuelven a encontrar tres letras antes de acabar.',
    },
    {
      id: 'patron/repetido',
      padre: 'patron',
      nombre: 'Las que se repiten',
      categoria: 'ilustracion',
      queEs: 'Las letras quinta, sexta y séptima, otra vez «aba».',
      porQue:
        'Si han casado siete, las últimas tres leídas del texto son estas, y también valen como principio.',
      sinElla: 'Con un patrón sin repeticiones se cae siempre al cero.',
    },
    {
      id: 'estados',
      padre: null,
      nombre: 'Cuántas casan',
      categoria: 'implementacion',
      queEs: 'Nueve estados, del 0 al 8. El número es lo único que se recuerda del texto.',
      porQue:
        'Lo que se ha leído se puede reconstruir a partir de él, porque son las primeras letras del patrón.',
      termino: 'automata-finito',
    },
    {
      id: 'estados/siete',
      padre: 'estados',
      nombre: 'Siete',
      categoria: 'implementacion',
      queEs: 'Falta una letra, la b.',
      porQue: 'Es el estado desde el que más se puede salvar.',
    },
    {
      id: 'estados/tres',
      padre: 'estados',
      nombre: 'Tres',
      categoria: 'implementacion',
      queEs: 'Casa «aba» y se espera una c.',
      porQue: 'Se llega leyendo tres letras o cayendo desde el siete.',
    },
    {
      id: 'estados/ocho',
      padre: 'estados',
      nombre: 'Ocho',
      categoria: 'implementacion',
      queEs: 'Está entero.',
      porQue:
        'Para seguir buscando se cae a 2, porque la siguiente aparición puede haber empezado ya con «ab».',
    },
    {
      id: 'avanzar',
      padre: null,
      nombre: 'La letra buena',
      categoria: 'implementacion',
      queEs: 'Una flecha al estado siguiente, y una letra menos de texto.',
      porQue: 'Es lo único que hace subir el número, y lo sube de uno en uno.',
    },
    {
      id: 'caer',
      padre: null,
      nombre: 'Las caídas',
      categoria: 'implementacion',
      queEs:
        'Una flecha hacia atrás desde cada estado menos el cero, que no tiene a dónde caer. Es la función de fallo.',
      porQue: 'Se sigue sin leer otra letra. La misma se vuelve a comparar en el estado al que se cae.',
      termino: 'funcion-de-fallo',
      sinElla: 'Habría que volver atrás en el texto.',
    },
    {
      id: 'caer/desde-siete',
      padre: 'caer',
      nombre: 'De siete a tres',
      categoria: 'implementacion',
      queEs: 'Se pierden cuatro letras y se salvan tres.',
      porQue: '«aba» es lo más largo que está al principio y al final de «abacaba».',
    },
    {
      id: 'caer/desde-tres',
      padre: 'caer',
      nombre: 'De tres a uno',
      categoria: 'implementacion',
      queEs: 'Se salva una letra, la a.',
      porQue: 'Si la letra tampoco es una c, todavía puede ser una b.',
    },
    {
      id: 'letra',
      padre: null,
      nombre: 'La letra que llega',
      categoria: 'ilustracion',
      queEs: 'En un recorrido es una c y en el otro, una z. Se esperaba una b.',
      porQue: 'No se suelta hasta que algún estado la acepta o no queda ninguno.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'patron/repetido',
      hacia: 'patron/principio',
      explicacion: 'Son las mismas tres letras, y las segundas valen por las primeras.',
    },
    {
      tipo: 'precede',
      desde: 'estados/tres',
      hacia: 'estados/siete',
      explicacion: 'Con las cuatro letras siguientes, «caba», se pasa de uno a otro.',
    },
    {
      tipo: 'precede',
      desde: 'estados/siete',
      hacia: 'estados/ocho',
      explicacion: 'Con una b está entero.',
    },
    {
      tipo: 'alimenta',
      desde: 'patron',
      hacia: 'caer',
      explicacion: 'De las repeticiones del patrón salen todas las caídas.',
    },
    {
      tipo: 'controla',
      desde: 'letra',
      hacia: 'avanzar',
      explicacion: 'Si es la que se espera, se avanza.',
    },
    {
      tipo: 'controla',
      desde: 'letra',
      hacia: 'caer',
      explicacion: 'Si no lo es, se cae y se vuelve a mirar.',
    },
    {
      tipo: 'precede',
      desde: 'caer/desde-siete',
      hacia: 'caer/desde-tres',
      explicacion: 'Las caídas se encadenan. Desde donde se cae se puede volver a caer.',
    },
  ],
  recorridos: [
    {
      id: 'una-c-de-mas',
      titulo: 'Casan siete y llega una c',
      pasos: [
        { pieza: 'estados/siete', texto: 'Se han leído «abacaba» y falta una b.' },
        { pieza: 'letra', texto: 'Llega una c. Por aquí no se puede avanzar.' },
        { pieza: 'patron/repetido', texto: 'Lo último que se ha leído es «aba».' },
        { pieza: 'patron/principio', texto: 'Y el patrón empieza por «aba». Esas tres siguen valiendo.' },
        { pieza: 'caer/desde-siete', texto: 'Se cae de siete a tres, sin leer nada.' },
        { pieza: 'estados/tres', texto: 'Aquí se espera una c, y es la que hay en la mano.' },
        { pieza: 'avanzar', texto: 'Casan cuatro, con la misma letra que había roto el intento.' },
      ],
    },
    {
      id: 'una-z',
      titulo: 'Casan siete y llega una z',
      pasos: [
        { pieza: 'letra', texto: 'Llega una z, que no está en el patrón.' },
        { pieza: 'caer/desde-siete', texto: 'De siete a tres. Se espera una c.' },
        { pieza: 'caer/desde-tres', texto: 'De tres a uno. Se espera una b.' },
        {
          pieza: 'estados',
          texto: 'De uno a cero, y se espera una a. Tampoco. La z se da por perdida y se sigue en cero.',
        },
      ],
    },
  ],
};

export default lamina;
