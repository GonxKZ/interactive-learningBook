/** Una compra por una red que pierde paquetes, entre dos máquinas que se pueden apagar. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { iniciar, losEnvios } from './estado.ts';
import type { Accion, Averias, Configuracion, DeFuera, Estado, Quien, Reglas, Suceso } from './estado.ts';
import { describir, narrar } from './narracion.ts';
import { milisegundos } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';
import { alternativas, reducir, siguiente } from './red.ts';

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-perder-paquetes-en-una-llamada',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  reloj: { momento: ({ ahora }) => ahora, describir: milisegundos },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'a quien le dicen una butaca, la tiene a su nombre',
      exigible: ({ reglas }) => reglas.conConversacion,
      seCumple: ({ dichos, vendidas }) =>
        dichos.every(({ nombre, butaca }) => butaca === null || vendidas[butaca - 1] === nombre),
    },
    {
      nombre: 'nadie paga dos entradas',
      exigible: ({ reglas }) => reglas.conTabla && reglas.comprueba,
      seCumple: ({ vendidas }) => new Set(vendidas).size === vendidas.length,
    },
    {
      nombre: 'lo que está por ocurrir no se queda atrás',
      seCumple: ({ cola, ahora }) => cola.every(({ hora }) => hora >= ahora),
    },
  ],
};

const compra = (nombre: string): DeFuera => ({ tipo: 'compra', nombre, hora: 0 });
const apagon = (quien: Quien, hora: number, vuelve: number): readonly DeFuera[] => [
  { tipo: 'se-apaga', quien, hora },
  { tipo: 'vuelve', quien, hora: vuelve },
];
const TRES = [compra('Ana'), compra('Bea'), compra('Caro')];
const REGLAS: Reglas = { conConversacion: true, conTabla: true, comprueba: true, tarda: 0 };
const NADA_SE_ESTROPEA: Averias = { paquetes: false, cliente: 0, servidor: 0 };

/** Se pierde el cuarto paquete, que es la respuesta de Bea. */
const SE_PIERDE_EL_CUARTO: Configuracion = {
  reglas: REGLAS,
  compradores: ['Ana', 'Bea', 'Caro'],
  averias: NADA_SE_ESTROPEA,
  guion: TRES,
  sePierden: [4],
};
const SE_APAGA_EL_SERVIDOR: Configuracion = {
  ...SE_PIERDE_EL_CUARTO,
  compradores: ['Ana', 'Bea'],
  guion: [compra('Ana'), compra('Bea'), ...apagon('servidor', 22, 62)],
};

const entradasDe = ({ vendidas }: Estado, quien: string): number =>
  vendidas.filter((nombre) => nombre === quien).length;
const butacaDe = ({ dichos }: Estado, quien: string): number | null =>
  dichos.find(({ nombre }) => nombre === quien)?.butaca ?? null;
/** El número de orden del paquete con el que le llega el primer resultado. */
const hastaElResultado = (estado: Estado): number =>
  losEnvios(estado).find(({ paquete, suerte }) => paquete.clase === 'resultado' && suerte === 'llega')
    ?.envio ?? 0;

export const mesaDeLaLlamada: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-perder-paquetes-en-una-llamada',
    titulo: '¿Se ha hecho la compra?',
    resumen:
      'Un cliente compra entradas llamando a una función del servidor. Los paquetes se pierden, las máquinas se apagan y tú decides cuándo.',
    representa: [
      'El protocolo de Birrell y Nelson paquete a paquete, con los mismos tiempos que el programa del capítulo.',
      'El servidor recuerda solo la última llamada de cada proceso, y guarda el resultado hasta que el cliente lo confirma.',
      'Una máquina que se apaga pierde lo que tenía en la memoria. Las ventas están en el disco y se quedan.',
      'Si nadie contesta, el cliente no sabe si la función se ha ejecutado, y lo dice.',
    ],
    omite: [
      'Aquí todos los paquetes tardan 1 ms. En una red de verdad tardan lo que quieren y se adelantan unos a otros.',
      'El servidor atiende a muchos clientes a la vez y tiene una fila para cada uno. Aquí hay uno solo.',
      'No se ve cómo busca el cliente la taquilla por su nombre. Lo hace al arrancar, y ya tiene su identificador.',
    ],
    fuentes: [
      { recurso: '16_pap_1984_birrell_nelson_implementing_remote_procedure_calls', lugar: 'pp. 13-16' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'sin-conversacion',
      titulo: 'El cliente se apaga y vuelve',
      invitacion:
        'Ana, Bea y Caro compran desde la misma máquina. Se apaga, vuelve y compra Dani. En cada momento puedes elegir otra cosa: que compre ya Dani, que se apague antes o que pase el tiempo.',
      configuracion: {
        reglas: REGLAS,
        compradores: ['Ana', 'Bea', 'Caro', 'Dani'],
        averias: { ...NADA_SE_ESTROPEA, cliente: 1 },
        guion: [...TRES, ...apagon('cliente', 1006, 1006), compra('Dani')],
        sePierden: [],
      },
      horizonte: 90,
      fotogramas: [0, 3, 12, 17, 21],
    },
    {
      id: 'se-pierde-el-resultado',
      titulo: 'Se pierde la respuesta de Bea',
      invitacion:
        'La butaca de Bea está vendida cuando se pierde el paquete que se lo iba a decir. El cliente espera cien milisegundos y repite la llamada.',
      configuracion: SE_PIERDE_EL_CUARTO,
      horizonte: 20,
      fotogramas: [0, 8, 11, 19],
      comparar: {
        rotulos: ['Con la tabla', 'Sin la tabla'],
        configuracion: { ...SE_PIERDE_EL_CUARTO, reglas: { ...REGLAS, conTabla: false } },
      },
      prediccion: {
        pregunta: '¿Cuántas entradas paga Bea en cada historia?',
        opciones: ['Una en las dos', 'Una con la tabla y dos sin ella', 'Dos en las dos'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: con }, { estado: sin }]) => entradasDe(con, 'Bea') + entradasDe(sin, 'Bea') - 2,
        explicacion: ([{ estado: con }, { estado: sin }]) =>
          `Con la tabla paga ${entradasDe(con, 'Bea')}, porque el servidor reconoce el número y manda el resultado que guardaba. Sin ella paga ${entradasDe(sin, 'Bea')}, y a Bea solo le dicen la última, la ${butacaDe(sin, 'Bea') ?? 0}.`,
      },
    },
    {
      id: 'se-apaga-el-servidor',
      titulo: 'El servidor se apaga con una compra hecha',
      invitacion:
        'La butaca de Bea está vendida, se pierde la respuesta y el servidor se apaga. Cuando vuelve no se acuerda de nada, y le llega la misma llamada.',
      configuracion: SE_APAGA_EL_SERVIDOR,
      horizonte: 18,
      fotogramas: [0, 8, 10, 13],
      comparar: {
        rotulos: ['Mira el identificador', 'No lo mira'],
        configuracion: { ...SE_APAGA_EL_SERVIDOR, reglas: { ...REGLAS, comprueba: false } },
      },
      prediccion: {
        pregunta: '¿Qué le dicen a Bea, que ya tiene vendida la butaca 2?',
        opciones: [
          'Que tiene la 2, en las dos historias',
          'Que no se sabe si lo mira, y que tiene la 3 si no',
          'Que no se sabe, en las dos historias',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: mira }, { estado: no }]) => {
          if (butacaDe(mira, 'Bea') === 2) return 0;
          return butacaDe(no, 'Bea') === null ? 2 : 1;
        },
        explicacion: ([, { estado: no }]) =>
          `El paquete trae el identificador que tenía la taquilla antes del apagón. Si el servidor lo mira, rechaza la llamada y Bea se queda sin saber que tiene la 2. Si no lo mira, le vende la ${butacaDe(no, 'Bea') ?? 0} y Bea paga dos.`,
      },
    },
    {
      id: 'la-funcion-tarda',
      titulo: 'Vender una entrada tarda 150 ms',
      invitacion:
        'No se pierde nada y nadie se apaga. El servidor tarda más en contestar de lo que el cliente está dispuesto a esperar callado.',
      configuracion: {
        ...SE_PIERDE_EL_CUARTO,
        reglas: { ...REGLAS, tarda: 150 },
        compradores: ['Ana'],
        guion: [compra('Ana')],
        sePierden: [],
      },
      horizonte: 20,
      fotogramas: [0, 5, 11, 16],
      prediccion: {
        pregunta: '¿Cuántos paquetes cruzan la red hasta que Ana tiene su butaca?',
        opciones: ['Dos', 'Cuatro', 'Diez'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => Math.max(0, [2, 4, 10].indexOf(hastaElResultado(estado))),
        explicacion: ([{ estado }]) =>
          `Han sido ${hastaElResultado(estado)}. A los 100 ms el cliente repite la llamada, y un acuse le dice que ya había llegado. Desde entonces solo pregunta, y cada vez espera el doble antes de volver a hacerlo.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Todo puede fallar',
      invitacion:
        'Cada paquete puede llegar, perderse o llegar dos veces, y las dos máquinas se pueden apagar. Quita las comprobaciones de una en una y busca qué se rompe.',
      configuracion: {
        reglas: REGLAS,
        compradores: ['Ana', 'Bea', 'Caro', 'Dani'],
        averias: { paquetes: true, cliente: 2, servidor: 2 },
        guion: TRES,
        sePierden: [],
      },
      horizonte: 90,
      fotogramas: [0, 6, 12],
    },
  ],
};

export default registrar(mesaDeLaLlamada);
