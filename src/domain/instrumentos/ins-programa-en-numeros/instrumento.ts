import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { celdaDe, desensamblar, direccionDe, ordenDe } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { motor as deLaCpu } from '#dominio/instrumentos/ins-cpu-minima/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-cpu-minima/motor.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { DOBLA_DOS_VECES, OTRA_CUENTA, RENUMERADO, SE_LLAMA, SIN_RENUMERAR } from './programas.ts';

/** Lo que hay que mirar para seguir un programa. La ALU, los mandos y el dato que pasa por ellos ya se han visto. */
const seEnsena = (id: IdPieza): boolean => /^(?:memoria|contador|instruccion|acumulador)(?:\/|$)/u.test(id);

type Ciclo = Extract<Suceso, { readonly tipo: 'ciclo' }>;

/** En estos ciclos la máquina solo mira qué orden ha cogido, y eso ya se ha dicho al cogerla. */
const seVe = (suceso: Suceso): boolean =>
  suceso.tipo !== 'ciclo' || suceso.antes.fase !== 'preparar' || suceso.mandos.memoria !== null;

/** Un ciclo contado con lo que aquí se ve moverse. Si vale lo que dice la CPU, `null`. */
function contar({ antes, despues, mandos }: Ciclo): string | null {
  const celda = celdaDe(antes, mandos);
  const { acumulador, instruccion } = despues;
  if (mandos.instruccion) {
    const seLee =
      ordenDe(instruccion) === null ? 'no es ninguna orden' : `se lee «${desensamblar(instruccion)}»`;
    return `En la celda ${celda} hay un ${instruccion}, que ${seLee}. El contador pasa a ${despues.contador}.`;
  }
  if (mandos.dato) return `En la celda ${celda} hay un ${despues.dato}.`;
  if (mandos.alu === 'pasa') return `El acumulador pasa a valer ${acumulador}.`;
  if (mandos.alu !== null)
    return `${mandos.alu === 'suma' ? 'Suma' : 'Hace la Y de'} ${antes.acumulador} y ${antes.dato}, y el acumulador pasa a valer ${acumulador}.`;
  return despues.fase === 'parada' ? 'La máquina se para.' : null;
}

/** La misma máquina, que aquí avanza de orden en orden. Los tres ciclos de cada una ya se han visto. */
export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  ...deLaCpu,
  id: 'ins-programa-en-numeros',
  siguiente: ({ maquina }) => (maquina.fase === 'parada' ? null : { tipo: 'orden' }),
  piezas: (estado) => deLaCpu.piezas(estado).filter(seEnsena),
  examinar: (estado, id) => {
    const pieza = seEnsena(id) ? deLaCpu.examinar(estado, id) : null;
    return pieza && { ...pieza, relaciones: pieza.relaciones.filter(({ hacia }) => seEnsena(hacia)) };
  },
  reducir: (estado, accion) => {
    const { sucesos, ...paso } = deLaCpu.reducir(estado, accion);
    return { ...paso, sucesos: sucesos.filter(seVe) };
  },
  narrar: (suceso) => {
    const { piezas = [], texto } = deLaCpu.narrar(suceso);
    return {
      texto: (suceso.tipo === 'ciclo' ? contar(suceso) : null) ?? texto,
      piezas: piezas.filter(seEnsena),
    };
  },
  describir: (accion, estado) => {
    if (accion.tipo !== 'orden') return deLaCpu.describir(accion, estado);
    const { fase, contador, memoria } = estado.maquina;
    return fase === 'parada'
      ? 'La máquina está parada'
      : `La orden ${memoria[contador] ?? 0}, en la celda ${contador}`;
  },
};

const SUMA = 13;
const celda = ({ maquina }: Estado, cual: number): number => maquina.memoria[cual] ?? 0;
const RESULTADOS = ['20', '21', '25', '41'] as const;
const VUELTAS = ['Se para', 'Vuelve a la celda 2 y se para', 'Se queda dando vueltas en una celda'] as const;

export const mesaDelProgramaEnNumeros: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-programa-en-numeros',
    titulo: 'Un programa escrito en números',
    resumen:
      'La memoria de dieciséis celdas con un programa que se puede corregir a mano, número a número, y poner en marcha.',
    representa: [
      'Que en la memoria no hay ninguna marca que distinga una dirección de una cantidad.',
      'Que al mover un programa hay que cambiar unas direcciones y dejar otras como estaban.',
      'Que una subrutina puede volver si alguien le escribe la vuelta en su última celda.',
    ],
    omite: [
      'Cómo se escribían los números en la memoria. Podía hacerse con interruptores, cinta o tarjetas, según la máquina.',
      'Los tres ciclos de cada orden, que se dan juntos, y lo que pasa en ellos por la ALU y los mandos.',
    ],
    fuentes: [
      { recurso: '05-1978-backus-hopl1-history-of-fortran', lugar: '§1.1, p. 165' },
      { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§3.5' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-cuenta-siguiente',
      titulo: 'Cinco por cuatro',
      invitacion:
        'La máquina acaba de calcular 7 · 3. Alguien ha puesto un 5 en la celda 14 y un 4 en la 15, y la arranca otra vez. El resultado saldrá en la celda 13.',
      configuracion: { memoria: OTRA_CUENTA },
      horizonte: 50,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué número queda en la celda 13?',
        opciones: RESULTADOS,
        correcta: ([{ estado }]) => RESULTADOS.findIndex((suma) => suma === String(celda(estado, SUMA))),
        explicacion: ([{ estado }]) =>
          `Quedan ${celda(estado, SUMA)}. Las órdenes son las mismas de antes y han hecho lo mismo de antes, sumar cuatro veces 5. Lo que ha cambiado es desde dónde: en la celda 13 seguía el 21 de la cuenta anterior.`,
      },
      fotogramas: [0, 3, 32],
    },
    {
      id: 'dos-ordenes-mas',
      titulo: 'Dos órdenes metidas por delante',
      invitacion:
        'Las dos primeras órdenes borran la suma. Las otras nueve son las de antes, copiadas dos celdas más abajo. Corrige los números que haga falta.',
      configuracion: { memoria: SIN_RENUMERAR },
      comparar: { rotulos: ['Como se han copiado', 'Corregido'], configuracion: { memoria: RENUMERADO } },
      horizonte: 60,
      fotogramas: [0, 10, 40],
    },
    {
      id: 'vuelta-en-el-codigo',
      titulo: 'Una sola copia y dos vueltas distintas',
      invitacion:
        'Doblar lo de la celda 10 está escrito una vez, de la celda 5 a la 9, y se usa dos veces. No pierdas de vista la celda 9.',
      configuracion: { memoria: DOBLA_DOS_VECES },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué hay en la celda 9 cuando la máquina se para?',
        opciones: ['HALT', 'JUMP 2', 'JUMP 4', 'JUMP 9'],
        correcta: ([{ estado }]) => {
          const numero = celda(estado, 9);
          return ordenDe(numero) === 'JUMP' ? [2, 4, 9].indexOf(direccionDe(numero)) + 1 : 0;
        },
        explicacion: ([{ estado }]) =>
          `Queda JUMP ${direccionDe(celda(estado, 9))}, la vuelta de la segunda llamada. La primera escribió JUMP 2 y ya se ha usado. En la celda 10 hay un ${celda(estado, 10)}, que es 5 doblado dos veces.`,
      },
      fotogramas: [0, 3, 7, 10],
    },
    {
      id: 'se-llama-a-si-misma',
      titulo: 'La subrutina se llama a sí misma',
      invitacion:
        'Quien la llama le deja la vuelta en la celda 10. Aquí la llama primero el programa y después la llama ella.',
      configuracion: { memoria: SE_LLAMA(1) },
      comparar: { rotulos: ['Se llama una vez', 'No se llama'], configuracion: { memoria: SE_LLAMA(0) } },
      horizonte: 40,
      prediccion: {
        segun: 'las-dos-historias',
        hastaElHorizonte: true,
        pregunta: '¿Cómo acaba cuando se llama a sí misma una vez, que es lo que pide el 1 de la celda 14?',
        opciones: VUELTAS,
        correcta: ([seLlama]) => (seLlama.terminada ? 1 : 2),
        explicacion: ([seLlama, noSeLlama]) =>
          `La celda 10 dice JUMP ${direccionDe(celda(seLlama.estado, 10))} y está en la celda 10. La primera llamada había guardado ahí la vuelta al programa, JUMP 2, y la segunda ha escrito encima. Cuando no se llama, ahí sigue JUMP ${direccionDe(celda(noSeLlama.estado, 10))}, y la máquina se para.`,
      },
      fotogramas: [0, 3, 9, 12],
    },
  ],
};

export default registrar(mesaDelProgramaEnNumeros);
