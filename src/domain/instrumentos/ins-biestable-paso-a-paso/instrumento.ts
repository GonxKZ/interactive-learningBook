import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor, queGuarda } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso, Toque } from './motor.ts';

const toque = (en: number, entrada: string, valor: 0 | 1): Toque => ({ en, entrada, valor });

/** D da tres tumbos mientras el mando está arriba y acaba en 1. */
const tumbos = (mando: 'permiso' | 'reloj'): readonly Toque[] => [
  toque(2, mando, 1),
  toque(8, 'd', 1),
  toque(14, 'd', 0),
  toque(20, 'd', 1),
  toque(26, mando, 0),
];

const NINGUNO = 'Ninguno: no para de cambiar';

export const mesaDelBiestable: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-biestable-paso-a-paso',
    titulo: 'Un bit que se sostiene solo',
    resumen:
      'Cuatro circuitos cuya salida vuelve a su entrada, del anillo de inversores al biestable por flanco.',
    representa: [
      'Qué contesta cada puerta NAND en cada paso, mirando lo que había en el anterior.',
      'Que las puertas tardan, y que por eso un circuito puede no quedarse quieto nunca.',
      'La ventana alrededor del flanco en la que el dato no puede cambiar.',
    ],
    omite: [
      'Las tensiones intermedias. Donde el modelo oscila para siempre, un circuito real duda un rato y cae hacia un lado que no se puede saber de antemano.',
      'Las diferencias entre puertas: aquí todas tardan exactamente lo mismo.',
      'Las variantes con menos transistores que se usan en los chips de verdad.',
    ],
    fuentes: [
      { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.3' },
      { recurso: 'von-neumann-1945-edvac', lugar: '§7.5, fig. 4' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'tres-inversores',
      titulo: 'Un anillo de tres inversores',
      invitacion:
        'Cada inversor mira al anterior y dice lo contrario. Sigue los valores alrededor del anillo.',
      configuracion: { circuito: 'anillo', inversores: 3, guarda: 0, entradas: {}, guion: [] },
      comparar: {
        rotulos: ['Tres inversores', 'Dos inversores'],
        configuracion: { circuito: 'anillo', inversores: 2, guarda: 0, entradas: {}, guion: [] },
      },
      horizonte: 12,
      prediccion: {
        segun: 'las-dos-historias',
        hastaElHorizonte: true,
        pregunta: '¿Qué hará un anillo de tres inversores?',
        opciones: [
          'Quedarse quieto, como el de dos',
          'No para de cambiar',
          'Cambiar un rato y acabar quieto',
        ],
        correcta: ([tres, dos]) => {
          if (!tres.estado.quieto) return 1;
          return tres.estado.paso === dos.estado.paso ? 0 : 2;
        },
        explicacion: ([tres, dos]) =>
          `Después de ${tres.estado.paso} pasos sigue cambiando, y el de dos se quedó quieto en el ${dos.estado.paso}. Con tres, dar la vuelta entera equivale a negar una vez, así que cada inversor se encuentra con que tiene que valer lo contrario de lo que vale.`,
      },
      fotogramas: [0, 3, 6],
    },
    {
      id: 'soltar-el-mando',
      titulo: 'Pulsar y soltar',
      invitacion: 'S̄ baja un momento a 0 y vuelve a subir. Fíjate en Q cuando el mando ya está suelto.',
      configuracion: {
        circuito: 'sr',
        guarda: 0,
        entradas: {},
        guion: [toque(1, 's', 0), toque(6, 's', 1)],
      },
      horizonte: 30,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuánto vale Q cuando S̄ ha vuelto a 1?',
        opciones: [
          '0, porque los mandos están como al principio',
          '1, aunque S̄ haya vuelto a donde estaba',
          NINGUNO,
        ],
        correcta: ([{ estado }]) => queGuarda(estado) ?? 2,
        explicacion: ([{ estado }]) =>
          `Q vale ${queGuarda(estado) ?? 'lo que le toque'}. Las entradas son las mismas que al empezar y la salida no, así que este circuito no se puede describir con una tabla de verdad: lo que contesta depende también de lo que le pasó antes.`,
      },
      fotogramas: [0, 4, 7],
    },
    {
      id: 'poner-y-quitar',
      titulo: 'Poner, guardar, quitar, guardar',
      invitacion:
        'Los dos mandos se pulsan por turnos. Después prueba tú: baja uno, súbelo y mira qué queda.',
      configuracion: {
        circuito: 'sr',
        guarda: 0,
        entradas: {},
        guion: [toque(1, 's', 0), toque(5, 's', 1), toque(9, 'r', 0), toque(13, 'r', 1)],
      },
      horizonte: 60,
      fotogramas: [0, 4, 8],
    },
    {
      id: 'soltar-los-dos',
      titulo: 'Soltar los dos mandos a la vez',
      invitacion: 'Los dos mandos están pulsados y las dos salidas valen 1. Mira qué pasa al soltarlos.',
      configuracion: {
        circuito: 'sr',
        guarda: 0,
        entradas: { s: 0, r: 0 },
        guion: [toque(1, 's', 1), toque(1, 'r', 1)],
      },
      comparar: {
        rotulos: ['A la vez', 'R̄, un paso después'],
        configuracion: {
          circuito: 'sr',
          guarda: 0,
          entradas: { s: 0, r: 0 },
          guion: [toque(1, 's', 1), toque(2, 'r', 1)],
        },
      },
      horizonte: 16,
      prediccion: {
        segun: 'esta-historia',
        hastaElHorizonte: true,
        pregunta: '¿Qué guarda el circuito si los dos mandos se sueltan en el mismo paso?',
        opciones: ['Un 0', 'Un 1', NINGUNO],
        correcta: ([{ estado }]) => queGuarda(estado) ?? 2,
        explicacion: ([{ estado }]) =>
          `En el paso ${estado.paso} las dos salidas valen ${estado.bits['q'] ?? 0} y ${estado.bits['q-barra'] ?? 0}, iguales, y en el siguiente habrán cambiado las dos. Cada puerta ve un 1 en la otra y baja, y entonces ve un 0 y sube. En un circuito real una puerta acaba siendo un poco más rápida y gana, pero no se sabe cuál.`,
      },
      fotogramas: [0, 3, 6],
    },
    {
      id: 'latch-o-flanco',
      titulo: 'El mismo dato en un latch y en un biestable',
      invitacion: 'D cambia tres veces mientras el mando está arriba. Compara lo que guarda cada circuito.',
      configuracion: { circuito: 'latch', guarda: 0, entradas: { d: 0 }, guion: tumbos('permiso') },
      comparar: {
        rotulos: ['Latch', 'Biestable por flanco'],
        configuracion: { circuito: 'flanco', guarda: 0, entradas: { d: 0 }, guion: tumbos('reloj') },
      },
      horizonte: 60,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta:
          '¿Qué guarda cada circuito si D vale 0 al subir el mando y, con él arriba, cambia tres veces y acaba en 1?',
        opciones: [
          'Los dos un 0',
          'El latch un 0 y el biestable un 1',
          'El latch un 1 y el biestable un 0',
          'Los dos un 1',
        ],
        correcta: ([latch, flanco]) => 2 * (queGuarda(latch.estado) ?? 0) + (queGuarda(flanco.estado) ?? 0),
        explicacion: ([latch, flanco]) =>
          `El latch guarda un ${queGuarda(latch.estado) ?? 0}: estuvo abierto todo el rato y se quedó con lo último que vio. El biestable guarda un ${queGuarda(flanco.estado) ?? 0}, lo que valía D cuando subió el reloj; lo que hizo D después ya no le llegaba.`,
      },
      fotogramas: [0, 14, 30],
    },
    {
      id: 'dato-con-prisa',
      titulo: 'Un dato que llega por los pelos',
      invitacion:
        'D cambia un paso antes de que suba el reloj, o dos. Sigue lo que pasa dentro del primer latch.',
      configuracion: {
        circuito: 'flanco',
        guarda: 1,
        entradas: {},
        guion: [toque(1, 'd', 0), toque(2, 'reloj', 1)],
      },
      comparar: {
        rotulos: ['Un paso antes', 'Dos pasos antes'],
        configuracion: {
          circuito: 'flanco',
          guarda: 1,
          entradas: {},
          guion: [toque(1, 'd', 0), toque(3, 'reloj', 1)],
        },
      },
      horizonte: 24,
      prediccion: {
        segun: 'esta-historia',
        hastaElHorizonte: true,
        pregunta: '¿Qué guarda el biestable si D baja a 0 un solo paso antes de que suba el reloj?',
        opciones: ['El 0, que llegó antes que el flanco', 'El 1 que ya tenía', NINGUNO],
        correcta: ([{ estado }]) => queGuarda(estado) ?? 2,
        explicacion: ([{ estado }]) =>
          `En el paso ${estado.paso} todavía está cambiando. El primer latch se cerró cuando el 0 solo había llegado a una de sus dos puertas cruzadas, y se quedó a medias, igual que al soltar los dos mandos a la vez. Con un paso más de adelanto habría guardado el 0.`,
      },
      fotogramas: [0, 5, 10],
    },
  ],
};

export default registrar(mesaDelBiestable);
