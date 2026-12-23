/** Las primeras vueltas de unas cuantas partículas, como líneas. Es lo que se imprime antes de ponerlas en marcha. */
import type { ProgramaComprobado } from '#dominio/lenguaje-l/analisis.ts';
import { LADO, repartirParticulas } from './reparto.ts';
import { simular } from './simulacion.ts';

const LINEAS = 40;
const PUNTOS = 20;
/** Pasos entre un punto y el siguiente. */
const CADA = 3;
/** Si entre dos puntos hay más de esto, la partícula ha salido por un lado y ha entrado por el otro. */
const SALTO = LADO / 3;

export interface Estela {
  readonly trazo: string;
  /** Dónde está al final. */
  readonly x: number;
  readonly y: number;
}

const corto = (numero: number): string => String(Math.round(numero * 10) / 10);

interface Camino {
  readonly trazo: string;
  readonly x: number;
  readonly y: number;
  readonly dentro: boolean;
}
const dibujar = (caminos: readonly Camino[]): readonly Estela[] =>
  caminos.filter(({ dentro }) => dentro).map(({ trazo, x, y }) => ({ trazo, x, y: LADO - y }));

export function grabar(comprobado: ProgramaComprobado): readonly Estela[] {
  const simulacion = simular(comprobado, repartirParticulas(LINEAS));
  const caminos = Array.from({ length: LINEAS }, () => ({ trazo: '', x: 0, y: 0, dentro: false }));
  for (let punto = 0; punto < PUNTOS; punto += 1) {
    for (const [cual, camino] of caminos.entries()) {
      const { x, y } = simulacion.caja.leer(cual);
      const cabe = x >= 0 && x <= LADO && y >= 0 && y <= LADO;
      if (cabe) {
        const sigue = camino.dentro && Math.abs(x - camino.x) < SALTO && Math.abs(y - camino.y) < SALTO;
        // En la caja la altura crece hacia arriba, y en un dibujo, hacia abajo.
        camino.trazo += `${sigue ? 'L' : 'M'}${corto(x)} ${corto(LADO - y)}`;
      }
      Object.assign(camino, { x, y, dentro: cabe });
    }
    // Si un programa pesa tanto que ni estas pocas se mueven de una vez, se queda en lo que ya hay.
    for (let paso = 0; paso < CADA; paso += 1) if (!simulacion.avanzar()) return dibujar(caminos);
  }
  return dibujar(caminos);
}
