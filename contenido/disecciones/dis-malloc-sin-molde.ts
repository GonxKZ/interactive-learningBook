import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const C23 = '04-especificacion-2024-wg14-c23-n3220';
const RIVALIDAD = '07-paper-2002-stroustrup-sibling-rivalry';

const texto = `int *notas = malloc(3 * sizeof *notas);
int *otras = (int *)malloc(3 * sizeof *otras);
`;

const diseccion: Diseccion = {
  id: 'dis-malloc-sin-molde',
  titulo: 'Pedir memoria para tres enteros',
  pregunta: '¿Qué línea acepta cada lenguaje?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Notas es un puntero a entero que guarda lo que devuelve malloc al pedirle sitio para tres elementos. Otras es lo mismo, diciendo a mano que la dirección es de enteros.',
  tramos: {
    sin: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 40 }],
    'sin/destino': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 11 }],
    'sin/malloc': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 20 }],
    'sin/cuanto': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 38 }],
    con: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 47 }],
    'con/molde': [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 21 }],
  },
  piezas: [
    {
      id: 'sin',
      padre: null,
      nombre: 'Sin molde',
      categoria: 'norma',
      queEs: 'La forma de siempre en C. En C++ no compila.',
      porQue: 'En C, un `void*` se convierte solo en un puntero a cualquier objeto.',
      cita: { recurso: N4950, lugar: '§C.6.4, párr. 1' },
    },
    {
      id: 'sin/destino',
      padre: 'sin',
      nombre: '`int *notas`',
      categoria: 'norma',
      queEs: 'Un puntero a `int`. Es lo que el compilador espera a la derecha.',
      porQue: 'Con este tipo sabrá después cuántos bytes hay entre `notas[0]` y `notas[1]`.',
    },
    {
      id: 'sin/malloc',
      padre: 'sin',
      nombre: '`malloc`',
      categoria: 'norma',
      queEs: 'Pide bytes y devuelve un `void*`, la dirección del primero o un puntero nulo.',
      porQue: 'No sabe para qué son los bytes. Solo recibe un número.',
      sinElla: 'No habría memoria a la que apuntar.',
      cita: { recurso: C23, lugar: '§7.24.3.6' },
    },
    {
      id: 'sin/cuanto',
      padre: 'sin',
      nombre: '`3 * sizeof *notas`',
      categoria: 'norma',
      queEs: 'Cuántos bytes. Tres veces lo que ocupa aquello a lo que apunta `notas`.',
      porQue:
        'Si un día `notas` pasa a ser de `double`, esta cuenta cambia sola. Con `sizeof(int)` habría que acordarse.',
      detalle: [
        '`sizeof` no lee la memoria. Mira el tipo, y por eso vale aunque `notas` no apunte todavía a nada.',
      ],
    },
    {
      id: 'con',
      padre: null,
      nombre: 'Con molde',
      categoria: 'norma',
      queEs: 'Compila en los dos lenguajes.',
      porQue: 'La conversión que C hace sola está escrita.',
      cita: { recurso: N4950, lugar: '§C.6.4, párr. 1' },
    },
    {
      id: 'con/molde',
      padre: 'con',
      nombre: '`(int *)`',
      categoria: 'norma',
      queEs: 'Un molde. Dice que esa dirección se va a usar como la de un `int`.',
      porQue: 'C++ quiere que quede escrito quién ha tomado esa decisión, porque él no la puede comprobar.',
      sinElla: 'GCC, como C++, dice «`invalid conversion from void* to int*`».',
      detalle: [
        'En C++ se escribe mejor `static_cast<int*>(…)`, que no sirve para otras conversiones más peligrosas.',
      ],
      capitulo: 'conversiones',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'sin/cuanto',
      hacia: 'sin/malloc',
      explicacion: 'Es el único dato que recibe.',
    },
    {
      tipo: 'alimenta',
      desde: 'sin/malloc',
      hacia: 'sin/destino',
      explicacion: 'Le da la dirección, convertida sola de `void*` a `int*`. En C++ se para aquí.',
    },
    {
      tipo: 'controla',
      desde: 'sin/destino',
      hacia: 'sin/cuanto',
      explicacion: 'Su tipo decide cuánto mide cada elemento.',
    },
    {
      tipo: 'traduce',
      desde: 'con/molde',
      hacia: 'con',
      explicacion: 'Convierte el `void*` en `int*` a la vista de todos.',
    },
    { tipo: 'equivale', desde: 'sin', hacia: 'con', explicacion: 'En C hacen lo mismo.' },
  ],
  recorridos: [
    {
      id: 'donde-se-para',
      titulo: 'Dónde se para C++',
      pasos: [
        { pieza: 'sin/malloc', texto: 'Devuelve un `void*`.' },
        { pieza: 'sin/destino', texto: 'Hace falta un `int*`. En C se convierte y en C++ no.' },
        { pieza: 'con/molde', texto: 'Con la conversión escrita, C++ la hace.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§7.3.12 y §C.6.4' },
    { recurso: RIVALIDAD, lugar: 'pp. 5 a 7' },
  ],
};

export default diseccion;
