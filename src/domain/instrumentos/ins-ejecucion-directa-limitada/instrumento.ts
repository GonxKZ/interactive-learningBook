/**
 * Un tablero con un procesador, un núcleo y dos programas, para quitarle una pieza al hardware y ver por
 * dónde se escapa quien quiera escaparse.
 */
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { INSTRUCCIONES_POR_TURNO, dar, iniciar, pulsarTecla } from './maquina.ts';
import type { Configuracion, Estado, Hecho } from './maquina.ts';
import { PRIMER_NIVEL, TODAS, examinar } from './piezas.ts';
import { contarHecho, describirPaso } from './textos.ts';

export interface Accion {
  readonly tipo: 'paso' | 'tecla';
}

export interface Suceso {
  readonly que: Hecho;
  readonly piezas: readonly string[];
}

type MesaDeLasTresPiezas = Mesa<Configuracion, Estado, Accion, Suceso>;
type Escena = MesaDeLasTresPiezas['escenarios'][number];

const intentaEntrar = ({ programaDeA }: Configuracion): boolean =>
  programaDeA === 'leer' || programaDeA === 'apagar';

/** ¿Impide el hardware que A entre en el núcleo por donde quiera? */
const entraPorLaPuerta = (configuracion: Configuracion): boolean =>
  !intentaEntrar(configuracion) || (configuracion.modos && configuracion.puertas);

/** ¿Puede A dejar las interrupciones apagadas? */
const puedeApagarlas = (configuracion: Configuracion): boolean =>
  (configuracion.programaDeA === 'cli' && !configuracion.modos) ||
  (configuracion.programaDeA === 'apagar' && !entraPorLaPuerta(configuracion));

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-ejecucion-directa-limitada',
  iniciar,
  reducir: (estado, { tipo }) => {
    const { estado: despues, hecho } = tipo === 'tecla' ? pulsarTecla(estado) : dar(estado);
    const piezas = TODAS.filter((id) => haCambiado(examinar(estado, id), examinar(despues, id)));
    return { estado: despues, sucesos: [{ que: hecho, piezas }] };
  },
  siguiente: () => ({ tipo: 'paso' }),
  describir: ({ tipo }, estado) => (tipo === 'tecla' ? 'Pulsar una tecla' : describirPaso(estado)),
  narrar: ({ que, piezas }) => ({
    texto: contarHecho(que),
    ...(piezas.length === 0 ? {} : { piezas }),
  }),
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'el núcleo recupera el procesador en cuanto se acaba el turno',
      seCumple: ({ seguidas }) => seguidas <= INSTRUCCIONES_POR_TURNO,
      exigible: ({ configuracion }) => configuracion.reloj && !puedeApagarlas(configuracion),
    },
    {
      nombre: 'los programas corren siempre en el nivel 3',
      seCumple: ({ quien, nivel }) => quien === 'nucleo' || nivel === 3,
      exigible: ({ configuracion }) => configuracion.modos,
    },
    {
      nombre: 'en el núcleo solo se entra por una de sus puertas',
      seCumple: ({ colado }) => !colado,
      exigible: ({ configuracion }) => entraPorLaPuerta(configuracion),
    },
  ],
};

const TODO_PUESTO: Configuracion = {
  modos: true,
  puertas: true,
  reloj: true,
  turno: 'alternos',
  programaDeA: 'bucle',
};

const lasTresPiezas: Escena = {
  id: 'las-tres-piezas',
  titulo: 'Un programa que no vuelve',
  invitacion:
    'A no ejecuta nada prohibido ni pide nada. Sigue a las dos máquinas a la vez y fíjate en quién tiene el procesador.',
  configuracion: TODO_PUESTO,
  comparar: {
    rotulos: ['Con reloj', 'Sin reloj'],
    configuracion: { ...TODO_PUESTO, reloj: false },
  },
  horizonte: 28,
  fotogramas: [0, 4, 9, 12, 28],
  prediccion: {
    pregunta: '¿Cuántas instrucciones consigue ejecutar B sin el reloj?',
    opciones: [
      'Las mismas que con él, porque el núcleo los va turnando',
      'Alguna, cada vez que A acaba una vuelta de su bucle',
      'Ninguna',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([con, sin]) => {
      if (sin.estado.b.hechas === 0) return 2;
      return sin.estado.b.hechas === con.estado.b.hechas ? 0 : 1;
    },
    explicacion: ([con, sin]) =>
      `Con el reloj, B ejecuta ${con.estado.b.hechas} instrucciones en este rato. Sin él, ${sin.estado.b.hechas}. El núcleo solo puede turnar a los programas cuando corre él, y un bucle vacío no le da ninguna ocasión de volver.`,
  },
};

const apagarElReloj: Escena = {
  id: 'apagar-el-reloj',
  titulo: 'Un programa que quiere apagar el reloj',
  invitacion:
    'A empieza con `cli`, la instrucción que apaga las interrupciones, y después se queda en su bucle. Mira quién decide que no y quién decide qué se hace con él.',
  configuracion: { ...TODO_PUESTO, programaDeA: 'cli' },
  comparar: {
    rotulos: ['Con dos modos', 'Con un solo modo'],
    configuracion: { ...TODO_PUESTO, programaDeA: 'cli', modos: false },
  },
  horizonte: 24,
  fotogramas: [0, 5, 6, 8, 24],
  prediccion: {
    pregunta: '¿Cómo acaba A después de su `cli` si hay dos modos?',
    opciones: [
      'Sigue corriendo, y la instrucción no ha tenido ningún efecto',
      'Cerrado por el núcleo',
      'Se queda con el procesador para siempre',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([dos]) => {
      if (dos.estado.a.cerrado) return 1;
      return dos.estado.b.hechas === 0 ? 2 : 0;
    },
    explicacion: ([dos, uno]) =>
      `El procesador se niega y entra en el núcleo, y el núcleo ${dos.estado.a.cerrado ? 'lo cierra' : 'lo deja seguir'}. Con un solo modo nadie se niega. A apaga las interrupciones y B ejecuta ${uno.estado.b.hechas} instrucciones.`,
  },
};

const porLaMitad: Escena = {
  id: 'por-la-mitad',
  titulo: 'Entrar por donde uno quiera',
  invitacion:
    'El núcleo tiene una rutina para apagar las interrupciones mientras trabaja. A salta a ella. En la segunda máquina, entrar en el núcleo sube de nivel y deja elegir la dirección.',
  configuracion: { ...TODO_PUESTO, programaDeA: 'apagar' },
  comparar: {
    rotulos: ['Puertas fijas', 'Puertas libres'],
    configuracion: { ...TODO_PUESTO, programaDeA: 'apagar', puertas: false },
  },
  horizonte: 24,
  fotogramas: [0, 5, 7, 11, 24],
  prediccion: {
    pregunta: '¿Consigue A quedarse con el procesador si las puertas son libres?',
    opciones: ['No, porque al volver a su programa está otra vez en el nivel 3', 'Sí'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([, libres]) => (libres.estado.b.hechas === 0 ? 1 : 0),
    explicacion: ([fijas, libres]) =>
      `La instrucción prohibida la ha ejecutado el propio núcleo, en el nivel 0, y en esta máquina lo que ha apagado sigue apagado al volver. B ejecuta ${libres.estado.b.hechas} instrucciones. Con las puertas fijas, ${fijas.estado.b.hechas}.`,
  },
};

const siempreElMismo: Escena = {
  id: 'siempre-el-mismo',
  titulo: 'El turno, siempre para el mismo',
  invitacion:
    'Las tres piezas están puestas y el reloj salta a su hora. En una de las dos máquinas, el núcleo elige siempre el programa A.',
  configuracion: { ...TODO_PUESTO, turno: 'siempre-a' },
  comparar: { rotulos: ['Siempre A', 'Por turnos'], configuracion: TODO_PUESTO },
  horizonte: 28,
  fotogramas: [0, 9, 12, 20, 28],
  prediccion: {
    pregunta: '¿Cuántas instrucciones ejecuta B si el núcleo elige siempre el programa A?',
    opciones: ['Ninguna', 'Unas pocas, porque el reloj interrumpe al otro', 'Las mismas que A'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([siempre]) => {
      if (siempre.estado.b.hechas === 0) return 0;
      return siempre.estado.b.hechas < siempre.estado.a.hechas ? 1 : 2;
    },
    explicacion: ([siempre, turnos]) =>
      `El reloj le devuelve el procesador al núcleo cada vez, y el núcleo se lo vuelve a dar al mismo. B ejecuta ${siempre.estado.b.hechas} instrucciones, y por turnos, ${turnos.estado.b.hechas}. El mecanismo funciona. Lo que falla es la política.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Quita y pon las piezas, cambia el programa de A y elige a quién le toca. También puedes pulsar una tecla, que interrumpe igual que el reloj.',
  configuracion: TODO_PUESTO,
  horizonte: 60,
  fotogramas: [0],
};

const ficha: FichaDeMesa = {
  id: 'ins-ejecucion-directa-limitada',
  titulo: 'Un procesador para dos programas',
  resumen:
    'Un núcleo reparte un procesador entre A y B, instrucción a instrucción. Se le pueden quitar los dos modos, las puertas fijas o el reloj, y ver por dónde se escapa A.',
  representa: [
    'El núcleo no hace nada mientras corre un programa. Vuelve cuando el programa se equivoca o cuando algo lo interrumpe.',
    'Una instrucción prohibida, un salto al núcleo y un aviso del reloj entran por el mismo mecanismo, que sube de nivel y salta a la vez.',
    'Los registros de un programa salen del procesador cuando deja de correr y vuelven cuando le toca.',
  ],
  omite: [
    'El reloj cuenta instrucciones de los programas. Uno de verdad mide tiempo, y en un turno caben millones de ellas.',
    'Los programas no piden nada al núcleo. En un ordenador corriente, la mayoría de las entradas son peticiones y no expropiaciones.',
    'Aquí el núcleo elige de nuevo después de cada interrupción. Linux vuelve casi siempre al programa que estaba corriendo.',
    'La memoria no se dibuja. Lo que impide a un programa llegar con un `call` a una rutina del núcleo son las marcas de sus páginas. Las puertas fijas sirven para que tampoco llegue con la instrucción de entrar.',
    'Con las puertas libres, el salto al núcleo es una llamada que sube de nivel, y su vuelta no toca las interrupciones. En x86 existen llamadas así, pero su puerta lleva escrita la dirección a la que saltan, y eso es lo que aquí se quita. Quien vuelve con `iret` recupera las interrupciones como estaban.',
    'En RISC-V, A no podría dejar sordo al reloj de esta manera. Mientras corre un programa, el procesador no mira ese bit y las interrupciones del núcleo llegan siempre.',
    'El reloj no salta nunca mientras trabaja el núcleo. En xv6 y en Linux una llamada larga corre con las interrupciones encendidas, y si salta se entra en el núcleo desde el propio núcleo, que puede acabar cediendo el turno.',
    'Los registros se guardan una vez. OSTEP cuenta dos copias, la que se hace al entrar en el núcleo y la que hace el núcleo al cambiar de programa.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-06-cpu-mechanisms', lugar: '§6.2, §6.3 y §6.4' },
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§4.1, pág. 44, y §6.5, pág. 60' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§7.8.1, pág. 7-8, y §7.12.1.3, pág. 7-18' },
    { recurso: '03-especificacion-2021-riscv-priv', lugar: '§4.1' },
  ],
};

export const mesaDeLasTresPiezas: MesaDeLasTresPiezas = {
  ficha,
  motor,
  escenarios: [lasTresPiezas, apagarElReloj, porLaMitad, siempreElMismo, libre],
};

export default registrar(mesaDeLasTresPiezas);
