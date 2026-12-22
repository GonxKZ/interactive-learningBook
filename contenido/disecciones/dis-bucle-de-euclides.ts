import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `while (b != 0) {
  printf("a = %d, b = %d\\n", a, b);
  int resto = a % b;
  a = b;
  b = resto;
}
`;

const diseccion: Diseccion = {
  id: 'dis-bucle-de-euclides',
  titulo: 'El bucle de Euclides, pieza a pieza',
  pregunta: '¿Qué parte del programa hace cada cosa que dice la receta?',
  gramatica: 'c',
  texto,
  seLee:
    'Mientras `b` no sea 0, haz esto: escribe los dos números, guarda en `resto` lo que sobra al dividir `a` entre `b`, pasa a `a` lo que tenía `b` y pasa a `b` lo que hay en `resto`.',
  tramos: {
    bucle: [{ linea: 1, columna: 1, lineaFinal: 6, columnaFinal: 2 }],
    'bucle/while': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    'bucle/condicion': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 15 }],
    'bucle/condicion/b': [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 9 }],
    'bucle/condicion/distinto': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 12 }],
    'bucle/condicion/cero': [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 14 }],
    'bucle/llaves': [
      { linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 17 },
      { linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 2 },
    ],
    'bucle/escribir': [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 36 }],
    'bucle/escribir/printf': [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 9 }],
    'bucle/escribir/texto': [{ linea: 2, columna: 10, lineaFinal: 2, columnaFinal: 28 }],
    'bucle/escribir/texto/huecos': [
      { linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 17 },
      { linea: 2, columna: 23, lineaFinal: 2, columnaFinal: 25 },
    ],
    'bucle/escribir/texto/salto': [{ linea: 2, columna: 25, lineaFinal: 2, columnaFinal: 27 }],
    'bucle/escribir/valores': [{ linea: 2, columna: 30, lineaFinal: 2, columnaFinal: 34 }],
    'bucle/dividir': [{ linea: 3, columna: 3, lineaFinal: 3, columnaFinal: 21 }],
    'bucle/dividir/int': [{ linea: 3, columna: 3, lineaFinal: 3, columnaFinal: 6 }],
    'bucle/dividir/resto': [{ linea: 3, columna: 7, lineaFinal: 3, columnaFinal: 12 }],
    'bucle/dividir/igual': [{ linea: 3, columna: 13, lineaFinal: 3, columnaFinal: 14 }],
    'bucle/dividir/cuenta': [{ linea: 3, columna: 15, lineaFinal: 3, columnaFinal: 20 }],
    'bucle/dividir/cuenta/porcentaje': [{ linea: 3, columna: 17, lineaFinal: 3, columnaFinal: 18 }],
    'bucle/pasar-b': [{ linea: 4, columna: 3, lineaFinal: 4, columnaFinal: 9 }],
    'bucle/pasar-resto': [{ linea: 5, columna: 3, lineaFinal: 5, columnaFinal: 13 }],
  },
  piezas: [
    {
      id: 'bucle',
      padre: null,
      nombre: 'El bucle entero',
      categoria: 'norma',
      queEs: 'Un trozo de programa que se repite. Cada repetición es una fila de tu tabla.',
      porQue:
        'La receta dice «si no, repite con el segundo número y el resto». Escribir la división tres veces valdría para 1071 y 462, y no para otros números, porque no se sabe de antemano cuántas vueltas harán falta.',
      termino: 'bucle',
      capitulo: 'leer-un-programa',
      cita: { recurso: C23, lugar: '§6.8.6.1, párr. 3' },
    },
    {
      id: 'bucle/while',
      padre: 'bucle',
      nombre: '`while`',
      categoria: 'norma',
      queEs:
        'La palabra que manda repetir. Quiere decir «mientras»: repite lo que va entre llaves mientras sea cierta la condición del paréntesis.',
      porQue: 'Alguien tiene que decidir, antes de cada vuelta, si hay que dar otra.',
      sinElla: 'Lo que va entre llaves se haría una sola vez y el programa acabaría con 462 y 147.',
      detalle: [
        'La condición se mira antes de cada vuelta, también de la primera. Si `b` vale 0 al llegar, el bucle no da ninguna.',
      ],
      cita: { recurso: C23, lugar: '§6.8.6.2' },
    },
    {
      id: 'bucle/condicion',
      padre: 'bucle',
      nombre: 'La condición, `(b != 0)`',
      categoria: 'norma',
      queEs:
        'Una pregunta de sí o no. Con un sí se da otra vuelta y con un no se sigue por debajo del bucle.',
      porQue:
        'Es el «si el resto es cero, la respuesta es el segundo número» de la receta. Aquí se mira una vuelta más tarde, cuando el resto ya se ha pasado a `b`.',
      sinElla:
        'El bucle intentaría dividir 21 entre 0. La norma de C no dice qué hace un programa en ese caso, así que podría pasar cualquier cosa.',
      detalle: [
        'Hace dos trabajos. Decide cuándo se acaba y asegura que dentro del bucle nunca se divide entre 0, que es lo que necesita la demostración.',
      ],
      cita: { recurso: C23, lugar: '§6.5.6, párr. 6' },
    },
    {
      id: 'bucle/condicion/b',
      padre: 'bucle/condicion',
      nombre: '`b`',
      categoria: 'norma',
      queEs: 'El segundo número de la pareja, con el valor que tenga en ese momento.',
      porQue: 'Es el que baja en cada vuelta, y por eso sirve para saber cuándo parar.',
      termino: 'variable',
    },
    {
      id: 'bucle/condicion/distinto',
      padre: 'bucle/condicion',
      nombre: '`!=`',
      categoria: 'norma',
      queEs: 'El signo «distinto de», el ≠ de los libros escrito con dos teclas.',
      porQue: 'En los teclados no hay ≠. En C, el signo `!` quiere decir «no» y `!=`, «no es igual».',
      cita: { recurso: C23, lugar: '§6.5.10' },
    },
    {
      id: 'bucle/condicion/cero',
      padre: 'bucle/condicion',
      nombre: '`0`',
      categoria: 'norma',
      queEs: 'El valor con el que se compara `b`.',
      porQue: 'Un resto de 0 quiere decir que la baldosa cabe justa y no queda suelo por cubrir.',
    },
    {
      id: 'bucle/llaves',
      padre: 'bucle',
      nombre: 'Las llaves',
      categoria: 'norma',
      queEs: 'Marcan dónde empieza y dónde acaba lo que se repite.',
      porQue: 'Aquí se repiten cuatro líneas. Sin las llaves, `while` repetiría solo la primera de ellas.',
      detalle: ['Los espacios del principio de cada línea son para quien lee. Al compilador le dan igual.'],
      cita: { recurso: C23, lugar: '§6.8.3' },
    },
    {
      id: 'bucle/escribir',
      padre: 'bucle',
      nombre: 'Escribir la pareja',
      categoria: 'norma',
      queEs: 'Escribe en la pantalla los dos números con los que empieza la vuelta.',
      porQue:
        'Para el cálculo no hace falta. Está para que puedas comparar lo que hace el programa con tu tabla.',
      detalle: ['Si quitas esta línea, el resultado es el mismo y no se ve por dónde ha pasado la cuenta.'],
      termino: 'efecto-secundario',
    },
    {
      id: 'bucle/escribir/printf',
      padre: 'bucle/escribir',
      nombre: '`printf`',
      categoria: 'norma',
      queEs: 'La orden de escribir en la pantalla. Entre los paréntesis va lo que hay que escribir.',
      porQue:
        'Escribir en una pantalla es complicado, así que alguien lo programó una vez y todos los programas de C lo usan por su nombre.',
      capitulo: 'leer-un-programa',
      cita: { recurso: C23, lugar: '§7.23.6.3' },
    },
    {
      id: 'bucle/escribir/texto',
      padre: 'bucle/escribir',
      nombre: 'El texto con huecos',
      categoria: 'norma',
      queEs: 'Lo que va entre comillas se escribe tal cual, menos los huecos y el salto de línea.',
      porQue: 'La línea es siempre igual y solo cambian dos números. Se escribe una vez, con dos huecos.',
    },
    {
      id: 'bucle/escribir/texto/huecos',
      padre: 'bucle/escribir/texto',
      nombre: 'Los huecos, `%d`',
      categoria: 'norma',
      queEs: 'Cada `%d` es un hueco para un número entero, que se escribirá en decimal.',
      porQue:
        'Al escribir el programa no se sabe qué números habrá. Los huecos se rellenan al ejecutarlo, por orden, con lo que va detrás de las comillas.',
      sinElla: 'Se escribiría siempre el mismo texto, sin ningún número.',
      detalle: ['Este signo `%` va dentro de unas comillas y no divide nada. El de la línea de abajo sí.'],
      cita: { recurso: C23, lugar: '§7.23.6.1, párr. 8' },
    },
    {
      id: 'bucle/escribir/texto/salto',
      padre: 'bucle/escribir/texto',
      nombre: 'El salto de línea, `\\n`',
      categoria: 'norma',
      queEs: 'Dos caracteres que se convierten en uno, el que hace pasar a la línea siguiente.',
      porQue: 'Entre comillas no se puede pulsar Intro. Se escribe `\\n`, de *new line*.',
      sinElla: 'Las cuatro parejas saldrían pegadas en una sola línea.',
    },
    {
      id: 'bucle/escribir/valores',
      padre: 'bucle/escribir',
      nombre: 'Los valores, `a, b`',
      categoria: 'norma',
      queEs: 'Lo que va a parar a los huecos, el primero al primero y el segundo al segundo.',
      porQue: 'Se escribe el valor que tienen `a` y `b` en ese momento, que en cada vuelta es otro.',
    },
    {
      id: 'bucle/dividir',
      padre: 'bucle',
      nombre: 'Dividir y guardar el resto',
      categoria: 'norma',
      queEs: 'Divide `a` entre `b`, se queda con lo que sobra y le pone el nombre `resto`.',
      porQue: 'Es la primera frase de la receta, «divide y quédate con el resto».',
      sinElla:
        'Si pasaras `b` a `a` sin haber dividido antes, el valor viejo de `a` se perdería y ya no habría con qué hacer la cuenta.',
    },
    {
      id: 'bucle/dividir/int',
      padre: 'bucle/dividir',
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Dice que `resto` guardará un número entero, sin decimales.',
      porQue: 'En C hay que decir qué clase de dato guarda cada nombre la primera vez que aparece.',
      termino: 'tipo',
      capitulo: 'leer-un-programa',
    },
    {
      id: 'bucle/dividir/resto',
      padre: 'bucle/dividir',
      nombre: '`resto`',
      categoria: 'norma',
      queEs: 'Un nombre nuevo para lo que sobra de la división.',
      porQue:
        'Hace falta un sitio donde dejar el resto un momento, porque las dos líneas siguientes cambian `a` y `b`.',
      detalle: [
        'Se llama `resto` porque lo eligió quien escribió el programa. Con cualquier otro nombre funcionaría igual.',
      ],
      termino: 'variable',
    },
    {
      id: 'bucle/dividir/igual',
      padre: 'bucle/dividir',
      nombre: '`=`',
      categoria: 'norma',
      queEs: 'Una orden: calcula lo de la derecha y guárdalo en el nombre de la izquierda.',
      porQue: 'Se parece al igual de las matemáticas y no lo es. Aquel afirma y este manda hacer algo.',
      termino: 'asignacion',
      cita: { recurso: C23, lugar: '§6.7.11' },
    },
    {
      id: 'bucle/dividir/cuenta',
      padre: 'bucle/dividir',
      nombre: '`a % b`',
      categoria: 'norma',
      queEs: 'El resto de dividir `a` entre `b`. Con 1071 y 462 vale 147.',
      porQue: 'Es la única cuenta del algoritmo. Todo lo demás es mover números de sitio.',
      sinElla: 'No habría número nuevo con el que seguir.',
      cita: { recurso: C23, lugar: '§6.5.6, párr. 6' },
    },
    {
      id: 'bucle/dividir/cuenta/porcentaje',
      padre: 'bucle/dividir/cuenta',
      nombre: '`%`',
      categoria: 'norma',
      queEs: 'El signo del resto. No tiene nada que ver con los porcentajes.',
      porQue:
        'La división entera tiene dos resultados, el cociente y el resto, y cada uno lleva su signo. El del cociente es `/`.',
      cita: { recurso: C23, lugar: '§6.5.6' },
    },
    {
      id: 'bucle/pasar-b',
      padre: 'bucle',
      nombre: 'El segundo número pasa a ser el primero',
      categoria: 'norma',
      queEs: '`a` pasa a valer lo que vale `b`. El valor que tenía se pierde.',
      porQue: 'La receta repite «con el segundo número y el resto», y el segundo tiene que ir delante.',
      termino: 'asignacion',
      cita: { recurso: C23, lugar: '§6.5.17.2' },
    },
    {
      id: 'bucle/pasar-resto',
      padre: 'bucle',
      nombre: 'El resto pasa a ser el segundo',
      categoria: 'norma',
      queEs: '`b` pasa a valer lo que se guardó en `resto`.',
      porQue:
        'Con esto queda lista la pareja de la vuelta siguiente. También es la línea que hace bajar `b`, porque un resto siempre es menor que el divisor.',
      sinElla: '`b` no bajaría nunca y el bucle no acabaría.',
      termino: 'asignacion',
      cita: { recurso: C23, lugar: '§6.5.17.2' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'bucle/condicion',
      hacia: 'bucle/while',
      explicacion:
        'Antes de cada vuelta, su respuesta decide si se entra en las llaves o se sigue por debajo.',
    },
    {
      tipo: 'controla',
      desde: 'bucle/while',
      hacia: 'bucle/llaves',
      explicacion: 'Repite lo que hay entre ellas, y nada de lo que hay fuera.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/condicion/b',
      hacia: 'bucle/condicion/distinto',
      explicacion: 'El valor que se compara es el que tiene `b` en ese momento.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/condicion/cero',
      hacia: 'bucle/condicion/distinto',
      explicacion: 'Es el otro lado de la comparación, y no cambia nunca.',
    },
    {
      tipo: 'protege',
      desde: 'bucle/condicion',
      hacia: 'bucle/dividir/cuenta',
      explicacion: 'Si `b` es 0 no se entra en la vuelta, así que esta división nunca es entre 0.',
      cita: { recurso: C23, lugar: '§6.5.6, párr. 6' },
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/escribir/valores',
      hacia: 'bucle/escribir/texto/huecos',
      explicacion: 'El valor de `a` rellena el primer hueco y el de `b`, el segundo.',
    },
    {
      tipo: 'controla',
      desde: 'bucle/escribir/printf',
      hacia: 'bucle/escribir/texto',
      explicacion:
        'Recorre el texto carácter a carácter y lo escribe, y al llegar a un hueco pone un número.',
    },
    {
      tipo: 'precede',
      desde: 'bucle/escribir/texto/huecos',
      hacia: 'bucle/escribir/texto/salto',
      explicacion: 'El salto va al final, cuando la línea ya tiene sus dos números.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/dividir/cuenta/porcentaje',
      hacia: 'bucle/dividir/igual',
      explicacion: 'Primero se hace la cuenta y después se guarda.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/dividir/igual',
      hacia: 'bucle/dividir/resto',
      explicacion: 'Lo que sale de la cuenta se queda guardado bajo ese nombre.',
    },
    {
      tipo: 'describe',
      desde: 'bucle/dividir/int',
      hacia: 'bucle/dividir/resto',
      explicacion: 'Dice que el dato que lleva ese nombre es un número entero.',
    },
    {
      tipo: 'precede',
      desde: 'bucle/escribir',
      hacia: 'bucle/dividir',
      explicacion: 'La pareja se escribe antes de tocarla.',
    },
    {
      tipo: 'necesita',
      desde: 'bucle/pasar-b',
      hacia: 'bucle/dividir',
      explicacion:
        'Al cambiar `a` se pierde su valor. La división tiene que estar hecha ya, y su resultado guardado.',
    },
    {
      tipo: 'necesita',
      desde: 'bucle/pasar-resto',
      hacia: 'bucle/dividir',
      explicacion: 'Lo que pasa a `b` es el resto que se guardó dos líneas más arriba.',
    },
    {
      tipo: 'precede',
      desde: 'bucle/pasar-b',
      hacia: 'bucle/pasar-resto',
      explicacion:
        'Si se hicieran al revés, `b` ya habría cambiado cuando se copiara en `a`, y los dos acabarían valiendo el resto.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/pasar-resto',
      hacia: 'bucle/condicion/b',
      explicacion: 'El valor nuevo de `b` es el que mira la condición antes de la vuelta siguiente.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'La primera vuelta, con 1071 y 462',
      pasos: [
        { pieza: 'bucle/condicion', texto: '`b` vale 462, que no es 0. Se entra.' },
        { pieza: 'bucle/escribir', texto: 'Escribe `a = 1071, b = 462` y pasa a la línea siguiente.' },
        { pieza: 'bucle/dividir', texto: '1071 entre 462 cabe 2 veces y sobran 147. `resto` vale 147.' },
        { pieza: 'bucle/pasar-b', texto: '`a` pasa de 1071 a 462. El 1071 ya no está en ninguna parte.' },
        { pieza: 'bucle/pasar-resto', texto: '`b` pasa de 462 a 147. La pareja es ahora (462, 147).' },
        { pieza: 'bucle/condicion', texto: 'Se vuelve arriba. 147 tampoco es 0, así que hay otra vuelta.' },
      ],
    },
    {
      id: 'la-salida',
      titulo: 'La última vuelta y la salida',
      pasos: [
        { pieza: 'bucle/dividir', texto: 'Con 147 y 21, la división sale justa. `resto` vale 0.' },
        { pieza: 'bucle/pasar-b', texto: '`a` pasa a valer 21, que es la respuesta.' },
        { pieza: 'bucle/pasar-resto', texto: '`b` pasa a valer 0.' },
        { pieza: 'bucle/condicion', texto: 'Ahora `b` sí es 0. No se entra más, y el 21 se queda en `a`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: C23, lugar: '§6.8.6' },
    { recurso: C23, lugar: '§6.5.6' },
    { recurso: C23, lugar: '§7.23.6' },
    { recurso: 'dpv-2006-ch01', lugar: '§1.2.3, figura 1.5, p. 30' },
  ],
};

export default diseccion;
