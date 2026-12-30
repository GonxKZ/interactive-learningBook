import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename... Ts>
auto sumar(Ts... valores) {
    mostrar(valores...);
    return (valores + ...);
}
`;

const diseccion: Diseccion = {
  id: 'dis-puntos-suspensivos',
  titulo: 'Cuatro veces los mismos tres puntos',
  pregunta: '¿Qué junta y qué reparte cada `...`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para unos tipos cualesquiera Ts, sumar recibe un valor de cada tipo. Se los pasa todos a mostrar, y devuelve la suma de todos.',
  tramos: {
    tipos: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 25 }],
    'tipos/puntos': [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 22 }],
    parametros: [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 25 }],
    'parametros/puntos': [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 17 }],
    reparto: [{ linea: 3, columna: 13, lineaFinal: 3, columnaFinal: 23 }],
    pliegue: [{ linea: 4, columna: 12, lineaFinal: 4, columnaFinal: 27 }],
    'pliegue/puntos': [{ linea: 4, columna: 23, lineaFinal: 4, columnaFinal: 26 }],
  },
  piezas: [
    {
      id: 'tipos',
      padre: null,
      nombre: 'Un paquete de tipos',
      categoria: 'norma',
      queEs: '`Ts` nombra varios tipos a la vez, los que haya.',
      porQue: 'Cada argumento puede ser de un tipo distinto.',
      sinElla: 'Con `typename T` cabría un solo tipo.',
      capitulo: 'paquetes-y-lambdas',
      cita: { recurso: N4950, lugar: '§13.7.4, párr. 1' },
    },
    {
      id: 'tipos/puntos',
      padre: 'tipos',
      nombre: 'Los de la izquierda del nombre',
      categoria: 'norma',
      queEs: 'Delante del nombre, juntan.',
      porQue: 'Dicen que `Ts` es un paquete en el momento de presentarlo.',
      sinElla: '`Ts` sería un tipo, y los otros `...` no tendrían nada que repartir.',
    },
    {
      id: 'parametros',
      padre: null,
      nombre: 'Un paquete de parámetros',
      categoria: 'norma',
      queEs: 'Un parámetro por cada tipo de `Ts`. Todos se llaman `valores`.',
      porQue: 'Con `sumar(10, 20.5)` hay dos, un `int` y un `double`.',
      sinElla: 'No habría nada que sumar.',
      cita: { recurso: N4950, lugar: '§13.7.4, párr. 2' },
    },
    {
      id: 'parametros/puntos',
      padre: 'parametros',
      nombre: 'Los que hacen las dos cosas',
      categoria: 'norma',
      queEs: 'Reparten los tipos de `Ts` y juntan los valores en `valores`.',
      porQue: 'Están a la derecha de un paquete y a la izquierda de otro.',
      sinElla: '`Ts valores` no compila, porque `Ts` son varios.',
    },
    {
      id: 'reparto',
      padre: null,
      nombre: 'Pasárselos a otra función',
      categoria: 'norma',
      queEs: 'Se escribe como si pusiera todos los valores separados por comas.',
      porQue: 'Con dos valores, la llamada es `mostrar(primero, segundo)`.',
      detalle: ['Se repite lo que hay a la izquierda. `mostrar(2 * valores...)` los pasa doblados.'],
      cita: { recurso: N4950, lugar: '§13.7.4, párr. 5' },
    },
    {
      id: 'pliegue',
      padre: null,
      nombre: 'Un pliegue',
      categoria: 'norma',
      queEs: 'Pone un `+` entre todos los valores.',
      porQue: 'Con tres, es `a + (b + c)`.',
      detalle: [
        'Los puntos a la izquierda, `(... + valores)`, suman al revés, `(a + b) + c`.',
        'Con un paquete vacío, el `+` no compila, porque no hay nada que devolver.',
      ],
      cita: { recurso: N4950, lugar: '§7.5.6, párrs. 1 y 2' },
    },
    {
      id: 'pliegue/puntos',
      padre: 'pliegue',
      nombre: 'Los del pliegue',
      categoria: 'norma',
      queEs: 'Ocupan el sitio de «y todos los demás».',
      porQue: 'Con un operador al lado, repiten el operador y no la coma.',
      sinElla: '`(valores + )` no es nada.',
      cita: { recurso: N4950, lugar: '§7.5.6' },
    },
  ],
  relaciones: [
    { tipo: 'necesita', desde: 'parametros', hacia: 'tipos', explicacion: 'Hay un parámetro por cada tipo.' },
    { tipo: 'necesita', desde: 'reparto', hacia: 'parametros', explicacion: 'Reparte lo que aquel juntó.' },
    { tipo: 'necesita', desde: 'pliegue', hacia: 'parametros', explicacion: 'Suma lo que aquel juntó.' },
    {
      tipo: 'controla',
      desde: 'pliegue/puntos',
      hacia: 'pliegue',
      explicacion: 'Dicen por qué lado se agrupa.',
    },
    {
      tipo: 'controla',
      desde: 'tipos/puntos',
      hacia: 'tipos',
      explicacion: 'Sin ellos sería un tipo y no varios.',
    },
    {
      tipo: 'necesita',
      desde: 'parametros/puntos',
      hacia: 'tipos',
      explicacion: 'Reparten los tipos que se juntaron arriba.',
    },
  ],
  recorridos: [
    {
      id: 'con-dos',
      titulo: 'Qué queda con `sumar(10, 20.5)`',
      pasos: [
        { pieza: 'tipos', texto: '`Ts` son `int` y `double`.' },
        { pieza: 'parametros', texto: 'La función recibe un `int` y un `double`.' },
        { pieza: 'reparto', texto: 'La línea es `mostrar(10, 20.5)`.' },
        { pieza: 'pliegue', texto: 'Devuelve `10 + 20.5`, que es un `double`.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§13.7.4 y §7.5.6' }],
};

export default diseccion;
