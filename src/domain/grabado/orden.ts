/**
 * Qué va delante de qué en una estampa.
 *
 * Dos cuerpos convexos que no se tocan tienen el mismo orden por cualquier sitio que se miren los dos: basta con un rayo
 * que los cruce. Si por un sitio va delante uno y por otro el otro, o están a la vez en el mismo punto, es que uno
 * atraviesa al otro, y entonces se parte por las caras que cruza. Así todo el que asoma se ve, y lo que queda dentro no.
 */
import type { V3 } from '../montaje/montaje.ts';
import { atravesar, partir } from './convexos.ts';
import type { Convexo, Semiespacio } from './convexos.ts';
import type { Cuerpo } from './cuerpos.ts';
import { area, envolvente, proyectar, rayo, recortar } from './geometria.ts';
import type { Camara, Punto } from './geometria.ts';

type Caja = readonly [x0: number, y0: number, x1: number, y1: number];

/** Un cuerpo en la estampa, o lo que asoma de él por un lado de otro. */
export interface Trozo {
  readonly cuerpo: Cuerpo;
  readonly convexos: readonly Convexo[];
  /** Lo que ocupa cada uno de sus convexos. */
  readonly siluetas: readonly (readonly Punto[])[];
  readonly caja: Caja;
  readonly area: number;
  /** Si no está entero, solo se dibuja lo que cae dentro de sus siluetas. */
  readonly partido: boolean;
}

/** Un orden entre dos, y cuánto se pisan. */
interface Relacion {
  readonly delante: Trozo;
  readonly detras: Trozo;
  readonly pisa: number;
}

const suma = (numeros: readonly number[]): number => numeros.reduce((a, b) => a + b, 0);

export function trozoDe(
  c: Camara,
  cuerpo: Cuerpo,
  convexos: readonly Convexo[] = cuerpo.convexos,
): Trozo | null {
  const siluetas = convexos.map(({ caras }) => envolvente(caras.flat().map((p) => proyectar(c, p))));
  const puntos = siluetas.flat();
  if (puntos.length < 3) return null;
  const [xs, ys] = [puntos.map(([x]) => x), puntos.map(([, y]) => y)];
  return {
    cuerpo,
    convexos,
    siluetas,
    caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    area: suma(siluetas.map((silueta) => Math.abs(area(silueta)))),
    partido: convexos !== cuerpo.convexos,
  };
}

const sePisan = (a: Trozo, b: Trozo): boolean =>
  a.caja[0] < b.caja[2] && b.caja[0] < a.caja[2] && a.caja[1] < b.caja[3] && b.caja[1] < a.caja[3];

/** Lo que dos cuerpos comparten en un rayo sin que uno atraviese al otro: están apoyados. En partes de la distancia. */
const APOYO = 2e-5;
/** Por debajo de esta parte de lo que ocupa el más pequeño, dos cuerpos se rozan y no se tapan. */
const ROCE = 2e-3;

/** Puntos repartidos por lo que comparten dos siluetas: el centro y uno hacia cada esquina. */
function muestras(zona: readonly Punto[]): readonly Punto[] {
  const centro: Punto = [
    suma(zona.map(([x]) => x)) / zona.length,
    suma(zona.map(([, y]) => y)) / zona.length,
  ];
  const [x, y] = centro;
  return [centro, ...zona.map((p): Punto => [x + (p[0] - x) * 0.85, y + (p[1] - y) * 0.85])];
}

/** Quién va delante, cuánto se pisan y si alguno atraviesa al otro. `null` si no se tapan. */
function comparar(
  c: Camara,
  a: Trozo,
  b: Trozo,
): {
  readonly pisa: number;
  readonly antesA: number;
  readonly antesB: number;
  /** En cuántos sitios se atraviesan, y en cuántos de ellos empieza antes `a`. */
  readonly cruces: number;
  readonly asomaA: number;
} | null {
  let [pisa, antesA, antesB, cruces, asomaA] = [0, 0, 0, 0, 0];
  a.convexos.forEach((deA, i) => {
    b.convexos.forEach((deB, j) => {
      const zona = recortar(a.siluetas[i] ?? [], b.siluetas[j] ?? []);
      if (zona.length < 3) return;
      const suya = Math.abs(area(zona));
      if (suya < ROCE * Math.min(a.area, b.area)) return;
      pisa += suya;
      for (const p of muestras(zona)) {
        const hacia = rayo(c, p);
        const [enA, enB] = [atravesar(deA, c.ojo, hacia), atravesar(deB, c.ojo, hacia)];
        if (enA === null || enB === null) continue;
        const holgura = APOYO * Math.abs(enA[0]);
        if (enA[1] <= enB[0] + holgura) antesA += 1;
        else if (enB[1] <= enA[0] + holgura) antesB += 1;
        else {
          cruces += 1;
          if (enA[0] < enB[0] - holgura) asomaA += 1;
        }
      }
    });
  });
  return pisa === 0 ? null : { pisa, antesA, antesB, cruces, asomaA };
}

/** Los planos por los que un cuerpo puede partir a otro. Un papel solo parte por el suyo. */
const filosDe = ({ cuerpo, convexos }: Trozo): readonly Semiespacio[] =>
  (cuerpo.recorte === true ? convexos[0]?.planos.slice(0, 2) : convexos[0]?.planos) ?? [];

const tamanoDe = (convexos: readonly Convexo[]): number => {
  const puntos = convexos.flatMap(({ caras }) => caras.flat());
  const extension = ([0, 1, 2] as const).map((k) => {
    const suyos = puntos.map((p: V3) => p[k]);
    return Math.max(...suyos) - Math.min(...suyos);
  });
  return Math.max(...extension);
};

/**
 * Lo que asoma de uno por fuera de otro, un trozo por cada cara que cruza: ninguno, si está dentro del todo. `null` si
 * no hay manera de partirlo.
 */
function asomar(c: Camara, uno: Trozo, otro: Trozo): readonly Trozo[] | null {
  const holgura = tamanoDe(uno.convexos) * 1e-4;
  const fuera: Trozo[] = [];
  let resto = uno.convexos;
  let cortes = 0;
  for (const filo of filosDe(otro)) {
    const partes = resto.map((convexo) => partir(convexo, filo, holgura));
    const asoma = partes.flatMap((parte) => parte.fuera ?? []);
    resto = partes.flatMap((parte) => parte.dentro ?? []);
    if (asoma.length > 0) {
      cortes += 1;
      const trozo = trozoDe(c, uno.cuerpo, asoma);
      if (trozo !== null) fuera.push(trozo);
    }
    if (resto.length === 0) break;
  }
  if (cortes === 0) return otro.cuerpo.recorte === true ? null : [];
  return fuera.length === 1 && resto.length === 0 ? null : fuera;
}

/** Trozos que puede dar un solo cuerpo antes de darlo por imposible. */
const TROZOS_COMO_MUCHO = 60;

/** Parte lo que se atraviesa, hasta que cada pareja tiene un orden. De dos que se cruzan, se parte el que menos ocupa. */
function separar(c: Camara, todos: readonly Trozo[]): readonly Trozo[] {
  const cola = [...todos].sort((a, b) => a.area - b.area);
  const hechos = new Set<Trozo>();
  const cuantos = new Map<Cuerpo, number>();
  const cruzar = (uno: Trozo, otro: Trozo): readonly Trozo[] | null => {
    const van = cuantos.get(uno.cuerpo) ?? 1;
    if (van > TROZOS_COMO_MUCHO) return null;
    const partes = asomar(c, uno, otro);
    if (partes !== null) cuantos.set(uno.cuerpo, van + partes.length - 1);
    return partes;
  };
  /** Lo compara con los que ya están. Da sus trozos si hay que partirlo, y `null` si se queda como está. */
  const encajar = (uno: Trozo): readonly Trozo[] | null => {
    for (const otro of hechos) {
      if (otro.cuerpo === uno.cuerpo || !sePisan(uno, otro)) continue;
      // El vidrio no tapa lo que tiene dentro: se dibuja entero, detrás.
      if (uno.cuerpo.material === 'vidrio' || otro.cuerpo.material === 'vidrio') continue;
      const orden = comparar(c, uno, otro);
      if (orden === null || (orden.cruces === 0 && (orden.antesA === 0 || orden.antesB === 0))) continue;
      const suyo = cruzar(uno, otro);
      if (suyo !== null) return suyo;
      const ajeno = cruzar(otro, uno);
      if (ajeno !== null) {
        hechos.delete(otro);
        cola.push(...ajeno);
      }
    }
    return null;
  };
  for (let uno = cola.pop(); uno !== undefined; uno = cola.pop()) {
    const trozos = encajar(uno);
    if (trozos === null) hechos.add(uno);
    else cola.push(...trozos);
  }
  return [...hechos];
}

/** Si uno queda detrás de otro del todo. Lo que tapa un papel con entrantes es la suma de sus trozos. */
const tapado = ({ delante, detras }: Relacion): boolean =>
  delante.cuerpo.material !== 'vidrio' &&
  detras.siluetas.every((suya) => {
    const falta = Math.abs(area(suya)) * (1 - 1e-3);
    const cubre = suma(delante.siluetas.map((otra) => Math.abs(area(recortar(suya, otra)))));
    return cubre >= falta && falta > 0;
  });

function relacionar(c: Camara, a: Trozo, b: Trozo): Relacion | null {
  if (b.cuerpo.material === 'vidrio' && a.cuerpo.material !== 'vidrio') return relacionar(c, b, a);
  const orden = comparar(c, a, b);
  if (orden === null) return null;
  const { pisa, antesA, antesB, cruces, asomaA } = orden;
  if (cruces > 0 && a.cuerpo.material === 'vidrio' && b.cuerpo.material !== 'vidrio') {
    // Lo que un vidrio lleva dentro va encima de él. Un cristal encajado en su marco, no: el marco lo taparía entero.
    const dentro: Relacion = { delante: b, detras: a, pisa };
    return asomaA === cruces && tapado(dentro) ? { delante: a, detras: b, pisa } : dentro;
  }
  if (antesA === antesB) return null;
  return antesA > antesB ? { delante: a, detras: b, pisa } : { delante: b, detras: a, pisa };
}

/** Un camino que vuelve a su principio, yendo siempre hacia atrás desde donde ya no se puede colocar nada. */
function rueda(
  quedan: ReadonlySet<Trozo>,
  hacia: ReadonlyMap<Trozo, readonly Relacion[]>,
): readonly Relacion[] {
  const camino: Relacion[] = [];
  const puesto = new Map<Trozo, number>();
  let [aqui] = quedan;
  while (aqui !== undefined && !puesto.has(aqui)) {
    puesto.set(aqui, camino.length);
    const paso = hacia.get(aqui)?.find(({ detras }) => quedan.has(detras));
    if (paso === undefined) return [];
    camino.push(paso);
    aqui = paso.detras;
  }
  return camino.slice(aqui === undefined ? 0 : puesto.get(aqui));
}

/**
 * Reparte los cuerpos en capas, de atrás adelante: cada uno va una por encima de la más alta de las que tapa. Los que
 * quedan tapados del todo por otro no se graban. Si unos cuantos se tapan en rueda, se olvida la relación en la que menos
 * se pisan, y el orden de los demás no cambia.
 */
export function capas(c: Camara, cuerpos: readonly Cuerpo[]): readonly (readonly Trozo[])[] {
  const trozos = separar(
    c,
    cuerpos.flatMap((cuerpo) => trozoDe(c, cuerpo) ?? []),
  );
  // Por dónde empieza cada uno a lo ancho: solo se comparan los que pueden pisarse.
  const orden = [...trozos].sort((a, b) => a.caja[0] - b.caja[0]);
  const relaciones: Relacion[] = [];
  const tapados = new Set<Trozo>();
  orden.forEach((a, i) => {
    for (let j = i + 1; j < orden.length; j += 1) {
      const b = orden[j];
      if (b === undefined || b.caja[0] >= a.caja[2]) break;
      if (b.cuerpo === a.cuerpo || !sePisan(a, b)) continue;
      const relacion = relacionar(c, a, b);
      if (relacion === null) continue;
      relaciones.push(relacion);
      if (tapado(relacion)) tapados.add(relacion.detras);
    }
  });

  const quedan = new Set(trozos.filter((trozo) => !tapados.has(trozo)));
  const hacia = new Map<Trozo, Relacion[]>([...quedan].map((trozo) => [trozo, []]));
  for (const relacion of relaciones)
    if (quedan.has(relacion.detras)) hacia.get(relacion.delante)?.push(relacion);

  const nivel = new Map<Trozo, number>();
  const salida: Trozo[][] = [];
  while (quedan.size > 0) {
    const listos = [...quedan].filter((trozo) => !hacia.get(trozo)?.some(({ detras }) => quedan.has(detras)));
    for (const trozo of listos) {
      const suyo = Math.max(-1, ...(hacia.get(trozo) ?? []).map(({ detras }) => nivel.get(detras) ?? -1)) + 1;
      nivel.set(trozo, suyo);
      (salida[suyo] ??= []).push(trozo);
      quedan.delete(trozo);
    }
    if (listos.length > 0) continue;
    const [primera, ...resto] = rueda(quedan, hacia);
    if (primera === undefined) throw new Error('Quedan cuerpos por ordenar y no se tapan en rueda');
    const floja = resto.reduce((peor, una) => (una.pisa < peor.pisa ? una : peor), primera);
    hacia.set(
      floja.delante,
      (hacia.get(floja.delante) ?? []).filter((una) => una !== floja),
    );
  }
  return salida;
}
