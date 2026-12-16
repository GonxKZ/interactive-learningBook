/**
 * Dos hilos con búfer de escritura, como en x86: cada uno escribe su variable y lee la del otro.
 * El resultado que sorprende, los dos leen cero, solo aparece en algunas historias.
 */
import type { Escenario, Finales, Motor, Prediccion } from '../motor.ts';

type Variable = 'x' | 'y';

interface Hilo {
  readonly escribe: Variable;
  readonly lee: Variable;
  /** Instrucciones ejecutadas: primero la escritura, después la lectura. */
  readonly hechas: 0 | 1 | 2;
  /** Su escritura ha salido del procesador pero no ha llegado a la memoria. */
  readonly pendiente: boolean;
  readonly leido: 0 | 1 | null;
}

export interface Estado {
  readonly memoria: Readonly<Record<Variable, 0 | 1>>;
  readonly hilos: readonly [Hilo, Hilo];
}

export interface Accion {
  readonly tipo: 'ejecutar' | 'vaciar';
  readonly hilo: 0 | 1;
}

const HILOS = [0, 1] as const;

const alternativas = ({ hilos }: Estado): readonly Accion[] =>
  HILOS.flatMap((hilo) => [
    ...(hilos[hilo].hechas < 2 ? [{ tipo: 'ejecutar', hilo } as const] : []),
    ...(hilos[hilo].pendiente ? [{ tipo: 'vaciar', hilo } as const] : []),
  ]);

const con = (estado: Estado, hilo: 0 | 1, cambios: Partial<Hilo>): Estado => {
  const [a, b] = estado.hilos;
  return { ...estado, hilos: hilo === 0 ? [{ ...a, ...cambios }, b] : [a, { ...b, ...cambios }] };
};

export const motor: Motor<null, Estado, Accion, string> = {
  id: 'ins-buferes',
  iniciar: () => ({
    memoria: { x: 0, y: 0 },
    hilos: [
      { escribe: 'x', lee: 'y', hechas: 0, pendiente: false, leido: null },
      { escribe: 'y', lee: 'x', hechas: 0, pendiente: false, leido: null },
    ],
  }),
  reducir: (estado, { tipo, hilo }) => {
    const { escribe, lee, hechas, pendiente } = estado.hilos[hilo];
    if (tipo === 'vaciar') {
      if (!pendiente) return { estado, sucesos: ['no había nada que vaciar'] };
      const memoria = { ...estado.memoria, [escribe]: 1 };
      return {
        estado: con({ ...estado, memoria }, hilo, { pendiente: false }),
        sucesos: ['llega a memoria'],
      };
    }
    if (hechas === 2) return { estado, sucesos: ['ya había terminado'] };
    return hechas === 0
      ? { estado: con(estado, hilo, { hechas: 1, pendiente: true }), sucesos: ['escribe en su búfer'] }
      : { estado: con(estado, hilo, { hechas: 2, leido: estado.memoria[lee] }), sucesos: ['lee'] };
  },
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: ({ tipo, hilo }) =>
    tipo === 'vaciar'
      ? `El búfer del hilo ${hilo} llega a memoria`
      : `El hilo ${hilo} ejecuta una instrucción`,
  narrar: (texto) => ({ texto }),
  piezas: () => [],
  examinar: () => null,
  invariantes: [],
};

export const ambosLeenCero = ({ hilos }: Estado): boolean => hilos.every(({ leido }) => leido === 0);

export interface CambiosDePregunta {
  readonly pregunta?: string;
  readonly opciones?: readonly [string, string, ...string[]];
  readonly segun?: Prediccion<Estado>['segun'];
  readonly hastaElHorizonte?: true;
  readonly correcta?: (finales: Finales<Estado>) => number;
  readonly explicacion?: (finales: Finales<Estado>) => string;
}

export const pregunta = (cambios: CambiosDePregunta = {}): Prediccion<Estado> => {
  const {
    pregunta: enunciado = '¿Pueden leer cero los dos hilos?',
    opciones = ['Sí', 'No'] as const,
    segun = 'todas-las-historias',
    hastaElHorizonte,
    correcta = (finales: Finales<Estado>) => (finales.some(({ estado }) => ambosLeenCero(estado)) ? 0 : 1),
    explicacion = (finales: Finales<Estado>) => `Hay ${finales.length} finales.`,
  } = cambios;
  return {
    pregunta: enunciado,
    opciones,
    segun,
    ...(hastaElHorizonte === undefined ? {} : { hastaElHorizonte }),
    correcta,
    explicacion,
  };
};

export const escenario = (
  horizonte: number,
  cambios: Partial<Escenario<null, Estado, Accion>> = {},
): Escenario<null, Estado, Accion> => ({
  id: 'sb',
  titulo: 'Dos escrituras que se cruzan',
  invitacion: 'Mira los dos búferes.',
  configuracion: null,
  horizonte,
  prediccion: pregunta(),
  fotogramas: [0],
  ...cambios,
});

export const limites = { claveDe: (estado: Estado): string => JSON.stringify(estado), maximo: 1000 };
