/**
 * La geometría de los hilos que unen unas palabras con otras: en qué orden poner cada capa para que se
 * crucen poco y por dónde va cada uno. Las capas van de abajo arriba.
 */
type Necesita = (id: string) => readonly string[];
type Capas = readonly (readonly string[])[];

/** Dónde está una palabra en la página, en píxeles. */
export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

const VUELTAS = 6;

/** El lugar de cada palabra a lo ancho: 0 es la izquierda y 1, la derecha. */
const lugares = (capas: Capas): ReadonlyMap<string, number> =>
  new Map(capas.flatMap((capa) => capa.map((id, i) => [id, (i + 0.5) / capa.length] as const)));

/** Cuántas veces se cruzan los hilos si se tienden rectos. */
export function cruces(capas: Capas, necesita: Necesita): number {
  const x = lugares(capas);
  const altura = new Map(capas.flatMap((capa, i) => capa.map((id) => [id, i] as const)));
  const hilos = capas.flat().flatMap((arriba) =>
    necesita(arriba).flatMap((abajo) => {
      const [desde, hasta] = [x.get(abajo), x.get(arriba)];
      const tramo = `${altura.get(abajo)}-${altura.get(arriba)}`;
      return desde === undefined || hasta === undefined ? [] : [{ desde, hasta, tramo }];
    }),
  );
  // Solo se comparan los que van de una misma capa a otra misma: los demás se cruzan donde toque.
  return hilos.reduce(
    (suma, uno, i) =>
      suma +
      hilos
        .slice(i + 1)
        .filter((otro) => otro.tramo === uno.tramo && (uno.desde - otro.desde) * (uno.hasta - otro.hasta) < 0)
        .length,
    0,
  );
}

/** Las mismas capas, con cada palabra cerca de las que toca. Nunca salen más enredadas de como estaban. */
export function desenredar(capas: Capas, necesita: Necesita): Capas {
  const vecinas = new Map<string, string[]>(capas.flat().map((id) => [id, []]));
  for (const id of vecinas.keys()) {
    for (const otra of necesita(id)) {
      if (!vecinas.has(otra)) continue;
      vecinas.get(id)?.push(otra);
      vecinas.get(otra)?.push(id);
    }
  }
  let mejor = capas;
  let menos = cruces(capas, necesita);
  let actual = capas;
  for (let vuelta = 0; vuelta < VUELTAS && menos > 0; vuelta++) {
    const x = new Map(lugares(actual));
    const deAbajoArriba = vuelta % 2 === 0;
    const orden = actual.map((_, i) => (deAbajoArriba ? i : actual.length - 1 - i));
    const nueva = [...actual];
    for (const i of orden) {
      const peso = (id: string): number => {
        const suyas = vecinas.get(id) ?? [];
        if (suyas.length === 0) return x.get(id) ?? 0;
        return suyas.reduce((suma, otra) => suma + (x.get(otra) ?? 0), 0) / suyas.length;
      };
      const pesos = new Map((nueva[i] ?? []).map((id) => [id, peso(id)]));
      const capa = [...pesos.keys()].sort((a, b) => (pesos.get(a) ?? 0) - (pesos.get(b) ?? 0));
      nueva[i] = capa;
      for (const [id, lugar] of lugares([capa])) x.set(id, lugar);
    }
    actual = nueva;
    const cuantos = cruces(actual, necesita);
    if (cuantos < menos) [mejor, menos] = [actual, cuantos];
  }
  return mejor;
}

const redondo = (numero: number): number => Math.round(numero * 10) / 10;

/** Si las dos están a la misma altura, el hilo cuelga por debajo de ellas. */
export const cuelga = (hacefalta: Caja, necesitada: Caja): boolean =>
  hacefalta.y < redondo(necesitada.y + necesitada.alto);

/** El hilo que va de la palabra que hace falta a la que la necesita. */
export function trazar(hacefalta: Caja, necesitada: Caja): string {
  const x1 = redondo(hacefalta.x + hacefalta.ancho / 2);
  const x2 = redondo(necesitada.x + necesitada.ancho / 2);
  const pie = redondo(necesitada.y + necesitada.alto);
  if (cuelga(hacefalta, necesitada)) {
    const otroPie = redondo(hacefalta.y + hacefalta.alto);
    const hondo = redondo(Math.max(pie, otroPie) + 22);
    return `M${x1} ${otroPie}C${x1} ${hondo} ${x2} ${hondo} ${x2} ${pie}`;
  }
  const medio = redondo((hacefalta.y + pie) / 2);
  return `M${x1} ${redondo(hacefalta.y)}C${x1} ${medio} ${x2} ${medio} ${x2} ${pie}`;
}
