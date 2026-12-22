/**
 * ¿Lo que enseña cada escena depende de los números elegidos? Las escenas usan llegadas regulares para que se
 * puedan seguir a ojo. Aquí se repiten con llegadas y servicios al azar y muchas semillas, y se cuenta en
 * cuántas se sigue cumpliendo lo que la escena afirma.
 */
import type {
  ConfiguracionDeCarga,
  EstadoDeCarga,
} from '../../../src/domain/laboratorios/lab11/fallos/carga/tipos.ts';
import {
  avanzarCarga,
  iniciarCarga,
  siguienteDeCarga,
} from '../../../src/domain/laboratorios/lab11/fallos/carga/motor.ts';
import { ESCENAS } from '../../../src/domain/laboratorios/lab11/fallos/escenas.ts';

export interface Leccion {
  readonly escena: string;
  /** Lo que dice la escena, comparando la primera historia con la segunda. */
  readonly dice: string;
  readonly mide: (estado: EstadoDeCarga) => number;
  /** Si la primera historia tiene que dar más que la segunda, o menos. */
  readonly laPrimeraDa: 'más' | 'menos';
}

export const LECCIONES: readonly Leccion[] = [
  {
    escena: 'la-cola-que-no-para-de-crecer',
    dice: 'con la cola sin límite se atiende a menos clientes',
    mide: ({ cuentas }) => cuentas.compra.servidas,
    laPrimeraDa: 'menos',
  },
  {
    escena: 'la-avalancha-de-reintentos',
    dice: 'reintentar en el acto deja a más clientes sin respuesta',
    mide: ({ cuentas }) => cuentas.compra.fallidas,
    laPrimeraDa: 'más',
  },
  {
    escena: 'saltan-los-plomos',
    dice: 'sin cortacircuitos se cobran más compras',
    mide: ({ cuentas }) => cuentas.compra.servidas,
    laPrimeraDa: 'más',
  },
  {
    escena: 'saltan-los-plomos',
    dice: 'sin cortacircuitos la consulta más lenta tarda más, en milisegundos',
    mide: ({ cuentas }) => cuentas.consulta.esperaMayor / 1000,
    laPrimeraDa: 'más',
  },
  {
    escena: 'solo-se-hunde-un-compartimento',
    dice: 'con los hilos para todo la consulta más lenta tarda más, en milisegundos',
    mide: ({ cuentas }) => cuentas.consulta.esperaMayor / 1000,
    laPrimeraDa: 'más',
  },
];

function alAzar(configuracion: ConfiguracionDeCarga, semilla: number): ConfiguracionDeCarga {
  const { llegadas, destinos } = configuracion;
  return {
    ...configuracion,
    semilla,
    tramoMs: null,
    llegadas: {
      ...(llegadas.compra === undefined ? {} : { compra: { ...llegadas.compra, reparto: 'exponencial' } }),
      ...(llegadas.consulta === undefined
        ? {}
        : { consulta: { ...llegadas.consulta, reparto: 'exponencial' } }),
    },
    destinos: {
      pagos: { ...destinos.pagos, reparto: 'exponencial' },
      catalogo: { ...destinos.catalogo, reparto: 'exponencial' },
    },
  };
}

function final(configuracion: ConfiguracionDeCarga): EstadoDeCarga {
  let estado = iniciarCarga(configuracion);
  for (let accion = siguienteDeCarga(estado); accion !== null; accion = siguienteDeCarga(estado)) {
    ({ estado } = avanzarCarga(estado, accion));
  }
  return estado;
}

function historiasDe(id: string): readonly [ConfiguracionDeCarga, ConfiguracionDeCarga] {
  const suya = ESCENAS.find((una) => una.id === id);
  const primera = suya?.configuracion;
  const segunda = suya?.comparar?.configuracion;
  if (primera?.modo !== 'carga' || segunda?.modo !== 'carga')
    throw new Error(`«${id}» no compara dos tiendas`);
  return [primera, segunda];
}

export interface Balance {
  readonly escena: string;
  readonly dice: string;
  /** De cada cien semillas, en cuántas se cumple, en cuántas empatan y en cuántas pasa lo contrario. */
  readonly seCumple: number;
  readonly empatan: number;
  readonly alReves: number;
  /** La media de lo que se mide en cada historia. */
  readonly medias: readonly [number, number];
}

const redondear = (numero: number): number => Math.round(numero * 10) / 10;

export function hacerBalance({ escena, dice, mide, laPrimeraDa }: Leccion, semillas: number): Balance {
  const historias = historiasDe(escena);
  const pares = Array.from({ length: semillas }, (_, i) => {
    const [una, otra] = historias.map((configuracion) => mide(final(alAzar(configuracion, i + 1))));
    return [una ?? 0, otra ?? 0] as const;
  });
  const signo = laPrimeraDa === 'más' ? 1 : -1;
  const porCien = (cual: (diferencia: number) => boolean): number =>
    redondear((100 * pares.filter(([una, otra]) => cual((una - otra) * signo)).length) / semillas);
  const media = (cual: 0 | 1): number =>
    redondear(pares.reduce((suma, par) => suma + par[cual], 0) / semillas);
  return {
    escena,
    dice,
    seCumple: porCien((diferencia) => diferencia > 0),
    empatan: porCien((diferencia) => diferencia === 0),
    alReves: porCien((diferencia) => diferencia < 0),
    medias: [media(0), media(1)],
  };
}
