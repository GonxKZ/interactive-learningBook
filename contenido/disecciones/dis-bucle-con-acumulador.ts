import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const FIEDLER = '15_gui_2004_fiedler_fix_your_timestep';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `double acumulado = 0;
auto antes = Reloj::now();
while (jugando) {
    auto ahora = Reloj::now();
    Segundos dura = ahora - antes;
    antes = ahora;
    acumulado += std::min(dura.count(), 0.25);

    leer_entrada();
    while (acumulado >= DT) {
        previo = actual;
        paso(actual, DT);
        acumulado -= DT;
    }
    double parte = acumulado / DT;
    dibujar(mezclar(previo, actual, parte));
}
`;

const diseccion: Diseccion = {
  id: 'dis-bucle-con-acumulador',
  titulo: 'Un bucle de juego con paso fijo',
  pregunta: '¿Qué hace cada línea para que el mundo avance igual en cualquier ordenador?',
  gramatica: 'cpp',
  texto,
  seLee:
    'En cada vuelta, mira cuánto ha durado la anterior y guárdalo. Lee la entrada. Mientras lo guardado dé para un paso, da un paso y gástalo. Con lo que sobre, dibuja un momento entre los dos últimos estados.',
  tramos: {
    reloj: [
      { linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 27 },
      { linea: 4, columna: 5, lineaFinal: 6, columnaFinal: 19 },
    ],
    'reloj/now': [
      { linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 26 },
      { linea: 4, columna: 18, lineaFinal: 4, columnaFinal: 30 },
    ],
    'reloj/resta': [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 35 }],
    'reloj/resta/segundos': [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 13 }],
    'reloj/antes': [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 19 }],
    acumulado: [
      { linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 17 },
      { linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 14 },
      { linea: 10, columna: 12, lineaFinal: 10, columnaFinal: 21 },
      { linea: 13, columna: 9, lineaFinal: 13, columnaFinal: 18 },
      { linea: 15, columna: 20, lineaFinal: 15, columnaFinal: 29 },
    ],
    ingreso: [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 47 }],
    'ingreso/cuenta': [{ linea: 7, columna: 27, lineaFinal: 7, columnaFinal: 39 }],
    'ingreso/tope': [{ linea: 7, columna: 41, lineaFinal: 7, columnaFinal: 45 }],
    entrada: [{ linea: 9, columna: 5, lineaFinal: 9, columnaFinal: 20 }],
    pasos: [{ linea: 10, columna: 5, lineaFinal: 14, columnaFinal: 6 }],
    'pasos/condicion': [{ linea: 10, columna: 11, lineaFinal: 10, columnaFinal: 28 }],
    'pasos/previo': [{ linea: 11, columna: 9, lineaFinal: 11, columnaFinal: 25 }],
    'pasos/paso': [{ linea: 12, columna: 9, lineaFinal: 12, columnaFinal: 26 }],
    'pasos/gasto': [{ linea: 13, columna: 9, lineaFinal: 13, columnaFinal: 25 }],
    dt: [
      { linea: 10, columna: 25, lineaFinal: 10, columnaFinal: 27 },
      { linea: 12, columna: 22, lineaFinal: 12, columnaFinal: 24 },
      { linea: 13, columna: 22, lineaFinal: 13, columnaFinal: 24 },
      { linea: 15, columna: 32, lineaFinal: 15, columnaFinal: 34 },
    ],
    dibujo: [{ linea: 15, columna: 5, lineaFinal: 16, columnaFinal: 45 }],
    'dibujo/parte': [{ linea: 15, columna: 20, lineaFinal: 15, columnaFinal: 34 }],
    'dibujo/mezclar': [{ linea: 16, columna: 13, lineaFinal: 16, columnaFinal: 43 }],
  },
  piezas: [
    {
      id: 'reloj',
      padre: null,
      nombre: 'Medir lo que ha durado',
      categoria: 'ilustracion',
      queEs: 'Cuatro líneas que dejan en `dura` el tiempo que ha pasado desde la vuelta anterior.',
      porQue:
        'Es el único sitio del bucle en el que entra el reloj. Lo demás no sabe si el ordenador es rápido o lento.',
      detalle: [
        'Para probar el bucle sin esperar, se cambian estas líneas por una lista de duraciones y lo demás se queda igual.',
      ],
      cita: { recurso: FIEDLER, lugar: '«Free the physics»' },
    },
    {
      id: 'reloj/now',
      padre: 'reloj',
      nombre: '`Reloj::now()`',
      categoria: 'norma',
      queEs:
        'Da el momento actual. `Reloj` es otro nombre de `std::chrono::steady_clock`, el reloj que no se puede poner en hora.',
      porQue:
        'Con el que dice la hora, un cambio de hora metería sesenta minutos en el acumulador o los sacaría.',
      detalle: [
        'Lo que devuelve es un `time_point`, un punto en el tiempo. No se puede imprimir ni sumar con otro. Lo que sí se puede es restar dos.',
      ],
      sinElla: 'El programa no sabría si una vuelta ha durado una milésima o un segundo.',
      cita: { recurso: CPP23, lugar: '§29.7.7' },
    },
    {
      id: 'reloj/resta',
      padre: 'reloj',
      nombre: 'La resta',
      categoria: 'norma',
      queEs: 'La diferencia de dos momentos es una duración. Aquí, lo que ha tardado la vuelta anterior.',
      porQue: 'De los dos momentos solo importa lo que hay entre ellos.',
      detalle: [
        'El reloj cuenta nanosegundos enteros. Al guardarlos en `Segundos` se convierten solos, porque de entero a decimal no hay nada que decidir.',
      ],
      capitulo: 'tipos-con-significado',
      cita: { recurso: CPP23, lugar: '§29.5.2 y §29.6.6' },
    },
    {
      id: 'reloj/resta/segundos',
      padre: 'reloj/resta',
      nombre: '`Segundos`',
      categoria: 'ilustracion',
      queEs: 'Otro nombre de `std::chrono::duration<double>`, una cantidad de segundos con decimales.',
      porQue:
        'La física está escrita en metros por segundo. Si el tiempo llegara en milisegundos, todo iría mil veces más rápido.',
      capitulo: 'tipos-con-significado',
    },
    {
      id: 'reloj/antes',
      padre: 'reloj',
      nombre: 'Guardar la hora',
      categoria: 'ilustracion',
      queEs: 'La lectura de esta vuelta es el principio de la siguiente.',
      porQue:
        'Se usa la misma lectura para acabar una vuelta y empezar otra. Si se leyera el reloj por segunda vez, lo que pasa entre las dos lecturas no lo contaría nadie.',
      sinElla:
        '`dura` mediría siempre desde que empezó la partida, y el acumulador recibiría en cada vuelta todo el tiempo jugado.',
    },
    {
      id: 'acumulado',
      padre: null,
      nombre: '`acumulado`',
      categoria: 'ilustracion',
      queEs: 'Los segundos de verdad que han pasado y que el mundo todavía no ha vivido.',
      porQue:
        'Un fotograma casi nunca dura un número entero de pasos. Lo que sobra hay que tenerlo en algún sitio hasta que se junte con lo del siguiente.',
      detalle: [
        'Después del bucle de dentro vale siempre menos que un paso.',
        'Es un `double` y se le suma y se le resta todo el rato, así que se equivoca en cada operación. Como siempre es pequeño, el error es de una trillonésima de segundo.',
      ],
      sinElla: 'El resto de cada fotograma se perdería y el mundo iría más despacio que el reloj.',
      cita: { recurso: FIEDLER, lugar: '«Free the physics»' },
    },
    {
      id: 'ingreso',
      padre: null,
      nombre: 'Lo que entra',
      categoria: 'ilustracion',
      queEs: 'Añade lo que ha durado la vuelta anterior, y como mucho un cuarto de segundo.',
      porQue: 'Es la única línea por la que el tiempo real llega al mundo.',
      detalle: ['Para la cámara lenta se multiplica aquí por 0,25, y para la pausa, por 0.'],
      cita: { recurso: FIEDLER, lugar: '«The final touch»' },
    },
    {
      id: 'ingreso/cuenta',
      padre: 'ingreso',
      nombre: '`dura.count()`',
      categoria: 'norma',
      queEs: 'Saca el `double` que hay dentro de la duración.',
      porQue:
        'La biblioteca obliga a pedirlo por su nombre para que nadie mezcle segundos con milisegundos sin darse cuenta.',
      capitulo: 'tipos-con-significado',
      cita: { recurso: CPP23, lugar: '§29.5.3' },
    },
    {
      id: 'ingreso/tope',
      padre: 'ingreso',
      nombre: 'El tope',
      categoria: 'ilustracion',
      queEs: 'Un cuarto de segundo, el número que puso Fiedler. Lo que pase de ahí se tira.',
      porQue:
        'Un fotograma puede durar mucho por cosas que no tienen que ver con el juego. Simular de golpe todo ese tiempo no le sirve a nadie.',
      detalle: [
        'Pasa cada vez que alguien para el programa en el depurador. Si han sido diez minutos, sin el tope habría que simular diez minutos.',
      ],
      sinElla:
        'Después de una pausa larga, el juego se quedaría un buen rato calculando lo que nadie ha jugado.',
      cita: { recurso: FIEDLER, lugar: '«The final touch»' },
    },
    {
      id: 'entrada',
      padre: null,
      nombre: 'Leer la entrada',
      categoria: 'ilustracion',
      queEs: 'Recoge las teclas que haya, sin esperar a ninguna.',
      porQue: 'Si esperase, el mundo se pararía hasta que alguien tocara algo.',
      detalle: [
        'Se lee una vez por vuelta, así que todos los pasos de la misma vuelta ven las mismas teclas. En una vuelta sin pasos, lo que se haya pulsado tiene que guardarse para la siguiente.',
      ],
    },
    {
      id: 'pasos',
      padre: null,
      nombre: 'Dar los pasos que quepan',
      categoria: 'ilustracion',
      queEs: 'Avanza el mundo de paso en paso hasta que lo guardado no da para otro.',
      porQue:
        'Con pasos siempre iguales, el resultado depende de cuántos se han dado. No importa en cuántos fotogramas se han repartido.',
      detalle: ['En una vuelta corta puede no darse ninguno. Después de un atasco se dan muchos seguidos.'],
      termino: 'paso-de-tiempo-fijo',
      cita: { recurso: FIEDLER, lugar: '«Free the physics»' },
    },
    {
      id: 'pasos/condicion',
      padre: 'pasos',
      nombre: 'Mientras dé para uno',
      categoria: 'ilustracion',
      queEs: 'Compara lo guardado con lo que cuesta un paso.',
      porQue:
        'Con un `if` en lugar del `while` se daría un paso por vuelta como mucho, y en una pantalla lenta el juego iría a cámara lenta.',
    },
    {
      id: 'pasos/previo',
      padre: 'pasos',
      nombre: 'Guardar el estado anterior',
      categoria: 'ilustracion',
      queEs: 'Copia el mundo antes de cambiarlo.',
      porQue: 'Para dibujar entre dos estados hay que tener los dos.',
      detalle: [
        'Copiar el mundo entero en cada paso puede salir caro. Basta con copiar lo que se dibuja, que suele ser la posición y el giro.',
      ],
      sinElla: 'Solo se podría dibujar el último paso, y el movimiento tropezaría.',
    },
    {
      id: 'pasos/paso',
      padre: 'pasos',
      nombre: 'El paso',
      categoria: 'ilustracion',
      queEs: 'Avanza el mundo `DT` segundos.',
      porQue: 'Todo lo que cambia en el juego cambia aquí dentro.',
      detalle: [
        'No recibe `dura` ni puede mirar el reloj. Si lo hiciera, dos ordenadores con las mismas teclas acabarían en sitios distintos.',
      ],
      sinElla: 'El bucle daría vueltas y el mundo estaría quieto.',
      termino: 'simulacion-determinista',
    },
    {
      id: 'pasos/gasto',
      padre: 'pasos',
      nombre: 'Lo que se gasta',
      categoria: 'ilustracion',
      queEs: 'Quita de lo guardado lo que dura el paso que se acaba de dar.',
      porQue: 'Restar, en lugar de poner a cero, es lo que conserva el resto.',
      sinElla: 'El bucle de dentro no acabaría nunca.',
    },
    {
      id: 'dt',
      padre: null,
      nombre: '`DT`',
      categoria: 'ilustracion',
      queEs: 'Lo que dura un paso, en segundos. En este programa, 1/120.',
      porQue:
        'Es una constante, igual en todos los ordenadores. Con ella se han ajustado la fuerza de los muelles y la altura de los saltos.',
      detalle: [
        'Más corto da más exactitud y más trabajo. Más largo es más barato, y los muelles fuertes empiezan a fallar.',
      ],
      sinElla: 'Habría que usar lo que dure el fotograma, y volveríamos al paso variable.',
      cita: { recurso: FIEDLER, lugar: '«Fixed delta time»' },
    },
    {
      id: 'dibujo',
      padre: null,
      nombre: 'Dibujar',
      categoria: 'ilustracion',
      queEs: 'Enseña un momento que cae entre los dos últimos estados.',
      porQue: 'La pantalla pide una imagen cuando le toca, y casi nunca coincide con el final de un paso.',
      detalle: [
        'Va fuera del bucle de dentro. Se dibuja una vez por vuelta, se hayan dado cero pasos o doce.',
      ],
      termino: 'interpolacion-de-estado',
      cita: { recurso: FIEDLER, lugar: '«The final touch»' },
    },
    {
      id: 'dibujo/parte',
      padre: 'dibujo',
      nombre: 'La parte de paso que sobra',
      categoria: 'ilustracion',
      queEs: 'Un número entre 0 y 1. Fiedler lo llama `alpha`.',
      porQue: 'Dice cuánto camino hay que recorrer desde el estado anterior hacia el último.',
      sinElla: 'Habría que elegir uno de los dos estados, y el movimiento iría a saltos.',
    },
    {
      id: 'dibujo/mezclar',
      padre: 'dibujo',
      nombre: 'Mezclar los dos estados',
      categoria: 'ilustracion',
      queEs: 'Con 0 da el anterior, con 1 daría el último y con 0,5 el punto medio.',
      porQue:
        'El resultado solo se dibuja. No vuelve a entrar en la simulación, así que no puede estropearla.',
      detalle: ['Sirve para posiciones y tamaños. Los giros se mezclan de otra manera.'],
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'reloj/now',
      hacia: 'reloj/resta',
      explicacion: 'Las dos lecturas del reloj son los dos lados de la resta.',
    },
    {
      tipo: 'precede',
      desde: 'reloj/resta',
      hacia: 'reloj/antes',
      explicacion:
        'Primero se usa la hora vieja y después se cambia por la nueva. Al revés, la resta daría cero.',
    },
    {
      tipo: 'describe',
      desde: 'reloj/resta/segundos',
      hacia: 'ingreso/cuenta',
      explicacion:
        'Por ser segundos con decimales, `count()` da un `double` que se puede sumar a `acumulado`.',
    },
    {
      tipo: 'alimenta',
      desde: 'reloj/resta',
      hacia: 'ingreso',
      explicacion: 'Lo que ha durado la vuelta es lo que entra en el acumulador.',
    },
    {
      tipo: 'alimenta',
      desde: 'ingreso',
      hacia: 'acumulado',
      explicacion: 'Mete el tiempo que ha pasado.',
    },
    {
      tipo: 'controla',
      desde: 'ingreso/tope',
      hacia: 'pasos',
      explicacion:
        'Al limitar lo que entra, limita los pasos que puede dar una vuelta. Con 0,25 y pasos de 1/120, treinta más el que pueda salir del resto.',
    },
    {
      tipo: 'alimenta',
      desde: 'entrada',
      hacia: 'pasos/paso',
      explicacion: 'Cada paso usa las teclas que se acaban de leer.',
    },
    {
      tipo: 'controla',
      desde: 'pasos/condicion',
      hacia: 'pasos/paso',
      explicacion: 'Decide si hay tiempo guardado para darlo.',
    },
    {
      tipo: 'alimenta',
      desde: 'acumulado',
      hacia: 'pasos/condicion',
      explicacion: 'Es lo que se compara con lo que dura un paso.',
    },
    {
      tipo: 'precede',
      desde: 'pasos/previo',
      hacia: 'pasos/paso',
      explicacion: 'Se copia el estado antes de cambiarlo. Después, el anterior ya no existiría.',
    },
    {
      tipo: 'necesita',
      desde: 'dibujo/mezclar',
      hacia: 'pasos/previo',
      explicacion: 'La mezcla sale del estado anterior y del último.',
    },
    {
      tipo: 'necesita',
      desde: 'dibujo/mezclar',
      hacia: 'dibujo/parte',
      explicacion: 'Sin la fracción no se sabe en qué punto entre los dos estados hay que dibujar.',
    },
    {
      tipo: 'alimenta',
      desde: 'acumulado',
      hacia: 'dibujo/parte',
      explicacion: 'Lo que no ha dado para un paso, partido por lo que dura uno, es la fracción.',
    },
    {
      tipo: 'describe',
      desde: 'dt',
      hacia: 'pasos/gasto',
      explicacion: 'Se resta lo mismo que ha avanzado el mundo.',
    },
    {
      tipo: 'alimenta',
      desde: 'dt',
      hacia: 'pasos/paso',
      explicacion: 'Es lo que avanza el mundo cada vez.',
    },
  ],
  recorridos: [
    {
      id: 'un-fotograma',
      titulo: 'Un fotograma de 16,7 ms con pasos de 8,3',
      pasos: [
        { pieza: 'reloj/resta', texto: 'La vuelta anterior ha durado 16,7 ms.' },
        { pieza: 'ingreso', texto: 'Entran en el acumulador, donde quedaban 3 ms. Ahora hay 19,7.' },
        { pieza: 'entrada', texto: 'Se recogen las teclas.' },
        {
          pieza: 'pasos/condicion',
          texto: 'Hay para un paso de 8,3 ms y después para otro. Quedan 3 ms y no hay para un tercero.',
        },
        { pieza: 'pasos/previo', texto: 'En cada uno se guarda antes cómo estaba el mundo.' },
        { pieza: 'dibujo/parte', texto: '3 entre 8,3 son 0,36.' },
        {
          pieza: 'dibujo/mezclar',
          texto: 'Se dibuja a un 36 % del camino entre el penúltimo estado y el último.',
        },
      ],
    },
    {
      id: 'un-atasco',
      titulo: 'Después de un atasco de dos segundos',
      pasos: [
        { pieza: 'reloj/resta', texto: 'La vuelta anterior ha durado 2 segundos.' },
        {
          pieza: 'ingreso/tope',
          texto: 'Solo entran 0,25. El resto se pierde, y el juego se ha saltado 1,75 segundos.',
        },
        { pieza: 'pasos', texto: 'Se dan 30 pasos seguidos, todos iguales a los demás.' },
        { pieza: 'dibujo', texto: 'Se dibuja una sola imagen.' },
      ],
    },
  ],
  fuentes: [
    { recurso: FIEDLER, lugar: '«Free the physics» y «The final touch»' },
    { recurso: CPP23, lugar: '§29.5 y §29.7.7' },
  ],
};

export default diseccion;
