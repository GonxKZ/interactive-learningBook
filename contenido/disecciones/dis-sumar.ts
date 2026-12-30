import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `[[nodiscard]] inline auto sumar(int a, int b) noexcept -> int {
    return a + b;
}
`;

const diseccion: Diseccion = {
  id: 'dis-sumar',
  titulo: 'Siete piezas antes del cuerpo',
  pregunta: '¿Cuáles de estas palabras cambian el tipo de la función?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Sumar recibe dos enteros y devuelve un entero. Promete no lanzar excepciones, se puede definir en varios archivos y quien la llame debería usar lo que devuelve.',
  tramos: {
    atributo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 14 }],
    inline: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 21 }],
    auto: [{ linea: 1, columna: 22, lineaFinal: 1, columnaFinal: 26 }],
    nombre: [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 32 }],
    parametros: [{ linea: 1, columna: 32, lineaFinal: 1, columnaFinal: 46 }],
    noexcept: [{ linea: 1, columna: 47, lineaFinal: 1, columnaFinal: 55 }],
    retorno: [{ linea: 1, columna: 56, lineaFinal: 1, columnaFinal: 62 }],
    cuerpo: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 18 }],
  },
  piezas: [
    {
      id: 'atributo',
      padre: null,
      nombre: '`[[nodiscard]]`',
      categoria: 'norma',
      queEs: 'Un atributo. Pide un aviso si alguien llama a `sumar` y no usa el resultado.',
      porQue: 'Una suma que nadie mira es casi siempre un descuido.',
      detalle: ['No entra en el tipo.'],
      termino: 'atributo',
      cita: { recurso: CPP23, lugar: '§9.12.9' },
    },
    {
      id: 'inline',
      padre: null,
      nombre: '`inline`',
      categoria: 'norma',
      queEs: 'Deja que la misma definición esté en varios archivos del programa.',
      porQue: 'Está pensada para ir en una cabecera, y cada archivo que la incluya la definirá.',
      detalle: ['No entra en el tipo.', 'No obliga a sustituir la llamada por el cuerpo.'],
      termino: 'funcion-inline',
      cita: { recurso: CPP23, lugar: '§9.2.8, párrs. 2 a 6' },
    },
    {
      id: 'auto',
      padre: null,
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'Ocupa el sitio de lo que devuelve, que va escrito al final.',
      porQue: 'La gramática pide algo delante del nombre.',
      sinElla: 'Con la flecha detrás no compilaría.',
      detalle: ['Aquí no deduce nada.'],
      cita: { recurso: CPP23, lugar: '§9.3.4.6, párr. 2' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`sumar`',
      categoria: 'norma',
      queEs: 'El nombre que se declara.',
      porQue: 'Todo lo demás dice algo sobre él.',
      detalle: ['No entra en el tipo. Dos funciones que se llaman distinto pueden ser del mismo tipo.'],
    },
    {
      id: 'parametros',
      padre: null,
      nombre: 'Los parámetros',
      categoria: 'norma',
      queEs: 'Lo que recibe, dos `int`.',
      porQue: 'Con ellos se comprueba cada llamada y se elige entre varias funciones con el mismo nombre.',
      sinElla: 'No sería una función. Los paréntesis son lo que lo dice.',
      detalle: ['Los dos `int` entran en el tipo. Los nombres `a` y `b`, no.'],
      cita: { recurso: CPP23, lugar: '§9.3.4.6, párrs. 5 y 12' },
    },
    {
      id: 'noexcept',
      padre: null,
      nombre: '`noexcept`',
      categoria: 'norma',
      queEs: 'Promete que de aquí no sale ninguna excepción.',
      porQue: 'Quien la llame puede saltarse el código que haría falta si fallara.',
      detalle: ['Entra en el tipo desde C++17.', 'Si se rompe la promesa, el programa se acaba.'],
      termino: 'especificacion-noexcept',
      cita: { recurso: CPP23, lugar: '§14.5, párr. 5' },
    },
    {
      id: 'retorno',
      padre: null,
      nombre: '`-> int`',
      categoria: 'norma',
      queEs: 'Lo que devuelve.',
      porQue: 'Escrito aquí, ya se han presentado los parámetros y se podrían nombrar.',
      sinElla: '`auto` tendría que deducirlo del cuerpo.',
      detalle: ['Entra en el tipo. `int sumar(int a, int b)` es la misma función escrita de la otra forma.'],
      termino: 'retorno-final',
      cita: { recurso: CPP23, lugar: '§9.3.4.6, párr. 2' },
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Lo que hace, entre las llaves.',
      porQue: 'Con él, la línea deja de ser solo una declaración y pasa a ser la definición.',
      sinElla: 'Se podría llamar desde aquí, y alguien tendría que definirla en otro sitio.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'auto',
      hacia: 'retorno',
      explicacion: 'Guarda el sitio de lo que se dice al final.',
    },
    {
      tipo: 'controla',
      desde: 'parametros',
      hacia: 'cuerpo',
      explicacion: 'Dan los nombres `a` y `b` con los que se trabaja dentro.',
    },
    {
      tipo: 'describe',
      desde: 'atributo',
      hacia: 'retorno',
      explicacion: 'Habla del valor que se devuelve.',
    },
    {
      tipo: 'describe',
      desde: 'inline',
      hacia: 'cuerpo',
      explicacion: 'Dice que este cuerpo puede estar repetido en otros archivos.',
    },
    {
      tipo: 'describe',
      desde: 'noexcept',
      hacia: 'cuerpo',
      explicacion: 'Dice lo que no puede salir de él.',
    },
    {
      tipo: 'describe',
      desde: 'parametros',
      hacia: 'nombre',
      explicacion: 'Dicen que `sumar` es una función y qué recibe.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-entra',
      titulo: 'Lo que entra en el tipo',
      pasos: [
        { pieza: 'parametros', texto: 'Los dos `int`.' },
        { pieza: 'noexcept', texto: 'La promesa de no lanzar.' },
        { pieza: 'retorno', texto: 'El `int` que devuelve. El tipo entero es `int(int, int) noexcept`.' },
      ],
    },
    {
      id: 'lo-que-queda-fuera',
      titulo: 'Lo que queda fuera',
      pasos: [
        { pieza: 'atributo', texto: 'Cambia un aviso.' },
        { pieza: 'inline', texto: 'Cambia dónde se puede definir.' },
        { pieza: 'nombre', texto: 'Cambia cómo se la llama.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§9.3.4.6, párr. 12' }],
};

export default diseccion;
