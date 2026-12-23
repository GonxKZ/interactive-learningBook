/**
 * Una bola de fuego contra una pared, o una pelota contra un suelo. El juego solo mira dónde está de vez en cuando, y
 * entre dos veces puede haber pasado al otro lado.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';
import { empezar, haAcabado, seguir } from './simulacion.ts';
import type { Estado, Lance } from './simulacion.ts';
import { cuantasAtraviesan, loQueAvanza, SALIDAS } from './trayecto.ts';
import type { Configuracion } from './trayecto.ts';

export type { Estado } from './simulacion.ts';
export type { Configuracion } from './trayecto.ts';

export interface Accion {
  readonly tipo: 'seguir';
}

export interface Suceso {
  readonly lance: Lance;
  readonly configuracion: Configuracion;
  /** Dónde queda, y qué mirada ha sido. */
  readonly x: number;
  readonly mirada: number;
}

const entre = (minimo: number, maximo: number, valor: number): number =>
  Math.min(maximo, Math.max(minimo, Number.isFinite(valor) ? valor : minimo));

/** Con un cuerpo o un avance que no existan no habría historia que contar. */
const iniciar = (pedida: Configuracion): Estado =>
  empezar({
    ...pedida,
    grosor: entre(1, 1000, pedida.grosor),
    radio: entre(1, 1000, pedida.radio),
    avance: entre(1, 1000, pedida.avance),
    salida: Math.floor(entre(0, SALIDAS - 1, pedida.salida)),
  });

function reducir(antes: Estado): Transicion<Estado, Suceso> {
  const { estado, lance } = seguir(antes);
  const { configuracion, x, miradas } = estado;
  return { estado, sucesos: [{ lance, configuracion, x, mirada: miradas.length - 1 }] };
}

const paraTodo = ({ configuracion }: Estado): boolean => cuantasAtraviesan(configuracion) === 0;

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'La pared para todo lo que va contra ella',
    exigible: paraTodo,
    seCumple: ({ fase }) => fase.tipo !== 'al-otro-lado',
  },
  {
    nombre: 'Si avanza menos de lo que mide, la pared se ve siempre',
    seCumple: ({ configuracion, fase }) =>
      loQueAvanza(configuracion) >= 2 * configuracion.radio || fase.tipo !== 'al-otro-lado' || fase.sacado,
  },
  {
    nombre: 'De una mirada a otra no avanza más que un trozo',
    seCumple: ({ configuracion, miradas }) =>
      miradas.every((x, cual) => {
        const antes = miradas[cual - 1];
        return antes === undefined || (x > antes && x - antes <= loQueAvanza(configuracion) + 1e-9);
      }),
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tunelizado',
  iniciar,
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'seguir' }),
  describir: (_, estado) => describir(estado),
  narrar,
  piezas,
  examinar,
  invariantes,
};
