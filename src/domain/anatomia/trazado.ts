/**
 * Trazado de relaciones: por dónde va la línea que une dos piezas.
 *
 * Al señalar una pieza se dibujan sus vínculos encima del dibujo. Esas líneas no pueden tapar ningún
 * rótulo ni atravesar la pieza señalada, porque entonces el dibujo dejaría de leerse justo cuando el
 * lector lo está mirando. Van en horizontal y en vertical, como en un plano, y cada codo cuesta: entre
 * dos caminos igual de largos gana el que gira menos.
 *
 * Se busca con A* sobre una rejilla que no se construye entera. Sus líneas son los bordes de los
 * obstáculos, ampliados con la holgura, y las líneas a medio camino entre ellos, que es por donde un
 * delineante pasaría la línea. Antes de buscar se prueba la recta directa entre los lados que se miran.
 */
import { ampliar, bajoDe, centro, contiene, cruzaElInterior, derechaDe, seSolapan } from './geometria.ts';
import type { Caja, Punto } from './geometria.ts';
import type { TipoDeRelacion } from './relacion.ts';

export interface Segmento {
  readonly a: Punto;
  readonly b: Punto;
}

export interface PeticionDeCamino {
  readonly desde: Caja;
  readonly hacia: Caja;
  /** Rótulos y piezas que la línea no puede tapar. Uno que abarque a cualquiera de los extremos es su contenedor. */
  readonly obstaculos: readonly Caja[];
  /** El camino no sale de aquí. */
  readonly lienzo: Caja;
  /** Distancia mínima entre la línea y cualquier obstáculo. */
  readonly holgura: number;
  /** Tramos de otros caminos ya dibujados: se pueden compartir, pero cuesta más. */
  readonly ocupados?: readonly Segmento[];
}

/** Línea quebrada: empieza en el borde de `desde`, acaba en el de `hacia` y solo gira en ángulo recto. */
export type Camino = readonly [Punto, Punto, ...Punto[]];

/** Lo que cuesta un codo, en unidades de longitud. */
const GIRO = 16;
/** Recorrer un tramo que ya usa otro camino cuesta este múltiplo de su longitud. */
const RECARGO_OCUPADO = 3;
/** Alejarse del centro del lado al salir de una pieza cuesta esta fracción de la distancia. */
const RECARGO_DESCENTRADO = 0.25;

/** 0 derecha, 1 abajo, 2 izquierda, 3 arriba. */
type Direccion = 0 | 1 | 2 | 3;
const PASO: Readonly<Record<Direccion, Punto>> = {
  0: { x: 1, y: 0 },
  1: { x: 0, y: 1 },
  2: { x: -1, y: 0 },
  3: { x: 0, y: -1 },
};
const DIRECCIONES: readonly Direccion[] = [0, 1, 2, 3];
const contraria = (direccion: Direccion): Direccion => DIRECCIONES[(direccion + 2) % 4] ?? direccion;

/** Un sitio por el que la línea entra o sale de una pieza. */
interface Puerto {
  readonly borde: Punto;
  /** A la holgura del borde, ya en el espacio libre. */
  readonly salida: Punto;
  /** Sentido del borde a la salida. */
  readonly normal: Direccion;
  readonly recargo: number;
}

type Encaje = 'desde-dentro-de-hacia' | 'hacia-dentro-de-desde' | 'separadas';

export function trazarCamino(peticion: PeticionDeCamino): Camino | null {
  const { desde, hacia } = peticion;
  const encaje: Encaje = contiene(hacia, desde)
    ? 'desde-dentro-de-hacia'
    : contiene(desde, hacia)
      ? 'hacia-dentro-de-desde'
      : 'separadas';
  if (encaje === 'separadas') {
    if (seSolapan(desde, hacia)) return null;
    const junta = puntoDeContacto(desde, hacia);
    if (junta !== null) return [junta, junta];
  }
  // Lo que está dentro de un extremo que no es contenedor queda a salvo: la línea nunca entra en él.
  const cerradas = [desde, hacia].filter((extremo) =>
    encaje === 'desde-dentro-de-hacia'
      ? extremo !== hacia
      : encaje === 'hacia-dentro-de-desde'
        ? extremo !== desde
        : true,
  );
  const muros = peticion.obstaculos
    .filter((obstaculo) => !contiene(obstaculo, desde) && !contiene(obstaculo, hacia))
    .filter((obstaculo) => !cerradas.some((extremo) => contiene(extremo, obstaculo)))
    .map((obstaculo) => ampliar(obstaculo, peticion.holgura));
  return rectaDirecta(peticion, muros, encaje) ?? buscar(peticion, muros, encaje);
}

/** Si las piezas comparten un trozo de borde, su punto medio. */
function puntoDeContacto(a: Caja, b: Caja): Punto | null {
  const enX = solapeEn(a.y, bajoDe(a), b.y, bajoDe(b));
  const enY = solapeEn(a.x, derechaDe(a), b.x, derechaDe(b));
  if (enX !== null && (derechaDe(a) === b.x || derechaDe(b) === a.x)) {
    return { x: derechaDe(a) === b.x ? b.x : a.x, y: (enX[0] + enX[1]) / 2 };
  }
  if (enY !== null && (bajoDe(a) === b.y || bajoDe(b) === a.y)) {
    return { x: (enY[0] + enY[1]) / 2, y: bajoDe(a) === b.y ? b.y : a.y };
  }
  return null;
}

function solapeEn(a0: number, a1: number, b0: number, b1: number): readonly [number, number] | null {
  const inicio = Math.max(a0, b0);
  const fin = Math.min(a1, b1);
  return fin > inicio ? [inicio, fin] : null;
}

const libre = (a: Punto, b: Punto, muros: readonly Caja[]): boolean =>
  muros.every((muro) => !cruzaElInterior(a, b, muro));

function seMontan({ a, b }: Segmento, p: Punto, q: Punto): boolean {
  if (a.y === b.y && p.y === q.y && a.y === p.y) {
    return solapeEn(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(p.x, q.x), Math.max(p.x, q.x)) !== null;
  }
  if (a.x === b.x && p.x === q.x && a.x === p.x) {
    return solapeEn(Math.min(a.y, b.y), Math.max(a.y, b.y), Math.min(p.y, q.y), Math.max(p.y, q.y)) !== null;
  }
  return false;
}

const ocupado = (p: Punto, q: Punto, ocupados: readonly Segmento[]): boolean =>
  ocupados.some((segmento) => seMontan(segmento, p, q));

/** Posiciones a lo largo de una franja, de la más centrada a la menos. */
function aLoLargo([inicio, fin]: readonly [number, number]): readonly number[] {
  const medio = (inicio + fin) / 2;
  const cuarto = (fin - inicio) / 4;
  return [medio, medio - cuarto, medio + cuarto];
}

/** Recta entre los lados que se miran, o entre una pieza y el borde de la que la contiene. */
function rectaDirecta(peticion: PeticionDeCamino, muros: readonly Caja[], encaje: Encaje): Camino | null {
  const candidatas =
    encaje === 'separadas' ? rectasEntreSueltas(peticion) : rectasHaciaElContenedor(peticion, encaje);
  const sinChoque = candidatas.filter(([a, b]) => libre(a, b, muros));
  const ocupados = peticion.ocupados ?? [];
  return sinChoque.find(([a, b]) => !ocupado(a, b, ocupados)) ?? sinChoque[0] ?? null;
}

function rectasEntreSueltas({ desde, hacia }: PeticionDeCamino): readonly Camino[] {
  const filas = solapeEn(desde.y, bajoDe(desde), hacia.y, bajoDe(hacia));
  const columnas = solapeEn(desde.x, derechaDe(desde), hacia.x, derechaDe(hacia));
  if (filas !== null) {
    const [xDesde, xHacia] =
      derechaDe(desde) <= hacia.x ? [derechaDe(desde), hacia.x] : [desde.x, derechaDe(hacia)];
    return aLoLargo(filas).map((y): Camino => [
      { x: xDesde, y },
      { x: xHacia, y },
    ]);
  }
  if (columnas !== null) {
    const [yDesde, yHacia] = bajoDe(desde) <= hacia.y ? [bajoDe(desde), hacia.y] : [desde.y, bajoDe(hacia)];
    return aLoLargo(columnas).map((x): Camino => [
      { x, y: yDesde },
      { x, y: yHacia },
    ]);
  }
  return [];
}

/** Rayos desde el centro de cada lado de la pieza interior hasta el borde de su contenedor, del más corto al más largo. */
function rectasHaciaElContenedor({ desde, hacia }: PeticionDeCamino, encaje: Encaje): readonly Camino[] {
  const [dentro, fuera] = encaje === 'desde-dentro-de-hacia' ? [desde, hacia] : [hacia, desde];
  const { x, y } = centro(dentro);
  const rayos: readonly (readonly [Punto, Punto])[] = [
    [
      { x, y: dentro.y },
      { x, y: fuera.y },
    ],
    [
      { x, y: bajoDe(dentro) },
      { x, y: bajoDe(fuera) },
    ],
    [
      { x: dentro.x, y },
      { x: fuera.x, y },
    ],
    [
      { x: derechaDe(dentro), y },
      { x: derechaDe(fuera), y },
    ],
  ];
  return [...rayos]
    .sort(([a, b], [c, d]) => largo(a, b) - largo(c, d))
    .map(([interior, borde]): Camino =>
      encaje === 'desde-dentro-de-hacia' ? [interior, borde] : [borde, interior],
    );
}

const largo = (a: Punto, b: Punto): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// — Búsqueda en la rejilla ————————————————————————————————————————————————————

/** Lugar exacto de `valor` en una lista ordenada, o `null` si no está. */
function posicion(valores: readonly number[], valor: number): number | null {
  let bajo = 0;
  let alto = valores.length - 1;
  while (bajo <= alto) {
    const medio = (bajo + alto) >> 1;
    const visto = valores[medio] ?? 0;
    if (visto === valor) return medio;
    if (visto < valor) bajo = medio + 1;
    else alto = medio - 1;
  }
  return null;
}

function unicosOrdenados(valores: Iterable<number>): number[] {
  return [...new Set(valores)].sort((a, b) => a - b);
}

/** Líneas de la rejilla en un eje: las dadas y las intermedias entre cada par de vecinas. */
function lineas(valores: Iterable<number>, minimo: number, maximo: number): number[] {
  const base = unicosOrdenados([...valores].filter((v) => v >= minimo && v <= maximo));
  const medias = base.slice(1).map((v, i) => ((base[i] ?? v) + v) / 2);
  return unicosOrdenados([...base, ...medias]);
}

/** Puertos de una caja. `haciaFuera` dice si la línea se aleja de la caja o se adentra en ella (contenedor). */
function puertosDe(
  caja: Caja,
  haciaFuera: boolean,
  holgura: number,
  xs: readonly number[],
  ys: readonly number[],
): Puerto[] {
  const { x: cx, y: cy } = centro(caja);
  const margenX = Math.min(caja.ancho / 2, Math.max(2, holgura));
  const margenY = Math.min(caja.alto / 2, Math.max(2, holgura));
  const posicionesX = unicosOrdenados([
    cx,
    ...xs.filter((v) => v >= caja.x + margenX && v <= derechaDe(caja) - margenX),
  ]);
  const posicionesY = unicosOrdenados([
    cy,
    ...ys.filter((v) => v >= caja.y + margenY && v <= bajoDe(caja) - margenY),
  ]);
  const lados: readonly { readonly normal: Direccion; readonly fijo: number; readonly enX: boolean }[] = [
    { normal: haciaFuera ? 3 : 1, fijo: caja.y, enX: true },
    { normal: haciaFuera ? 1 : 3, fijo: bajoDe(caja), enX: true },
    { normal: haciaFuera ? 2 : 0, fijo: caja.x, enX: false },
    { normal: haciaFuera ? 0 : 2, fijo: derechaDe(caja), enX: false },
  ];
  return lados.flatMap(({ normal, fijo, enX }) =>
    (enX ? posicionesX : posicionesY).map((posicion): Puerto => {
      const borde = enX ? { x: posicion, y: fijo } : { x: fijo, y: posicion };
      const { x: dx, y: dy } = PASO[normal];
      return {
        borde,
        salida: { x: borde.x + dx * holgura, y: borde.y + dy * holgura },
        normal,
        recargo: RECARGO_DESCENTRADO * Math.abs(posicion - (enX ? cx : cy)),
      };
    }),
  );
}

interface Monticulo {
  readonly costes: number[];
  readonly estados: number[];
}

function meter(monticulo: Monticulo, coste: number, estado: number): void {
  const { costes, estados } = monticulo;
  costes.push(coste);
  estados.push(estado);
  let i = costes.length - 1;
  while (i > 0) {
    const padre = (i - 1) >> 1;
    if ((costes[padre] ?? 0) <= coste) break;
    costes[i] = costes[padre] ?? 0;
    estados[i] = estados[padre] ?? 0;
    i = padre;
  }
  costes[i] = coste;
  estados[i] = estado;
}

function sacar(monticulo: Monticulo): number | undefined {
  const { costes, estados } = monticulo;
  const primero = estados[0];
  const ultimoCoste = costes.pop();
  const ultimoEstado = estados.pop();
  if (costes.length === 0 || ultimoCoste === undefined || ultimoEstado === undefined) return primero;
  let i = 0;
  for (;;) {
    const izquierdo = 2 * i + 1;
    if (izquierdo >= costes.length) break;
    const derecho = izquierdo + 1;
    const menor =
      derecho < costes.length && (costes[derecho] ?? 0) < (costes[izquierdo] ?? 0) ? derecho : izquierdo;
    if ((costes[menor] ?? 0) >= ultimoCoste) break;
    costes[i] = costes[menor] ?? 0;
    estados[i] = estados[menor] ?? 0;
    i = menor;
  }
  costes[i] = ultimoCoste;
  estados[i] = ultimoEstado;
  return primero;
}

function buscar(peticion: PeticionDeCamino, murosAjenos: readonly Caja[], encaje: Encaje): Camino | null {
  const { desde, hacia, holgura, lienzo } = peticion;
  const contenedor =
    encaje === 'desde-dentro-de-hacia' ? hacia : encaje === 'hacia-dentro-de-desde' ? desde : null;
  const zona = contenedor === null ? lienzo : ampliar(contenedor, -holgura);
  const propios = [desde, hacia]
    .filter((extremo) => extremo !== contenedor)
    .map((extremo) => ampliar(extremo, holgura));
  const muros = [...murosAjenos, ...propios];

  const bordesX = [zona.x, derechaDe(zona), ...muros.flatMap((muro) => [muro.x, derechaDe(muro)])];
  const bordesY = [zona.y, bajoDe(zona), ...muros.flatMap((muro) => [muro.y, bajoDe(muro)])];
  const salidas = puertosDe(desde, desde !== contenedor, holgura, bordesX, bordesY);
  const llegadas = puertosDe(hacia, hacia !== contenedor, holgura, bordesX, bordesY);
  const puertos = [...salidas, ...llegadas];
  const xs = lineas([...bordesX, ...puertos.map((p) => p.salida.x)], zona.x, derechaDe(zona));
  const ys = lineas([...bordesY, ...puertos.map((p) => p.salida.y)], zona.y, bajoDe(zona));
  const ancho = xs.length;
  const alto = ys.length;
  const nodo = (i: number, j: number): number => i * alto + j;
  const punto = (n: number): Punto => ({ x: xs[Math.floor(n / alto)] ?? 0, y: ys[n % alto] ?? 0 });
  const nodoEn = ({ x, y }: Punto): number | null => {
    const i = posicion(xs, x);
    const j = posicion(ys, y);
    return i === null || j === null ? null : nodo(i, j);
  };
  const { nodoTapado, tramoTapado } = taparRejilla(xs, ys, muros);
  const ocupados = peticion.ocupados ?? [];

  const vecino = (n: number, direccion: Direccion): number | null => {
    const i = Math.floor(n / alto) + PASO[direccion].x;
    const j = (n % alto) + PASO[direccion].y;
    if (i < 0 || j < 0 || i >= ancho || j >= alto) return null;
    const otro = nodo(i, j);
    // El tramo se guarda en su extremo izquierdo o superior; los pares van en horizontal, los impares en vertical.
    const tramo = 2 * Math.min(n, otro) + (direccion % 2);
    return nodoTapado[otro] === 1 || tramoTapado[tramo] === 1 ? null : otro;
  };

  const llegadasPorNodo = new Map<number, Puerto[]>();
  for (const puerto of llegadas) {
    const n = nodoEn(puerto.salida);
    if (n === null || nodoTapado[n] === 1 || !puertoLibre(puerto, murosAjenos)) continue;
    llegadasPorNodo.set(n, [...(llegadasPorNodo.get(n) ?? []), puerto]);
  }
  if (llegadasPorNodo.size === 0) return null;
  const metas = [...llegadasPorNodo.keys()].map(punto);
  const estimar = (p: Punto): number => Math.min(...metas.map((meta) => largo(p, meta))) + holgura;

  const total = ancho * alto * 4;
  const coste = new Map<number, number>();
  const previo = new Map<number, number>();
  const cerrado = new Set<number>();
  const primeraSalida = new Map<number, Puerto>();
  const abiertos: Monticulo = { costes: [], estados: [] };
  for (const puerto of salidas) {
    const n = nodoEn(puerto.salida);
    if (n === null || nodoTapado[n] === 1 || !puertoLibre(puerto, murosAjenos)) continue;
    const estado = n * 4 + puerto.normal;
    const inicial = holgura + puerto.recargo;
    if (inicial < (coste.get(estado) ?? Infinity)) {
      coste.set(estado, inicial);
      primeraSalida.set(estado, puerto);
      meter(abiertos, inicial + estimar(puerto.salida), estado);
    }
  }

  // Cada nodo de llegada se cierra con el tramo hasta el borde; se cuenta como un estado más, el número `total + k`.
  const cierres: { readonly estado: number; readonly puerto: Puerto }[] = [];
  for (let estado = sacar(abiertos); estado !== undefined; estado = sacar(abiertos)) {
    if (estado >= total) {
      const cierre = cierres[estado - total];
      if (cierre !== undefined)
        return reconstruir(cierre.estado, cierre.puerto, previo, primeraSalida, punto);
      continue;
    }
    if (cerrado.has(estado)) continue;
    cerrado.add(estado);
    const g = coste.get(estado) ?? Infinity;
    const n = Math.floor(estado / 4);
    const llegando = DIRECCIONES[estado % 4] ?? 0;
    for (const puerto of llegadasPorNodo.get(n) ?? []) {
      const final = g + holgura + puerto.recargo + (contraria(puerto.normal) === llegando ? 0 : GIRO);
      cierres.push({ estado, puerto });
      meter(abiertos, final, total + cierres.length - 1);
    }
    for (const direccion of DIRECCIONES) {
      if (direccion === contraria(llegando)) continue;
      const otro = vecino(n, direccion);
      if (otro === null) continue;
      const desdeAqui = punto(n);
      const hastaAlli = punto(otro);
      const recargo = ocupado(desdeAqui, hastaAlli, ocupados) ? RECARGO_OCUPADO : 1;
      const siguiente = otro * 4 + direccion;
      const nuevo = g + largo(desdeAqui, hastaAlli) * recargo + (direccion === llegando ? 0 : GIRO);
      if (nuevo < (coste.get(siguiente) ?? Infinity)) {
        coste.set(siguiente, nuevo);
        previo.set(siguiente, estado);
        meter(abiertos, nuevo + estimar(hastaAlli), siguiente);
      }
    }
  }
  return null;
}

/** Primer índice de una lista ordenada cuyo valor es mayor que `valor` (o no menor, si `igualVale`). */
function corte(valores: readonly number[], valor: number, igualVale: boolean): number {
  let bajo = 0;
  let alto = valores.length;
  while (bajo < alto) {
    const medio = (bajo + alto) >> 1;
    const visto = valores[medio] ?? 0;
    if (visto > valor || (igualVale && visto === valor)) alto = medio;
    else bajo = medio + 1;
  }
  return bajo;
}

/**
 * Qué nodos y qué tramos de la rejilla tapa cada muro. Los bordes de los muros son líneas de la
 * rejilla, así que un tramo entre dos líneas vecinas queda entero dentro de un muro o entero fuera:
 * basta marcarlo una vez en lugar de comprobar cada tramo contra todos los muros.
 */
function taparRejilla(
  xs: readonly number[],
  ys: readonly number[],
  muros: readonly Caja[],
): { readonly nodoTapado: Uint8Array; readonly tramoTapado: Uint8Array } {
  const alto = ys.length;
  const nodoTapado = new Uint8Array(xs.length * alto);
  const tramoTapado = new Uint8Array(xs.length * alto * 2);
  for (const muro of muros) {
    // Líneas estrictamente dentro del muro, en cada eje: [i0, i1) y [j0, j1).
    const i0 = corte(xs, muro.x, false);
    const i1 = corte(xs, derechaDe(muro), true);
    const j0 = corte(ys, muro.y, false);
    const j1 = corte(ys, bajoDe(muro), true);
    for (let i = Math.max(0, i0 - 1); i < Math.min(i1, xs.length - 1); i += 1) {
      for (let j = j0; j < j1; j += 1) tramoTapado[2 * (i * alto + j)] = 1;
    }
    for (let i = i0; i < i1; i += 1) {
      for (let j = Math.max(0, j0 - 1); j < Math.min(j1, alto - 1); j += 1)
        tramoTapado[2 * (i * alto + j) + 1] = 1;
      for (let j = j0; j < j1; j += 1) nodoTapado[i * alto + j] = 1;
    }
  }
  return { nodoTapado, tramoTapado };
}

/** El tramo entre el borde de la pieza y la salida no puede tapar nada que esté pegado a ella. */
const puertoLibre = (puerto: Puerto, muros: readonly Caja[]): boolean =>
  libre(puerto.borde, puerto.salida, muros);

function reconstruir(
  ultimo: number,
  llegada: Puerto,
  previo: ReadonlyMap<number, number>,
  primeraSalida: ReadonlyMap<number, Puerto>,
  punto: (n: number) => Punto,
): Camino | null {
  const nodos: number[] = [];
  let estado = ultimo;
  for (;;) {
    nodos.push(Math.floor(estado / 4));
    const anterior = previo.get(estado);
    if (anterior === undefined) break;
    estado = anterior;
  }
  const salida = primeraSalida.get(estado);
  if (salida === undefined) return null;
  return simplificar([salida.borde, ...nodos.reverse().map(punto), llegada.borde]);
}

/** Quita los puntos repetidos y los que no son un codo. */
function simplificar(puntos: readonly Punto[]): Camino | null {
  const sinRepetir = puntos.filter((p, i) => {
    const antes = puntos[i - 1];
    return !(antes?.x === p.x && antes.y === p.y);
  });
  const codos = sinRepetir.filter((p, i) => {
    const antes = sinRepetir[i - 1];
    const despues = sinRepetir[i + 1];
    if (antes === undefined || despues === undefined) return true;
    return !((antes.x === p.x && p.x === despues.x) || (antes.y === p.y && p.y === despues.y));
  });
  const [primero, segundo, ...resto] = codos;
  return primero === undefined || segundo === undefined ? null : [primero, segundo, ...resto];
}

// — Puntas y verbo ———————————————————————————————————————————————————————————

export type Punta =
  | 'ninguna'
  | 'flecha'
  | 'flecha-abierta'
  | 'triangulo'
  | 'doble'
  | 'circulo'
  | 'circulo-abierto'
  | 'rombo'
  | 'rombo-abierto'
  | 'cuadro'
  | 'barra'
  | 'cruz';

export interface Puntas {
  readonly inicio: Punta;
  readonly fin: Punta;
}

/**
 * Lo que lleva cada extremo según el verbo. La punta dice qué llega; el origen, quién manda. Lo que
 * fluye (datos, una traducción, una transformación) llega con flecha llena; lo que se necesita o se
 * espera, con flecha abierta; un puntero sale de un punto, como en los dibujos de cajas y punteros; el
 * dueño lleva un rombo. Los tres vínculos mutuos llevan la misma marca en los dos extremos.
 */
const PUNTAS: Readonly<Record<TipoDeRelacion, Puntas>> = {
  alimenta: { inicio: 'ninguna', fin: 'flecha' },
  controla: { inicio: 'circulo-abierto', fin: 'flecha-abierta' },
  traduce: { inicio: 'barra', fin: 'flecha' },
  apunta: { inicio: 'circulo', fin: 'flecha' },
  posee: { inicio: 'rombo', fin: 'ninguna' },
  describe: { inicio: 'ninguna', fin: 'circulo-abierto' },
  protege: { inicio: 'rombo-abierto', fin: 'ninguna' },
  espera: { inicio: 'barra', fin: 'flecha-abierta' },
  invalida: { inicio: 'ninguna', fin: 'cruz' },
  copia: { inicio: 'cuadro', fin: 'flecha-abierta' },
  transforma: { inicio: 'ninguna', fin: 'doble' },
  precede: { inicio: 'ninguna', fin: 'triangulo' },
  necesita: { inicio: 'ninguna', fin: 'flecha-abierta' },
  compite: { inicio: 'barra', fin: 'barra' },
  acuerda: { inicio: 'circulo', fin: 'circulo' },
  equivale: { inicio: 'ninguna', fin: 'ninguna' },
};

export function puntasDe(tipo: TipoDeRelacion): Puntas {
  return PUNTAS[tipo];
}

/** Fracciones de un tramo en las que se prueba a escribir el verbo, de la preferida a la última. */
const POSICIONES_DEL_VERBO = [0.5, 0.35, 0.65, 0.2, 0.8] as const;

/**
 * Dónde escribir el verbo de un vínculo: centrado sobre la línea, en el tramo más largo que tenga sitio
 * y sin pisar nada de lo `ocupado`. `null` si no cabe en ninguna parte.
 */
export function colocarVerbo(
  camino: readonly Punto[],
  medida: { readonly ancho: number; readonly alto: number },
  ocupado: readonly Caja[],
  lienzo: Caja,
): Caja | null {
  const tramosDelCamino = camino
    .slice(1)
    .map((b, i) => ({ a: camino[i] ?? b, b, orden: i }))
    .sort((p, q) => largo(q.a, q.b) - largo(p.a, p.b) || p.orden - q.orden);
  for (const { a, b } of tramosDelCamino) {
    for (const fraccion of POSICIONES_DEL_VERBO) {
      const caja = {
        x: a.x + (b.x - a.x) * fraccion - medida.ancho / 2,
        y: a.y + (b.y - a.y) * fraccion - medida.alto / 2,
        ancho: medida.ancho,
        alto: medida.alto,
      };
      if (contiene(lienzo, caja) && ocupado.every((otra) => !seSolapan(otra, caja))) return caja;
    }
  }
  return null;
}
