import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const VELDHUIZEN = '08-paper-1995-veldhuizen-expression-templates';

const texto = `y = (a + b) / (c - d);

// lo que hay a la derecha es de este tipo
Cuenta<Division,
       Cuenta<Suma, Vec, Vec>,
       Cuenta<Resta, Vec, Vec>>
`;

const diseccion: Diseccion = {
  id: 'dis-una-cuenta-hecha-tipo',
  titulo: 'Una cuenta y el tipo que le corresponde',
  pregunta: '¿Dónde está escrito qué hay que calcular?',
  gramatica: 'cpp',
  texto,
  seLee:
    'A y se le asigna la suma de a y b partida por la resta de c y d. El tipo de lo que se asigna es una cuenta de dividir, y sus dos lados son una cuenta de sumar dos vectores y otra de restar dos vectores.',
  tramos: {
    asignacion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    'cuenta-suma': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 11 }],
    'cuenta-division': [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 14 }],
    'cuenta-resta': [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 21 }],
    division: [{ linea: 4, columna: 1, lineaFinal: 6, columnaFinal: 32 }],
    'division/operacion': [{ linea: 4, columna: 8, lineaFinal: 4, columnaFinal: 16 }],
    'division/suma': [{ linea: 5, columna: 8, lineaFinal: 5, columnaFinal: 30 }],
    'division/resta': [{ linea: 6, columna: 8, lineaFinal: 6, columnaFinal: 31 }],
  },
  piezas: [
    {
      id: 'asignacion',
      padre: null,
      nombre: 'La asignación',
      categoria: 'implementacion',
      queEs: 'Aquí está el único bucle. Pide cada elemento a la cuenta y lo guarda en `y`.',
      porQue: 'Es el primer momento en que se sabe dónde va el resultado, y no hace falta ningún vector más.',
      sinElla: 'La cuenta se quedaría descrita y nadie la haría.',
    },
    {
      id: 'cuenta-suma',
      padre: null,
      nombre: 'La suma',
      categoria: 'implementacion',
      queEs: 'Devuelve un objeto con dos referencias, a `a` y a `b`.',
      porQue: 'Con eso basta para sumar luego el elemento que se pida.',
      sinElla: 'La división no tendría lado izquierdo.',
      cifras: [{ nombre: 'Lo que ocupa', valor: '16 bytes', categoria: 'implementacion' }],
    },
    {
      id: 'cuenta-division',
      padre: null,
      nombre: 'La división',
      categoria: 'implementacion',
      queEs: 'Recibe dos cuentas y devuelve otra, con una referencia a cada una.',
      porQue: 'Las dos son temporales, y siguen vivas hasta el punto y coma.',
      detalle: ['Guardada con `auto`, se queda con dos referencias a objetos que ya han muerto.'],
      sinElla: 'Habría dos cuentas sueltas.',
      cifras: [{ nombre: 'Lo que ocupa', valor: '16 bytes', categoria: 'implementacion' }],
    },
    {
      id: 'cuenta-resta',
      padre: null,
      nombre: 'La resta',
      categoria: 'implementacion',
      queEs: 'Otro objeto con dos referencias, a `c` y a `d`.',
      porQue: 'Es igual que la suma, con otro nombre en el tipo.',
      sinElla: 'La división no tendría lado derecho.',
      cifras: [{ nombre: 'Lo que ocupa', valor: '16 bytes', categoria: 'implementacion' }],
    },
    {
      id: 'division',
      padre: null,
      nombre: 'El tipo entero',
      categoria: 'norma',
      queEs: 'Lo deduce el compilador. Nadie lo escribe.',
      porQue:
        'Como el tipo dice todo lo que hay que hacer, la función que calcula un elemento se puede componer al compilar.',
      sinElla: 'Habría que mirar en marcha qué operación toca, elemento a elemento.',
    },
    {
      id: 'division/operacion',
      padre: 'division',
      nombre: 'Qué operación es',
      categoria: 'ilustracion',
      queEs: 'Una clase sin datos, con una función que divide dos números.',
      porQue: 'Está en el tipo y no ocupa nada en el objeto.',
      sinElla: 'Sumar y restar darían el mismo tipo.',
    },
    {
      id: 'division/suma',
      padre: 'division',
      nombre: 'El lado izquierdo',
      categoria: 'ilustracion',
      queEs: 'El tipo de `a + b`, metido entero dentro del otro.',
      porQue: 'Por cada paréntesis de la fórmula hay un nivel más en el tipo.',
      detalle: ['Los errores del compilador en una cuenta larga son también así de largos.'],
      sinElla: 'La división no sabría a quién pedir su primer número.',
    },
    {
      id: 'division/resta',
      padre: 'division',
      nombre: 'El lado derecho',
      categoria: 'ilustracion',
      queEs: 'El tipo de `c - d`.',
      porQue: 'Cambia una sola palabra respecto al izquierdo.',
      sinElla: 'La división no sabría a quién pedir el segundo.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'cuenta-suma',
      hacia: 'cuenta-division',
      explicacion: 'Le da su lado izquierdo, todavía sin sumar.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuenta-resta',
      hacia: 'cuenta-division',
      explicacion: 'Le da el derecho, todavía sin restar.',
    },
    {
      tipo: 'controla',
      desde: 'asignacion',
      hacia: 'cuenta-division',
      explicacion: 'Pide el elemento 0, luego el 1, y así hasta el último.',
    },
    { tipo: 'describe', desde: 'division', hacia: 'cuenta-division', explicacion: 'Es su tipo.' },
    {
      tipo: 'describe',
      desde: 'division/operacion',
      hacia: 'cuenta-division',
      explicacion: 'Dice que hay que dividir.',
    },
    { tipo: 'describe', desde: 'division/suma', hacia: 'cuenta-suma', explicacion: 'Es su tipo.' },
    { tipo: 'describe', desde: 'division/resta', hacia: 'cuenta-resta', explicacion: 'Es su tipo.' },
  ],
  recorridos: [
    {
      id: 'de-dentro-afuera',
      titulo: 'Un elemento, desde que se pide',
      pasos: [
        { pieza: 'asignacion', texto: 'El bucle va por el elemento 5 y se lo pide a la cuenta.' },
        { pieza: 'cuenta-division', texto: 'La división pide el suyo a cada lado.' },
        { pieza: 'cuenta-suma', texto: 'La suma lee `a[5]` y `b[5]` y devuelve lo que suman.' },
        { pieza: 'cuenta-resta', texto: 'La resta hace lo mismo con `c[5]` y `d[5]`.' },
        {
          pieza: 'division',
          texto:
            'Como los tipos lo dicen todo, en el programa compilado no queda ninguna de esas llamadas. Hay una suma, una resta y una división seguidas.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: VELDHUIZEN, lugar: '«Optimizing Vector Expressions»' }],
};

export default diseccion;
