/**
 * El grabado: rayas horizontales de buril que engordan donde hay partículas cerca.
 *
 * Cada partícula deja alrededor una mancha de radio 1/2, que se apaga hacia el borde. Dos partículas se
 * empujan cuando están a menos de 1, o sea, cuando sus manchas se tocan. Donde se juntan varias, la raya casi
 * tapa el papel.
 */
import type { Bufer } from '#dominio/particulas/bufer.ts';
import type { PlanoDeLaCaja, Punto } from './geometria.ts';

export interface Trama {
  /** De una raya a la siguiente, en píxeles enteros. */
  readonly entreRayas: number;
  /** De un punto de la raya al siguiente. Cuanto más pequeño, más suave es la curva. */
  readonly entrePuntos: number;
}

/** Un trozo de raya: por dónde pasa y cuánto mide de grueso, por arriba y por abajo, en cada punto. */
export interface Raya {
  readonly x: number;
  readonly y: number;
  readonly entrePuntos: number;
  readonly medios: readonly number[];
}

export interface Grabado {
  readonly rayas: readonly Raya[];
  /** Los trozos en los que mandan las partículas marcadas. Se pintan con la otra tinta. */
  readonly marcadas: readonly Raya[];
}

/** El grueso de una raya donde no hay nada, y lo más que llega a ocupar, en partes de la separación. */
const MINIMO = 0.05;
const MAXIMO = 0.9;

/**
 * Lo que se aparta de su sitio cada raya, en píxeles, y se repite cada cuatro. El navegador redondea el borde a
 * cuartos de píxel. Si todas cayeran en la misma fracción, engordarían a la vez y el degradado tendría escalones.
 */
const DESVIOS = [-3 / 32, 1 / 32, -1 / 32, 3 / 32] as const;

/** De cuánta mancha hay a cuánto engorda la raya. Al crecer se frena, para que dos rayas no lleguen a tocarse. */
const grueso = (mancha: number): number => MINIMO + (MAXIMO - MINIMO) * (1 - Math.exp(-0.42 * mancha));

export function grabar(
  plano: PlanoDeLaCaja,
  { cuantas, campos }: Bufer,
  marcada: Uint8Array | null,
  { entreRayas, entrePuntos }: Trama,
): Grabado {
  const { marco, escala } = plano;
  // La separación es exacta y lo que sobra queda arriba y abajo. Si las rayas cayeran cada una en una fracción
  // distinta de píxel, el suavizado las pintaría unas más grises que otras y saldrían aguas.
  const filas = Math.max(1, Math.floor(marco.alto / entreRayas));
  const margen = (marco.alto - filas * entreRayas) / 2;
  const columnas = Math.max(1, Math.round(marco.ancho / entrePuntos)) + 1;
  const anchoDePunto = marco.ancho / (columnas - 1);
  const todas = new Float32Array(filas * columnas);
  const marcadas = new Float32Array(filas * columnas);

  // Una mancha más estrecha que la separación caería entre dos rayas. Se ensancha y se aclara lo mismo.
  const radio = Math.max(escala / 2, 1.5 * entreRayas);
  const fuerza = (escala / 2 / radio) ** 2;
  for (let i = 0; i < cuantas; i += 1) {
    const x = campos.x.getFloat32(4 * i, true) * escala;
    const y = marco.alto - margen - campos.y.getFloat32(4 * i, true) * escala;
    const primeraFila = Math.max(0, Math.ceil((y - radio) / entreRayas - 0.5));
    const ultimaFila = Math.min(filas - 1, Math.floor((y + radio) / entreRayas - 0.5));
    const primera = Math.max(0, Math.ceil((x - radio) / anchoDePunto));
    const ultima = Math.min(columnas - 1, Math.floor((x + radio) / anchoDePunto));
    for (let fila = primeraFila; fila <= ultimaFila; fila += 1) {
      const dy = ((fila + 0.5) * entreRayas - y) / radio;
      for (let columna = primera; columna <= ultima; columna += 1) {
        const dx = (columna * anchoDePunto - x) / radio;
        const cerca = 1 - dx * dx - dy * dy;
        if (cerca <= 0) continue;
        const k = fila * columnas + columna;
        const mancha = fuerza * cerca * cerca;
        todas[k] = (todas[k] ?? 0) + mancha;
        if (marcada?.[i] === 1) marcadas[k] = (marcadas[k] ?? 0) + mancha;
      }
    }
  }

  const grabado: { rayas: Raya[]; marcadas: Raya[] } = { rayas: [], marcadas: [] };
  for (let fila = 0; fila < filas; fila += 1) {
    const y = marco.y + margen + (fila + 0.5) * entreRayas + (DESVIOS[fila % 4] ?? 0);
    const medios = Array.from(
      { length: columnas },
      (_, columna) => (grueso(todas[fila * columnas + columna] ?? 0) * entreRayas) / 2,
    );
    const esMarcada = (columna: number): boolean => {
      const k = fila * columnas + columna;
      return 2 * (marcadas[k] ?? 0) > (todas[k] ?? 0);
    };
    // La raya se parte donde cambia de tinta, y los dos trozos comparten el punto del corte.
    for (let desde = 0; desde < columnas - 1;) {
      let hasta = desde + 1;
      while (hasta < columnas - 1 && esMarcada(hasta) === esMarcada(desde)) hasta += 1;
      const raya = {
        x: marco.x + desde * anchoDePunto,
        y,
        entrePuntos: anchoDePunto,
        medios: medios.slice(desde, hasta + 1),
      };
      (esMarcada(desde) ? grabado.marcadas : grabado.rayas).push(raya);
      desde = hasta;
    }
  }
  return grabado;
}

/** El contorno de una raya: el borde de arriba de izquierda a derecha y el de abajo de vuelta. */
export function contornoDe({ x, y, entrePuntos, medios }: Raya): readonly Punto[] {
  const arriba = medios.map((medio, k): Punto => [x + k * entrePuntos, y - medio]);
  const abajo = medios.map((medio, k): Punto => [x + k * entrePuntos, y + medio]);
  return [...arriba, ...abajo.toReversed()];
}
