import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const norma = (lugar: string) => ({ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar });

const FILAS = [0, 1, 2] as const;
const COLUMNAS = [0, 1, 2, 3] as const;
const CELDAS = FILAS.flatMap((i) => COLUMNAS.map((j) => ({ i, j, byte: 16 * i + 4 * j })));
const idDe = (i: number, j: number): string => `matriz/fila-${i}/elemento-${j}`;

const filas = FILAS.map((i): Pieza => ({
  id: `matriz/fila-${i}`,
  padre: 'matriz',
  nombre: `\`m[${i}]\``,
  categoria: 'norma',
  queEs: `Un array de cuatro enteros, el ${['primer', 'segundo', 'tercer'][i] ?? ''} elemento de \`m\`.`,
  porQue:
    'Para C, los elementos de una matriz son sus filas. Al escribir el segundo índice se elige dentro de una de ellas.',
  cifras: [
    {
      nombre: 'Bytes',
      valor: `del ${16 * i} al ${16 * i + 15}`,
      categoria: 'implementacion',
      matiz: 'en x86-64',
    },
  ],
}));

const elementos = CELDAS.map(({ i, j, byte }): Pieza => ({
  id: idDe(i, j),
  padre: `matriz/fila-${i}`,
  nombre: `\`m[${i}][${j}]\``,
  categoria: 'norma',
  queEs: `Un \`int\` que vale ${10 * i + j}.`,
  porQue: `Delante tiene ${i} ${i === 1 ? 'fila' : 'filas'} de cuatro y ${j} de la suya, ${i} × 4 + ${j} = ${4 * i + j} enteros.`,
  cifras: [{ nombre: 'Byte', valor: String(byte), categoria: 'implementacion', matiz: `${4 * i + j} × 4` }],
}));

const seguidos = CELDAS.slice(0, -1).map(({ i, j, byte }): Relacion => {
  const siguiente = j === 3 ? idDe(i + 1, 0) : idDe(i, j + 1);
  return {
    tipo: 'precede',
    matiz: 'justo-antes',
    desde: idDe(i, j),
    hacia: siguiente,
    explicacion:
      j === 3
        ? `Acaba la fila ${i} y en el byte ${byte + 4} empieza la siguiente. Entre las dos no hay nada.`
        : `Acaba en el byte ${byte + 3} y el siguiente empieza en el ${byte + 4}.`,
  };
});

const lamina: Lamina = {
  id: 'lam-matriz-de-tres-por-cuatro',
  titulo: 'Una matriz de tres filas y cuatro columnas',
  pregunta: '¿Cómo se guarda una matriz de tres filas por cuatro columnas, y adónde lleva cada índice?',
  omite: [
    'La memoria no tiene filas ni columnas. El dibujo en tres filas es para verlo, y desplegado en una tira se ve cómo está de verdad.',
    'Los bytes están contados desde el principio de la matriz.',
    'No dibuja las líneas de caché, que en esta máquina son de 64 bytes. La matriz entera cabe en una si empieza al principio de ella.',
  ],
  fuentes: [
    norma('§6.5.3.2, párr. 3'),
    norma('§6.3.2.1, párr. 3'),
    { recurso: '05-1975-ritchie-c-reference-manual', lugar: '§14.3' },
  ],
  piezas: [
    {
      id: 'matriz',
      padre: null,
      nombre: 'La matriz `m`',
      categoria: 'norma',
      queEs: 'Un array de tres elementos, y cada elemento es un array de cuatro enteros.',
      porQue:
        'C no necesita un tipo especial para las matrices. Le basta con que los elementos de un array puedan ser arrays.',
      sinElla: 'Las direcciones de abajo no llevan a ninguna parte.',
      detalle: ['Los doce enteros están seguidos, primero toda la fila 0, después la 1 y después la 2.'],
      cifras: [
        { nombre: 'Tamaño', valor: '48 bytes', categoria: 'implementacion', matiz: '3 × 4 `int` en x86-64' },
      ],
      cita: norma('§6.5.3.2, párr. 3'),
    },
    ...filas,
    ...elementos,
    {
      id: 'expresiones',
      padre: null,
      nombre: 'Lo que se calcula',
      categoria: 'norma',
      queEs: 'Direcciones que salen al evaluar expresiones con `m`.',
      porQue:
        'En los 48 bytes no hay ningún puntero. Cada dirección se obtiene de la de la matriz con una cuenta.',
    },
    {
      id: 'expresiones/m',
      padre: 'expresiones',
      nombre: '`m`',
      categoria: 'norma',
      queEs: 'La matriz convertida en un puntero a su primer elemento, que es la fila 0.',
      porQue: 'Es la regla de siempre. Lo que cambia es que el primer elemento es un array.',
      sinElla: 'No hay un punto de partida desde el que contar filas.',
      cifras: [
        { nombre: 'Tipo', valor: '`int (*)[4]`', categoria: 'norma' },
        { nombre: 'Señala', valor: '16 bytes', categoria: 'implementacion', matiz: 'una fila' },
      ],
      cita: norma('§6.3.2.1, párr. 3'),
    },
    {
      id: 'expresiones/m-mas-uno',
      padre: 'expresiones',
      nombre: '`m + 1`',
      categoria: 'norma',
      queEs: 'La dirección de la fila 1.',
      porQue: 'Sumar 1 avanza un elemento, y los elementos de `m` son filas de 16 bytes.',
      sinElla: 'No se puede llegar a la fila 1.',
      cifras: [
        { nombre: 'Tipo', valor: '`int (*)[4]`', categoria: 'norma' },
        { nombre: 'Dirección', valor: 'byte 16', categoria: 'ilustracion' },
      ],
    },
    {
      id: 'expresiones/fila-uno',
      padre: 'expresiones',
      nombre: '`m[1]`',
      categoria: 'norma',
      queEs: 'La fila 1, que al usarla se convierte en un puntero a su primer entero.',
      porQue:
        '`m[1]` es `*(m + 1)`. Seguir esa dirección lleva a un array, y a un array le toca convertirse otra vez.',
      sinElla: 'No se puede elegir una columna.',
      cifras: [
        { nombre: 'Tipo', valor: '`int *`', categoria: 'norma', matiz: 'después de convertirse' },
        { nombre: 'Dirección', valor: 'byte 16', categoria: 'ilustracion' },
      ],
    },
    {
      id: 'expresiones/fila-uno-mas-dos',
      padre: 'expresiones',
      nombre: '`m[1] + 2`',
      categoria: 'norma',
      queEs: 'La dirección del tercer entero de la fila 1.',
      porQue: 'Aquí se suman enteros de cuatro bytes, así que el 2 son ocho bytes.',
      cifras: [
        { nombre: 'Tipo', valor: '`int *`', categoria: 'norma' },
        { nombre: 'Dirección', valor: 'byte 24', categoria: 'ilustracion' },
      ],
    },
    {
      id: 'expresiones/final-de-la-fila-cero',
      padre: 'expresiones',
      nombre: '`m[0] + 4`',
      categoria: 'norma',
      termino: 'uno-mas-alla-del-final',
      queEs: 'La posición que sigue al último entero de la fila 0.',
      porQue: 'Sirve para parar un bucle que recorre esa fila.',
      detalle: [
        'Su dirección es la de `m[1][0]`. Aun así, leer con él se sale de la fila 0 y es comportamiento indefinido.',
      ],
      cifras: [{ nombre: 'Dirección', valor: 'byte 16', categoria: 'ilustracion' }],
      cita: norma('anexo J.2, punto 46'),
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
      id: 'misma-direccion',
      verbo: 'equivale',
      directa: 'tiene la misma dirección que',
      inversa: 'tiene la misma dirección que',
      detras: { directa: 'en la misma dirección', inversa: 'en la misma dirección' },
      queSignifica: 'El número coincide, y lo que se puede hacer con cada uno no.',
    },
  ],
  relaciones: [
    ...seguidos,
    {
      tipo: 'transforma',
      desde: 'matriz',
      hacia: 'expresiones/m',
      explicacion: 'Al nombrarla en una expresión, da un puntero a su fila 0.',
    },
    {
      tipo: 'necesita',
      desde: 'expresiones/m',
      hacia: 'matriz',
      explicacion: 'La dirección es la suya.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/m',
      hacia: 'matriz/fila-0',
      explicacion: 'Señala la fila entera, no su primer número.',
    },
    {
      tipo: 'necesita',
      desde: 'expresiones/m-mas-uno',
      hacia: 'expresiones/m',
      explicacion: 'Cuenta una fila desde ahí.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/m-mas-uno',
      hacia: 'matriz/fila-1',
      explicacion: 'Está dieciséis bytes más allá que `m`.',
    },
    {
      tipo: 'necesita',
      desde: 'expresiones/fila-uno',
      hacia: 'expresiones/m-mas-uno',
      explicacion: '`m[1]` se define como `*(m + 1)`.',
    },
    {
      tipo: 'equivale',
      matiz: 'misma-direccion',
      desde: 'expresiones/fila-uno',
      hacia: 'expresiones/m-mas-uno',
      explicacion: 'Las dos dan el byte 16. Una señala un entero y la otra, una fila.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/fila-uno',
      hacia: idDe(1, 0),
      explicacion: 'Convertida, la fila 1 es la dirección de su primer entero.',
    },
    {
      tipo: 'necesita',
      desde: 'expresiones/fila-uno-mas-dos',
      hacia: 'expresiones/fila-uno',
      explicacion: 'Cuenta dos enteros desde el principio de la fila.',
    },
    {
      tipo: 'apunta',
      desde: 'expresiones/fila-uno-mas-dos',
      hacia: idDe(1, 2),
      explicacion: 'Siguiendo esta dirección se llega a `m[1][2]`.',
    },
    {
      tipo: 'equivale',
      matiz: 'misma-direccion',
      desde: 'expresiones/final-de-la-fila-cero',
      hacia: 'expresiones/fila-uno',
      explicacion:
        'Donde acaba la fila 0 empieza la 1. Con el puntero de la primera no se puede leer en la segunda.',
    },
  ],
  recorridos: [
    {
      id: 'del-nombre-al-numero',
      titulo: 'Del nombre de la matriz a uno de sus números',
      pasos: [
        { pieza: 'expresiones/m', texto: '`m` se convierte en la dirección de la fila 0.' },
        { pieza: 'expresiones/m-mas-uno', texto: 'Sumar 1 salta una fila, dieciséis bytes.' },
        {
          pieza: 'expresiones/fila-uno',
          texto:
            'Al seguir la dirección se obtiene la fila 1, que se convierte en la dirección de su primer entero. Ni se ha leído nada todavía ni ha cambiado el número.',
        },
        { pieza: 'expresiones/fila-uno-mas-dos', texto: 'Sumar 2 salta ahora dos enteros, ocho bytes.' },
        { pieza: idDe(1, 2), texto: 'Y ahora sí se lee la memoria. En el byte 24 hay un 12.' },
      ],
    },
    {
      id: 'por-filas',
      titulo: 'El orden en que están guardados',
      pasos: [
        { pieza: 'matriz/fila-0', texto: 'Los cuatro primeros enteros son los de la fila 0.' },
        {
          pieza: idDe(0, 3),
          texto: 'Detrás del último de la fila 0 viene el primero de la fila 1, sin ningún hueco.',
        },
        {
          pieza: idDe(1, 0),
          texto: 'Bajar una fila desde `m[0][0]` son dieciséis bytes. Avanzar una columna, cuatro.',
        },
        { pieza: idDe(2, 3), texto: 'El último entero ocupa los bytes 44 a 47, y ahí acaban los 48.' },
      ],
    },
  ],
};

export default lamina;
