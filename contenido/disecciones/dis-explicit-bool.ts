import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `explicit operator bool() const { return monedas > 0; }
`;

const diseccion: Diseccion = {
  id: 'dis-explicit-bool',
  titulo: 'Una clase que sabe decir sí o no',
  pregunta: '¿Dónde se puede usar esta función sin nombrarla?',
  gramatica: 'cpp',
  texto,
  seLee: 'La clase se puede convertir en bool cuando alguien lo pida. Da verdadero si hay monedas.',
  tramos: {
    explicita: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 9 }],
    operador: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 23 }],
    parametros: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 25 }],
    constante: [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 31 }],
    cuerpo: [{ linea: 1, columna: 32, lineaFinal: 1, columnaFinal: 55 }],
  },
  piezas: [
    {
      id: 'explicita',
      padre: null,
      nombre: '`explicit`',
      categoria: 'norma',
      queEs: 'Prohíbe usarla por cuenta del compilador.',
      porQue: 'Un `bool` se convierte en `int`, y con ese segundo paso la clase valdría en cualquier cuenta.',
      sinElla: '`roja + azul` compilaría y daría 2.',
      detalle: ['No la quita de las condiciones, que piden un sí o un no.'],
      termino: 'conversion-contextual-a-bool',
      cita: { recurso: CPP23, lugar: '§11.4.8.3, párr. 5' },
    },
    {
      id: 'operador',
      padre: null,
      nombre: '`operator bool`',
      categoria: 'norma',
      queEs: 'El nombre de la función. Dice a qué tipo convierte.',
      porQue: 'Se la busca por ese tipo.',
      detalle: ['No lleva delante un tipo de retorno, porque ya está en el nombre.'],
      termino: 'conversion-definida-por-el-usuario',
      cita: { recurso: CPP23, lugar: '§11.4.8.3, párr. 1' },
    },
    {
      id: 'parametros',
      padre: null,
      nombre: '`()`',
      categoria: 'norma',
      queEs: 'No recibe nada.',
      porQue: 'Lo que convierte es el propio objeto.',
    },
    {
      id: 'constante',
      padre: null,
      nombre: '`const`',
      categoria: 'norma',
      queEs: 'Promete no cambiar el objeto.',
      porQue: 'Así también se puede mirar una caja constante.',
      sinElla: 'Con una `Caja const` no compilaría ni el `if`.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Decide qué es un sí.',
      porQue: 'La comparación ya da un `bool`.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'explicita', hacia: 'operador', explicacion: 'Dice cuándo se puede usar.' },
    { tipo: 'describe', desde: 'parametros', hacia: 'operador', explicacion: 'El único dato es el objeto.' },
    { tipo: 'describe', desde: 'constante', hacia: 'operador', explicacion: 'No lo cambia.' },
    { tipo: 'alimenta', desde: 'cuerpo', hacia: 'operador', explicacion: 'Da el resultado.' },
  ],
  recorridos: [
    {
      id: 'en-un-if',
      titulo: 'Lo que pasa en `if (roja)`',
      pasos: [
        { pieza: 'operador', texto: 'El `if` necesita un `bool` y encuentra esta función.' },
        { pieza: 'explicita', texto: 'Está marcada, y una condición la admite.' },
        { pieza: 'cuerpo', texto: 'Se mira si hay monedas.' },
      ],
    },
    {
      id: 'en-una-suma',
      titulo: 'Lo que pasa en `roja + azul`',
      pasos: [
        {
          pieza: 'operador',
          texto: 'Para sumar haría falta un número, y de `bool` se puede llegar a `int`.',
        },
        { pieza: 'explicita', texto: 'Aquí no es una condición, y no se puede usar. No compila.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.3.1, párr. 4, y §11.4.8.3' }],
};

export default diseccion;
