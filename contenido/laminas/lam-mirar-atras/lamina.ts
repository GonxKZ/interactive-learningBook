import type { Lamina } from '#dominio/anatomia/lamina.ts';

const merrill = (lugar: string) => ({ recurso: '17-2016-merrill-garland-decoupled-lookback-scan', lugar });
const delCapitulo = 'en el programa del capítulo';

const lamina: Lamina = {
  id: 'lam-mirar-atras',
  titulo: 'Cada trozo pregunta a los de delante',
  pregunta: '¿Cómo sabe un bloque cuánto suman todos los trozos anteriores sin esperar a que acaben?',
  omite: [
    'Quién llega antes. En la GPU cambia de una ejecución a otra, y el resultado es el mismo.',
    'Que CUB mira varias fichas a la vez, con los hilos de un warp. En el programa del capítulo las mira un solo hilo, de una en una.',
    'Lo que cada bloque hace con sus números. Aquí solo se sigue la suma del trozo.',
  ],
  fuentes: [merrill('p. 4 a 7')],
  matices: [
    {
      id: 'lee',
      verbo: 'alimenta',
      directa: 'le dice cuánto lleva a',
      inversa: 'lee cuánto lleva',
      detras: { directa: 'que lee su ficha', inversa: 'cuya ficha lee' },
      queSignifica: 'El de detrás lee la ficha del de delante, sin que este se entere.',
    },
  ],
  piezas: [
    {
      id: 'turno',
      padre: null,
      nombre: 'El turno',
      ingles: 'dynamic partition identifier',
      categoria: 'implementacion',
      queEs:
        'Un contador en la memoria global. Cada bloque, al empezar, le suma 1 y se queda con lo que había.',
      porQue: 'Así, el trozo que le toca a un bloque lo decide el orden en que han entrado.',
      sinElla:
        'Un bloque podría esperar a otro que no ha entrado, y si están todos esperando no entra nadie más.',
      cita: merrill('p. 6, §4.4'),
    },
    {
      id: 'trozo',
      padre: null,
      nombre: 'Un trozo',
      ingles: 'tile',
      categoria: 'ilustracion',
      queEs: 'Los números seguidos que lee, suma y escribe un solo bloque.',
      porQue: 'Con todo el trozo en los registros, no hace falta leerlo dos veces.',
      cifras: [{ nombre: 'Números', valor: '4096', categoria: 'ilustracion', matiz: delCapitulo }],
      familia: { cuantas: 16_384, seDistinguenPor: 'el número que les ha dado el turno' },
    },
    {
      id: 'trozo/su-suma',
      padre: 'trozo',
      nombre: 'La suma del trozo',
      ingles: 'aggregate',
      categoria: 'implementacion',
      queEs: 'Lo que suman sus 4096 números, sin contar nada de lo de delante.',
      porQue: 'Se puede calcular sin saber nada de los demás.',
    },
    {
      id: 'trozo/lo-de-antes',
      padre: 'trozo',
      nombre: 'Lo que hay delante',
      ingles: 'exclusive prefix',
      categoria: 'implementacion',
      queEs: 'La suma de todos los trozos anteriores.',
      porQue: 'Hay que añadírsela a cada prefijo del trozo antes de escribirlo.',
    },
    {
      id: 'ficha',
      padre: null,
      nombre: 'La ficha de un trozo',
      ingles: 'partition descriptor',
      categoria: 'implementacion',
      queEs: 'Una palabra de 64 bits en la memoria global, con una bandera y un número.',
      porQue: 'Es la única manera de que un bloque se entere de lo que lleva otro.',
      detalle: [
        'La bandera y el número van en la misma palabra y se escriben de una vez. Si fueran por separado, alguien podría ver la bandera nueva con el número viejo, y haría falta una valla entre los dos.',
      ],
      familia: { cuantas: 16_384, seDistinguenPor: 'el trozo del que hablan' },
      cita: merrill('p. 5, §4.1, y p. 7'),
    },
    {
      id: 'ficha/vacia',
      padre: 'ficha',
      nombre: 'Vacía',
      ingles: 'X, invalid',
      categoria: 'implementacion',
      queEs: 'Nadie ha escrito nada todavía.',
      porQue: 'Con ella empiezan todas. Quien la encuentra tiene que esperar.',
    },
    {
      id: 'ficha/suma',
      padre: 'ficha',
      nombre: 'Suma',
      ingles: 'A, aggregate available',
      categoria: 'implementacion',
      queEs: 'El número es lo que suma ese trozo, y nada más.',
      porQue: 'Se puede publicar enseguida, y con ella el de detrás ya no tiene que esperar.',
    },
    {
      id: 'ficha/prefijo',
      padre: 'ficha',
      nombre: 'Prefijo',
      ingles: 'P, prefix available',
      categoria: 'implementacion',
      queEs: 'El número es la suma de ese trozo y de todos los de delante.',
      porQue: 'Quien la encuentra puede dejar de mirar atrás.',
    },
    {
      id: 'salida',
      padre: null,
      nombre: 'El vector de prefijos',
      categoria: 'ilustracion',
      queEs: 'Lo que escribe cada bloque cuando sabe lo que hay delante.',
      porQue: 'Entre leer y escribir no se ha vuelto a tocar la memoria, salvo para las fichas.',
      cifras: [
        {
          nombre: 'Movimiento',
          valor: 'dos veces el vector',
          categoria: 'implementacion',
          matiz: 'una de lectura y otra de escritura, lo mismo que copiarlo',
          cita: merrill('p. 1'),
        },
      ],
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'turno',
      hacia: 'trozo',
      explicacion: 'Decide qué trozo lee cada bloque.',
    },
    {
      tipo: 'transforma',
      desde: 'trozo/su-suma',
      hacia: 'ficha/suma',
      explicacion: 'Se publica en cuanto está calculada.',
    },
    {
      tipo: 'precede',
      desde: 'ficha/vacia',
      hacia: 'ficha/suma',
      explicacion: 'Todas se borran antes de lanzar el kernel.',
    },
    {
      tipo: 'precede',
      desde: 'ficha/suma',
      hacia: 'ficha/prefijo',
      explicacion: 'La misma ficha se vuelve a escribir cuando ya se sabe lo que hay delante.',
    },
    {
      tipo: 'alimenta',
      matiz: 'lee',
      desde: 'ficha/suma',
      hacia: 'trozo/lo-de-antes',
      explicacion: 'Se añade a la cuenta y se sigue con el trozo anterior.',
    },
    {
      tipo: 'alimenta',
      matiz: 'lee',
      desde: 'ficha/prefijo',
      hacia: 'trozo/lo-de-antes',
      explicacion: 'Se añade a la cuenta y se termina, porque ya incluye todo lo de delante.',
    },
    {
      tipo: 'espera',
      desde: 'trozo/lo-de-antes',
      hacia: 'ficha/vacia',
      explicacion: 'Se vuelve a leer hasta que cambie.',
    },
    {
      tipo: 'transforma',
      desde: 'trozo/lo-de-antes',
      hacia: 'salida',
      explicacion: 'Se suma a los prefijos de dentro del trozo, y el resultado se escribe.',
    },
  ],
  recorridos: [
    {
      id: 'un-bloque',
      titulo: 'Un bloque, de principio a fin',
      pasos: [
        { pieza: 'turno', texto: 'Entra y le toca, por ejemplo, el trozo 7.' },
        { pieza: 'trozo/su-suma', texto: 'Lee sus 4096 números y los suma.' },
        { pieza: 'ficha/suma', texto: 'Publica esa suma. El trozo 8 ya puede usarla.' },
        { pieza: 'trozo/lo-de-antes', texto: 'Mira la ficha del 6, y después la del 5.' },
        { pieza: 'ficha/prefijo', texto: 'La del 5 tiene un prefijo. No hace falta mirar más.' },
        { pieza: 'salida', texto: 'Publica su prefijo y escribe los 4096 números.' },
      ],
    },
    {
      id: 'sin-turno',
      titulo: 'Lo que pasa si se reparten al revés',
      pasos: [
        { pieza: 'trozo', texto: 'Los primeros bloques cogen los últimos trozos.' },
        { pieza: 'ficha/vacia', texto: 'Miran la ficha del anterior, que está vacía. Esperan.' },
        { pieza: 'trozo', texto: 'El que tendría que escribirla no cabe hasta que salga alguno.' },
        { pieza: 'turno', texto: 'Con el turno no puede pasar. Los de delante siempre han entrado antes.' },
      ],
    },
  ],
};

export default lamina;
