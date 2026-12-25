/**
 * El dibujo de la tapa: un corte del terreno en ocho capas de papel, una por volumen, y una falla que las parte.
 *
 * El primer volumen es el del fondo, porque es el que sostiene a los demás. Es también la capa de delante: cada una sigue
 * un poco por detrás de la que tiene debajo, y al correrse no dejan hueco. Una línea de luz baja desde la superficie
 * hasta la última y vuelve: es el camino de la primera lámina. Cada capa lleva impreso su trozo.
 */
export const ANCHO = 860;
export const ALTO = 1000;

type Punto = readonly [x: number, y: number];
export const LADOS = ['izquierda', 'derecha'] as const;
export type Lado = (typeof LADOS)[number];

/** Dónde empieza cada capa, de arriba abajo, en el borde izquierdo. El último es por donde acaba la de abajo. */
const TECHOS = [420, 482, 540, 612, 668, 742, 806, 884, 1040] as const;
const CAPAS = TECHOS.length - 1;
/** La falla: por dónde corta arriba, lo que se tumba, lo que ha hundido el lado derecho y lo que deja abierto. */
export const FALLA = { x: 598, inclina: 0.24, hunde: 34, hueco: 5 } as const;
/** Lo que sigue cada capa por detrás de la de delante. */
export const SOLAPE = 26;
/** Lo que sobra a los lados y debajo de la última, para cuando se corren y para cuando la falla aún no se ha hundido. */
const SOBRA = 42;
const DEBAJO = 60;
const PASO = 14;

const fallaEn = (y: number, lado: Lado): number =>
  FALLA.x + (y - TECHOS[0]) * FALLA.inclina + (lado === 'izquierda' ? -0.5 : 0.5) * FALLA.hueco;

/** La ondulación crece hacia el fondo: lo de abajo lleva más tiempo aguantando peso. */
function techo(capa: number, x: number): number {
  const base = TECHOS[capa] ?? ALTO;
  const hondo = capa / CAPAS;
  const onda = Math.sin(x / 151 + capa * 0.55) * 15 + Math.sin(x / 67 + capa * 1.7) * 4.5;
  return base + onda * (0.35 + hondo) - (x / ANCHO) * 22;
}

const cifra = (n: number): number => Math.round(n * 10) / 10;
const camino = (puntos: readonly Punto[]): string =>
  puntos.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${cifra(x)} ${cifra(y)}`).join('');

/** El borde de arriba de una capa, a un lado de la falla, bajado lo que se diga. Acaba justo en la falla. */
function raya(capa: number, lado: Lado, baja = 0): readonly Punto[] {
  const hunde = (lado === 'derecha' ? FALLA.hunde : 0) + baja;
  const puntos: Punto[] = [];
  for (let x = -SOBRA; x <= ANCHO + SOBRA; x += PASO) {
    const y = techo(capa, x) + hunde;
    const borde = fallaEn(y, lado);
    if (lado === 'izquierda' ? x < borde : x > borde) puntos.push([x, y]);
  }
  let y = techo(capa, FALLA.x) + hunde;
  for (let vez = 0; vez < 6; vez += 1) y = techo(capa, fallaEn(y, lado)) + hunde;
  const corte: Punto = [fallaEn(y, lado), y];
  return lado === 'izquierda' ? [...puntos, corte] : [corte, ...puntos];
}

// — El hilo de luz ———————————————————————————————————————————————————————————————————————

/** Baja desde la tecla, da la vuelta en la capa del fondo y sube a donde espera el cursor. */
const POZO = { x: 258, ancho: 96, hondo: 936 } as const;
const SUBIDA = POZO.x + POZO.ancho;
export const TECLA_EN: Punto = [POZO.x, techo(0, POZO.x)];
export const CURSOR_EN: Punto = [SUBIDA, techo(0, SUBIDA)];

/** Un trozo de hilo, y en qué parte del recorrido, de 0 a 1, se enciende. */
export interface TrozoDeHilo {
  readonly d: string;
  readonly desde: number;
  readonly dura: number;
}

/** El trozo de hilo de cada capa: uno que baja y otro que sube. En la del fondo es uno solo, que da la vuelta. */
const HILO: readonly (readonly TrozoDeHilo[])[] = (() => {
  const ultima = CAPAS - 1;
  const radio = POZO.ancho / 2;
  const recta = POZO.hondo - radio;
  const alto = (capa: number, x: number): number => techo(capa + 1, x) - techo(capa, x);
  const vuelta = recta - techo(ultima, POZO.x) + Math.PI * radio + recta - techo(ultima, SUBIDA);
  const capas = Array.from({ length: ultima }, (_, capa) => capa);
  const bajan = capas.map((capa) => alto(capa, POZO.x));
  const suben = capas.map((capa) => alto(capa, SUBIDA));
  const suma = (largos: readonly number[]): number => largos.reduce((total, largo) => total + largo, 0);
  const total = suma(bajan) + vuelta + suma(suben);
  const trozo = (d: string, antes: number, largo: number): TrozoDeHilo => ({
    d,
    desde: antes / total,
    dura: largo / total,
  });
  return [
    ...capas.map((capa) => {
      const [y0, y1] = [techo(capa, POZO.x), techo(capa + 1, POZO.x) + SOLAPE];
      const [s0, s1] = [techo(capa, SUBIDA), techo(capa + 1, SUBIDA) + SOLAPE];
      return [
        trozo(`M${POZO.x} ${cifra(y0)}V${cifra(y1)}`, suma(bajan.slice(0, capa)), bajan[capa] ?? 0),
        trozo(
          `M${SUBIDA} ${cifra(s1)}V${cifra(s0)}`,
          suma(bajan) + vuelta + suma(suben.slice(capa + 1)),
          suben[capa] ?? 0,
        ),
      ];
    }),
    [
      trozo(
        `M${POZO.x} ${cifra(techo(ultima, POZO.x))}V${recta}A${radio} ${radio} 0 0 0 ${SUBIDA} ${recta}V${cifra(techo(ultima, SUBIDA))}`,
        suma(bajan),
        vuelta,
      ),
    ],
  ];
})();

// — Las capas ————————————————————————————————————————————————————————————————————————————

export interface CapaDeTapa {
  readonly volumen: number;
  readonly lado: Lado;
  /** De 0, la de más atrás, a 1, la de delante. */
  readonly cerca: number;
  /** El trozo del dibujo que ocupa: esquina de arriba, ancho y alto. */
  readonly caja: readonly [x: number, y: number, ancho: number, alto: number];
  readonly d: string;
  /** El borde de arriba, para dibujarlo más firme. */
  readonly techo: string;
  /** Por dónde le da sombra la capa que tiene delante. La primera no tiene ninguna. */
  readonly sombra: string | null;
  readonly hilo: readonly TrozoDeHilo[];
  /** Cuánto hay que bajarla para que no asome por el borde de abajo de la tapa. */
  readonly escondida: number;
}

/** De atrás adelante, y de cada una sus dos mitades. */
export const CAPAS_DE_TAPA: readonly CapaDeTapa[] = Array.from({ length: CAPAS }, (_, capa) =>
  LADOS.map((lado): CapaDeTapa => {
    const arriba = raya(capa, lado);
    const suelo = ALTO + DEBAJO;
    const abajo: readonly Punto[] =
      capa < CAPAS - 1
        ? raya(capa + 1, lado, SOLAPE)
        : lado === 'izquierda'
          ? [
              [-SOBRA, suelo],
              [fallaEn(suelo, lado), suelo],
            ]
          : [
              [fallaEn(suelo, lado), suelo],
              [ANCHO + SOBRA, suelo],
            ];
    const puntos = [...arriba, ...abajo];
    const [xs, ys] = [puntos.map(([x]) => x), puntos.map(([, y]) => y)];
    // La tecla y el cursor están de pie encima de la primera.
    const encima = capa === 0 && lado === 'izquierda' ? 40 : 3;
    const [x0, y0] = [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys) - encima)];
    return {
      volumen: CAPAS - capa,
      lado,
      cerca: capa / (CAPAS - 1),
      caja: [x0, y0, Math.ceil(Math.max(...xs)) - x0, Math.ceil(Math.max(...ys)) - y0],
      d: `${camino([...arriba, ...[...abajo].reverse()])}Z`,
      techo: camino(arriba),
      sombra: capa < CAPAS - 1 ? camino(raya(capa + 1, lado)) : null,
      hilo: lado === 'izquierda' ? (HILO[capa] ?? []) : [],
      escondida: ALTO - y0,
    };
  }),
).flat();
