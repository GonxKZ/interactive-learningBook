import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const arm = (lugar: string) => ({ recurso: 'arm-2010-cortex-m4-dgug', lugar });
const brown = (lugar: string) => ({ recurso: 'brown-2016-discovering-stm32', lugar });
const valvano = { recurso: 'valvano-2014-ebook-c12-interrupts', lugar: '§12.1' };

/** Las ocho palabras del marco, de la dirección más baja a la más alta. */
const APILADAS = [
  ['r0', 'R0', 'El primer argumento y lo que devuelve una función.'],
  ['r1', 'R1', 'El segundo argumento, o una cuenta a medias.'],
  ['r2', 'R2', 'El tercer argumento, o una cuenta a medias.'],
  ['r3', 'R3', 'El cuarto argumento, o una cuenta a medias.'],
  ['r12', 'R12', 'Un registro de paso que cualquier función puede machacar.'],
  ['lr', 'LR', 'Adónde tenía que volver la función interrumpida cuando terminara.'],
  ['pc', 'PC', 'La instrucción que iba a ejecutarse y no se ha ejecutado.'],
  ['xpsr', 'xPSR', 'Las banderas de la última comparación, entre otras cosas.'],
] as const;

const QUE_PASA_SIN: Readonly<Record<string, Pick<Pieza, 'porQue' | 'sinElla'>>> = {
  lr: {
    porQue: 'El procesador escribe en LR otra cosa antes de entrar, el número con el que se vuelve.',
    sinElla: 'La función interrumpida no sabría volver con quien la llamó.',
  },
  pc: {
    porQue: 'El PC pasa a tener las direcciones del manejador.',
    sinElla: 'No habría forma de saber por dónde seguir.',
  },
  xpsr: {
    porQue: 'La interrupción puede caer entre una comparación y el salto que depende de ella.',
    sinElla: 'Ese salto podría tirar por el lado que no es.',
  },
};

const AL_VOLVER: Readonly<Record<string, { readonly tipo: 'alimenta'; readonly explicacion: string }>> = {
  lr: { tipo: 'alimenta', explicacion: 'La función interrumpida vuelve por esta dirección cuando termina.' },
  pc: { tipo: 'alimenta', explicacion: 'Dice cuál es la siguiente instrucción.' },
  xpsr: { tipo: 'alimenta', explicacion: 'Con estas banderas decide el salto que venía después.' },
};

const palabras: readonly Pieza[] = APILADAS.map(([id, nombre, queEs], i) => ({
  id: `marco-${id}`,
  padre: 'marco',
  nombre,
  categoria: 'implementacion',
  queEs,
  ...(QUE_PASA_SIN[id] ?? {
    porQue: 'El manejador es una función corriente y puede cambiarlo sin avisar.',
    sinElla: `El programa seguiría con lo que el manejador hubiera dejado en ${nombre}.`,
  }),
  cifras: [
    {
      nombre: 'Desde el puntero de pila',
      valor: `+${4 * i} bytes`,
      categoria: 'implementacion',
      cita: arm('fig. 2-3, p. 2-27'),
    },
  ],
}));

/** Para qué le sirve al programa cada palabra cuando vuelve. */
const relacionesDelMarco: readonly Relacion[] = APILADAS.map(([id, nombre]) => ({
  desde: `marco-${id}`,
  hacia: 'programa',
  ...(AL_VOLVER[id] ?? {
    tipo: 'copia',
    explicacion: `Lo que el programa tenía en ${nombre} cuando llegó el aviso.`,
  }),
}));

const lamina: Lamina = {
  id: 'lam-camino-de-una-interrupcion',
  titulo: 'De la bandera al manejador, y vuelta',
  pregunta: '¿Por dónde pasa un aviso desde que lo da un periférico hasta que corre su función?',
  omite: [
    'Dibuja dos fuentes. El chip del ejemplo tiene muchas más, y todas llegan al NVIC de la misma manera.',
    'No se ven los ciclos. Cuántos tarda cada paso depende del núcleo y de la memoria.',
    'Si el programa está usando la coma flotante, el procesador aparta 18 palabras más, que aquí no salen.',
    'Faltan `BASEPRI` y `FAULTMASK`, otros dos registros que cierran el paso a parte de las interrupciones.',
    'Dónde cae cada bloque y cuánto mide es ilustración. El NVIC se dibuja como una tarjeta con dos filas de bits, que es un esquema de lo que hace y no su circuito.',
    'De la tabla de vectores salen las 54 primeras casillas, hasta la de la 37. En el chip sigue.',
  ],
  fuentes: [arm('§2.3, p. 2-21 a 2-28, y §4.2, p. 4-3 a 4-8'), brown('p. 151 a 174'), valvano],
  piezas: [
    {
      id: 'puerto-serie',
      padre: null,
      nombre: 'Puerto serie (USART1)',
      categoria: 'implementacion',
      queEs: 'El periférico que recibe letras por un cable, bit a bit.',
      porQue:
        'Las letras llegan cuando quien está al otro lado las manda, y el programa no puede saber cuándo.',
      sinElla: 'El programa tendría que mirar el cable bit a bit, sin perder el ritmo.',
      cifras: [
        {
          nombre: 'Número de interrupción',
          valor: '37',
          categoria: 'implementacion',
          matiz: 'en el STM32F100',
        },
      ],
      termino: 'periferico',
      cita: brown('p. 161'),
    },
    {
      id: 'bandera',
      padre: 'puerto-serie',
      nombre: 'La bandera, RXNE',
      ingles: 'trigger flag',
      categoria: 'implementacion',
      queEs: 'Un bit que se pone a 1 cuando ha entrado una letra entera.',
      porQue: 'La letra ya está en `DR` y alguien tiene que saberlo.',
      sinElla: 'El periférico no tiene con qué avisar, y el programa tampoco puede preguntar.',
      detalle: ['Leer `DR` la vuelve a poner a 0. Si nadie lee, sigue pidiendo.'],
      termino: 'registro-de-periferico',
      cita: brown('p. 163'),
    },
    {
      id: 'permiso-del-periferico',
      padre: 'puerto-serie',
      nombre: 'Primer permiso, RXNEIE',
      ingles: 'arm bit',
      categoria: 'implementacion',
      queEs: 'El bit con el que el programa le dice al periférico que esa bandera puede avisar.',
      porQue: 'Un periférico tiene varias banderas y casi nunca interesan todas.',
      sinElla: 'La bandera sube y se queda dentro del periférico.',
      detalle: ['Valvano llama a esto armar el periférico.'],
      cita: valvano,
    },
    {
      id: 'boton',
      padre: null,
      nombre: 'Botón (EXTI0)',
      ingles: 'external interrupt line',
      categoria: 'implementacion',
      queEs: 'Una pata del chip y el circuito que avisa cuando sube.',
      porQue: 'Nadie sabe cuándo van a pulsar un botón, y pasan minutos entre una vez y otra.',
      sinElla:
        'El bucle tendría que mirar la pata en cada vuelta, y una pulsación corta puede caer entre dos miradas.',
      cifras: [
        {
          nombre: 'Número de interrupción',
          valor: '6',
          categoria: 'implementacion',
          matiz: 'en el STM32F100',
        },
      ],
      detalle: [
        'Su bandera, en el registro `EXTI_PR`, no se quita sola. El manejador tiene que escribir un 1 en ella.',
      ],
      cita: brown('p. 171 a 174'),
    },
    {
      id: 'nvic',
      padre: null,
      nombre: 'NVIC',
      ingles: 'nested vectored interrupt controller',
      categoria: 'implementacion',
      queEs: 'El circuito que recoge los avisos y le enseña al procesador el más urgente.',
      porQue: 'Las fuentes son muchas y el procesador atiende de una en una.',
      sinElla: 'Los avisos no tendrían a quién llegar.',
      termino: 'controlador-de-interrupciones',
      cita: arm('§4.2, p. 4-3'),
    },
    {
      id: 'pendiente',
      padre: 'nvic',
      nombre: 'Pendientes',
      ingles: 'pending bits',
      categoria: 'implementacion',
      queEs: 'Un bit por fuente que recuerda que ha avisado y todavía no se la ha atendido.',
      porQue: 'El aviso puede llegar en mal momento, y perderlo por eso sería absurdo.',
      sinElla: 'Un aviso que llega con las interrupciones cerradas no volvería a saberse de él.',
      detalle: ['Es un bit y no un contador. Dos avisos seguidos de la misma fuente dejan lo mismo que uno.'],
      cita: arm('§4.2.4, p. 4-5'),
    },
    {
      id: 'permiso-del-nvic',
      padre: 'nvic',
      nombre: 'Segundo permiso, ISER',
      ingles: 'set-enable registers',
      categoria: 'implementacion',
      queEs: 'Un bit por fuente que dice si el NVIC la deja pasar.',
      porQue: 'Así se puede cortar una fuente entera desde un solo sitio, sin saber cómo es por dentro.',
      sinElla: 'La petición queda pendiente y no pasa de ahí.',
      cifras: [
        {
          nombre: 'De la 32 a la 63',
          valor: '0xE000E104',
          categoria: 'implementacion',
          cita: arm('tabla 4-2, p. 4-3'),
        },
      ],
      detalle: ['Solo cuentan los unos que se escriben. Para quitar un permiso hay otro registro, `ICER`.'],
      cita: arm('§4.2.2, p. 4-4'),
    },
    {
      id: 'prioridades',
      padre: 'nvic',
      nombre: 'Prioridades',
      ingles: 'priority registers',
      categoria: 'implementacion',
      queEs: 'Un byte por fuente. El número más bajo pasa antes.',
      porQue:
        'Cuando dos avisan a la vez hay que elegir, y quien sabe qué corre prisa es quien escribe el programa.',
      sinElla: 'Decidiría siempre el número de interrupción, que lo eligió el fabricante.',
      cifras: [
        {
          nombre: 'Niveles',
          valor: 'hasta 256',
          categoria: 'implementacion',
          matiz: 'en el STM32, 16',
          cita: brown('p. 38'),
        },
      ],
      termino: 'prioridad-de-interrupcion',
      cita: arm('§2.3.5, p. 2-24'),
    },
    {
      id: 'procesador',
      padre: null,
      nombre: 'Procesador',
      ingles: 'core',
      categoria: 'implementacion',
      queEs: 'El núcleo que ejecuta el programa y también los manejadores, de uno en uno.',
      porQue: 'Solo hay uno. Para que corra el manejador, el programa tiene que parar.',
      sinElla: 'No hay quien ejecute ni el programa ni los manejadores.',
      cita: arm('§2.1, p. 2-2'),
    },
    {
      id: 'primask',
      padre: 'procesador',
      nombre: 'Tercer permiso, PRIMASK',
      ingles: 'priority mask register',
      categoria: 'implementacion',
      queEs: 'Un bit que, a 1, deja fuera a todas las interrupciones a la vez.',
      porQue: 'Hay ratos en los que el programa no puede permitir que nadie se cuele.',
      sinElla: 'Para proteger una suma habría que quitar el permiso a las fuentes una por una.',
      detalle: ['Al encender el chip vale 0, así que esta puerta empieza abierta.'],
      cita: arm('p. 2-8 y tabla 2-2, p. 2-3'),
    },
    {
      id: 'programa',
      padre: 'procesador',
      nombre: 'El programa',
      ingles: 'thread mode',
      categoria: 'implementacion',
      queEs: 'Lo que estaba corriendo. Se queda parado entre dos instrucciones y no se entera.',
      porQue: 'Un aparato hace algo más que atender avisos.',
      sinElla: 'Quedaría un aparato que duerme hasta el siguiente aviso. Los hay.',
      termino: 'superbucle',
    },
    {
      id: 'exc-return',
      padre: 'procesador',
      nombre: 'EXC_RETURN, en LR',
      categoria: 'implementacion',
      queEs:
        'Un número especial que el procesador deja en LR al entrar. Saltar a él significa «he terminado».',
      porQue:
        'Una función de C acaba saltando a lo que hay en LR. Con este número ahí, el manejador puede ser una función como las demás.',
      sinElla:
        'El manejador volvería como una función cualquiera y las ocho palabras se quedarían en la pila.',
      cifras: [
        {
          nombre: 'Volver al programa',
          valor: '0xFFFFFFF9',
          categoria: 'implementacion',
          matiz: 'con una sola pila y sin coma flotante',
        },
        {
          nombre: 'Volver a otro manejador',
          valor: '0xFFFFFFF1',
          categoria: 'implementacion',
          matiz: 'sin coma flotante',
        },
      ],
      cita: arm('tabla 2-17, p. 2-28'),
    },
    {
      id: 'pila',
      padre: null,
      nombre: 'La pila',
      ingles: 'stack',
      categoria: 'implementacion',
      queEs: 'La memoria donde el programa guarda lo que tiene a medias.',
      porQue:
        'Una interrupción puede llegar dentro de otra, y lo último que se ha dejado es lo primero que se retoma.',
      sinElla: 'No habría dónde dejar los registros, y el programa no podría seguir.',
      termino: 'pila',
      cita: arm('p. 2-26 y 2-27'),
    },
    {
      id: 'marco',
      padre: 'pila',
      nombre: 'Las ocho palabras',
      ingles: 'stack frame',
      categoria: 'implementacion',
      queEs:
        'Las ocho palabras de 4 bytes que el procesador apila por su cuenta antes de entrar en el manejador.',
      porQue:
        'Son los registros que una función de C puede machacar, más los dos que hacen falta para seguir por el mismo sitio.',
      sinElla: 'El programa volvería con los registros cambiados.',
      cita: arm('p. 2-26'),
    },
    ...palabras,
    {
      id: 'tabla',
      padre: null,
      nombre: 'Tabla de vectores',
      ingles: 'vector table',
      categoria: 'implementacion',
      queEs: 'La lista de direcciones de los manejadores, una por cada excepción.',
      porQue: 'El aviso trae un número. Alguien tiene que decir qué función le toca.',
      sinElla: 'El procesador sabría que hay que atender a la 37 y no sabría dónde está su código.',
      termino: 'tabla-de-vectores',
      cita: arm('§2.3.4, p. 2-23'),
    },
    {
      id: 'casilla',
      padre: 'tabla',
      nombre: 'La casilla de la 37',
      categoria: 'implementacion',
      queEs: 'La palabra que guarda la dirección de `USART1_IRQHandler`.',
      porQue: 'Las 16 primeras son del propio núcleo, así que la interrupción 37 está en la casilla 53.',
      sinElla: 'Si nadie la rellena, el procesador salta a la dirección que haya en ella, sea la que sea.',
      cifras: [
        {
          nombre: 'Desde el principio de la tabla',
          valor: '0xD4',
          categoria: 'implementacion',
          matiz: '53 casillas de 4 bytes',
          cita: arm('fig. 2-2, p. 2-24'),
        },
      ],
    },
    {
      id: 'manejador',
      padre: null,
      nombre: 'USART1_IRQHandler',
      ingles: 'interrupt handler',
      categoria: 'implementacion',
      queEs: 'La función que recoge la letra y la deja en la cola.',
      porQue: 'La siguiente letra viene detrás y en el periférico solo cabe una.',
      sinElla: 'La letra se queda en el periférico hasta que otra la pisa.',
      termino: 'manejador-de-interrupcion',
      cita: brown('p. 158 y 164'),
    },
    {
      id: 'otro-manejador',
      padre: null,
      nombre: 'EXTI0_IRQHandler',
      ingles: 'interrupt handler',
      categoria: 'implementacion',
      queEs: 'La función del botón. Apunta que lo han pulsado y quita la bandera.',
      porQue: 'Encender la luz puede esperar a que el programa tenga un momento. Apuntarlo, no.',
      sinElla: 'Nadie quitaría la bandera del botón, y su aviso volvería una y otra vez.',
      termino: 'manejador-de-interrupcion',
      cita: brown('p. 171 a 174'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'permiso-del-periferico',
      hacia: 'bandera',
      explicacion: 'Con este bit a 0, la bandera sube y no sale de aquí.',
    },
    {
      tipo: 'alimenta',
      desde: 'bandera',
      hacia: 'pendiente',
      explicacion: 'La petición viaja por un cable propio y enciende el bit de la 37.',
    },
    {
      tipo: 'alimenta',
      desde: 'boton',
      hacia: 'pendiente',
      explicacion: 'Lo mismo, por otro cable y en el bit de la 6.',
    },
    {
      tipo: 'controla',
      desde: 'permiso-del-nvic',
      hacia: 'pendiente',
      explicacion: 'De las que esperan, solo cuentan las que tienen permiso.',
    },
    {
      tipo: 'controla',
      desde: 'prioridades',
      hacia: 'nvic',
      explicacion: 'De las que quedan, sale la del número más bajo.',
    },
    {
      tipo: 'controla',
      desde: 'nvic',
      hacia: 'procesador',
      explicacion: 'Le pide que deje lo que está haciendo.',
    },
    {
      tipo: 'protege',
      desde: 'primask',
      hacia: 'programa',
      explicacion: 'Mientras vale 1, ninguna petición del NVIC lo interrumpe.',
    },
    {
      tipo: 'transforma',
      desde: 'programa',
      hacia: 'marco',
      explicacion: 'Lo que tenía en ocho registros pasa a la pila.',
    },
    {
      tipo: 'necesita',
      desde: 'manejador',
      hacia: 'casilla',
      explicacion: 'Nadie lo llama por su nombre. Se llega a él por esta dirección.',
    },
    {
      tipo: 'apunta',
      desde: 'casilla',
      hacia: 'manejador',
      explicacion: 'Guarda la dirección de su primera instrucción, con el último bit a 1.',
    },
    {
      tipo: 'controla',
      desde: 'exc-return',
      hacia: 'marco',
      explicacion:
        'Al saltar a este número, el procesador saca las ocho palabras y las devuelve a sus registros.',
    },
    ...relacionesDelMarco,
    {
      tipo: 'invalida',
      desde: 'manejador',
      hacia: 'bandera',
      explicacion: 'Al leer `DR` la baja, y con ella deja de pedir.',
    },
    {
      tipo: 'compite',
      desde: 'manejador',
      hacia: 'otro-manejador',
      explicacion: 'Los dos quieren el mismo procesador. Decide la prioridad.',
    },
    {
      tipo: 'alimenta',
      desde: 'tabla',
      hacia: 'procesador',
      explicacion: 'Mientras apila, el procesador lee la dirección del manejador.',
    },
  ],
  recorridos: [
    {
      id: 'una-sola',
      titulo: 'Llega una letra',
      pasos: [
        { pieza: 'bandera', texto: 'Ha entrado el último bit de la letra y `RXNE` sube a 1.' },
        {
          pieza: 'permiso-del-periferico',
          texto: '`RXNEIE` está a 1, así que la petición sale del periférico.',
        },
        { pieza: 'pendiente', texto: 'En el NVIC se enciende el bit de la 37.' },
        { pieza: 'permiso-del-nvic', texto: 'Tiene permiso y no hay nadie más esperando.' },
        { pieza: 'primask', texto: 'Vale 0. La puerta está abierta.' },
        { pieza: 'programa', texto: 'Deja lo que estaba haciendo y se para.' },
        { pieza: 'marco', texto: 'El procesador deja ocho palabras en la pila.' },
        { pieza: 'casilla', texto: 'A la vez lee en la tabla la dirección del manejador.' },
        { pieza: 'exc-return', texto: 'En LR queda `0xFFFFFFF9`.' },
        { pieza: 'manejador', texto: 'Lee `DR`, con lo que baja la bandera, y guarda la letra en la cola.' },
        { pieza: 'exc-return', texto: 'Acaba con `bx lr`, como cualquier función, y salta a ese número.' },
        { pieza: 'marco', texto: 'El procesador lo reconoce y devuelve las ocho palabras a sus registros.' },
        { pieza: 'programa', texto: 'Sigue por la instrucción que decía el PC guardado.' },
      ],
    },
    {
      id: 'otra-mas-urgente',
      titulo: 'La letra llega con el botón a medias',
      pasos: [
        { pieza: 'otro-manejador', texto: 'Alguien ha pulsado y corre el manejador del botón.' },
        { pieza: 'bandera', texto: 'Llega una letra y pide paso.' },
        {
          pieza: 'prioridades',
          texto: 'La letra tiene un 1 y el botón, un 2. La letra es más urgente que lo que está corriendo.',
        },
        {
          pieza: 'marco',
          texto: 'Otras ocho palabras a la pila, encima de las primeras. Estas son del manejador del botón.',
        },
        {
          pieza: 'exc-return',
          texto: 'Esta vez en LR queda `0xFFFFFFF1`, que quiere decir «vuelve a un manejador».',
        },
        { pieza: 'manejador', texto: 'Recoge la letra y termina.' },
        {
          pieza: 'otro-manejador',
          texto: 'El del botón sigue donde estaba, sin saber que lo han interrumpido.',
        },
        { pieza: 'programa', texto: 'Y cuando acaba él, sigue el programa.' },
      ],
    },
    {
      id: 'dos-seguidas',
      titulo: 'El botón espera a que acabe la letra',
      pasos: [
        { pieza: 'manejador', texto: 'Corre el manejador de la letra, que es más urgente.' },
        { pieza: 'boton', texto: 'Alguien pulsa.' },
        {
          pieza: 'pendiente',
          texto: 'El bit de la 6 se enciende y se queda así. No puede interrumpir a la letra.',
        },
        { pieza: 'exc-return', texto: 'El manejador de la letra termina.' },
        {
          pieza: 'marco',
          texto: 'Las ocho palabras del programa siguen en la pila. Como hay otro esperando, nadie las saca.',
        },
        { pieza: 'tabla', texto: 'El procesador lee la dirección del siguiente manejador.' },
        { pieza: 'otro-manejador', texto: 'Corre el del botón.' },
        { pieza: 'programa', texto: 'Ahora sí salen las ocho palabras, una sola vez para los dos.' },
      ],
    },
    {
      id: 'puerta-cerrada',
      titulo: 'Llega con las interrupciones cerradas',
      pasos: [
        { pieza: 'primask', texto: 'El programa ha puesto un 1 porque está a mitad de una suma.' },
        { pieza: 'bandera', texto: 'Llega una letra.' },
        { pieza: 'pendiente', texto: 'La petición se apunta. No se ha perdido.' },
        { pieza: 'programa', texto: 'Acaba la suma sin que nadie lo moleste.' },
        { pieza: 'primask', texto: 'Vuelve a 0.' },
        { pieza: 'manejador', texto: 'Entra enseguida, con unas instrucciones de retraso.' },
      ],
    },
  ],
};

export default lamina;
