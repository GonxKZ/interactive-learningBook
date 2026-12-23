import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const DOOM = 'id-software-1997-linuxdoom-1-10';

const texto = `typedef struct
{
    char    forwardmove;
    char    sidemove;
    short   angleturn;
    short   consistancy;
    byte    chatchar;
    byte    buttons;
} ticcmd_t;
`;

const diseccion: Diseccion = {
  id: 'dis-ticcmd-de-doom',
  titulo: 'Todo lo que un jugador de DOOM manda en un tic',
  pregunta: '¿Cómo caben en ocho bytes las órdenes de una persona?',
  gramatica: 'c',
  texto,
  seLee:
    'Una orden es cuánto anda hacia delante, cuánto se mueve de lado, cuánto gira, un número para comprobar que todos juegan la misma partida, una letra de la conversación y los botones.',
  tramos: {
    andar: [{ linea: 3, columna: 5, lineaFinal: 4, columnaFinal: 22 }],
    'andar/adelante': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 25 }],
    'andar/lado': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 22 }],
    girar: [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 23 }],
    comprobar: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 25 }],
    charla: [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 22 }],
    botones: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 21 }],
  },
  piezas: [
    {
      id: 'andar',
      padre: null,
      nombre: 'Cuánto anda',
      categoria: 'implementacion',
      queEs: 'Dos números con signo, de −128 a 127. Uno es hacia delante y el otro, hacia la derecha.',
      porQue:
        'Un número permite andar despacio o correr. Con un bit por tecla solo habría parado y a toda velocidad.',
      detalle: ['El juego multiplica cada uno por 2048 antes de usarlo, y por eso caben en un byte.'],
      cita: { recurso: DOOM, lugar: 'd_ticcmd.h' },
    },
    {
      id: 'andar/adelante',
      padre: 'andar',
      nombre: '`forwardmove`',
      categoria: 'implementacion',
      queEs: 'Hacia delante si es positivo y hacia atrás si es negativo.',
      porQue: 'Es lo que más se usa, y va el primero también en las grabaciones.',
      cita: { recurso: DOOM, lugar: 'd_ticcmd.h' },
    },
    {
      id: 'andar/lado',
      padre: 'andar',
      nombre: '`sidemove`',
      categoria: 'implementacion',
      queEs: 'Hacia la derecha si es positivo y hacia la izquierda si es negativo.',
      porQue: 'Moverse de lado sin girar deja esquivar a un monstruo mientras le sigues apuntando.',
      cita: { recurso: DOOM, lugar: 'd_ticcmd.h' },
    },
    {
      id: 'girar',
      padre: null,
      nombre: '`angleturn`',
      categoria: 'implementacion',
      queEs: 'Cuánto gira en este tic, en 65 536 partes de vuelta.',
      porQue:
        'Con el ratón se gira a cualquier velocidad, y en un byte los giros pequeños se quedarían en nada.',
      detalle: [
        'En una grabación solo se guarda el byte de arriba, para que cada orden ocupe cuatro. Mientras se graba, el juego usa también el giro recortado, y así lo que juegas y lo que se repite son lo mismo.',
      ],
      cita: { recurso: DOOM, lugar: 'd_ticcmd.h y g_game.c, G_WriteDemoTiccmd' },
    },
    {
      id: 'comprobar',
      padre: null,
      nombre: '`consistancy`',
      categoria: 'implementacion',
      queEs:
        'La coordenada x que tenía este jugador doce tics antes, según la máquina que manda la orden. Con falta de ortografía.',
      porQue:
        'Nadie manda dónde está nada, así que si dos máquinas empiezan a calcular mundos distintos no hay otra manera de saberlo.',
      detalle: [
        'La coordenada ocupa 32 bits, 16 para la parte entera y 16 para los decimales. Al meterla en un `short` quedan los decimales, que es la mitad que antes se estropea.',
        'Si no coincide, el juego se para con el mensaje «consistency failure».',
      ],
      sinElla: 'Cada jugador seguiría viendo su propia partida y tardarían minutos en darse cuenta.',
      cita: { recurso: DOOM, lugar: 'g_game.c, G_BuildTiccmd y G_Ticker' },
    },
    {
      id: 'charla',
      padre: null,
      nombre: '`chatchar`',
      categoria: 'implementacion',
      queEs: 'Una letra de lo que esté escribiendo a los demás, o un 0.',
      porQue: 'La conversación viaja letra a letra dentro de las órdenes, y no hacen falta otros mensajes.',
      detalle: [
        'A una letra por tic se pueden mandar 35 por segundo, más de lo que nadie teclea.',
        'Con una conexión mala, el juego usa cada orden en varios tics seguidos. En las repeticiones borra la letra, para que no salga dos veces.',
      ],
      cita: { recurso: DOOM, lugar: 'd_ticcmd.h y d_net.c, TryRunTics' },
    },
    {
      id: 'botones',
      padre: null,
      nombre: '`buttons`',
      categoria: 'implementacion',
      queEs:
        'Un bit para disparar, otro para abrir puertas y cuatro para cambiar de arma, uno que avisa y tres con su número.',
      porQue: 'Son cosas que se hacen o no se hacen, y cada una cabe en un bit.',
      detalle: ['Si está puesto el bit más alto, el byte significa otra cosa, como poner la pausa a todos.'],
      cita: { recurso: DOOM, lugar: 'd_event.h, buttoncode_t' },
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'comprobar',
      hacia: 'andar',
      explicacion:
        'La coordenada es el resultado de haber andado en tics anteriores. Si alguna máquina ha aplicado una orden de otra manera, aquí se nota.',
    },
    {
      tipo: 'precede',
      desde: 'girar',
      hacia: 'andar',
      explicacion:
        'El juego gira primero al jugador y después lo empuja en la dirección en la que ha quedado.',
    },
    {
      tipo: 'equivale',
      desde: 'andar/adelante',
      hacia: 'andar/lado',
      explicacion: 'Funcionan igual, cada uno en su dirección.',
    },
    {
      tipo: 'describe',
      desde: 'botones',
      hacia: 'andar',
      explicacion:
        'Viajan en la misma orden, así que todos ven el disparo en el tic y en el sitio en que se hizo.',
    },
    {
      tipo: 'precede',
      desde: 'comprobar',
      hacia: 'charla',
      explicacion:
        'Quien recibe la orden mira primero si el número cuadra. Si no cuadra, el juego se para y la letra no llega a salir.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-tecla-al-otro-lado',
      titulo: 'De tus teclas a la pantalla de otro',
      pasos: [
        { pieza: 'andar', texto: 'Tu máquina mira el teclado y el ratón y decide cuánto andas en este tic.' },
        { pieza: 'girar', texto: 'Apunta también cuánto giras.' },
        { pieza: 'botones', texto: 'Y si disparas.' },
        { pieza: 'comprobar', texto: 'Añade dónde estabas hace doce tics, según ella.' },
        {
          pieza: 'comprobar',
          texto:
            'La otra máquina recibe los ocho bytes, compara ese número con el suyo y, si coincide, te mueve igual.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: DOOM, lugar: 'd_ticcmd.h, d_event.h, d_net.c y g_game.c' }],
};

export default diseccion;
