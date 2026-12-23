import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const N3231 = '04-especificacion-2024-wg14-ts6010-n3231';
const VALIDO: Cita = { recurso: N3231, lugar: '§6.2.5, párr. 20' };
const DEFINICIONES: Cita = { recurso: N3231, lugar: '§3.17 y §3.20' };
const EXPONER: Cita = { recurso: N3231, lugar: '§6.2.6.1, párrs. 4 y 5' };
const CONVERTIR: Cita = { recurso: N3231, lugar: '§6.3.2.3' };
const SUMAR: Cita = { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.7, párr. 9' };

const norma = 'norma' as const;

const piezas: readonly Pieza[] = [
  {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria',
    categoria: 'implementacion',
    queEs: 'Ocho bytes seguidos, del `0x1000` al `0x1007`, en los que el compilador ha puesto dos variables.',
    porQue:
      'Para que haya un final de una y un principio de otra en el mismo punto hace falta que se toquen.',
    sinElla:
      'Con un hueco entre las dos, el final de `x` no sería el principio de `y` y no habría confusión.',
    detalle: [
      'El orden y los huecos los decide el compilador. Este es uno de los posibles.',
      'Las direcciones son inventadas, para que se lean bien. En tu máquina son más largas y cambian.',
    ],
  },
  {
    id: 'instancia-x',
    padre: 'memoria',
    nombre: 'La memoria de `x`',
    ingles: 'storage instance',
    categoria: norma,
    termino: 'objeto',
    queEs: 'Los cuatro bytes que se reservaron de una vez para `x`. La valla marca hasta dónde llegan.',
    porQue: 'Es lo que identifica una procedencia. Quien sale de aquí tiene permiso para estos cuatro bytes.',
    sinElla: 'Un puntero no podría ser de nadie, y solo quedaría su dirección.',
    cifras: [
      { nombre: 'Principio', valor: '0x1000', categoria: 'ilustracion' },
      {
        nombre: 'Final',
        valor: '0x1004',
        categoria: 'ilustracion',
        matiz: 'el primer byte que ya no es suyo',
      },
    ],
    cita: DEFINICIONES,
  },
  {
    id: 'instancia-y',
    padre: 'memoria',
    nombre: 'La memoria de `y`',
    ingles: 'storage instance',
    categoria: norma,
    termino: 'objeto',
    queEs: 'Los cuatro bytes de `y`. Empiezan donde acaban los de `x`.',
    porQue: 'Es la vecina. Con ella aquí, una misma dirección es el final de una y el principio de otra.',
    sinElla: 'En `0x1004` no habría nada, y escribir por `&x + 1` podría parar el programa.',
    cifras: [
      { nombre: 'Principio', valor: '0x1004', categoria: 'ilustracion' },
      { nombre: 'Final', valor: '0x1008', categoria: 'ilustracion' },
    ],
    cita: DEFINICIONES,
  },
  {
    id: 'linde',
    padre: 'memoria',
    nombre: 'La dirección 0x1004',
    categoria: norma,
    queEs: 'El punto donde acaba `x` y empieza `y`.',
    porQue:
      'C deja que un puntero llegue hasta el final de un objeto, para poder recorrer un array y saber cuándo parar.',
    sinElla:
      'Habría que prohibir los punteros al final, y con ellos casi todos los bucles que usan punteros.',
    detalle: [
      'Al final se puede llegar, y desde él se puede retroceder. Lo que no se puede es leer ni escribir.',
    ],
    cita: SUMAR,
  },
  {
    id: 'puntero-p',
    padre: null,
    nombre: '`p = &x + 1`',
    categoria: norma,
    termino: 'puntero',
    queEs: 'Un puntero que ha salido de `x` y ha avanzado un `int`.',
    porQue: 'Es el que engaña. Mirando solo la dirección parece un puntero a `y`.',
    sinElla: 'Con `q` solo no hay nada que explicar.',
    cita: VALIDO,
  },
  {
    id: 'direccion-p',
    padre: 'puntero-p',
    nombre: 'La dirección de `p`',
    categoria: 'abi',
    queEs: 'El número `0x1004`, guardado en ocho bytes.',
    porQue: 'Dice dónde. Es lo único que ve el procesador.',
    sinElla: 'No habría adónde ir a leer.',
    cita: VALIDO,
  },
  {
    id: 'byte-p',
    padre: 'direccion-p',
    nombre: 'Un byte de la dirección',
    categoria: 'abi',
    termino: 'byte',
    queEs: 'Cada uno de los ocho bytes del puntero: 04 10 y seis ceros, con el menos significativo delante.',
    porQue: 'Es lo que compara `memcmp`. En ninguno pone de dónde ha salido `p`.',
    sinElla: 'Con siete bytes no hay dirección.',
    familia: { cuantas: 8, seDistinguenPor: 'su distancia al principio del puntero, de 0 a 7' },
  },
  {
    id: 'procedencia-p',
    padre: 'puntero-p',
    nombre: 'La procedencia de `p`',
    ingles: 'provenance',
    categoria: norma,
    termino: 'procedencia',
    queEs: 'De qué memoria es `p`. Es de `x`, porque salió de `&x`, y sumarle 1 no lo cambia.',
    porQue: 'Dice de quién. Con ella se decide si se puede usar la dirección.',
    sinElla:
      '`p` y `q` serían el mismo puntero, y el compilador tendría que releer `y` tras cada escritura en `x`.',
    detalle: [
      'En un x86-64 no está en ningún byte. Existe en las reglas y en los apuntes del compilador.',
      'En un procesador con CHERI sí viaja con el puntero, en forma de límites.',
    ],
    cita: DEFINICIONES,
  },
  {
    id: 'puntero-q',
    padre: null,
    nombre: '`q = &y`',
    categoria: norma,
    termino: 'puntero',
    queEs: 'Un puntero al principio de `y`.',
    porQue: 'Con los mismos ocho bytes que `p`, es el que sí puede usarse en esa dirección.',
    sinElla: 'No habría con quién comparar a `p`.',
    cita: VALIDO,
  },
  {
    id: 'direccion-q',
    padre: 'puntero-q',
    nombre: 'La dirección de `q`',
    categoria: 'abi',
    queEs: 'También `0x1004`.',
    porQue: 'Dice dónde, y dice lo mismo que la de `p`.',
    sinElla: 'No habría adónde ir a leer.',
    cita: VALIDO,
  },
  {
    id: 'procedencia-q',
    padre: 'puntero-q',
    nombre: 'La procedencia de `q`',
    ingles: 'provenance',
    categoria: norma,
    termino: 'procedencia',
    queEs: 'De qué memoria es `q`. Es de `y`.',
    porQue: 'Es la que hace que `*q` esté permitido en una dirección en la que `*p` no lo está.',
    sinElla: 'No habría manera de distinguir a `q` de `p`.',
    cita: DEFINICIONES,
  },
  {
    id: 'entero',
    padre: null,
    nombre: 'El entero `(uintptr_t)p`',
    categoria: norma,
    queEs: 'El número `0x1004` a secas, en una variable de tipo entero.',
    porQue:
      'Con un entero se pueden hacer cuentas que con un puntero no: quitar bits, hacer un XOR, guardarlo.',
    sinElla: 'No se podrían esconder marcas en una dirección ni buscar el principio de su página.',
    detalle: ['No lleva procedencia. La ha perdido al dejar de ser un puntero.'],
    cita: CONVERTIR,
  },
  {
    id: 'lista-de-expuestas',
    padre: null,
    nombre: 'La lista de memorias expuestas',
    ingles: 'exposed storage instances',
    categoria: norma,
    queEs: 'La cuenta de qué memorias se han enseñado, al convertir en entero algún puntero suyo.',
    porQue:
      'Permite volver de un entero a un puntero sin dejar que un número inventado llegue a cualquier variable.',
    sinElla:
      'O ningún entero podría volver a ser puntero, o cualquiera podría adivinar la dirección de una variable local.',
    detalle: ['Solo crece. Lo que se ha expuesto no se puede volver a esconder.'],
    cita: EXPONER,
  },
  {
    id: 'puntero-r',
    padre: null,
    nombre: '`r = (int *)entero`',
    categoria: norma,
    termino: 'puntero',
    queEs: 'El puntero que sale al convertir el entero.',
    porQue: 'Es el viaje de vuelta. El número pone la dirección, y la lista pone la procedencia.',
    sinElla: 'Convertir un puntero en entero sería un camino sin regreso.',
    detalle: [
      'Si en la lista solo está `x`, es de `x`.',
      'Si están las dos, queda por decidir. `*r` decide que es de `y`, y `r - 1`, que es de `x`.',
      'Si no está ninguna, no tiene procedencia y no se puede usar.',
    ],
    cita: CONVERTIR,
  },
];

const de = (
  tipo: Relacion['tipo'],
  desde: string,
  hacia: string,
  explicacion: string,
  cita?: Cita,
): Relacion => ({
  tipo,
  desde,
  hacia,
  explicacion,
  categoria: norma,
  ...(cita === undefined ? {} : { cita }),
});

const relaciones: readonly Relacion[] = [
  de('precede', 'instancia-x', 'instancia-y', 'Va delante y no queda hueco entre las dos.'),
  de('apunta', 'direccion-p', 'linde', 'Es la dirección de `x` más cuatro bytes.', SUMAR),
  de('apunta', 'direccion-q', 'linde', 'Es la dirección de `y`.'),
  de('equivale', 'direccion-p', 'direccion-q', 'Son los mismos ocho bytes, y `memcmp` los da por iguales.'),
  de('equivale', 'byte-p', 'direccion-q', '`memcmp` los compara de uno en uno, y los ocho coinciden.'),
  de('necesita', 'procedencia-p', 'instancia-x', 'Vale mientras `x` exista, y solo para sus bytes.', VALIDO),
  de('necesita', 'procedencia-q', 'instancia-y', 'Vale mientras `y` exista, y solo para sus bytes.', VALIDO),
  de(
    'controla',
    'procedencia-p',
    'direccion-p',
    'La dirección cae fuera de `x`, así que no se puede leer ni escribir por ella.',
    VALIDO,
  ),
  de('controla', 'procedencia-q', 'direccion-q', 'La dirección cae dentro de `y`, y se puede usar.', VALIDO),
  de(
    'protege',
    'procedencia-p',
    'instancia-y',
    'Como `p` es de `x`, el compilador puede contar con que `*p = 11` no cambia `y`.',
  ),
  de('transforma', 'puntero-p', 'entero', 'Se queda con la dirección y suelta la procedencia.', CONVERTIR),
  de('alimenta', 'puntero-p', 'lista-de-expuestas', 'Al convertirlo en entero se apunta `x`.', EXPONER),
  de('alimenta', 'puntero-q', 'lista-de-expuestas', 'Si también se convierte, se apunta `y`.', EXPONER),
  de('alimenta', 'entero', 'puntero-r', 'Pone la dirección.', CONVERTIR),
  de(
    'alimenta',
    'lista-de-expuestas',
    'puntero-r',
    'Pone la procedencia, si alguna memoria encaja.',
    CONVERTIR,
  ),
];

export default {
  id: 'lam-direccion-y-procedencia',
  titulo: 'Dónde y de quién',
  pregunta: 'Si p y q guardan la misma dirección, ¿qué los distingue?',
  piezas,
  relaciones,
  recorridos: [
    {
      id: 'desmontar',
      titulo: 'Pieza a pieza',
      pasos: [
        { pieza: 'memoria', texto: 'Dos variables seguidas, sin hueco. Primero `x`, después `y`.' },
        {
          pieza: 'instancia-x',
          texto: 'Cada una tiene su valla. Lo que se reservó de una vez es una sola cosa, y aquí hay dos.',
        },
        { pieza: 'linde', texto: 'En `0x1004` acaba una y empieza la otra.' },
        { pieza: 'direccion-p', texto: '`p` lleva escrita esa dirección, porque es `&x` más un `int`.' },
        { pieza: 'direccion-q', texto: '`q` lleva la misma, porque es `&y`.' },
        {
          pieza: 'procedencia-p',
          texto: 'El talón de `p` está atado a `x`. Ahí se ve que son dos punteros distintos.',
        },
        {
          pieza: 'procedencia-q',
          texto: 'El de `q` está atado a `y`. Con este sí se puede escribir en `0x1004`.',
        },
      ],
    },
    {
      id: 'ida-y-vuelta',
      titulo: 'Lo que se pierde al pasar por un entero',
      pasos: [
        { pieza: 'puntero-p', texto: 'Se convierte `p` en un entero.' },
        { pieza: 'entero', texto: 'Queda el número. El talón se ha perdido por el camino.' },
        { pieza: 'lista-de-expuestas', texto: 'A cambio, `x` queda apuntada como expuesta.' },
        {
          pieza: 'puntero-r',
          texto: 'Al volver, el número busca en la lista quién llega hasta `0x1004`. Solo está `x`.',
        },
        {
          pieza: 'instancia-x',
          texto: 'Así que `r` es de `x`. Se puede retroceder con `r - 1` y no se puede escribir en `*r`.',
        },
      ],
    },
    {
      id: 'dos-duenos',
      titulo: 'Cuando las dos están expuestas',
      pasos: [
        { pieza: 'puntero-q', texto: 'Esta vez también se ha convertido `q` en entero.' },
        { pieza: 'lista-de-expuestas', texto: 'En la lista están `x` e `y`, y las dos llegan a `0x1004`.' },
        { pieza: 'puntero-r', texto: '`r` se queda con las dos procedencias posibles.' },
        {
          pieza: 'instancia-y',
          texto: 'Con `*r = 11` se decide que era de `y`, y ya no se puede usar como `x`.',
        },
      ],
    },
  ],
  omite: [
    'La alineación. Una dirección que no sea múltiplo de cuatro no vale para un `int`, sea de quien sea.',
    'Los trozos de una `struct` o de un array. Para la TS 6010, todos tienen la procedencia del objeto entero.',
    'El tiempo. Una memoria que ha dejado de existir ya no da permiso a nadie, aunque haya otra en su sitio.',
  ],
  fuentes: [VALIDO, DEFINICIONES, EXPONER, CONVERTIR, SUMAR],
} satisfies Lamina;
