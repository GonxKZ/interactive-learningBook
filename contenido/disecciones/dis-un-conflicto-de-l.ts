import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const JOHNSON = '06-1975-johnson-yacc-yet-another-compiler-compiler';

/** Lo que escribe `ejemplos/analisis-ascendente/generador` en el paso `l-sin-condicion`. */
const texto = `estado 54, con {
    primario → nombre ·
    primario → nombre · campos_dados
    campos_dados → · { dados }
  d93   desplaza
  r85   reduce primario → nombre
  queda d93, por costumbre
  por ejemplo  fn NOMBRE ( ) { si NOMBRE · {
`;

/** De una columna a la que va justo detrás de la última, y a veces hasta otra línea. */
const de = (linea: number, columna: number, columnaFinal: number, lineaFinal = linea): Tramo => ({
  linea,
  columna,
  lineaFinal,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-un-conflicto-de-l',
  titulo: 'El aviso, línea a línea',
  pregunta: '¿Qué dos cosas se pueden hacer aquí, y con qué programa se llega?',
  gramatica: 'txt',
  texto,
  seLee:
    'En el estado 54, cuando viene una llave de abrir, hay una regla entera, la de un nombre que hace de expresión, y otra a medias, la de una estructura. Se puede desplazar la llave o reducir el nombre. Se ha elegido desplazar. Un programa que llega hasta aquí es una función con un si, un nombre y una llave.',
  tramos: {
    donde: [de(1, 1, 10)],
    ficha: [de(1, 16, 17)],
    elementos: [de(2, 5, 31, 4)],
    'elementos/entera': [de(2, 5, 24)],
    'elementos/medias': [de(3, 5, 37)],
    'elementos/cierre': [de(4, 5, 31)],
    acciones: [de(5, 3, 33, 6)],
    'acciones/desplaza': [de(5, 3, 17)],
    'acciones/reduce': [de(6, 3, 33)],
    queda: [de(7, 3, 27)],
    ejemplo: [de(8, 3, 45)],
    'ejemplo/leido': [de(8, 16, 41)],
    'ejemplo/viene': [de(8, 44, 45)],
  },
  piezas: [
    {
      id: 'donde',
      padre: null,
      nombre: 'El estado',
      ingles: 'state',
      categoria: 'implementacion',
      queEs: 'La fila de la tabla en la que hay dos cosas. Es una de las 165 que tiene esta gramática.',
      porQue: 'El mismo nombre leído en otro sitio está en otro estado, y puede que allí no haya duda.',
      detalle: ['El número lo pone el generador. Al tocar una regla pueden cambiar todos.'],
    },
    {
      id: 'ficha',
      padre: null,
      nombre: 'La ficha que viene',
      ingles: 'lookahead token',
      categoria: 'implementacion',
      queEs: 'La columna de la tabla. El conflicto es solo con la llave.',
      porQue: 'Con un `+` o un `;` detrás del nombre no hay más que una cosa que hacer.',
      sinElla: 'Habría que buscar en toda la fila cuál es la casilla con dos acciones.',
      termino: 'token',
    },
    {
      id: 'elementos',
      padre: null,
      nombre: 'Las reglas que van por aquí',
      ingles: 'LR items',
      categoria: 'implementacion',
      queEs: 'Lo que se está leyendo, con un punto por donde va cada regla.',
      porQue: 'Dicen de dónde sale cada una de las dos acciones.',
    },
    {
      id: 'elementos/entera',
      padre: 'elementos',
      nombre: '`primario → nombre ·`',
      categoria: 'implementacion',
      queEs: 'El nombre es una expresión entera, como `listo`.',
      porQue: 'Con el punto al final, la regla se puede reducir.',
      sinElla: 'Solo se podría leer una estructura, y no habría conflicto.',
    },
    {
      id: 'elementos/medias',
      padre: 'elementos',
      nombre: '`primario → nombre · campos_dados`',
      categoria: 'implementacion',
      queEs: 'El nombre es el de una estructura y detrás vienen sus campos.',
      porQue: 'Es la forma que en una condición de L se quita, y aquí está puesta.',
      sinElla: 'La llave solo podría ser la del bloque.',
    },
    {
      id: 'elementos/cierre',
      padre: 'elementos',
      nombre: '`campos_dados → · { dados }`',
      ingles: 'closure item',
      categoria: 'implementacion',
      queEs: 'Lo que ha añadido el cierre, porque el punto de encima está delante de `campos_dados`.',
      porQue: 'Enseña que esos campos empiezan por la llave.',
      sinElla: 'No se vería que la llave se puede desplazar.',
    },
    {
      id: 'acciones',
      padre: null,
      nombre: 'Las dos acciones',
      categoria: 'implementacion',
      queEs: 'Lo que cabe en la casilla.',
      porQue: 'Una es de desplazar y la otra de reducir, y eso le da nombre al conflicto.',
      termino: 'conflicto-desplazar-reducir',
      cita: { recurso: JOHNSON, lugar: '§5' },
    },
    {
      id: 'acciones/desplaza',
      padre: 'acciones',
      nombre: 'Desplazar y pasar al 93',
      ingles: 'shift',
      categoria: 'implementacion',
      queEs: 'Mete la llave en la pila y sigue con los campos.',
      porQue: 'Es lo que hace falta en `si Punto { x: 1.0 } == p`.',
    },
    {
      id: 'acciones/reduce',
      padre: 'acciones',
      nombre: 'Reducir con la regla 85',
      ingles: 'reduce',
      categoria: 'implementacion',
      queEs: 'Cambia el nombre por un `primario` y deja la llave donde está.',
      porQue: 'Es lo que hace falta en `si listo { devuelve 1; }`.',
    },
    {
      id: 'queda',
      padre: null,
      nombre: 'La que se queda',
      ingles: 'default resolution',
      categoria: 'implementacion',
      queEs: 'Desplazar, que es lo que se hace cuando nadie ha dicho otra cosa.',
      porQue: 'Con esta casilla escrita, el otro programa ya no se puede leer.',
      sinElla: 'No se sabría cuál de los dos se ha perdido.',
      cita: { recurso: JOHNSON, lugar: '§5' },
    },
    {
      id: 'ejemplo',
      padre: null,
      nombre: 'Un programa que llega aquí',
      ingles: 'counterexample',
      categoria: 'implementacion',
      queEs: 'Las fichas de más corto camino hasta el conflicto, con un punto donde está el analizador.',
      porQue: 'Se entiende antes que los elementos, y por él conviene empezar.',
      detalle: ['Yacc no lo da. Dice el estado y la ficha, y el camino hay que buscarlo.'],
    },
    {
      id: 'ejemplo/leido',
      padre: 'ejemplo',
      nombre: 'Lo que está en la pila',
      categoria: 'implementacion',
      queEs: 'Una función sin parámetros, su llave, un `si` y un nombre.',
      porQue: 'El `si` es lo que hace posible la llave de un bloque detrás del nombre.',
      sinElla: 'La ficha sola no dice por qué se puede reducir.',
    },
    {
      id: 'ejemplo/viene',
      padre: 'ejemplo',
      nombre: 'La llave que no se sabe de quién es',
      categoria: 'implementacion',
      queEs: 'Todavía no se ha leído.',
      porQue: 'Lo que venga detrás lo aclararía, y el analizador solo mira una ficha.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'acciones/reduce',
      hacia: 'elementos/entera',
      explicacion: 'Solo se reduce una regla que tiene el punto al final.',
    },
    {
      tipo: 'necesita',
      desde: 'acciones/desplaza',
      hacia: 'elementos/cierre',
      explicacion: 'Se desplaza la ficha que está justo detrás de un punto.',
    },
    {
      tipo: 'precede',
      desde: 'elementos/medias',
      hacia: 'elementos/cierre',
      explicacion: 'El cierre sale de ella.',
    },
    {
      tipo: 'controla',
      desde: 'queda',
      hacia: 'acciones/reduce',
      explicacion: 'La deja fuera de la tabla.',
    },
    {
      tipo: 'alimenta',
      desde: 'ejemplo/leido',
      hacia: 'donde',
      explicacion: 'Leyendo esas fichas se llega a ese estado.',
    },
    {
      tipo: 'necesita',
      desde: 'ejemplo/viene',
      hacia: 'ficha',
      explicacion: 'Es la misma llave, puesta en un programa.',
    },
  ],
  recorridos: [
    {
      id: 'por-el-ejemplo',
      titulo: 'Cómo se lee',
      pasos: [
        { pieza: 'ejemplo', texto: 'Primero, el programa que llega hasta aquí.' },
        { pieza: 'ficha', texto: 'La duda es con la llave.' },
        { pieza: 'elementos/entera', texto: 'O el nombre es ya la condición entera.' },
        { pieza: 'elementos/medias', texto: 'O es el principio de una estructura.' },
        { pieza: 'acciones', texto: 'De cada lectura sale una acción.' },
        { pieza: 'queda', texto: 'Y el generador ha elegido la segunda.' },
      ],
    },
  ],
  fuentes: [{ recurso: JOHNSON, lugar: '§5' }],
};

export default diseccion;
