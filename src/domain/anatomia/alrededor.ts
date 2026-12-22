/**
 * Los nombres de las piezas, escritos alrededor del dibujo y unidos a ellas por una línea fina, como en una
 * lámina de anatomía.
 *
 * La línea sale de la pieza en horizontal hasta el borde del dibujo y allí se quiebra hacia su nombre. Como a
 * cada lado los nombres van en el mismo orden que las líneas, ninguna cruza a otra. No sabe quién dibuja: le
 * basta con la caja de cada pieza, así que sirve para una estampa, un SVG y un lienzo.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import { bajoDe, contiene, derechaDe } from './geometria.ts';
import type { Caja, Punto } from './geometria.ts';

export interface PorRotular {
  readonly id: IdPieza;
  readonly caja: Caja;
  /** El punto de la pieza al que llega la línea. Si falta, llega al borde de su caja. */
  readonly ancla?: Punto;
  /** Lo que ocupa su nombre en vertical. */
  readonly alto: number;
}

export type Lado = 'izquierda' | 'derecha';

export interface NombreAlrededor {
  readonly id: IdPieza;
  readonly lado: Lado;
  /** De la pieza al borde del dibujo y, de ahí, al centro del lado del nombre que mira al dibujo. */
  readonly linea: readonly [pieza: Punto, borde: Punto, nombre: Punto];
}

export interface Medidas {
  /** Lo que hay entre el dibujo y los nombres. Ahí se quiebran las líneas. */
  readonly canal: number;
  /** Lo que se deja entre un nombre y el siguiente. */
  readonly aire: number;
  /** Lo que se separan, como poco, dos líneas que van a la vez. */
  readonly entreLineas: number;
}

export interface Condiciones {
  /** El reparto anterior, mientras el dibujo se mueve: cada nombre sigue en su lado si cabe. */
  readonly previos?: readonly NombreAlrededor[];
  /** Los nombres que un autor ha puesto a mano dentro del dibujo. Ninguna línea les pasa por encima. */
  readonly fijos?: readonly Caja[];
}

const LADOS: readonly Lado[] = ['izquierda', 'derecha'];

const limitar = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, valor));

/** Desde dónde y hasta dónde puede salir la línea de una pieza, en vertical. */
function salidas({ caja, ancla }: PorRotular, dibujo: Caja, holgura: number): readonly [number, number] {
  if (ancla !== undefined) return [ancla.y, ancla.y];
  const margen = Math.min(holgura, caja.alto / 2);
  return [Math.max(dibujo.y, caja.y + margen), Math.min(bajoDe(dibujo), bajoDe(caja) - margen)];
}

/** Lo que tapa cada nombre fijo a una línea que va en horizontal de `x` al borde, en vertical. */
function tapados(
  x: number,
  borde: number,
  fijos: readonly Caja[],
  holgura: number,
): readonly (readonly [number, number])[] {
  const [desde, hasta] = [Math.min(x, borde), Math.max(x, borde)];
  return fijos
    .filter((fijo) => fijo.x < hasta && desde < derechaDe(fijo))
    .map((fijo) => [fijo.y - holgura, bajoDe(fijo) + holgura] as const);
}

/** La altura permitida más cercana a la que se quiere, o `null` si no queda ninguna. */
function alturaLibre(
  ideal: number,
  [desde, hasta]: readonly [number, number],
  prohibido: readonly (readonly [number, number])[],
): number | null {
  if (desde > hasta) return null;
  const cercana = limitar(ideal, desde, hasta);
  const libres = [cercana, ...prohibido.flat()].filter(
    (y) => y >= desde && y <= hasta && !prohibido.some(([arriba, abajo]) => arriba < y && y < abajo),
  );
  return libres.toSorted((a, b) => Math.abs(a - cercana) - Math.abs(b - cercana))[0] ?? null;
}

interface Franja {
  readonly sale: readonly [number, number];
  readonly prohibido: readonly (readonly [number, number])[];
}

/**
 * La altura de cada línea, de arriba abajo y separadas como poco `entre`; `null` si no caben. De abajo arriba se ve
 * hasta dónde puede bajar cada una sin quitar el sitio a las que vienen detrás. Luego, de arriba abajo, cada una se
 * queda lo más cerca que puede del centro de su pieza.
 */
function repartirAlturas(franjas: readonly Franja[], entre: number): readonly number[] | null {
  const topes: number[] = [];
  let tope = Infinity;
  for (const { sale, prohibido } of franjas.toReversed()) {
    const suyo = alturaLibre(Infinity, [sale[0], Math.min(sale[1], tope)], prohibido);
    if (suyo === null) return null;
    topes.unshift(suyo);
    tope = suyo - entre;
  }
  const alturas: number[] = [];
  let suelo = -Infinity;
  for (const [i, { sale, prohibido }] of franjas.entries()) {
    const permitido = [Math.max(sale[0], suelo), topes[i] ?? sale[1]] as const;
    const altura = alturaLibre((sale[0] + sale[1]) / 2, permitido, prohibido);
    if (altura === null) return null;
    alturas.push(altura);
    suelo = altura + entre;
  }
  return alturas;
}

/** Los valores más parecidos a los que se piden que no bajan nunca. Los que se estorban se juntan en su media. */
function sinBajar(deseos: readonly number[]): readonly number[] {
  const tramos: { readonly suma: number; readonly cuantos: number }[] = [];
  for (const deseo of deseos) {
    let tramo = { suma: deseo, cuantos: 1 };
    for (
      let previo = tramos.at(-1);
      previo !== undefined && previo.suma / previo.cuantos > tramo.suma / tramo.cuantos;
      previo = tramos.at(-1)
    ) {
      tramos.pop();
      tramo = { suma: previo.suma + tramo.suma, cuantos: previo.cuantos + tramo.cuantos };
    }
    tramos.push(tramo);
  }
  return tramos.flatMap(({ suma, cuantos }) => new Array<number>(cuantos).fill(suma / cuantos));
}

/** Los nombres de un lado, de arriba abajo; `null` si no caben o si dos líneas tendrían que ir pegadas. */
function colocarLado(
  piezas: readonly PorRotular[],
  lado: Lado,
  dibujo: Caja,
  { canal, aire, entreLineas }: Medidas,
  fijos: readonly Caja[],
): readonly NombreAlrededor[] | null {
  const borde = lado === 'izquierda' ? dibujo.x : derechaDe(dibujo);
  const salidaDe = ({ caja, ancla }: PorRotular): number =>
    limitar(ancla?.x ?? (lado === 'izquierda' ? caja.x : derechaDe(caja)), dibujo.x, derechaDe(dibujo));
  const deArribaAbajo = piezas
    .map((pieza) => ({ pieza, sale: salidas(pieza, dibujo, entreLineas) }))
    .sort((a, b) => a.sale[0] + a.sale[1] - b.sale[0] - b.sale[1]);

  const alturas = repartirAlturas(
    deArribaAbajo.map(({ pieza, sale }) => ({
      sale,
      prohibido: tapados(salidaDe(pieza), borde, fijos, entreLineas),
    })),
    entreLineas,
  );
  if (alturas === null) return null;

  // Cada nombre quiere quedar a la altura de su línea. Se descuenta lo que ocupan los de encima, y así basta con
  // que las alturas no bajen para que no se pisen.
  const encima: number[] = [];
  let ocupado = 0;
  for (const { pieza } of deArribaAbajo) {
    encima.push(ocupado);
    ocupado += pieza.alto + aire;
  }
  const sobra = dibujo.alto - (ocupado - aire);
  if (sobra < 0) return null;
  const arriba = sinBajar(
    deArribaAbajo.map(({ pieza }, i) => (alturas[i] ?? 0) - pieza.alto / 2 - (encima[i] ?? 0)),
  );

  const haciaFuera = lado === 'izquierda' ? -1 : 1;
  return deArribaAbajo.map(({ pieza }, i) => {
    const { id, alto } = pieza;
    const y = alturas[i] ?? 0;
    const centro = limitar(arriba[i] ?? 0, dibujo.y, dibujo.y + sobra) + (encima[i] ?? 0) + alto / 2;
    return {
      id,
      lado,
      linea: [
        { x: salidaDe(pieza), y },
        { x: borde, y },
        { x: borde + haciaFuera * canal, y: centro },
      ],
    };
  });
}

/** Si dos líneas de lados distintos irían una encima de otra. */
function seMontan(
  { linea: [izquierda] }: NombreAlrededor,
  { linea: [derecha] }: NombreAlrededor,
  { entreLineas }: Medidas,
): boolean {
  return Math.abs(izquierda.y - derecha.y) < entreLineas && izquierda.x > derecha.x;
}

/** Cuántas piezas ajenas atraviesa la línea si sale por un lado. Las que la contienen o están dentro no cuentan. */
function atraviesa(pieza: PorRotular, lado: Lado, dibujo: Caja, todas: readonly PorRotular[]): number {
  const [desde, hasta] = salidas(pieza, dibujo, 0);
  const y = (desde + hasta) / 2;
  const { caja } = pieza;
  return todas.filter(({ caja: otra }) => {
    if (contiene(otra, caja) || contiene(caja, otra)) return false;
    const enMedio = lado === 'izquierda' ? otra.x < caja.x : derechaDe(otra) > derechaDe(caja);
    return enMedio && otra.y < y && y < bajoDe(otra);
  }).length;
}

/**
 * Coloca los nombres que caben, empezando por el primero de la lista: van en orden de importancia. Cada uno sale
 * por el lado en que su línea pasa por encima de menos piezas; si da igual, por el más cercano; y si también da
 * igual, por el que tiene menos nombres.
 *
 * Mientras el dibujo se mueve se reparte en cada imagen. Con los `previos`, un nombre se queda en el lado en que
 * estaba mientras quepa en él, y no va saltando de uno a otro.
 *
 * Para dos dibujos distintos, el de una página ancha y el de un teléfono, se llama una vez con cada uno.
 */
export function repartirRotulos(
  piezas: readonly PorRotular[],
  dibujo: Caja,
  medidas: Medidas,
  { previos = [], fijos = [] }: Condiciones = {},
): readonly NombreAlrededor[] {
  const ladoPrevio = new Map(previos.map(({ id, lado }) => [id, lado]));
  let puestos: Readonly<Record<Lado, readonly PorRotular[]>> = { izquierda: [], derecha: [] };
  let nombres: readonly NombreAlrededor[] = [];
  for (const pieza of piezas) {
    const preferencia = (lado: Lado): readonly number[] => [
      ladoPrevio.get(pieza.id) === lado ? 0 : 1,
      atraviesa(pieza, lado, dibujo, piezas),
      // Una pieza que sobresale del dibujo no está más cerca de un borde por salirse más.
      Math.max(
        0,
        Math.round(
          lado === 'izquierda' ? pieza.caja.x - dibujo.x : derechaDe(dibujo) - derechaDe(pieza.caja),
        ),
      ),
      puestos[lado].length,
    ];
    const [ideal = 'izquierda', otro = 'derecha'] = LADOS.toSorted((a, b) => {
      const [deA, deB] = [preferencia(a), preferencia(b)];
      return deA.map((valor, i) => valor - (deB[i] ?? 0)).find((diferencia) => diferencia !== 0) ?? 0;
    });
    for (const lado of [ideal, otro]) {
      const conElla = { ...puestos, [lado]: [...puestos[lado], pieza] };
      const izquierda = colocarLado(conElla.izquierda, 'izquierda', dibujo, medidas, fijos);
      const derecha = colocarLado(conElla.derecha, 'derecha', dibujo, medidas, fijos);
      if (izquierda === null || derecha === null) continue;
      if (izquierda.some((una) => derecha.some((otra) => seMontan(una, otra, medidas)))) continue;
      puestos = conElla;
      nombres = [...izquierda, ...derecha];
      break;
    }
  }
  return nombres;
}
