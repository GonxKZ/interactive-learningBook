import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `struct Numero final : Nodo {
    double n = 2;
    double valor() const override { return n; }
};
`;

const diseccion: Diseccion = {
  id: 'dis-override-final',
  titulo: 'Una clase que cambia lo de su base',
  pregunta: '¿Qué comprueba el compilador con cada palabra?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Un `Numero` es un `Nodo` con un `n`. Su `valor` ocupa el lugar del que traía el `Nodo`, y de aquí no sale ninguna clase más.',
  tramos: {
    clase: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 27 }],
    'clase/final': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 20 }],
    'clase/base': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 27 }],
    dato: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 18 }],
    funcion: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 48 }],
    'funcion/firma': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 25 }],
    'funcion/override': [{ linea: 3, columna: 26, lineaFinal: 3, columnaFinal: 34 }],
    'funcion/cuerpo': [{ linea: 3, columna: 35, lineaFinal: 3, columnaFinal: 48 }],
  },
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: 'La clase derivada',
      categoria: 'norma',
      queEs: 'Un tipo nuevo hecho a partir de `Nodo`.',
      porQue: 'Se puede usar donde se pida un `Nodo`.',
      termino: 'clase-derivada',
    },
    {
      id: 'clase/final',
      padre: 'clase',
      nombre: '`final`, en la clase',
      categoria: 'norma',
      queEs: 'Prohíbe que otra clase parta de esta.',
      porQue: 'Quien tenga un `Numero` sabe que es exactamente un `Numero`, y el compilador también.',
      sinElla: 'Alguien podría hacer un `Porcentaje` a partir de `Numero`, con otro `valor`.',
      cita: cpp23('§11.1, párr. 5'),
    },
    {
      id: 'clase/base',
      padre: 'clase',
      nombre: 'La base',
      categoria: 'norma',
      queEs: 'Dice de qué clase se parte.',
      porQue:
        'En una `struct` se hereda en público si no se dice nada. En una `class` habría que escribir `: public Nodo`.',
      sinElla: 'Sería una clase suelta, y `override` no encontraría nada que sustituir.',
      termino: 'clase-base',
      cita: cpp23('§11.8.3, párr. 2'),
    },
    {
      id: 'dato',
      padre: null,
      nombre: 'Lo que añade',
      categoria: 'norma',
      queEs: 'Un miembro que los demás nodos no tienen.',
      porQue: 'Va detrás de lo que trae la base.',
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'La función que sustituye a otra',
      categoria: 'norma',
      queEs: 'La versión de `valor` para los números.',
      porQue: 'Se ejecuta aunque se llame desde una referencia a `Nodo`.',
      termino: 'sobrescritura',
    },
    {
      id: 'funcion/firma',
      padre: 'funcion',
      nombre: 'Lo que tiene que coincidir',
      categoria: 'norma',
      queEs: 'El nombre, los parámetros y el `const`.',
      porQue: 'Si algo cambia, para el compilador es otra función.',
      detalle: [
        'El tipo que devuelve tiene que ser el mismo, o un puntero o una referencia a una clase derivada.',
      ],
      cita: cpp23('§11.7.3, párr. 2 y 8'),
    },
    {
      id: 'funcion/override',
      padre: 'funcion',
      nombre: '`override`',
      categoria: 'norma',
      queEs: 'Dice que en la base hay una virtual como esta.',
      porQue: 'Si no la hay, el programa no compila.',
      sinElla: 'Olvidar el `const` compilaría, y desde un `Nodo` se seguiría llamando a la de siempre.',
      cita: cpp23('§11.7.3, párr. 5'),
    },
    {
      id: 'funcion/cuerpo',
      padre: 'funcion',
      nombre: 'Lo que hace',
      categoria: 'norma',
      queEs: 'Devuelve el `n` de este objeto.',
      porQue: 'Puede usar `n` porque ya se sabe que es un `Numero`.',
    },
  ],
  relaciones: [
    { tipo: 'describe', desde: 'clase/base', hacia: 'clase', explicacion: 'Todo número es un nodo.' },
    {
      tipo: 'protege',
      desde: 'clase/final',
      hacia: 'clase',
      explicacion: 'Nadie más puede cambiar lo que hace.',
    },
    {
      tipo: 'protege',
      desde: 'funcion/override',
      hacia: 'funcion/firma',
      explicacion: 'Comprueba que coincide con la de la base.',
    },
    {
      tipo: 'necesita',
      desde: 'funcion',
      hacia: 'clase/base',
      explicacion: 'La que se sustituye está allí.',
    },
    { tipo: 'alimenta', desde: 'dato', hacia: 'funcion/cuerpo', explicacion: 'De aquí sale el resultado.' },
  ],
  recorridos: [
    {
      id: 'comprobar',
      titulo: 'Lo que se comprueba al compilar',
      pasos: [
        { pieza: 'clase/base', texto: '`Nodo` tiene que existir y no ser `final`.' },
        {
          pieza: 'funcion/firma',
          texto: 'Se busca en él una virtual con este nombre, estos parámetros y este `const`.',
        },
        { pieza: 'funcion/override', texto: 'Como lo dice aquí, si no aparece es un error.' },
        { pieza: 'clase/final', texto: 'Y si alguna clase parte de esta, también.' },
      ],
    },
  ],
  fuentes: [cpp23('§11.7.3 y §11.1, párr. 5')],
};

export default diseccion;
