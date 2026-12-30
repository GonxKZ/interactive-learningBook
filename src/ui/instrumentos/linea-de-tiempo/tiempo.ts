/**
 * El papel en el que se escribe el tiempo, para cualquier dibujo que reparta un procesador: a qué escala va, dónde
 * responde cada trozo al dedo y en qué parte de un paso pasa cada cosa. Todo en milisegundos.
 */
export interface Trecho {
  readonly desde: number;
  readonly hasta: number;
}

/* — La escala ————————————————————————————————————————————————————————————— */

export interface Escala {
  /** Píxeles que ocupa como poco un milisegundo, para que cada trozo se pueda tocar. */
  readonly minima: number;
  /** Los milisegundos que se ven de una vez si hay sitio. */
  readonly ventana: number;
  /** Cada cuántos milisegundos hay un número en el eje. */
  readonly salto: number;
}

/** Lo que necesita un dedo, en píxeles. */
export const DEDO = 24;
/** El ancho de la línea de tiempo en la página más estrecha. */
const ESTRECHA = 150;
/** Lo que ocupa un número del eje, con su aire. */
const NUMERO = 28;
const REDONDOS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000] as const;
const VENTANAS = [
  10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000,
] as const;

/**
 * Dónde responde cada trozo al dedo. Las fronteras entre uno y el siguiente se apartan lo justo para que entre dos haya
 * siempre `dedo` milisegundos: uno de 1 ms coge lo que le falta de los que tiene al lado. Detrás del último solo hay
 * sitio para un dedo, así que ninguna se aparta más si caben todas.
 */
export function zonasDe(trozos: readonly Trecho[], dedo: number): readonly Trecho[] {
  // Con cada frontera corrida tantos dedos como trozos tiene delante, que haya sitio es que no bajen nunca. Las que
  // bajan se juntan en su media, que es lo que menos las aparta de donde estaban.
  const grupos: { suma: number; cuantas: number }[] = [];
  const media = ({ suma, cuantas }: { readonly suma: number; readonly cuantas: number }): number =>
    suma / cuantas;
  for (const [lugar, { hasta }] of trozos.entries()) {
    let grupo = { suma: hasta - (lugar + 1) * dedo, cuantas: 1 };
    for (
      let previo = grupos.at(-1);
      previo !== undefined && media(previo) > media(grupo);
      previo = grupos.at(-1)
    ) {
      grupo = { suma: grupo.suma + previo.suma, cuantas: grupo.cuantas + previo.cuantas };
      grupos.pop();
    }
    grupos.push(grupo);
  }
  const tope = (trozos.at(-1)?.hasta ?? 0) + dedo - trozos.length * dedo;
  const fronteras = grupos
    .flatMap((grupo) =>
      Array.from({ length: grupo.cuantas }, () => Math.max(0, Math.min(tope, media(grupo)))),
    )
    .map((corrida, lugar) => corrida + (lugar + 1) * dedo);
  return fronteras.map((hasta, lugar) => ({ desde: fronteras[lugar - 1] ?? 0, hasta }));
}

/** Lo que se pierde al sumar milisegundos con decimales. */
const CASI_NADA = 1e-6;

/** Una historia, entera o hasta donde vaya: sus trozos y hasta dónde llega. */
export interface Historia {
  readonly trozos: readonly Trecho[];
  readonly hasta: number;
}

/** Si a esa escala caben todos los dedos, y el que toca el centro de un trozo toca ese y no otro. */
function seTocan({ trozos, hasta: final }: Historia, porMs: number): boolean {
  const dedo = DEDO / porMs;
  return zonasDe(trozos, dedo).every((zona, lugar) => {
    const { desde = 0, hasta = 0 } = trozos[lugar] ?? {};
    const centro = (desde + hasta) / 2;
    return zona.desde <= centro && centro <= zona.hasta && zona.hasta <= final + dedo + CASI_NADA;
  });
}

const primeroDesde = (redondos: readonly number[], minimo: number): number =>
  redondos.find((redondo) => redondo >= minimo) ?? minimo;

/** Lo menos que ocupa un milisegundo si nadie pide más. */
const APENAS = 0.5;

/**
 * La escala de una escena. Si compara dos historias, la misma para las dos: si no, no se podrían comparar. Hay que darle
 * cada historia en todos sus momentos, porque el último trozo tiene menos sitio que cuando ya hay otro detrás. Quien
 * dibuja cosas que no se tocan dice con `alMenos` los píxeles por milisegundo que hacen falta para verlas.
 */
export function escalaPara(historias: readonly Historia[], alMenos = APENAS): Escala {
  let minima = Math.max(APENAS, alMenos);
  for (const una of historias)
    while (minima < DEDO && !seTocan(una, minima)) minima = Math.round(minima * 10 + 1) / 10;
  const ventana = primeroDesde(VENTANAS, Math.max(...historias.map(({ hasta }) => hasta)));
  const salto = primeroDesde(REDONDOS, NUMERO / Math.max(minima, ESTRECHA / ventana));
  return { minima, ventana, salto };
}

/** La de una línea que no se desliza y se encoge hasta caber entera. En la página más estrecha los números no se tocan. */
export function escalaEntera(hasta: number): Escala {
  const ventana = primeroDesde(VENTANAS, hasta);
  return { minima: 0, ventana, salto: primeroDesde(REDONDOS, (NUMERO * ventana) / ESTRECHA) };
}

/** Los números del eje, hasta donde llega el papel. */
export const numerosDelEje = (hasta: number, salto: number): readonly number[] =>
  Array.from({ length: Math.floor(hasta / salto) + 1 }, (_, lugar) => lugar * salto);

/* — Cuándo pasa cada cosa dentro de un paso ———————————————————————————————— */

/** Lo que tarda una ficha en ir de un sitio a otro, en partes del paso. */
export const VUELO = 0.14;

/** En qué parte del paso ocurre algo, dejando sitio para que se vea llegar. */
export const parteDe = (cuando: number, antes: number, ahora: number): number =>
  ahora <= antes ? 0 : Math.min(1 - VUELO, Math.max(0, (cuando - antes) / (ahora - antes)));
