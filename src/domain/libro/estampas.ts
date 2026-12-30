/** Las estampas de una lámina: a qué tamaño se graban y dónde va escrito cada nombre. */
import type { IdPieza } from '../compartido/identificadores.ts';
import { camaraDeEstampa } from '../grabado/geometria.ts';
import type { Pose, Solido } from '../montaje/montaje.ts';
import { enQueAnchuras, topeDe } from './legible.ts';
import type { Topes } from './legible.ts';
import { letrasALaVista } from './letras-a-la-vista.ts';
import type { ComoSeEnsena } from './letras-a-la-vista.ts';
import { anclasDe, bultosDe, colocadorDe, fueraDe, miradaDe, sueltosDe } from './llamadas.ts';
import type { Llamada, Pagina, Pedido } from './llamadas.ts';
import type { Guion } from './recorrido.ts';

export type Tamano = 'ancho' | 'estrecho';

interface Papel extends Pagina {
  /** Cuerpo de los nombres, como mucho. */
  readonly letra: number;
  /** Lo más ancha que se enseña, en píxeles. Más allá no aparece ningún letrero nuevo. */
  readonly hasta: number;
}

/** Una va de lado a lado del libro abierto y la otra, en una sola página. */
export const PAPELES: Readonly<Record<Tamano, Papel>> = {
  ancho: { ancho: 1240, alto: 404, borde: 4, pliegue: 26, punto: 3.3, letra: 26, hasta: 1600 },
  estrecho: { ancho: 400, alto: 380, borde: 2, punto: 3.3, letra: 21, hasta: 720 },
};

/** Alto del renglón de un nombre y aire a sus lados, en veces la letra. Lo mismo dice `levantable.css`. */
const RENGLON = 1.5;
const AIRE = 0.8;
/** Lo que ocupa una letra a lo ancho, tirando por alto: la cursiva del libro mide menos. */
const POR_LETRA = 0.5;

export const medidaDelNombre = (nombre: string, letra: number): { ancho: number; alto: number } => ({
  ancho: (Array.from(nombre).length * POR_LETRA + AIRE) * letra,
  alto: letra * RENGLON,
});

/** Los letreros que llegan a verse en una estampa, tan grandes como lleguen a verse. */
function losQueSeImprimen({ ancho, hasta }: Papel, topes: Topes | undefined): ComoSeEnsena {
  const anchuras = enQueAnchuras(ancho);
  return (mide, { solido, cual }) => {
    const seVe = anchuras(mide, topeDe(topes, solido, cual));
    return seVe === null || seVe.desde > hasta ? null : seVe.crece;
  };
}

/** Lo que hay dibujado en una estampa. */
export interface Dibujado {
  readonly solidos: readonly Solido[];
  readonly pose: Pose;
  readonly topes?: Topes | undefined;
}

/**
 * Pone nombres en una estampa. Lo que hay dibujado, que no depende de cuáles sean, se mira una sola vez: al elegirlos se
 * prueba varias veces.
 */
export function nombradorDe(
  { solidos, pose, topes }: Dibujado,
  tamano: Tamano,
  nombreDe: (pieza: IdPieza) => string,
): (piezas: readonly IdPieza[]) => readonly Llamada[] {
  const papel = PAPELES[tamano];
  const mirada = miradaDe(camaraDeEstampa(pose, papel.ancho, papel.alto));
  const letras = letrasALaVista(solidos, 0, mirada, losQueSeImprimen(papel, topes));
  const colocar = colocadorDe(bultosDe(solidos, 0, mirada), papel, sueltosDe(solidos, 0, mirada), letras);
  const seLibra = fueraDe(letras, papel.punto);
  const vistos = new Map<IdPieza, Pedido>();
  const pedidoDe = (pieza: IdPieza): Pedido => {
    const visto = vistos.get(pieza) ?? {
      pieza,
      anclas: anclasDe(pieza, solidos, 0, mirada, seLibra),
      ...medidaDelNombre(nombreDe(pieza), papel.letra),
    };
    vistos.set(pieza, visto);
    return visto;
  };
  return (piezas) => colocar(piezas.map(pedidoDe));
}

const SOLO_EN = { ancho: 'a-lo-ancho', estrecho: 'en-estrecho' } as const;

/** Los nombres que lleva una estampa, cada uno en su sitio. */
export function nombresDeLaEstampa(
  { paradas, reposo, montajeEn, topes }: Guion,
  tamano: Tamano,
  nombreDe: (pieza: IdPieza) => string,
): readonly Llamada[] {
  const { solidos } = montajeEn(0);
  const nombrar = nombradorDe({ solidos, pose: reposo[tamano], topes }, tamano, nombreDe);
  return nombrar(
    paradas.flatMap(({ pieza, enLaEstampa }) =>
      enLaEstampa === 'siempre' || enLaEstampa === SOLO_EN[tamano] ? [pieza] : [],
    ),
  );
}
