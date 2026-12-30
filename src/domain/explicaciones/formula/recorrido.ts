/** Los valores por los que pasa un símbolo cuando el lector tira de él, y en qué sitio de su tira cae cada uno. */
import type { Simbolo } from '../ecuacion.ts';

/** Con más pasos que estos, la curva se dibuja con unos cuantos. Pararse, se puede parar en todos. */
const TODOS = 1024;
const REPARTIDOS = 200;

export type Tira = Pick<Simbolo, 'minimo' | 'maximo' | 'paso' | 'escala'>;

/** Cuántos decimales tiene el paso, para que 0,1 + 0,2 sea 0,3. */
export function decimalesDe(paso: number): number {
  const [mantisa = '', exponente = '0'] = paso.toExponential().split('e');
  return Math.min(100, Math.max(0, (mantisa.split('.')[1]?.length ?? 0) - Number(exponente)));
}

const entre = (minimo: number, valor: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, valor));

/** Cuántos pasos hay de una punta a la otra. El último puede ser más corto que los demás. */
export const pasosDe = ({ minimo, maximo, paso }: Tira): number =>
  Math.max(0, Math.ceil(Number(((maximo - minimo) / paso).toPrecision(12))));

/** El valor al que se llega con esos pasos desde el mínimo. Redondear un negativo muy pequeño da −0, y sumarle 0 lo quita. */
export const valorDe = ({ minimo, maximo, paso }: Tira, pasos: number): number =>
  entre(minimo, Number((minimo + pasos * paso).toFixed(decimalesDe(paso))), maximo) + 0;

/** Los pasos que hay hasta un valor, o hasta el más cercano en el que el símbolo se puede parar. */
export function pasoDe(tira: Tira, valor: number): number {
  const ultimo = pasosDe(tira);
  return valor >= tira.maximo ? ultimo : entre(0, Math.round((valor - tira.minimo) / tira.paso), ultimo);
}

/** En qué parte de la tira cae un valor, de 0 a 1. */
export function sitioDe({ minimo, maximo, escala }: Tira, valor: number): number {
  if (maximo <= minimo) return 0;
  const parte =
    escala === 'logaritmica'
      ? Math.log(valor / minimo) / Math.log(maximo / minimo)
      : (valor - minimo) / (maximo - minimo);
  return entre(0, parte, 1);
}

/** Lo contrario: el valor que hay en una parte de la tira, caiga o no en un paso. */
export function valorEn({ minimo, maximo, escala }: Tira, parte: number): number {
  const suya = entre(0, parte, 1);
  return escala === 'logaritmica' ? minimo * (maximo / minimo) ** suya : minimo + (maximo - minimo) * suya;
}

/** Lo cerca que hay que pasar de una potencia de dos o de diez para caer en ella, en partes de la tira. */
const IMAN = 1 / 120;

/** De los valores que hay entre dos, el más redondo en el que el símbolo se puede parar. */
function masRedondo(tira: Tira, desde: number, hasta: number): number | null {
  const sePara = (valor: number): boolean => valorDe(tira, pasoDe(tira, valor)) === valor;
  if (desde <= 0 && hasta >= 0 && sePara(0)) return 0;
  const mayor = Math.floor(Math.log10(Math.max(Math.abs(desde), Math.abs(hasta))));
  for (let orden = mayor; orden >= -decimalesDe(tira.paso); orden -= 1) {
    for (const parte of [10, 5, 1]) {
      const redondo = 10 ** orden * parte;
      const valor = Number((Math.ceil(desde / redondo) * redondo).toFixed(Math.max(0, -orden)));
      if (valor <= hasta && sePara(valor)) return valor;
    }
  }
  return null;
}

/**
 * En qué valor se cae al tirar hasta una parte de la tira: el más redondo de los que quedan debajo del dedo, que mide
 * `dedo` partes de la tira. Si va por órdenes de magnitud, las potencias de dos y las de diez tiran un poco de él.
 */
export function valorAlTirar(tira: Tira, parte: number, dedo: number): number {
  if (tira.escala === 'logaritmica') {
    const valor = valorEn(tira, parte);
    const cercanas = [2, 10]
      .map((base) => base ** Math.round(Math.log(valor) / Math.log(base)))
      .filter((una) => una >= tira.minimo && una <= tira.maximo && valorDe(tira, pasoDe(tira, una)) === una)
      .filter((una) => Math.abs(sitioDe(tira, una) - parte) <= IMAN);
    const [cerca] = cercanas.sort(
      (una, otra) => Math.abs(sitioDe(tira, una) - parte) - Math.abs(sitioDe(tira, otra) - parte),
    );
    if (cerca !== undefined) return cerca;
  }
  return (
    masRedondo(tira, valorEn(tira, parte - dedo / 2), valorEn(tira, parte + dedo / 2)) ??
    valorDe(tira, pasoDe(tira, valorEn(tira, parte)))
  );
}

/** El siguiente número redondo, para las teclas que dan saltos largos: 1, 2, 5, 10, 20, 50… */
export function saltoLargo(tira: Tira, valor: number, hacia: 1 | -1): number {
  if (tira.escala === 'lineal') {
    const salto = Math.max(1, Math.round(pasosDe(tira) / 10));
    return valorDe(tira, entre(0, pasoDe(tira, valor) + hacia * salto, pasosDe(tira)));
  }
  const orden = Math.floor(Math.log10(valor));
  const redondos = [orden - 1, orden, orden + 1].flatMap((uno) =>
    [1, 2, 5].map((parte) => Number((parte * 10 ** uno).toPrecision(1))),
  );
  const siguiente =
    hacia === 1
      ? redondos.find((uno) => uno > valor && pasoDe(tira, uno) > pasoDe(tira, valor))
      : redondos.findLast((uno) => uno < valor && pasoDe(tira, uno) < pasoDe(tira, valor));
  return valorDe(tira, pasoDe(tira, siguiente ?? (hacia === 1 ? tira.maximo : tira.minimo)));
}

/** Los valores con los que se dibuja la curva, de menor a mayor y sin repetir. Si son pocos, todos. */
export function recorridoDe(tira: Tira): readonly number[] {
  const pasos = pasosDe(tira);
  if (pasos <= TODOS) return Array.from({ length: pasos + 1 }, (_, paso) => valorDe(tira, paso));
  const repartidos = Array.from({ length: REPARTIDOS + 1 }, (_, lugar) =>
    valorDe(tira, pasoDe(tira, valorEn(tira, lugar / REPARTIDOS))),
  );
  return [...new Set(repartidos)].sort((uno, otro) => uno - otro);
}

export interface Raya {
  readonly sitio: number;
  /** Las de las decenas exactas se dibujan más largas. */
  readonly larga: boolean;
}

/** Las rayas de la regla, en números redondos y puestas donde caen. */
export function rayasDe(tira: Tira): readonly Raya[] {
  const { minimo, maximo, escala } = tira;
  if (maximo <= minimo) return [];
  if (escala === 'logaritmica') {
    const ordenes = Array.from(
      { length: Math.floor(Math.log10(maximo)) - Math.floor(Math.log10(minimo)) + 1 },
      (_, lugar) => Math.floor(Math.log10(minimo)) + lugar,
    );
    // Con muchos órdenes, las de en medio se juntarían en una mancha.
    const partes = ordenes.length > 5 ? [1] : [1, 2, 3, 4, 5, 6, 7, 8, 9];
    return ordenes
      .flatMap((orden) => partes.map((parte) => ({ valor: parte * 10 ** orden, larga: parte === 1 })))
      .filter(({ valor }) => valor >= minimo && valor <= maximo)
      .map(({ valor, larga }) => ({ sitio: sitioDe(tira, valor), larga }));
  }
  const orden = 10 ** Math.floor(Math.log10(maximo - minimo));
  const salto =
    [orden / 10, orden / 5, orden / 2, orden].find((uno) => (maximo - minimo) / uno <= 20) ?? orden;
  const primera = Math.ceil(minimo / salto - 1e-9);
  return Array.from({ length: Math.floor(maximo / salto + 1e-9) - primera + 1 }, (_, lugar) => ({
    sitio: sitioDe(tira, (primera + lugar) * salto),
    larga: (primera + lugar) % 5 === 0,
  }));
}
