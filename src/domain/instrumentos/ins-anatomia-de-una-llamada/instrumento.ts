/** Una llamada al sistema en Linux sobre x86-64, desde los registros del programa hasta la respuesta. */
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { BYTES_DEL_PROGRAMA, PILA_DEL_NUCLEO, PILA_DEL_PROGRAMA, codigoDe, dar, iniciar } from './maquina.ts';
import type { Configuracion, Estado, Hecho } from './maquina.ts';
import { PRIMER_NIVEL, TODAS, examinar } from './piezas.ts';
import { contarHecho, describirPaso, enTexto } from './textos.ts';

/** Todo lo que ocurre aquí está decidido por los datos: el lector elige los datos y da los pasos. */
export interface Accion {
  readonly tipo: 'paso';
}

export interface Suceso {
  readonly que: Hecho;
  readonly piezas: readonly string[];
}

type MesaDeLaLlamada = Mesa<Configuracion, Estado, Accion, Suceso>;
type Escena = MesaDeLaLlamada['escenarios'][number];

/** ¿Siguen los argumentos en sus registros, tal como los puso el programa? */
const argumentosIntactos = ({ configuracion, registros }: Estado): boolean =>
  codigoDe(configuracion).every(
    ({ carga }) => carga === null || carga.registro === 'rax' || registros[carga.registro] === carga.valor,
  );

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-anatomia-de-una-llamada',
  iniciar,
  reducir: (estado) => {
    const { estado: despues, hecho } = dar(estado);
    const piezas = TODAS.filter((id) => haCambiado(examinar(estado, id), examinar(despues, id)));
    return { estado: despues, sucesos: [{ que: hecho, piezas }] };
  },
  siguiente: ({ terminado }) => (terminado ? null : { tipo: 'paso' }),
  describir: (_, estado) => describirPaso(estado),
  narrar: ({ que, piezas }) => ({
    texto: contarHecho(que),
    ...(piezas.length === 0 ? {} : { piezas }),
  }),
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'al volver, los argumentos siguen en sus registros',
      seCumple: (estado) => estado.nivel === 0 || estado.respuesta === null || argumentosIntactos(estado),
    },
    {
      nombre: 'en el nivel 0 solo trabaja el núcleo',
      seCumple: ({ nivel, tarea, terminado }) => terminado || (nivel === 0) === (tarea !== null),
    },
    {
      nombre: 'los registros se guardan en la pila del núcleo, y el programa vuelve a la suya',
      seCumple: ({ nivel, guardados, registros: { rsp } }) =>
        nivel === 0 ? guardados === null || rsp === PILA_DEL_NUCLEO : rsp === PILA_DEL_PROGRAMA,
    },
    {
      nombre: 'a la pantalla no sale nada que no fuera del programa',
      seCumple: ({ pantalla, configuracion }) => pantalla === '' || configuracion.direccion === 'texto',
      exigible: ({ configuracion }) => configuracion.desconfia,
    },
  ],
};

const SALUDO: Configuracion = {
  peticion: 'write',
  descriptor: 1,
  direccion: 'texto',
  cuantos: 5,
  desconfia: true,
};

const saluda: Escena = {
  id: 'saluda',
  titulo: 'Cinco letras hasta la pantalla',
  invitacion: 'El programa pide `write(1, "hola\\n", 5)`. Sigue los registros a la ida y a la vuelta.',
  configuracion: SALUDO,
  horizonte: 16,
  fotogramas: [0, 5, 7, 10, 14],
  prediccion: {
    pregunta: '¿Qué registros encuentra cambiados el programa al volver?',
    opciones: [
      '`rax`, `rcx`, `r11` y `rsp`, porque el núcleo trabaja en otra pila',
      '`rax`, `rcx` y `r11`',
      'Solo `rax`, porque los demás los guarda el núcleo al entrar',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { rcx, rsp } = estado.registros;
      if (rsp !== PILA_DEL_PROGRAMA) return 0;
      return rcx === 0 ? 2 : 1;
    },
    explicacion: ([{ estado }]) =>
      `En \`rax\` llega la respuesta, ${enTexto(estado.registros.rax)}. A \`rsp\` lo cambia el núcleo, que antes ha apuntado el que traía y lo devuelve al salir. Con \`rcx\` y \`r11\` no puede hacer lo mismo. Los pisa \`syscall\`, y cuando el núcleo ejecuta su primera instrucción lo que había en ellos ya no está.`,
  },
};

const numeroQueNoExiste: Escena = {
  id: 'numero-que-no-existe',
  titulo: 'Todo mal a la vez',
  invitacion:
    'La petición es la 9999, el descriptor está cerrado y la dirección no es de nadie. Mira hasta dónde llega el núcleo.',
  configuracion: { ...SALUDO, peticion: 'inventada', descriptor: 7, direccion: 'ocho' },
  horizonte: 16,
  fotogramas: [0, 7, 8, 11],
  prediccion: {
    pregunta: '¿Con qué error contesta el núcleo si los tres datos están mal?',
    opciones: ['−38, por el número de la petición', '−9, por el descriptor', '−14, por la dirección'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [-38, -9, -14].indexOf(estado.respuesta ?? 0),
    explicacion: ([{ estado }]) =>
      `Contesta ${enTexto(estado.respuesta ?? 0)}. Lo primero que mira es el número, porque sin él no sabe qué significan los demás registros. Los otros dos errores no llega a encontrarlos.`,
  },
};

const archivoCerrado: Escena = {
  id: 'archivo-cerrado',
  titulo: 'Un descriptor que nadie ha abierto',
  invitacion:
    'El programa quiere escribir por el descriptor 7. Sigue el número con el que contesta el núcleo hasta que lo recibe quien llamó a `write`.',
  configuracion: { ...SALUDO, descriptor: 7 },
  horizonte: 16,
  fotogramas: [0, 7, 9, 12],
  prediccion: {
    pregunta: '¿Qué recibe quien ha llamado a la función `write` de la biblioteca?',
    opciones: ['Un −9', 'Un −1, y un 9 en `errno`', 'Un 0, porque no se ha escrito nada'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [-9, -1, 0].indexOf(estado.resultado ?? 0),
    explicacion: ([{ estado }]) =>
      `El núcleo contesta ${enTexto(estado.respuesta ?? 0)} en \`rax\`. La función de la biblioteca ve que es un error, deja el número en \`errno\` y devuelve ${enTexto(estado.resultado ?? 0)}.`,
  },
};

const direccionProhibida: Escena = {
  id: 'direccion-prohibida',
  titulo: 'Pedirle al núcleo que lea por ti',
  invitacion:
    'El programa no puede leer la memoria del núcleo, así que le da una dirección de allí y le pide que la escriba en la pantalla. Compara un núcleo que desconfía con uno que se fía.',
  configuracion: { ...SALUDO, direccion: 'nucleo', cuantos: 22 },
  comparar: {
    rotulos: ['Desconfía', 'Se fía'],
    configuracion: { ...SALUDO, direccion: 'nucleo', cuantos: 22, desconfia: false },
  },
  horizonte: 16,
  fotogramas: [0, 6, 10, 13],
  prediccion: {
    pregunta: '¿Qué sale por la pantalla si el núcleo se fía de la dirección?',
    opciones: [
      'Lo que hubiera en esa memoria del núcleo',
      'Nada, porque el procesador no deja que el programa llegue a esa memoria',
    ],
    segun: 'las-dos-historias',
    correcta: ([, seFia]) => (seFia.estado.pantalla === '' ? 1 : 0),
    explicacion: ([desconfia, seFia]) =>
      `Sale «${seFia.estado.pantalla.trim()}». El procesador no protesta, porque quien lee es el núcleo, y esa memoria a él se la permite. Lo único que lo impide es que el núcleo mire la dirección antes, y entonces contesta ${enTexto(desconfia.estado.respuesta ?? 0)}.`,
  },
};

const deMas: Escena = {
  id: 'de-mas',
  titulo: 'Pedir más de lo que mide el texto',
  invitacion: 'El saludo mide 5 bytes y el programa pide 50. Mira qué hay detrás del saludo en la memoria.',
  configuracion: { ...SALUDO, cuantos: 50 },
  horizonte: 16,
  fotogramas: [0, 5, 10, 14],
  prediccion: {
    pregunta: '¿Cuántos bytes escribe el núcleo?',
    opciones: ['5, porque ahí se acaba el texto', 'Ninguno, porque es un error', '50'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => [5, 0, 50].indexOf(estado.pantalla.length),
    explicacion: ([{ estado }]) =>
      `Escribe ${estado.pantalla.length}. El núcleo copia lo que le han pedido mientras haya memoria del programa, y la hay. No sabe que el texto se acababa antes, así que salen también los ${estado.pantalla.length - (BYTES_DEL_PROGRAMA.indexOf('\n') + 1)} que hay detrás, con lo que hubiera en ellos.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige la petición y sus datos. Estropea uno y piensa, antes de dar los pasos, en cuál de las comprobaciones se parará.',
  configuracion: SALUDO,
  horizonte: 16,
  fotogramas: [0],
};

const ficha: FichaDeMesa = {
  id: 'ins-anatomia-de-una-llamada',
  titulo: 'Una llamada al sistema, registro a registro',
  resumen:
    'Eliges una petición y sus datos y la sigues desde las instrucciones que preparan los registros hasta el número que recibe quien llamó a la función.',
  representa: [
    'Los números de las peticiones, los registros y los errores son los de Linux en x86-64.',
    '`syscall` deja la dirección de vuelta en `rcx` y las banderas en `r11`, y esos valores no se recuperan.',
    'El núcleo mira primero el número, después el descriptor y por último la dirección, y contesta con el primer error que encuentra.',
    'Una dirección de la mitad del núcleo se rechaza sin tocarla. Las demás se descubren al copiar, y si algunos bytes se han podido leer, se escriben esos y no hay error.',
    '`syscall` no cambia de pila. Lo hace el núcleo, que apunta la del programa antes de guardar nada.',
    'La función de la biblioteca convierte las respuestas entre −4095 y −1 en un −1 y un `errno`.',
  ],
  omite: [
    'Al entrar, el núcleo hace más cosas, como cambiar de mapa donde hace falta y poner las defensas contra los ataques del procesador. Es buena parte de lo que cuesta cruzar.',
    'Las interrupciones quedan apagadas al entrar, y el núcleo las enciende otra vez cuando ya ha guardado los registros.',
    'Mientras trabaja, el núcleo usa los registros para sus cosas. Aquí se quedan quietos para que se vea qué trajo el programa.',
    'Antes de volver, Linux mira si hay una señal pendiente o si le toca a otro. Y si algo no cuadra con lo que `sysret` sabe restaurar, sale con `iret`, que es más lenta.',
    'De los cientos de peticiones que tiene Linux, la tabla solo lleva tres. Las demás no se pueden pedir aquí.',
    'La función `exit` de la biblioteca usa otra petición, la 231, que acaba con todos los hilos del proceso.',
    'La pantalla recibe los bytes de una vez. En un terminal de verdad pueden salir después de que la llamada haya vuelto.',
    'Un núcleo que se estrella puede parar el ordenador o cerrar solo el programa y seguir, según cómo esté configurado.',
    'En la dirección del núcleo que se puede pedir está el código de Linux. El texto que sale de allí es inventado, para que se lea. Las direcciones son las de un ordenador que no las cambia al azar en cada arranque.',
  ],
  fuentes: [
    { recurso: '03-especificacion-2025-man-man2_syscall', lugar: '«Architecture calling conventions»' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§6.8.8, pág. 6-22' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: 'apéndice A.2.1' },
  ],
};

export const mesaDeLaLlamada: MesaDeLaLlamada = {
  ficha,
  motor,
  escenarios: [saluda, numeroQueNoExiste, archivoCerrado, direccionProhibida, deMas, libre],
};

export default registrar(mesaDeLaLlamada);
