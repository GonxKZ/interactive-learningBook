/**
 * Qué número hay en cada sitio, qué guarda cada casilla y por dónde va la cuenta en cada paso. Las casillas se rellenan
 * aquí con las dos cuentas de `consultas-de-intervalo/fenwick`, quitar el último uno y sumarlo, y las búsquedas son las dos
 * de `consultas-de-intervalo/buscar`. No hay ninguna suma escrita a mano.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export const CUANTAS = 16;
export const BITS = 5;
/** Las primeras cifras de pi, las mismas que en `ins-intervalos`. El primero está en el sitio 1. */
const CIFRAS: readonly number[] = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3];

/** Lo que vale el uno de más a la derecha de una posición. El 0 no tiene ninguno, y da 0. */
export const ultimoUno = (posicion: number): number => posicion & -posicion;
export const hasta = (cuantas: number, desde = 1): readonly number[] =>
  Array.from({ length: Math.max(0, cuantas - desde + 1) }, (_, sitio) => desde + sitio);

/** Las casillas que se juntan para sumar los `cuantos` primeros. */
function lasQueSuman(cuantos: number): readonly number[] {
  const pasa: number[] = [];
  for (let k = cuantos; k > 0; k -= ultimoUno(k)) pasa.push(k);
  return pasa;
}
/** Las que se corrigen al cambiar el que está en `sitio`. */
function lasQueLoTienen(sitio: number, cuantas = CUANTAS): readonly number[] {
  const pasa: number[] = [];
  for (let k = sitio; k <= cuantas; k += ultimoUno(k)) pasa.push(k);
  return pasa;
}

const sumar = (cuales: readonly number[]): number => cuales.reduce((total, uno) => total + uno, 0);
/** Los números que tiene debajo cada casilla. */
export const tramoDe = (casilla: number): readonly number[] =>
  hasta(casilla, casilla - ultimoUno(casilla) + 1);
const llenas = (numeros: readonly number[]): readonly number[] =>
  numeros.map((_, sitio) => sumar(tramoDe(sitio + 1).map((uno) => numeros[uno - 1] ?? 0)));

export interface Estado {
  /** Lo que pone cada número, desde el del sitio 1. Con `null` está tapado: el árbol no los guarda. */
  readonly numeros: readonly (number | null)[];
  /** Lo que guarda cada casilla, desde la 1. */
  readonly guarda: readonly number[];
  /** Lo que se ha escrito en la casilla 0, que no debería escribirse. */
  readonly enLaCero: number | null;
  /** La posición que rodea el marco. */
  readonly mira: number;
  /** Lo que se pregunta o se cambia, y la cuenta que se lleva. Es lo que pone la tira de delante. */
  readonly pide: string;
  readonly cuenta: string;
  /** Las casillas que ha cogido. Se levantan un poco. */
  readonly cogidas: readonly number[];
  /** Cuántas veces se ha contado cada número, si es más de una. */
  readonly veces: Readonly<Record<number, number>>;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  ...{ numeros: CIFRAS, guarda: llenas(CIFRAS), enLaCero: null, mira: 13 },
  ...{ pide: 'del 1 al 13', cuenta: '', cogidas: [], veces: {}, luces: [] },
};

/* ---- Lo que se enciende ---- */

const tablas = (cuales: readonly number[]): readonly string[] =>
  cuales.map((cual) => `tabla-${String(cual)}`);
const numeros = (cuales: readonly number[]): readonly string[] =>
  cuales.map((cual) => `numero-${String(cual)}`);
const losUnosDe = (posicion: number): readonly string[] =>
  hasta(BITS - 1, 0)
    .filter((bit) => (posicion & (1 << bit)) !== 0)
    .map((bit) => `uno-${String(posicion)}-${String(bit)}`);
const elUltimoDe = (posicion: number): readonly string[] => losUnosDe(posicion).slice(0, 1);

/** Unos sumandos con sus signos, y lo que dan si hay más de uno: «31 − 2 = 29». */
function enUnaTira(sumandos: readonly number[]): string {
  const [primero = 0, ...otros] = sumandos;
  const signos = otros.map((uno) => ` ${uno < 0 ? '−' : '+'} ${String(Math.abs(uno))}`).join('');
  const da = sumar(sumandos);
  const enTexto = (uno: number): string => (uno < 0 ? `−${String(-uno)}` : String(uno));
  return otros.length === 0 ? enTexto(primero) : `${enTexto(primero)}${signos} = ${enTexto(da)}`;
}

/* ---- Los que suman ---- */

/** Lleva cogidas las `pasos` primeras casillas de las que suman los `cuantos` primeros. */
function sumando(cuantos: number, pasos: number, base: Estado = REPOSO): Estado {
  const cogidas = lasQueSuman(cuantos).slice(0, pasos);
  const mira = cogidas.at(-1) ?? cuantos;
  return {
    ...base,
    ...{ mira, cogidas, pide: `del 1 al ${String(cuantos)}` },
    cuenta: enUnaTira(cogidas.map((casilla) => base.guarda[casilla - 1] ?? 0)),
    luces: [...tablas(cogidas), ...elUltimoDe(mira), ...numeros(cogidas.flatMap(tramoDe))],
  };
}

/** Va restando 1 en lugar de quitar el último uno, y coge casillas que ya estaban dentro de otras. */
function deUnoEnUno(cogidas: readonly number[], cuenta: string): Estado {
  const tapa = cogidas.flatMap(tramoDe);
  return {
    ...REPOSO,
    ...{ mira: cogidas.at(-1) ?? 0, cogidas, cuenta },
    veces: Object.fromEntries(hasta(CUANTAS).map((uno) => [uno, tapa.filter((otro) => otro === uno).length])),
    luces: [...tablas(cogidas), ...numeros(tapa)],
  };
}

/** Del 4 al 13 no hay ningún juego de casillas. Salen de restar dos sumas. */
const TRECE = lasQueSuman(13);
const TRES = lasQueSuman(3);
const DEL_4_AL_13: Estado = { ...REPOSO, pide: 'del 4 al 13' };

/** Los números, tapados. El árbol no los tiene. */
const TAPADOS: readonly null[] = CIFRAS.map(() => null);
/** Para sacar el octavo se coge su casilla y se le quitan las que suman los siete primeros. */
const SOBRAN = [7, 6, 4] as const;
function sacando(quitadas: number): Estado {
  const fuera = SOBRAN.slice(0, quitadas);
  const queda = hasta(8).filter((uno) => !fuera.flatMap(tramoDe).includes(uno));
  const solo = queda.length === 1;
  return {
    ...{ ...REPOSO, mira: fuera.at(-1) ?? 8, cogidas: [8, ...fuera], pide: 'el octavo' },
    numeros: solo ? CIFRAS.map((uno, sitio) => (sitio === 7 ? uno : null)) : TAPADOS,
    cuenta: enUnaTira([REPOSO.guarda[7] ?? 0, ...fuera.map((casilla) => -(REPOSO.guarda[casilla - 1] ?? 0))]),
    luces: [...tablas([8, ...fuera]), ...numeros(queda)],
  };
}

/* ---- Los que cambian ---- */

/** Una lista con lo que hay en `sitio` cambiado en `cuanto`. */
const cambiada = (lista: readonly number[], sitio: number, cuanto: number): readonly number[] =>
  lista.map((uno, i) => (i === sitio - 1 ? uno + cuanto : uno));
/** El número ya ha cambiado, y se han corregido las `corregidas` primeras de las casillas que lo tienen. */
function cambiando(base: Estado, sitio: number, cuanto: number, corregidas: number): Estado {
  const cogidas = lasQueLoTienen(sitio, base.guarda.length).slice(0, corregidas);
  const mira = cogidas.at(-1) ?? sitio;
  const habia = base.guarda[mira - 1] ?? 0;
  return {
    ...{ ...base, mira, cogidas },
    pide: `el ${String(sitio)}, ${cuanto < 0 ? '−' : '+'}${String(Math.abs(cuanto))}`,
    numeros: base.numeros.map((uno, i) => (i === sitio - 1 && uno !== null ? uno + cuanto : uno)),
    guarda: cogidas.reduce((lista, casilla) => cambiada(lista, casilla, cuanto), base.guarda),
    cuenta: corregidas === 0 ? '' : enUnaTira([habia, cuanto]),
    luces: [...numeros([sitio]), ...tablas(cogidas), ...(corregidas === 0 ? [] : elUltimoDe(mira))],
  };
}
const cuantasSon = (cuantas: number): string => (cuantas === 1 ? '1 casilla' : `${String(cuantas)} casillas`);
/** Todas las que lo tienen, de una vez. */
function yCambiado(base: Estado, sitio: number, cuanto: number): Estado {
  const cogidas = lasQueLoTienen(sitio, base.guarda.length);
  return {
    ...{ ...cambiando(base, sitio, cuanto, cogidas.length), mira: sitio },
    cuenta: cuantasSon(cogidas.length),
    luces: [...numeros([sitio]), ...tablas(cogidas)],
  };
}
const CON_OTRO_PRIMERO = yCambiado(REPOSO, 1, 1);

/** Con ceros en todas partes, para apuntar solo dónde sube y dónde baja. */
const CEROS = CIFRAS.map(() => 0);
const SIN_NADA: Estado = { ...REPOSO, numeros: CEROS, guarda: CEROS, mira: 0, pide: 'todo a 0' };
const SUBE = yCambiado(SIN_NADA, 5, 1);
const SUBE_Y_BAJA = yCambiado(SUBE, 11, -1);
/** Lo que vale un sitio son todos los escalones que hay hasta él. */
const enEseSitio = (sitio: number): Estado => ({
  ...sumando(sitio, CUANTAS, SUBE_Y_BAJA),
  pide: `el ${String(sitio)}`,
  mira: sitio,
});

/** Se han metido los `metidos` primeros de una pasada, y cada casilla le ha dado lo suyo a la que la cubre. */
function llenando(metidos: number): Estado {
  const guarda = CEROS.slice();
  let sumas = 0;
  let pasaA = 0;
  for (const k of hasta(metidos)) {
    guarda[k - 1] = (guarda[k - 1] ?? 0) + (CIFRAS[k - 1] ?? 0);
    pasaA = k + ultimoUno(k);
    sumas += 1;
    if (pasaA > CUANTAS) continue;
    guarda[pasaA - 1] = (guarda[pasaA - 1] ?? 0) + (guarda[k - 1] ?? 0);
    sumas += 1;
  }
  const estas = metidos === 0 ? [] : [metidos, pasaA].filter((casilla) => casilla <= CUANTAS);
  return {
    ...{ ...REPOSO, guarda, mira: metidos, cogidas: estas, pide: 'llenar' },
    cuenta: `${String(sumas)} sumas`,
    luces: [...tablas(estas), ...numeros(tramoDe(metidos))],
  };
}

/** Con doce no están la 13, la 14, la 15 ni la 16. */
const DOCE: Estado = {
  ...REPOSO,
  ...{ numeros: CIFRAS.slice(0, 12), guarda: llenas(CIFRAS.slice(0, 12)), mira: 12, pide: 'solo doce' },
};
const DOCE_CAMBIADO = yCambiado(DOCE, 5, 3);

/** Escribir en la 0 y seguir por la que toca, que es otra vez la 0. */
const enLaCero = (vueltas: number, cuanto = 3): Estado => ({
  ...REPOSO,
  ...{ enLaCero: vueltas * cuanto, mira: 0, pide: `el 0, +${String(cuanto)}` },
  cuenta: enUnaTira([(vueltas - 1) * cuanto, cuanto]),
  luces: ['tabla-0'],
});

/* ---- Los que buscan ---- */

/** Después de probar en `mira`, está en `sitio` y le faltan los que dice la cuenta. */
function buscando(base: Estado, mira: number, sitio: number, cuenta: string): Estado {
  return {
    ...{ ...base, mira, cuenta, cogidas: lasQueSuman(sitio) },
    luces: [...tablas([mira, ...lasQueSuman(sitio)]), ...elUltimoDe(mira), ...numeros(hasta(sitio))],
  };
}
/** Se ha acabado, y el que contesta es `sitio`. */
const contesta = (base: Estado, sitio: number): Estado => ({
  ...{ ...base, mira: sitio, cuenta: `el ${String(sitio)}`, cogidas: lasQueSuman(sitio - 1) },
  luces: [...numeros([sitio])],
});
const LA_MITAD: Estado = { ...REPOSO, pide: 'hasta 40' };
/** El noveno y el décimo, a cero. Hasta el 8, hasta el 9 y hasta el 10 se lleva lo mismo. */
const CON_CEROS = CIFRAS.map((uno, sitio) => (sitio === 8 || sitio === 9 ? 0 : uno));
const DOS_CEROS: Estado = {
  ...REPOSO,
  ...{ numeros: CON_CEROS, guarda: llenas(CON_CEROS), mira: 0, pide: 'hasta 31' },
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'sumar-trece': [
    { ...REPOSO, luces: losUnosDe(13) },
    ...[1, 2, 3].map((pasos) => sumando(13, pasos)),
    { ...sumando(13, 3), mira: 0 },
  ],
  'sumar-doce': [sumando(12, 1), sumando(12, 2)],
  'quince-y-dieciseis': [sumando(16, 1), ...[1, 2, 3, 4].map((pasos) => sumando(15, pasos))],
  'un-tramo': [
    { ...DEL_4_AL_13, luces: numeros(hasta(13, 4)) },
    {
      ...DEL_4_AL_13,
      cogidas: TRECE,
      cuenta: '61',
      luces: [...tablas(TRECE), ...numeros(hasta(13))],
    },
    {
      ...{ ...DEL_4_AL_13, cogidas: [...TRECE, ...TRES], mira: 3, cuenta: enUnaTira([61, -8]) },
      luces: [...tablas([...TRECE, ...TRES]), ...numeros(hasta(13, 4))],
    },
  ],
  'uno-suelto': [0, 1, 2, 3].map(sacando),
  'de-uno-en-uno': [
    deUnoEnUno([13], '9'),
    deUnoEnUno([13, 12], '9 + 21 = 30'),
    deUnoEnUno([13, 12, 11], '30 + 5 = 35'),
    deUnoEnUno(hasta(13).toReversed(), '120'),
  ],
  'cambiar-el-cinco': [0, 1, 2, 3, 4].map((corregidas) => cambiando(REPOSO, 5, 3, corregidas)),
  'el-que-mas-toca': [CON_OTRO_PRIMERO, yCambiado(CON_OTRO_PRIMERO, 16, 1)],
  llenar: [0, 1, 2, 4, 8, 16].map(llenando),
  'un-tramo-de-golpe': [SIN_NADA, SUBE, SUBE_Y_BAJA, enEseSitio(9), enEseSitio(13)],
  'doce-casillas': [DOCE, DOCE_CAMBIADO, sumando(12, 2, { ...DOCE_CAMBIADO, cogidas: [] })],
  'la-casilla-cero': [
    { ...REPOSO, mira: 0, pide: 'ninguno', cuenta: '0' },
    enLaCero(1),
    enLaCero(2),
    enLaCero(3),
  ],
  'buscar-la-mitad': [
    buscando(LA_MITAD, 8, 8, enUnaTira([40, -31])),
    buscando(LA_MITAD, 12, 8, 'faltan 9'),
    buscando(LA_MITAD, 10, 10, enUnaTira([9, -8])),
    buscando(LA_MITAD, 11, 10, 'falta 1'),
    contesta(LA_MITAD, 11),
  ],
  'con-dos-ceros': [
    { ...DOS_CEROS, luces: [...numeros([9, 10]), ...tablas([9, 10, 12, 16])] },
    buscando(DOS_CEROS, 8, 8, enUnaTira([31, -31])),
    buscando(DOS_CEROS, 10, 10, '0 − 0 = 0'),
    contesta(DOS_CEROS, 10),
    buscando(DOS_CEROS, 4, 4, enUnaTira([31, -9])),
    buscando(DOS_CEROS, 6, 6, enUnaTira([22, -14])),
    buscando(DOS_CEROS, 7, 7, enUnaTira([8, -2])),
    contesta(DOS_CEROS, 8),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
