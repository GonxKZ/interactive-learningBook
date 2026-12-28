/**
 * Por dónde va cada cable. El tablero es una cuadrícula de pistas, y un cable va de una a otra sin pasar por encima
 * de las piezas. Dos cables se pueden cruzar en ángulo recto, nunca ir uno encima del otro.
 */

/** En pistas. */
export type Punto = readonly [x: number, y: number];

export interface Bloque {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

/** Los puntos que ya están unidos entre sí antes de tender ningún cable: una toma, o un carril entero. */
export interface Grupo {
  readonly red: string;
  readonly puntos: readonly Punto[];
  /** Hacia dónde sale el cable, si solo puede salir por un lado: `[1, 0]` es a la derecha. */
  readonly sale?: Punto;
}

/** Un cable entre dos grupos, por su nombre. */
export interface Encargo {
  readonly id: string;
  readonly desde: string;
  readonly hasta: string;
}

export interface Ramal {
  readonly id: string;
  readonly red: string;
  readonly puntos: readonly Punto[];
  /** No había sitio y va en línea recta, por debajo de lo que encuentre. */
  readonly aLaFuerza: boolean;
}

export interface Problema {
  readonly ancho: number;
  readonly alto: number;
  readonly bloques: readonly Bloque[];
  readonly grupos: ReadonlyMap<string, Grupo>;
  readonly encargos: readonly Encargo[];
  /** Si el circuito se está montando a la vista, un cable nuevo no puede mover los de antes. */
  readonly enOrden?: boolean;
}

const PASO = 1;
const CODO = 2.5;
const CRUCE = 5;
/** Ir pegado a otro cable o a una pieza cuesta un poco: si hay sitio, se separa. */
const PEGADO = 0.7;
/** Dos cables que se cruzan de esquina, o que siguen el uno donde acaba el otro, parecen el mismo. */
const DE_ESQUINA = 0.6;
const A_DOS_PISTAS = 0.25;
/** Pasar justo por delante de la toma de otro le quita la salida. */
const POR_DELANTE = 4;

const RUMBOS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

type Uso = 'horizontal' | 'vertical' | 'nudo';

/** Una cola que da siempre lo más barato. */
class Cola {
  readonly #monton: { readonly coste: number; readonly estado: number }[] = [];

  get vacia(): boolean {
    return this.#monton.length === 0;
  }

  meter(coste: number, estado: number): void {
    const monton = this.#monton;
    let hijo = monton.length;
    monton.push({ coste, estado });
    while (hijo > 0) {
      const padre = (hijo - 1) >> 1;
      const [suyo, mio] = [monton[padre], monton[hijo]];
      if (suyo === undefined || mio === undefined || suyo.coste <= mio.coste) break;
      monton[padre] = mio;
      monton[hijo] = suyo;
      hijo = padre;
    }
  }

  sacar(): { readonly coste: number; readonly estado: number } | undefined {
    const monton = this.#monton;
    const primero = monton[0];
    const ultimo = monton.pop();
    if (primero === undefined || ultimo === undefined || monton.length === 0) return primero;
    monton[0] = ultimo;
    let padre = 0;
    for (;;) {
      let menor = padre;
      for (const hijo of [2 * padre + 1, 2 * padre + 2]) {
        if ((monton[hijo]?.coste ?? Infinity) < (monton[menor]?.coste ?? Infinity)) menor = hijo;
      }
      const [suyo, otro] = [monton[padre], monton[menor]];
      if (menor === padre || suyo === undefined || otro === undefined) return primero;
      monton[padre] = otro;
      monton[menor] = suyo;
      padre = menor;
    }
  }
}

/** No puede ser el nombre de ningún hilo. */
const DE_VARIOS = ' ';

class Tendido {
  readonly #ancho: number;
  readonly #alto: number;
  readonly #tapado: Uint8Array;
  readonly #usos: (ReadonlyMap<string, Uso> | undefined)[] = [];
  /** De quién es cada punto, para no abrir su mapa en cada pregunta. Los cruces son de varios. */
  readonly #duenos: (string | undefined)[] = [];
  /** De quién es la toma que tiene su salida en este punto. */
  readonly #salidas = new Map<number, string>();
  /** El único rumbo por el que se sale de algunos puntos. */
  readonly #rumbos = new Map<number, number>();

  constructor({ ancho, alto, bloques, grupos }: Problema) {
    this.#ancho = ancho;
    this.#alto = alto;
    this.#tapado = new Uint8Array(ancho * alto);
    for (const { x0, y0, x1, y1 } of bloques) {
      for (let y = Math.max(0, y0); y <= Math.min(alto - 1, y1); y += 1)
        for (let x = Math.max(0, x0); x <= Math.min(ancho - 1, x1); x += 1) this.#tapado[y * ancho + x] = 1;
    }
    for (const { red, puntos, sale } of grupos.values()) {
      const suyo = puntos[0] === undefined ? null : this.#indice(puntos[0]);
      if (sale !== undefined && suyo !== null)
        this.#rumbos.set(
          suyo,
          RUMBOS.findIndex(([dx, dy]) => dx === sale[0] && dy === sale[1]),
        );
      // Por encima de un carril se puede cruzar; por una toma, no.
      for (const punto of puntos) this.#marcar(punto, red, puntos.length > 1 ? 'horizontal' : 'nudo');
      const [solo, otro] = puntos;
      if (solo === undefined || otro !== undefined) continue;
      for (const [dx, dy] of RUMBOS) {
        const vecino = this.#indice([solo[0] + dx, solo[1] + dy]);
        if (vecino !== null && this.#tapado[vecino] === 0) this.#salidas.set(vecino, red);
      }
    }
  }

  #indice([x, y]: Punto): number | null {
    return x < 0 || y < 0 || x >= this.#ancho || y >= this.#alto ? null : y * this.#ancho + x;
  }

  #marcar(punto: Punto, red: string, uso: Uso): void {
    const indice = this.#indice(punto);
    if (indice === null) return;
    const previos = this.#usos[indice];
    const suyo = previos?.get(red);
    this.#usos[indice] = new Map(previos).set(red, suyo === undefined || suyo === uso ? uso : 'nudo');
    this.#duenos[indice] = (this.#duenos[indice] ?? red) === red ? red : DE_VARIOS;
  }

  /** Lo que cuesta pasar por un punto yendo en ese rumbo, o `null` si no se puede. */
  #peaje(indice: number, red: string, horizontal: boolean): { coste: number; cruza: boolean } | null {
    if (this.#tapado[indice] === 1) return null;
    let coste = 0;
    let cruza = false;
    for (const [otra, uso] of this.#usos[indice] ?? []) {
      if (otra === red) continue;
      if (uso !== (horizontal ? 'vertical' : 'horizontal')) return null;
      cruza = true;
      coste += CRUCE;
    }
    const salida = this.#salidas.get(indice);
    if (salida !== undefined && salida !== red) coste += POR_DELANTE;
    const deOtro = (lugar: number): boolean => (this.#duenos[lugar] ?? red) !== red;
    const arriba = this.#ancho;
    for (const lado of horizontal ? [-arriba, arriba] : [-1, 1])
      if (deOtro(indice + lado) || this.#tapado[indice + lado] === 1) coste += PEGADO;
    if (cruza) return { coste, cruza };
    for (const delante of horizontal ? [-1, 1] : [-arriba, arriba])
      if (deOtro(indice + delante)) coste += DE_ESQUINA;
    for (const esquina of [-arriba - 1, -arriba + 1, arriba - 1, arriba + 1])
      if (deOtro(indice + esquina)) coste += DE_ESQUINA / 2;
    for (const lejos of [-2 * arriba, 2 * arriba, -2, 2]) if (deOtro(indice + lejos)) coste += A_DOS_PISTAS;
    return { coste, cruza };
  }

  /** El camino más barato de unos puntos a otros, o `null` si no hay ninguno. */
  buscar(red: string, desde: readonly Punto[], hasta: readonly Punto[]): readonly Punto[] | null {
    const casillas = this.#ancho * this.#alto;
    const costes = new Float64Array(casillas * 4).fill(Infinity);
    const venia = new Int32Array(casillas * 4).fill(-1);
    const metas = new Set(hasta.flatMap((punto) => this.#indice(punto) ?? []));
    const cola = new Cola();
    for (const punto of desde) {
      const indice = this.#indice(punto);
      if (indice === null) continue;
      for (const rumbo of RUMBOS.keys()) {
        costes[indice * 4 + rumbo] = 0;
        cola.meter(0, indice * 4 + rumbo);
      }
    }
    while (!cola.vacia) {
      const actual = cola.sacar();
      if (actual === undefined) break;
      const { coste, estado } = actual;
      if (coste > (costes[estado] ?? Infinity)) continue;
      const indice = estado >> 2;
      const rumbo = estado & 3;
      const [x, y] = [indice % this.#ancho, Math.floor(indice / this.#ancho)];
      if (metas.has(indice)) return this.#desandar(estado, venia);
      const enCruce = (this.#duenos[indice] ?? red) !== red;
      for (const [nuevo, [dx, dy]] of RUMBOS.entries()) {
        if ((nuevo + 2) % 4 === rumbo && coste > 0) continue;
        if (enCruce && nuevo !== rumbo) continue;
        if ((this.#rumbos.get(indice) ?? nuevo) !== nuevo) continue;
        const vecino = this.#indice([x + dx, y + dy]);
        if (vecino === null) continue;
        const llega = metas.has(vecino);
        const suSalida = this.#rumbos.get(vecino);
        if (suSalida !== undefined && suSalida !== (nuevo + 2) % 4) continue;
        const peaje = this.#peaje(vecino, red, dy === 0);
        if (peaje === null || (llega && peaje.cruza)) continue;
        const total = coste + PASO + peaje.coste + (nuevo === rumbo || coste === 0 ? 0 : CODO);
        const siguiente = vecino * 4 + nuevo;
        if (total >= (costes[siguiente] ?? Infinity)) continue;
        costes[siguiente] = total;
        venia[siguiente] = estado;
        cola.meter(total, siguiente);
      }
    }
    return null;
  }

  #desandar(final: number, venia: Int32Array): readonly Punto[] {
    const puntos: Punto[] = [];
    for (let estado = final; estado >= 0; estado = venia[estado] ?? -1) {
      const indice = estado >> 2;
      puntos.push([indice % this.#ancho, Math.floor(indice / this.#ancho)]);
    }
    return puntos.reverse();
  }

  tender(red: string, puntos: readonly Punto[]): void {
    puntos.forEach((punto, lugar) => {
      const [antes, despues] = [puntos[lugar - 1], puntos[lugar + 1]];
      if (antes === undefined || despues === undefined) this.#marcar(punto, red, 'nudo');
      else if (antes[1] === despues[1]) this.#marcar(punto, red, 'horizontal');
      else this.#marcar(punto, red, antes[0] === despues[0] ? 'vertical' : 'nudo');
    });
  }
}

const distancia = (unos: readonly Punto[], otros: readonly Punto[]): number => {
  let menor = Infinity;
  for (const [x, y] of unos)
    for (const [otraX, otraY] of otros) menor = Math.min(menor, Math.abs(x - otraX) + Math.abs(y - otraY));
  return menor;
};

/** Todos los puntos de la cuadrícula por los que pasa una línea con esquinas. */
function rellenar(esquinas: readonly Punto[]): readonly Punto[] {
  return esquinas.flatMap(([x, y], lugar): readonly Punto[] => {
    const previa = esquinas[lugar - 1];
    if (previa === undefined) return [[x, y]];
    const largo = Math.abs(x - previa[0]) + Math.abs(y - previa[1]);
    const [dx, dy] = [Math.sign(x - previa[0]), Math.sign(y - previa[1])];
    return Array.from({ length: largo }, (_, i): Punto => [
      previa[0] + dx * (i + 1),
      previa[1] + dy * (i + 1),
    ]);
  });
}

/** Tiende los cables, primero los cortos o en el orden en que vienen. Cada uno llega al punto más cómodo de lo que ya esté unido a su destino. */
export function tender(problema: Problema): readonly Ramal[] {
  const { grupos, encargos } = problema;
  const tendido = new Tendido(problema);
  const juntos = new Map(
    [...grupos].map(([nombre, { red, puntos }]) => [nombre, { red, puntos: [...puntos] }]),
  );
  const pendientes = encargos.filter(({ desde, hasta }) => juntos.has(desde) && juntos.has(hasta));
  const ramales: Ramal[] = [];
  while (pendientes.length > 0) {
    let elegido = 0;
    let menor = Infinity;
    (problema.enOrden === true ? [] : pendientes).forEach(({ desde, hasta }, lugar) => {
      const [uno, otro] = [grupos.get(desde), grupos.get(hasta)];
      const lejos = distancia(uno?.puntos ?? [], otro?.puntos ?? []);
      if (lejos < menor) [menor, elegido] = [lejos, lugar];
    });
    const [encargo] = pendientes.splice(elegido, 1);
    const [uno, otro] = [juntos.get(encargo?.desde ?? ''), juntos.get(encargo?.hasta ?? '')];
    if (encargo === undefined || uno === undefined || otro === undefined || uno === otro) continue;
    const { red } = uno;
    const camino = tendido.buscar(red, uno.puntos, otro.puntos);
    const [salida, llegada]: readonly [Punto, Punto] = [uno.puntos[0] ?? [0, 0], otro.puntos[0] ?? [0, 0]];
    const puntos = camino ?? rellenar([salida, [salida[0], llegada[1]], llegada]);
    if (camino !== null) tendido.tender(red, puntos);
    ramales.push({ id: encargo.id, red, puntos, aLaFuerza: camino === null });
    const union = { red, puntos: [...uno.puntos, ...puntos, ...otro.puntos] };
    for (const [nombre, grupo] of juntos) if (grupo === uno || grupo === otro) juntos.set(nombre, union);
  }
  return ramales;
}

/** Cuántas veces pasa un cable por encima de otro. */
export function cruces(ramales: readonly Ramal[]): number {
  const quien = new Map<string, Set<string>>();
  for (const { red, puntos } of ramales)
    for (const punto of puntos) {
      const clave = punto.join(' ');
      quien.set(clave, (quien.get(clave) ?? new Set()).add(red));
    }
  return [...quien.values()].filter((redes) => redes.size > 1).length;
}

/** Cuántas veces van dos cables pegados el uno al otro. */
export function apreturas(ramales: readonly Ramal[]): number {
  const quien = new Map<string, Set<string>>();
  for (const { red, puntos } of ramales)
    for (const punto of puntos) quien.set(claveDe(punto), (quien.get(claveDe(punto)) ?? new Set()).add(red));
  let cuantas = 0;
  for (const { red, puntos } of ramales)
    for (const [x, y] of puntos) {
      if ((quien.get(claveDe([x, y]))?.size ?? 0) > 1) continue;
      for (const [dx, dy] of RUMBOS) {
        const vecinas = quien.get(claveDe([x + dx, y + dy]));
        if (vecinas?.size === 1 && !vecinas.has(red)) cuantas += 1;
      }
    }
  return cuantas / 2;
}

/**
 * Dónde se puede escribir lo que lleva un cable: en un trozo recto, lo más lejos que se pueda de los demás cables y, a
 * igualdad, en medio. `null` si no hay ningún trozo con sitio.
 */
export function dondeEscribir(ramales: readonly Ramal[], ajenos: ReadonlySet<string>): Punto | null {
  let mejor: { readonly en: Punto; readonly pega: number } | null = null;
  for (const { puntos } of ramales) {
    let principio = 0;
    for (const lugar of puntos.keys()) {
      const [previo, siguiente] = [puntos[lugar - 1], puntos[lugar + 1]];
      const gira =
        siguiente === undefined ||
        (previo !== undefined && previo[0] !== siguiente[0] && previo[1] !== siguiente[1]);
      if (!gira) continue;
      const largo = lugar - principio;
      for (let en = principio + 1; en < lugar && largo > 3; en += 1) {
        const sitio = puntos[en];
        if (sitio === undefined) continue;
        const cerca = [-1, 0, 1].flatMap((dx) =>
          [-1, 0, 1].filter((dy) => ajenos.has(claveDe([sitio[0] + dx, sitio[1] + dy]))),
        ).length;
        const pega = cerca * 10 + Math.abs(en - (principio + lugar) / 2) - largo / 10;
        if (mejor === null || pega < mejor.pega) mejor = { en: sitio, pega };
      }
      principio = lugar;
    }
  }
  return mejor?.en ?? null;
}

/** Los puntos por los que pasan los cables de otros hilos. */
export const puntosAjenos = (ramales: readonly Ramal[], red: string): ReadonlySet<string> =>
  new Set(ramales.flatMap((ramal) => (ramal.red === red ? [] : ramal.puntos.map(claveDe))));

/** Los trozos de un cable que no llevan otro pegado, donde hay sitio para el dedo a los dos lados. */
export function conSitio(
  ramales: readonly Ramal[],
  ajenos: ReadonlySet<string>,
): readonly (readonly Punto[])[] {
  const libre = ([x, y]: Punto): boolean =>
    [-1, 0, 1].every((dx) => [-1, 0, 1].every((dy) => !ajenos.has(claveDe([x + dx, y + dy]))));
  return ramales.flatMap(({ puntos }) => {
    const trozos: Punto[][] = [[]];
    for (const punto of puntos) {
      if (libre(punto)) trozos.at(-1)?.push(punto);
      else trozos.push([]);
    }
    return trozos.filter(({ length }) => length > 1);
  });
}

/** Un trozo de cable entre dos empalmes, escrito desde el lado por el que le llega la corriente. */
export interface Tramo {
  readonly puntos: readonly Punto[];
  /** En pistas, a qué distancia del origen empieza y acaba. */
  readonly desde: number;
  readonly hasta: number;
}

const claveDe = ([x, y]: Punto): string => `${x} ${y}`;

/** Parte en tramos todo lo que hay unido y los pone en orden desde el origen. En las `paradas` siempre se parte. */
export function orientar(
  ramales: readonly Ramal[],
  origen: Punto | null,
  paradas: readonly Punto[] = [],
): readonly Tramo[] {
  const vecinos = new Map<string, Map<string, Punto>>();
  const unir = (uno: Punto, otro: Punto): void => {
    const suyos = vecinos.get(claveDe(uno)) ?? new Map<string, Punto>();
    vecinos.set(claveDe(uno), suyos.set(claveDe(otro), otro));
  };
  for (const { puntos } of ramales)
    puntos.forEach((punto, lugar) => {
      const siguiente = puntos[lugar + 1];
      if (siguiente === undefined) return;
      unir(punto, siguiente);
      unir(siguiente, punto);
    });
  const salida = origen !== null && vecinos.has(claveDe(origen)) ? origen : ramales[0]?.puntos[0];
  if (salida === undefined) return [];
  const sePara = new Set(paradas.map(claveDe));
  const tramos: Tramo[] = [];
  const vistos = new Set([claveDe(salida)]);
  const frente: { readonly en: Punto; readonly lejos: number }[] = [{ en: salida, lejos: 0 }];
  for (const { en, lejos } of frente) {
    for (const siguiente of vecinos.get(claveDe(en))?.values() ?? []) {
      if (vistos.has(claveDe(siguiente))) continue;
      const puntos: Punto[] = [en];
      let actual = siguiente;
      for (;;) {
        puntos.push(actual);
        vistos.add(claveDe(actual));
        const suyos = [...(vecinos.get(claveDe(actual))?.values() ?? [])];
        const unico = suyos.find((otro) => !vistos.has(claveDe(otro)));
        if (unico === undefined || suyos.length !== 2 || sePara.has(claveDe(actual))) break;
        actual = unico;
      }
      const hasta = lejos + puntos.length - 1;
      tramos.push({ puntos, desde: lejos, hasta });
      frente.push({ en: actual, lejos: hasta });
    }
  }
  return tramos;
}

/**
 * Lo que pasa por cada tramo, alejándose del origen si es positivo. `entra` es lo que mete en el hilo cada toma: todo
 * lo que entra más allá de un tramo tiene que volver por él.
 */
export function flujos(
  tramos: readonly Tramo[],
  entra: readonly { readonly en: Punto; readonly cuanta: number }[],
): readonly number[] {
  const alli = new Map<string, number>();
  const sumar = (donde: string, cuanta: number): void => {
    alli.set(donde, (alli.get(donde) ?? 0) + cuanta);
  };
  for (const { en, cuanta } of entra) sumar(claveDe(en), cuanta);
  const pasa = tramos.map(() => 0);
  for (const [lugar, { puntos }] of [...tramos.entries()].reverse()) {
    const [principio, final] = [puntos[0], puntos.at(-1)];
    if (principio === undefined || final === undefined) continue;
    const vuelve = alli.get(claveDe(final)) ?? 0;
    pasa[lugar] = -vuelve;
    sumar(claveDe(principio), vuelve);
  }
  return pasa;
}
