/** Las estampas de una lámina: a qué tamaño se graban y dónde va escrito cada nombre. */
import { camaraDeEstampa } from '../grabado/geometria.ts';
import { anclasDe, bultosDe, colocar, miradaDe, sueltosDe } from './llamadas.ts';
import type { Llamada, Pagina, Pedido } from './llamadas.ts';
import type { Guion } from './recorrido.ts';

export type Tamano = 'ancho' | 'estrecho';

interface Papel extends Pagina {
  /** Cuerpo de los nombres, como mucho. */
  readonly letra: number;
}

/** Una va de lado a lado del libro abierto y la otra, en una sola página. */
export const PAPELES: Readonly<Record<Tamano, Papel>> = {
  ancho: { ancho: 1240, alto: 404, borde: 4, pliegue: 26, letra: 26 },
  estrecho: { ancho: 400, alto: 380, borde: 2, letra: 21 },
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

/** Los nombres que lleva una estampa, cada uno en su sitio. */
export function nombresDeLaEstampa(
  { paradas, reposo, montajeEn }: Guion,
  tamano: Tamano,
  nombreDe: (pieza: string) => string,
): readonly Llamada[] {
  const papel = PAPELES[tamano];
  const camara = camaraDeEstampa(reposo[tamano], papel.ancho, papel.alto);
  const mirada = miradaDe(camara);
  const { solidos } = montajeEn(0);
  const pedidos = paradas.flatMap(({ pieza, enLaEstampa }): Pedido[] => {
    if (enLaEstampa === undefined || (enLaEstampa === 'a-lo-ancho' && tamano === 'estrecho')) return [];
    const anclas = anclasDe(pieza, solidos, 0, mirada);
    return [{ pieza, anclas, ...medidaDelNombre(nombreDe(pieza), papel.letra) }];
  });
  return colocar(pedidos, bultosDe(solidos, 0, mirada), papel, sueltosDe(solidos, 0, mirada));
}
