/**
 * Dónde va cada cosa, medida en las unidades de la historia. A lo largo está el camino, de lado en la pared de *DOOM* y
 * hacia abajo en el suelo, y a lo ancho, una calle por cada mirada.
 */
import { haAcabado } from '#dominio/instrumentos/ins-tunelizado/simulacion.ts';
import type { Estado } from '#dominio/instrumentos/ins-tunelizado/simulacion.ts';
import { cifra } from '#dominio/instrumentos/ins-tunelizado/palabras.ts';
import { desdeCadaSitio, loQueAvanza, saleDetras } from '#dominio/instrumentos/ins-tunelizado/trayecto.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-tunelizado/trayecto.ts';

export interface Camino {
  /** Lo que se dibuja: de más atrás de la salida más lejana a donde puede acabar lo que atraviesa. */
  readonly desde: number;
  readonly largo: number;
  /** Lo que se ve de la pared. De una muy gruesa, solo el principio. */
  readonly pared: number;
  readonly rota: boolean;
}

const DE_DIEZ_EN_DIEZ = 10;

/** No depende de la salida ni del remedio: así dos historias que se comparan salen a la misma escala. */
export function caminoDe({ pared, grosor, radio, avance }: Configuracion): Camino {
  const desde = -2 * (avance + radio);
  const hastaDonde = (): number => {
    if (pared === 'dos-caras') return Math.ceil((grosor + avance) / DE_DIEZ_EN_DIEZ) * DE_DIEZ_EN_DIEZ;
    const puedeSalirDetras = grosor < 2 * (avance - radio);
    return puedeSalirDetras ? Math.max(avance, grosor + 2 * radio) : avance;
  };
  const hasta = hastaDonde();
  return { desde, largo: hasta - desde, pared: Math.min(grosor, hasta), rota: grosor > hasta };
}

export interface Calle {
  readonly mirada: number;
  /** Dónde está, dónde estaba y el trozo entre los dos que no se ha mirado, si lo hay. */
  readonly x: number;
  readonly antes: number | null;
}

export const callesDe = ({ miradas }: Estado): readonly Calle[] =>
  miradas.map((x, mirada) => ({ mirada, x, antes: miradas[mirada - 1] ?? null }));

/** En qué calle está lo que vuela. Cuando lo sacan de la pared pasa a la siguiente. */
export const calleDelCuerpo = ({ miradas, x }: Estado): number =>
  miradas.length - (x === miradas.at(-1) ? 1 : 0);

export interface Salida {
  readonly hacia: 'delante' | 'detras';
  readonly desde: number;
  readonly mide: number;
  readonly escrito: string;
  /** Es la más corta, por la que sale. */
  readonly elegida: boolean;
}

/** Lo que hay que moverlo por cada lado mientras está metido en algo macizo. Lo que no cabe en el dibujo no sale. */
export function porDondeSale({ configuracion, fase, x }: Estado): readonly Salida[] {
  if (fase.tipo !== 'dentro') return [];
  const { porDelante, porDetras } = fase;
  const detras = saleDetras(fase);
  const delante: Salida = {
    hacia: 'delante',
    desde: 0,
    mide: porDelante,
    escrito: cifra(porDelante),
    elegida: !detras,
  };
  if (caminoDe(configuracion).rota) return [delante];
  return [
    delante,
    {
      hacia: 'detras',
      desde: x - configuracion.radio,
      mide: porDetras,
      escrito: cifra(porDetras),
      elegida: detras,
    },
  ];
}

/** Hasta dónde habría llegado sin el contacto especulativo. */
export function adondeIba({ configuracion, fase, miradas }: Estado): number | null {
  const antes = miradas.at(-2);
  return configuracion.remedio === 'especulativo' && fase.tipo === 'parado' && antes !== undefined
    ? antes + loQueAvanza(configuracion)
    : null;
}

export interface Racha {
  readonly atraviesan: boolean;
  readonly cuantas: number;
}

/** Las cien salidas, juntando las seguidas que acaban igual. Hasta que acaba la historia no se dice ninguna. */
export function rachasDe(estado: Estado): readonly Racha[] {
  if (!haAcabado(estado)) return [];
  const rachas: Racha[] = [];
  for (const atraviesan of desdeCadaSitio(estado.configuracion)) {
    const ultima = rachas.at(-1);
    if (ultima?.atraviesan === atraviesan) rachas.splice(-1, 1, { atraviesan, cuantas: ultima.cuantas + 1 });
    else rachas.push({ atraviesan, cuantas: 1 });
  }
  return rachas;
}
