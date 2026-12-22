/** Cómo se cuenta en la mesa `envios` cada cosa que ocurre y cada cosa que va a ocurrir. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytes as enBytes, tiempo } from '../comun/cifras.ts';
import type { MedidasDeEnvios } from './maquina.ts';
import { escribir } from './programa.ts';
import type { Fase, Instruccion } from './programa.ts';
import { proximo } from './simulacion.ts';
import type { EstadoDeEnvios, MotivoContado, SucesoDeEnvios } from './simulacion.ts';

export const MOTOR_DE: Readonly<Record<Fase, string>> = {
  ida: 'motor-de-ida',
  calculo: 'sm',
  vuelta: 'motor-de-vuelta',
};

/** «La copia de ida del trozo 2». */
export const LA_ORDEN: Readonly<Record<Fase, string>> = {
  ida: 'la copia de ida',
  calculo: 'el cálculo',
  vuelta: 'la copia de vuelta',
};

export const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** El identificador de una orden del programa. No depende de su sitio, que cambia si el lector mete una espera. */
export function orden(instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'encolar':
      return `orden-${instruccion.fase}-${String(instruccion.trozo)}`;
    case 'anotar-evento':
      return `orden-evento-${String(instruccion.trozo)}`;
    case 'esperar-evento':
    case 'esperar-stream':
      return `orden-espera-${String(instruccion.trozo)}`;
    case 'esperar-todo':
      return `orden-espera-total-${String(instruccion.numero)}`;
    case 'usar':
      return `orden-uso-${String(instruccion.trozo)}`;
  }
}
export const operacion = (trozo: number, fase: Fase): string => `trozo-${String(trozo)}/${fase}`;
const elTrozo = (trozo: number): string => `el trozo ${String(trozo)}`;
export const delTrozo = (trozo: number): string => `del trozo ${String(trozo)}`;
/** «El trozo 1» o, si la copia va por partes, «el tramo 2 de 4 del trozo 1». */
const elPedazo = (trozo: number, tramo: number, tramos: number): string =>
  tramos === 1 ? elTrozo(trozo) : `el tramo ${String(tramo)} de ${String(tramos)} ${delTrozo(trozo)}`;

const delPedazo = (trozo: number, tramo: number, tramos: number): string =>
  tramos === 1 ? delTrozo(trozo) : `del tramo ${String(tramo)} de ${String(tramos)} ${delTrozo(trozo)}`;

/** La operación y, si la copia va en varios tramos, el que se mueve. */
const conSuTramo = (
  trozo: number,
  fase: Fase,
  { tramo, tramos }: { readonly tramo: number; readonly tramos: number },
): readonly string[] => [
  operacion(trozo, fase),
  ...(tramos === 1 ? [] : [`${operacion(trozo, fase)}/tramo-${String(tramo)}`]),
];

/** Lo que cambia cuando un tramo entra en su motor o sale de él: la operación, solo con el primero o el último. */
const loQueCruza = (
  trozo: number,
  fase: Fase,
  cual: { readonly tramo: number; readonly tramos: number },
  cambiaEn: number,
): readonly string[] => conSuTramo(trozo, fase, cual).slice(cual.tramo === cambiaEn ? 0 : 1);

/** A qué espera el procesador, para acabar una frase que empieza por «hasta que». */
function hastaQue(motivo: MotivoContado): string {
  switch (motivo.tipo) {
    case 'stream':
      return `la GPU acabe todo lo que hay en el stream ${String(motivo.stream)}`;
    case 'evento':
      return `ocurra el evento que va detrás ${delTrozo(motivo.trozo)}`;
    case 'todo':
      return 'la GPU acabe todo lo que tiene en cola';
    case 'bufer':
      return `se vacíe el búfer que ocupa el tramo ${String(motivo.tramo)}`;
    case 'tramo':
      return `el tramo ${String(motivo.tramo)} llegue a su búfer`;
  }
}

function loQueLlego(motivo: MotivoContado): string {
  switch (motivo.tipo) {
    case 'stream':
      return `El stream ${String(motivo.stream)} ha acabado`;
    case 'evento':
      return `Ha ocurrido el evento ${delTrozo(motivo.trozo)}`;
    case 'todo':
      return 'La GPU ha acabado todo lo que tenía en cola';
    case 'bufer':
      return `El tramo ${String(motivo.tramo)} ha salido y deja libre su búfer`;
    case 'tramo':
      return `El tramo ${String(motivo.tramo)} ya está en su búfer`;
  }
}

const EMPIEZA: Readonly<Record<Fase, (trozo: string) => string>> = {
  ida: (trozo) => `El motor de ida empieza a subir ${trozo}`,
  calculo: (trozo) => `Los SM empiezan a calcular ${trozo}`,
  vuelta: (trozo) => `El motor de vuelta empieza a bajar ${trozo}`,
};

const ACABA: Readonly<Record<Fase, (trozo: string) => string>> = {
  ida: (trozo) => `${mayuscula(trozo)} ya está en la memoria de la GPU`,
  calculo: (trozo) => `Los SM han calculado ${trozo}`,
  vuelta: (trozo) => `${mayuscula(trozo)} ya ha bajado de la GPU`,
};

const OTRO_SENTIDO: Readonly<Record<Fase, string>> = {
  ida: ' A la vez baja otro trozo.',
  calculo: '',
  vuelta: ' A la vez sube otro trozo, y esta copia va más despacio que a solas.',
};

export type SucesoDelLector =
  | { readonly tipo: 'mueve'; readonly trozo: number; readonly desde: number; readonly stream: number }
  | { readonly tipo: 'manda-esperar'; readonly orden: Instruccion }
  | { readonly tipo: 'de-golpe'; readonly pasos: number; readonly ns: number }
  | {
      readonly tipo: 'no-procede';
      readonly porque: 'no-hay-trozo' | 'no-hay-stream' | 'ya-encolado' | 'mismo-stream' | 'ha-terminado';
      readonly trozo: number;
      readonly stream: number;
    };

function negativa({ porque, trozo, stream }: Extract<SucesoDelLector, { tipo: 'no-procede' }>): string {
  switch (porque) {
    case 'no-hay-trozo':
      return `No hay ningún trozo ${String(trozo)}.`;
    case 'no-hay-stream':
      return `No hay ningún stream ${String(stream)}: la mesa tiene ocho, del 1 al 8.`;
    case 'ya-encolado':
      return `${mayuscula(elTrozo(trozo))} ya está encolado. Una orden que ha entrado en un stream no se puede sacar ni pasar a otro.`;
    case 'mismo-stream':
      return `${mayuscula(elTrozo(trozo))} ya va al stream ${String(stream)}.`;
    case 'ha-terminado':
      return 'El programa ha terminado y en la GPU no queda nada en marcha.';
  }
}

export function narrar(suceso: SucesoDeEnvios | SucesoDelLector): Narracion {
  switch (suceso.tipo) {
    case 'encola':
      if (suceso.sinVolver) {
        return {
          texto: `El procesador pide ${LA_ORDEN[suceso.fase]} ${delTrozo(suceso.trozo)} en el stream ${String(suceso.stream)}. La memoria del programa es paginable, así que la llamada no volverá hasta que los datos hayan pasado por los búferes del controlador.`,
          piezas: [operacion(suceso.trozo, suceso.fase), 'procesador'],
        };
      }
      return {
        texto: `El procesador encola ${LA_ORDEN[suceso.fase]} ${delTrozo(suceso.trozo)} en el stream ${String(suceso.stream)}. La llamada le ha costado ${tiempo(suceso.ns)}.`,
        piezas: [
          orden({ tipo: 'encolar', trozo: suceso.trozo, fase: suceso.fase }),
          operacion(suceso.trozo, suceso.fase),
          'procesador',
        ],
      };
    case 'anota':
      return {
        texto: `El procesador deja un evento en el stream ${String(suceso.stream)}, detrás ${delTrozo(suceso.trozo)}: ocurrirá cuando la GPU llegue a él.`,
        piezas: [orden({ tipo: 'anotar-evento', trozo: suceso.trozo }), 'procesador'],
      };
    case 'no-espera':
      return {
        texto: 'Lo que el procesador iba a esperar ya había ocurrido, así que sigue enseguida.',
        piezas: [orden(suceso.orden), 'procesador'],
      };
    case 'espera':
      return {
        texto: `El procesador se para hasta que ${hastaQue(suceso.motivo)}.`,
        piezas: ['procesador'],
      };
    case 'despierta':
      return {
        texto: `${loQueLlego(suceso.motivo)}. El procesador, que llevaba parado ${tiempo(suceso.ns)}, vuelve a trabajar.`,
        piezas: ['procesador'],
      };
    case 'llena':
      return {
        texto: `El procesador ha copiado ${elPedazo(suceso.trozo, suceso.tramo, suceso.tramos)}, ${enBytes(suceso.bytes)}, a un búfer fijado del controlador en ${tiempo(suceso.ns)}.${suceso.tramo === suceso.tramos ? ' Era lo último, y la llamada por fin vuelve.' : ''}`,
        piezas: [...conSuTramo(suceso.trozo, 'ida', suceso), 'procesador'],
      };
    case 'vacia':
      return {
        texto: `El procesador ha pasado ${elPedazo(suceso.trozo, suceso.tramo, suceso.tramos)}, ${enBytes(suceso.bytes)}, del búfer a la memoria del programa en ${tiempo(suceso.ns)}.${suceso.tramo === suceso.tramos ? ' Era lo último, y la llamada por fin vuelve.' : ''}`,
        piezas: [...conSuTramo(suceso.trozo, 'vuelta', suceso), 'procesador'],
      };
    case 'usa':
      return {
        texto: suceso.aTiempo
          ? `El procesador suma el resultado ${delTrozo(suceso.trozo)} en ${tiempo(suceso.ns)}.`
          : `El procesador suma ${elTrozo(suceso.trozo)} antes de que el resultado haya llegado. La suma sale con lo que hubiera antes en esa memoria, y nadie avisa del error.`,
        piezas: [orden({ tipo: 'usar', trozo: suceso.trozo }), `trozo-${String(suceso.trozo)}`, 'procesador'],
      };
    case 'empieza': {
      const cual = elPedazo(suceso.trozo, suceso.tramo, suceso.tramos);
      const cuanto =
        suceso.fase === 'calculo'
          ? `Tardarán ${tiempo(suceso.ns)}.`
          : `Tardará ${tiempo(suceso.ns)} en mover ${enBytes(suceso.bytes)} si nada lo frena.`;
      return {
        texto: `${EMPIEZA[suceso.fase](cual)}. ${cuanto}${suceso.aMedias ? OTRO_SENTIDO[suceso.fase] : ''}`,
        piezas: [...loQueCruza(suceso.trozo, suceso.fase, suceso, 1), MOTOR_DE[suceso.fase]],
      };
    }
    case 'acaba':
      return {
        texto: `${ACABA[suceso.fase](elPedazo(suceso.trozo, suceso.tramo, suceso.tramos))}. ${suceso.fase === 'calculo' ? 'Han' : 'Ha'} tardado ${tiempo(suceso.ns)}.`,
        piezas: [...loQueCruza(suceso.trozo, suceso.fase, suceso, suceso.tramos), MOTOR_DE[suceso.fase]],
      };
    case 'termina':
      return {
        texto: `El programa termina a los ${tiempo(suceso.ns)}.`,
        piezas: ['procesador'],
      };
    case 'mueve':
      return {
        texto: `${mayuscula(elTrozo(suceso.trozo))} irá al stream ${String(suceso.stream)} en vez de al ${String(suceso.desde)}.`,
        piezas: [`trozo-${String(suceso.trozo)}`],
      };
    case 'manda-esperar':
      return {
        texto:
          'Has metido un `cudaDeviceSynchronize()` en el programa: cuando llegue a él, el procesador no encolará nada más hasta que la GPU acabe todo.',
        piezas: [orden(suceso.orden)],
      };
    case 'de-golpe':
      return {
        texto: `Ocurre de un tirón todo lo que faltaba, ${String(suceso.pasos)} pasos, y el programa termina a los ${tiempo(suceso.ns)}.`,
      };
    case 'no-procede':
      return { texto: negativa(suceso) };
  }
}

/** Lo que va a hacer el procesador cuando acabe lo que tiene entre manos. */
function loQueHaraElProcesador(estado: EstadoDeEnvios): string {
  const { procesador, programa, turno, operaciones } = estado;
  const suya: Instruccion | undefined = programa[turno];
  switch (procesador.tipo) {
    case 'llama':
      if (suya?.tipo === 'encolar') {
        return `El procesador encola ${LA_ORDEN[suya.fase]} ${delTrozo(suya.trozo)}`;
      }
      return suya?.tipo === 'anotar-evento'
        ? `El procesador deja un evento detrás ${delTrozo(suya.trozo)}`
        : 'El procesador comprueba que no tiene nada que esperar';
    case 'llena':
    case 'vacia': {
      const { trozo, tramos } = operaciones[procesador.operacion] ?? { trozo: 0, tramos: [] };
      const cual = elPedazo(trozo, procesador.tramo + 1, tramos.length);
      return procesador.tipo === 'llena'
        ? `El procesador llena un búfer con ${cual}`
        : `El procesador vacía el búfer que tiene ${cual}`;
    }
    case 'usa':
      return `El procesador suma ${elTrozo(procesador.trozo)}`;
    case 'espera':
      return 'El procesador deja de esperar';
    case 'termina':
      return 'El programa ya ha terminado';
  }
}

/** Qué ocurrirá si el tiempo pasa hasta lo próximo. */
export function loProximo(estado: EstadoDeEnvios, medidas: MedidasDeEnvios): string {
  const cual = proximo(estado, medidas);
  if (cual === null) return 'El programa ya ha terminado';
  if (cual.tipo === 'procesador') return loQueHaraElProcesador(estado);
  const enCurso =
    cual.tipo === 'empieza' ? cual : { ...estado.motores[cual.fase].enMarcha, tipo: 'acaba' as const };
  const suya = estado.operaciones[enCurso.operacion ?? -1];
  if (suya === undefined) return 'El tiempo pasa';
  const que = `${LA_ORDEN[suya.fase]} ${delPedazo(suya.trozo, (enCurso.tramo ?? 0) + 1, suya.tramos.length)}`;
  return `${enCurso.tipo === 'empieza' ? 'Empieza' : 'Acaba'} ${que}`;
}

/** La instrucción escrita en CUDA, como código. */
export const enCodigo = (instruccion: Instruccion, estado: EstadoDeEnvios): string =>
  `\`${escribir(instruccion, estado.plan)}\``;
