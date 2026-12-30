/** Pinta las partículas en un lienzo. Todas a la vez en un solo trazo: así caben decenas de miles. */
import { LADO } from './reparto.ts';

export interface Colores {
  readonly dato: string;
  readonly tinta: string;
}
export interface Camino {
  readonly x: number;
  readonly y: number;
}

const CASILLAS = 6;

export function pintarCaja(
  lienzo: CanvasRenderingContext2D,
  casillas: Float64Array,
  { dato, tinta }: Colores,
  sigue: { readonly cual: number; readonly camino: readonly Camino[] },
): void {
  const { width: ancho, height: alto } = lienzo.canvas;
  const escala = Math.min(ancho, alto) / LADO;
  const cuantas = casillas.length / CASILLAS;
  // Lo de antes no se borra del todo: el rastro dice hacia dónde va cada una. Se quita lo pintado en vez de poner papel
  // encima, que al redondear acaba siendo de otro color: debajo se ve el de la hoja de estilos.
  lienzo.globalCompositeOperation = 'destination-out';
  lienzo.globalAlpha = cuantas > 1 ? 0.35 : 0.15;
  lienzo.fillRect(0, 0, ancho, alto);
  lienzo.globalCompositeOperation = 'source-over';
  lienzo.globalAlpha = 1;

  const lado = Math.max(1, escala * (cuantas > 4000 ? 0.45 : cuantas > 200 ? 0.75 : 1.2));
  lienzo.fillStyle = dato;
  lienzo.beginPath();
  for (let lugar = 0; lugar < casillas.length; lugar += CASILLAS) {
    const x = (casillas[lugar + 1] ?? 0) * escala;
    const y = alto - (casillas[lugar + 2] ?? 0) * escala;
    if (x >= -lado && y >= -lado && x <= ancho + lado && y <= alto + lado)
      lienzo.rect(x - lado / 2, y - lado / 2, lado, lado);
  }
  lienzo.fill();

  const { cual, camino } = sigue;
  const x = (casillas[CASILLAS * cual + 1] ?? 0) * escala;
  const y = alto - (casillas[CASILLAS * cual + 2] ?? 0) * escala;
  lienzo.strokeStyle = tinta;
  lienzo.lineWidth = Math.max(1, escala * 0.3);
  lienzo.beginPath();
  let anterior: Camino | null = null;
  for (const punto of camino) {
    const seguido =
      anterior !== null &&
      Math.abs(punto.x - anterior.x) < LADO / 3 &&
      Math.abs(punto.y - anterior.y) < LADO / 3;
    if (seguido) lienzo.lineTo(punto.x * escala, alto - punto.y * escala);
    else lienzo.moveTo(punto.x * escala, alto - punto.y * escala);
    anterior = punto;
  }
  lienzo.stroke();
  lienzo.beginPath();
  lienzo.arc(x, y, escala * 2.2, 0, 2 * Math.PI);
  lienzo.stroke();
}

/** La partícula más cercana a un punto de la caja. */
export function masCercana(casillas: Float64Array, { x, y }: Camino): number {
  let mejor = 0;
  let distancia = Infinity;
  for (let lugar = 0; lugar < casillas.length; lugar += CASILLAS) {
    const dx = (casillas[lugar + 1] ?? 0) - x;
    const dy = (casillas[lugar + 2] ?? 0) - y;
    const suya = dx * dx + dy * dy;
    if (suya >= distancia) continue;
    distancia = suya;
    mejor = lugar / CASILLAS;
  }
  return mejor;
}
