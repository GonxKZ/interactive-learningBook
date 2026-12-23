import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const norma = (lugar: string) => ({ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar });

const VALORES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19] as const;

const elementos = VALORES.map((valor, i): Pieza => ({
  id: `array/elemento-${i}`,
  padre: 'array',
  nombre: `\`a[${i}]\``,
  categoria: 'norma',
  queEs: `Un \`int\` que vale ${valor}.`,
  porQue:
    i === 0
      ? 'Es el elemento con el que empieza el array, así que los dos tienen la misma dirección.'
      : `Tiene ${i === 1 ? 'un elemento' : `${i} elementos`} delante, y por eso su índice es ${i}.`,
  cifras: [
    {
      nombre: 'Bytes',
      valor: `del ${4 * i} al ${4 * i + 3}`,
      categoria: 'implementacion',
      matiz: 'en x86-64',
    },
  ],
}));

/** El 11 en memoria, con el byte menos significativo delante. */
const bytesDelSegundo = ['0b', '00', '00', '00'].map((byte, i): Pieza => ({
  id: `array/elemento-1/byte-${i}`,
  padre: 'array/elemento-1',
  nombre: `Byte ${4 + i}`,
  categoria: 'implementacion',
  queEs: `Vale \`0x${byte}\`.`,
  porQue:
    i === 0
      ? 'Su dirección es la de `a[1]`. En x86-64 el byte que menos pesa va delante, y aquí lleva el 11 entero.'
      : 'Un `int` tiene cuatro bytes aunque el número sea pequeño. Con 11, este se queda a cero.',
}));

const seguidos: readonly Relacion[] = VALORES.map((_, i) => ({
  tipo: 'precede',
  matiz: 'justo-antes',
  desde: `array/elemento-${i}`,
  hacia: i === 9 ? 'uno-mas-alla' : `array/elemento-${i + 1}`,
  explicacion:
    i === 9
      ? 'Acaba en el byte 39. El siguiente es el 40, y ya no es del array.'
      : `Acaba en el byte ${4 * i + 3} y el siguiente empieza en el ${4 * i + 4}, sin nada en medio.`,
}));

const lamina: Lamina = {
  id: 'lam-array-y-puntero-al-primero',
  titulo: 'Un array, y los punteros que se sacan de él',
  pregunta: '¿Qué hay en la memoria cuando se declara un array de diez enteros, y qué se calcula al vuelo?',
  omite: [
    'Las direcciones están contadas desde el principio del array. En un programa de verdad son números como `0x7ffd3a10`, distintos en cada ejecución.',
    'Solo `a[1]` se abre hasta los bytes. Los otros nueve elementos están hechos igual.',
    'Un compilador puede guardar el puntero de un parámetro en un registro y no darle sitio en la memoria. Aquí se dibuja en la pila, como lo deja GCC sin optimizar.',
  ],
  fuentes: [norma('§6.3.2.1, párr. 3'), norma('§6.5.7, párr. 9'), norma('§6.7.7.4, párr. 6')],
  piezas: [
    {
      id: 'array',
      padre: null,
      nombre: 'El array `a`',
      categoria: 'norma',
      queEs: 'Diez enteros seguidos. Es lo único que esta declaración pone en la memoria.',
      porQue:
        'En B había además una celda con la dirección del primero. Ritchie la quitó para poder meter arrays dentro de una estructura.',
      sinElla: 'No hay a qué apuntar. Las expresiones de abajo se calculan a partir de su dirección.',
      detalle: [
        'En ninguno de sus bytes está escrito cuántos elementos tiene. Lo sabe el compilador, porque está en el tipo.',
      ],
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '40 bytes',
          categoria: 'implementacion',
          matiz: '10 `int` de 4 bytes en x86-64',
        },
      ],
      cita: { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'pág. 7' },
    },
    ...elementos,
    ...bytesDelSegundo,
    {
      id: 'uno-mas-alla',
      padre: null,
      nombre: 'Uno más allá del final',
      ingles: 'one past the end',
      categoria: 'norma',
      termino: 'uno-mas-alla-del-final',
      queEs: 'La posición que sigue a `a[9]`. No hay ningún elemento.',
      porQue: 'Un bucle que avanza con un puntero necesita una dirección en la que parar.',
      detalle: ['Un puntero puede estar aquí y compararse, pero no leer.'],
      cifras: [{ nombre: 'Dirección', valor: 'byte 40', categoria: 'ilustracion' }],
      cita: norma('§6.5.7, párr. 9'),
    },
    {
      id: 'expresiones',
      padre: null,
      nombre: 'Lo que se calcula',
      categoria: 'norma',
      queEs: 'Valores que salen al evaluar una expresión en la que aparece `a`.',
      porQue:
        'La dirección del array no está guardada en ninguna parte. El compilador sabe dónde ha puesto el array y la calcula cuando hace falta.',
      detalle: ['Ninguno de ellos tiene sitio en la memoria. Duran lo que dura el cálculo.'],
    },
    {
      id: 'expresiones/a',
      padre: 'expresiones',
      nombre: '`a`',
      categoria: 'norma',
      termino: 'conversion-de-array-a-puntero',
      queEs:
        'El nombre del array, que en casi todas las expresiones se convierte en un puntero al primer elemento.',
      porQue: 'Con la dirección del primero se llega a todos los demás.',
      sinElla: 'Un array no se podría pasar a una función ni recorrer con corchetes.',
      detalle: [
        'No se convierte detrás de `sizeof`, de `typeof` ni de `&`. Un literal que da valor a un array tampoco lo hace.',
      ],
      cifras: [
        { nombre: 'Tipo', valor: '`int *`', categoria: 'norma' },
        { nombre: 'Señala', valor: '4 bytes', categoria: 'implementacion', matiz: 'un `int`' },
      ],
      cita: norma('§6.3.2.1, párr. 3'),
    },
    {
      id: 'expresiones/direccion-del-primero',
      padre: 'expresiones',
      nombre: '`&a[0]`',
      categoria: 'norma',
      queEs: 'La dirección del primer elemento, pedida sin rodeos.',
      porQue: 'Dice con todas las letras lo que `a` dice por costumbre.',
      cifras: [{ nombre: 'Tipo', valor: '`int *`', categoria: 'norma' }],
    },
    {
      id: 'expresiones/a-mas-uno',
      padre: 'expresiones',
      nombre: '`a + 1`',
      categoria: 'norma',
      termino: 'aritmetica-de-punteros',
      queEs: 'La dirección del segundo elemento.',
      porQue: 'Sumar 1 avanza un elemento, y cada uno mide cuatro bytes.',
      cifras: [
        { nombre: 'Tipo', valor: '`int *`', categoria: 'norma' },
        { nombre: 'Dirección', valor: 'byte 4', categoria: 'ilustracion' },
      ],
      cita: norma('§6.5.7, párr. 9'),
    },
    {
      id: 'expresiones/direccion-del-array',
      padre: 'expresiones',
      nombre: '`&a`',
      categoria: 'norma',
      queEs: 'La dirección del array entero. Es el mismo número que `a`, con otro tipo.',
      porQue: 'Con este tipo el compilador sigue sabiendo que hay diez elementos.',
      cifras: [
        { nombre: 'Tipo', valor: '`int (*)[10]`', categoria: 'norma' },
        { nombre: 'Señala', valor: '40 bytes', categoria: 'implementacion', matiz: 'el array completo' },
      ],
    },
    {
      id: 'expresiones/direccion-del-array-mas-uno',
      padre: 'expresiones',
      nombre: '`&a + 1`',
      categoria: 'norma',
      queEs: 'La dirección que está un array más allá.',
      porQue: 'La suma avanza lo que mide aquello a lo que se apunta, y aquí son los diez enteros.',
      cifras: [
        { nombre: 'Tipo', valor: '`int (*)[10]`', categoria: 'norma' },
        { nombre: 'Dirección', valor: 'byte 40', categoria: 'ilustracion' },
      ],
    },
    {
      id: 'expresiones/tamano',
      padre: 'expresiones',
      nombre: '`sizeof a`',
      categoria: 'norma',
      queEs: 'Cuántos bytes ocupa el array, sin convertirlo en puntero.',
      porQue:
        'El compilador lo saca del tipo, y al ejecutarse el programa ya es un número escrito en el código.',
      cifras: [{ nombre: 'Vale', valor: '40', categoria: 'implementacion', matiz: 'en x86-64' }],
      cita: norma('§6.5.4.4, párr. 2'),
    },
    {
      id: 'parametro',
      padre: null,
      nombre: 'El parámetro `v`',
      categoria: 'norma',
      queEs: 'La variable de `int suma(int v[])`. Aunque se escriba con corchetes, es un puntero.',
      porQue:
        'C no copia arrays al llamar a una función. Copia la dirección del primer elemento, y hace falta un sitio donde guardarla.',
      detalle: [
        'Este sí es un puntero guardado en alguna parte, con su propia dirección. Se le puede dar otro valor sin que el array se entere.',
        '`sizeof v` mide el puntero.',
      ],
      cifras: [
        { nombre: 'Tipo', valor: '`int *`', categoria: 'norma' },
        { nombre: 'Tamaño', valor: '8 bytes', categoria: 'implementacion', matiz: 'en x86-64' },
      ],
      cita: norma('§6.7.7.4, párr. 6'),
    },
  ],
  matices: [
    {
      id: 'justo-antes',
      verbo: 'precede',
      directa: 'está justo antes que',
      inversa: 'está justo después de',
      detras: { directa: 'justo después de esto', inversa: 'justo antes de esto' },
      queSignifica: 'Sus bytes van seguidos en la memoria. Habla de dónde están y no de cuándo ocurren.',
    },
    {
      id: 'mismo-valor',
      verbo: 'equivale',
      directa: 'da lo mismo que',
      inversa: 'da lo mismo que',
      detras: { directa: 'con el mismo valor', inversa: 'con el mismo valor' },
      queSignifica: 'Las dos expresiones tienen el mismo valor y el mismo tipo.',
    },
    {
      id: 'misma-direccion',
      verbo: 'equivale',
      directa: 'tiene la misma dirección que',
      inversa: 'tiene la misma dirección que',
      detras: { directa: 'en la misma dirección', inversa: 'en la misma dirección' },
      queSignifica: 'El número coincide, pero el tipo es otro, y se nota al sumar.',
    },
  ],
  relaciones: [
    ...seguidos,
    ...[0, 1, 2].map((i): Relacion => ({
      tipo: 'precede',
      matiz: 'justo-antes',
      desde: `array/elemento-1/byte-${i}`,
      hacia: `array/elemento-1/byte-${i + 1}`,
      explicacion: 'Van seguidos, y el que menos pesa está primero.',
    })),
    {
      tipo: 'transforma',
      desde: 'array',
      hacia: 'expresiones/a',
      explicacion: 'Al nombrarlo en una expresión, lo que se obtiene es un puntero a su primer elemento.',
    },
    {
      tipo: 'necesita',
      desde: 'expresiones/a',
      hacia: 'array',
      explicacion: 'La dirección que da es la del array. Si el array deja de existir, deja de servir.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/a',
      hacia: 'array/elemento-0',
      explicacion: 'Señala un solo entero, el primero.',
    },
    {
      tipo: 'equivale',
      matiz: 'mismo-valor',
      desde: 'expresiones/a',
      hacia: 'expresiones/direccion-del-primero',
      explicacion: 'Escribir `a` donde se convierte es escribir `&a[0]`.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/direccion-del-primero',
      hacia: 'array/elemento-0',
      explicacion: 'Es la dirección del operando que lleva detrás de `&`.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/a-mas-uno',
      hacia: 'array/elemento-1',
      explicacion: 'Está cuatro bytes más allá que `a`.',
    },
    {
      tipo: 'necesita',
      desde: 'expresiones/a-mas-uno',
      hacia: 'expresiones/a',
      explicacion: 'Para sumar hace falta un puntero, y lo da la conversión.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/direccion-del-array',
      hacia: 'array',
      explicacion: 'Señala los cuarenta bytes de una vez.',
    },
    {
      tipo: 'equivale',
      matiz: 'misma-direccion',
      desde: 'expresiones/direccion-del-array',
      hacia: 'expresiones/a',
      explicacion:
        'El array empieza donde empieza su primer elemento. Al sumarles 1, una avanza 40 bytes y la otra, 4.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/direccion-del-array-mas-uno',
      hacia: 'uno-mas-alla',
      explicacion: 'Un array más allá es justo donde este acaba.',
    },
    {
      tipo: 'describe',
      desde: 'expresiones/tamano',
      hacia: 'array',
      explicacion: 'Mide el array entero, porque detrás de `sizeof` no hay conversión.',
    },
    {
      tipo: 'copia',
      desde: 'parametro',
      hacia: 'expresiones/a',
      explicacion: 'Al llamar a la función con `suma(a)`, el valor de `a` ya convertido se copia en `v`.',
    },
    {
      tipo: 'apunta',
      desde: 'parametro',
      hacia: 'array/elemento-0',
      explicacion: 'Con esta dirección la función lee y escribe en el array de quien la llamó.',
    },
  ],
  recorridos: [
    {
      id: 'del-array-a-la-funcion',
      titulo: 'Qué se pierde al pasar un array a una función',
      pasos: [
        { pieza: 'array', texto: 'El array ocupa 40 bytes, y eso es todo lo que hay en la memoria.' },
        {
          pieza: 'expresiones/tamano',
          texto: 'Aquí el compilador ve el tipo `int [10]`, así que `sizeof a` vale 40.',
        },
        {
          pieza: 'expresiones/a',
          texto:
            'Al escribirlo como argumento se convierte en la dirección de `a[0]`. El tipo es `int *`, y en él ya no está el diez.',
        },
        {
          pieza: 'parametro',
          texto:
            'Esa dirección se copia en `v`. La función recibe ocho bytes y nada que diga cuántos enteros hay detrás.',
        },
        {
          pieza: 'array/elemento-0',
          texto: 'Con `v[0]` llega al mismo entero que `a[0]`. No se ha copiado ninguno.',
        },
      ],
    },
    {
      id: 'un-mismo-byte-dos-pasos',
      titulo: 'El mismo byte y dos maneras de sumar 1',
      pasos: [
        { pieza: 'expresiones/a', texto: '`a` da la dirección del byte 0 y señala un entero.' },
        { pieza: 'expresiones/direccion-del-array', texto: '`&a` da también el byte 0, y señala los diez.' },
        { pieza: 'expresiones/a-mas-uno', texto: 'Sumar 1 al primero lleva al byte 4, donde está `a[1]`.' },
        {
          pieza: 'expresiones/direccion-del-array-mas-uno',
          texto: 'Sumar 1 al segundo lleva al byte 40, donde el array ha acabado.',
        },
      ],
    },
  ],
};

export default lamina;
