/**
 * El dibujo de la tapa: un corte del terreno con ocho estratos, uno por volumen, y una falla que los parte.
 *
 * El primer volumen es el del fondo, porque es el que sostiene a los demás. Una línea de luz baja desde la superficie
 * hasta él y vuelve: es el camino de la primera lámina.
 */
export const ANCHO = 860;
export const ALTO = 1000;

type Punto = readonly [x: number, y: number];

/** Dónde empieza cada estrato, de arriba abajo, en el borde izquierdo. El último es el fondo. */
const TECHOS = [420, 482, 540, 612, 668, 742, 806, 884, 1040] as const;
/** La falla: por dónde corta arriba, lo que se tumba y lo que ha hundido el lado derecho. */
const FALLA = { x: 598, inclina: 0.24, hunde: 34 } as const;

const fallaEn = (y: number): number => FALLA.x + (y - TECHOS[0]) * FALLA.inclina;

/** La ondulación crece hacia el fondo: lo de abajo lleva más tiempo aguantando peso. */
function techo(i: number, x: number): number {
  const base = TECHOS[i] ?? ALTO;
  const hondo = i / (TECHOS.length - 1);
  const onda = Math.sin(x / 151 + i * 0.55) * 15 + Math.sin(x / 67 + i * 1.7) * 4.5;
  return base + onda * (0.35 + hondo) - (x / ANCHO) * 22;
}

const cifra = (n: number): number => Math.round(n * 10) / 10;
const camino = (puntos: readonly Punto[]): string =>
  puntos.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${cifra(x)} ${cifra(y)}`).join('');

const PASO = 14;
/** La raya de arriba de un estrato, a un lado de la falla. */
function raya(i: number, lado: 'izquierda' | 'derecha'): readonly Punto[] {
  const hunde = lado === 'derecha' ? FALLA.hunde : 0;
  const puntos: Punto[] = [];
  for (let x = -PASO; x <= ANCHO + PASO; x += PASO) {
    const y = techo(i, x) + hunde;
    const borde = fallaEn(y);
    if (lado === 'izquierda' ? x < borde : x > borde) puntos.push([x, y]);
  }
  // Acaba justo en la falla.
  let y = techo(i, FALLA.x) + hunde;
  for (let vez = 0; vez < 6; vez += 1) y = techo(i, fallaEn(y)) + hunde;
  const corte: Punto = [fallaEn(y), y];
  return lado === 'izquierda' ? [...puntos, corte] : [corte, ...puntos];
}

export interface EstratoDeTapa {
  readonly volumen: number;
  readonly d: string;
  /** Solo la raya de arriba, para dibujarla más firme. */
  readonly techo: string;
}

export const ESTRATOS_DE_TAPA: readonly EstratoDeTapa[] = Array.from({ length: 8 }, (_, i) => {
  const lados = (['izquierda', 'derecha'] as const).map((lado) => {
    const [arriba, abajo] = [raya(i, lado), raya(i + 1, lado)];
    return { banda: `${camino([...arriba, ...[...abajo].reverse()])}Z`, techo: camino(arriba) };
  });
  return {
    volumen: 8 - i,
    d: lados.map(({ banda }) => banda).join(''),
    techo: lados.map((lado) => lado.techo).join(''),
  };
});

export const LINEA_DE_FALLA = camino([
  [fallaEn(TECHOS[0] - 26), TECHOS[0] - 26],
  [fallaEn(ALTO + 20), ALTO + 20],
]);

/** Baja desde la tecla, toca el estrato del fondo y sube a donde espera el cursor. */
const POZO = { x: 258, ancho: 96, hondo: 936 } as const;
export const TECLA_EN: Punto = [POZO.x, techo(0, POZO.x)];
export const CURSOR_EN: Punto = [POZO.x + POZO.ancho, techo(0, POZO.x + POZO.ancho)];
export const HILO = (() => {
  const { x, ancho, hondo } = POZO;
  const radio = ancho / 2;
  return `M${x} ${cifra(techo(0, x))}V${hondo - radio}A${radio} ${radio} 0 0 0 ${x + ancho} ${hondo - radio}V${cifra(techo(0, x + ancho))}`;
})();
