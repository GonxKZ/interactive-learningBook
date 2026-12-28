/**
 * Una lista enlazada barajada, cada vez más larga, y lo que cuesta un salto según dónde esté cada línea.
 *
 * No recorre la lista. Un círculo que se repite siempre igual, con reemplazo LRU, tiene un final fácil de
 * calcular: si a un conjunto le tocan más líneas que vías, fallan todas las suyas, y si no, aciertan todas.
 * Basta con contar cuántas le tocan a cada uno. Las que fallan pasan a la caché siguiente y allí se repite
 * la cuenta. Como las líneas de una página van seguidas, corren todas la misma suerte, y se cuentan páginas.
 * Las pruebas comprueban que sale lo mismo que con el motor de caché de los laboratorios.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';

export interface Cache {
  readonly kib: number;
  readonly vias: number;
  /** Lo que tarda un dato que está en ella, contado desde que se pide. */
  readonly ciclos: number;
}

export interface Tlb {
  readonly entradas: number;
  /** Lo que se tarda de más si la traducción no está. */
  readonly ciclos: number;
}

export interface Configuracion {
  /** De la más cercana al núcleo a la más lejana. */
  readonly caches: readonly Cache[];
  /** Lo que tarda un dato que no está en ninguna caché, en ciclos. */
  readonly memoria: number;
  readonly tlb: Tlb | null;
  /** Tamaño de las páginas, en KiB. */
  readonly pagina: 4 | 2048;
  /** De ella sale en qué sitio de la memoria cae cada página. */
  readonly semilla: number;
}

export interface Medida {
  readonly kib: number;
  /** Cuántas líneas de la lista sirve cada caché y, al final, cuántas la memoria. */
  readonly servidas: readonly number[];
  /** Parte de los saltos que no encuentra su traducción en la TLB, de 0 a 1. */
  readonly sinTraduccion: number;
  /** Lo que cuesta un salto, de media. */
  readonly ciclos: number;
}

export interface Estado extends Configuracion {
  readonly medidas: readonly (Medida | null)[];
  /** El último tamaño que se ha medido. */
  readonly ultima: number | null;
}

export type Accion =
  | { readonly tipo: 'medir'; readonly kib: number }
  | { readonly tipo: 'poner-cache'; readonly nivel: number; readonly cache: Cache }
  | { readonly tipo: 'quitar-cache'; readonly nivel: number }
  | { readonly tipo: 'poner-memoria'; readonly ciclos: number }
  | { readonly tipo: 'poner-pagina'; readonly kib: Configuracion['pagina'] }
  | { readonly tipo: 'poner-tlb'; readonly tlb: Tlb | null };

export type Suceso =
  | { readonly tipo: 'medida'; readonly medida: Medida; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'otra-maquina'; readonly cambio: string; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

/** De 4 KiB a 16 MiB, cada una el doble que la anterior. */
export const TAMANOS: readonly number[] = Array.from({ length: 13 }, (_, doble) => 4 * 2 ** doble);

const BYTES_POR_LINEA = 64;
const LINEAS_POR_KIB = 1024 / BYTES_POR_LINEA;
const MAS_CACHES = 3;
const MAYOR = 16_384;

/** Las páginas caben en una memoria de 4 GiB. */
const BITS_DE_LA_MEMORIA = 32;

/**
 * Baraja los números de `bits` bits sin repetir ninguno. Multiplicar por un impar y mezclar los bits altos
 * con los bajos se pueden deshacer, así que dos números distintos no acaban nunca en el mismo.
 */
function barajar(numero: number, bits: number, semilla: number): number {
  const mascara = 2 ** bits - 1;
  let n = (numero + semilla) & mascara;
  for (const impar of [0x9e3779b1, 0x85ebca77, 0xc2b2ae3d]) {
    n = Math.imul(n, impar) & mascara;
    n ^= n >>> Math.ceil(bits / 2);
  }
  return n;
}

/** Dirección en la memoria de una línea de la lista, contando las líneas en el orden en que se guardaron. */
export function direccionDeLinea({ pagina, semilla }: Configuracion, linea: number): number {
  const bytes = pagina * 1024;
  const lineas = bytes / BYTES_POR_LINEA;
  const bits = BITS_DE_LA_MEMORIA - Math.log2(bytes);
  return barajar(Math.floor(linea / lineas), bits, semilla) * bytes + (linea % lineas) * BYTES_POR_LINEA;
}

const conjuntosDe = ({ kib, vias }: Cache): number => (kib * LINEAS_POR_KIB) / vias;

/** Los trozos que fallan siempre en una caché, si cada uno son `lineas` seguidas. Todo son potencias de dos. */
function losQueFallan(cache: Cache, lineas: number, trozos: readonly number[]): readonly number[] {
  const conjuntos = conjuntosDe(cache);
  // Un trozo largo da varias vueltas a los conjuntos. Uno corto solo ocupa unos cuantos, y comparte sitio con
  // los que empiezan en el mismo.
  const vueltas = Math.max(1, lineas / conjuntos);
  const comienzos = Math.max(1, conjuntos / lineas);
  const tocan = new Uint32Array(comienzos);
  for (const trozo of trozos) tocan[trozo % comienzos] = (tocan[trozo % comienzos] ?? 0) + vueltas;
  return trozos.filter((trozo) => (tocan[trozo % comienzos] ?? 0) > cache.vias);
}

function calcular(maquina: Configuracion, kib: number): Medida {
  // Cada trozo es una página o, si la lista no la llena, la lista entera.
  const mide = Math.min(kib, maquina.pagina);
  const lineas = mide * LINEAS_POR_KIB;
  let quedan: readonly number[] = Array.from(
    { length: kib / mide },
    (_, trozo) => direccionDeLinea(maquina, trozo * lineas) / (lineas * BYTES_POR_LINEA),
  );
  const servidas: number[] = [];
  let suma = 0;
  for (const cache of maquina.caches) {
    const fallan = losQueFallan(cache, lineas, quedan);
    const aciertan = (quedan.length - fallan.length) * lineas;
    servidas.push(aciertan);
    suma += aciertan * cache.ciclos;
    quedan = fallan;
  }
  servidas.push(quedan.length * lineas);
  suma += quedan.length * lineas * maquina.memoria;
  // Saltando al azar entre muchas páginas, la que toca está en la TLB tantas veces como quepan en ella.
  const { entradas, ciclos } = maquina.tlb ?? { entradas: Infinity, ciclos: 0 };
  const sinTraduccion = Math.max(0, 1 - entradas / Math.ceil(kib / maquina.pagina));
  return {
    kib,
    servidas,
    sinTraduccion,
    ciclos: suma / (kib * LINEAS_POR_KIB) + sinTraduccion * ciclos,
  };
}

const iniciar = (configuracion: Configuracion): Estado => ({
  ...configuracion,
  medidas: TAMANOS.map(() => null),
  ultima: null,
});

export const medidaDe = ({ medidas }: Estado, kib: number): Medida | null =>
  medidas[TAMANOS.indexOf(kib)] ?? null;

const noProcede = (estado: Estado, motivo: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...piezas(ahora), ...TAMANOS.map(dePunto)].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function otraMaquina(antes: Estado, cambio: string, con: Partial<Configuracion>): Transicion<Estado, Suceso> {
  const estado = iniciar({ ...antes, ...con });
  return { estado, sucesos: [{ tipo: 'otra-maquina', cambio, piezas: cambiadas(antes, estado) }] };
}

const esPotenciaDeDos = (n: number): boolean => n >= 1 && Number.isInteger(Math.log2(n));

const defectoDeCiclos = (ciclos: number): string | null =>
  Number.isInteger(ciclos) && ciclos >= 1 ? null : 'Contestar cuesta por lo menos un ciclo.';

function defectoDeCache({ kib, vias, ciclos }: Cache): string | null {
  if (!esPotenciaDeDos(kib)) return 'Aquí el tamaño es una potencia de dos de KiB.';
  if (kib > MAYOR) return 'Aquí la mayor es de 16 MiB, lo mismo que la lista más larga.';
  if (!esPotenciaDeDos(vias) || vias > kib * LINEAS_POR_KIB)
    return 'Aquí las vías son una potencia de dos, y no puede haber más vías que líneas.';
  return defectoDeCiclos(ciclos);
}

function medir(estado: Estado, kib: number): Transicion<Estado, Suceso> {
  const cual = TAMANOS.indexOf(kib);
  if (cual === -1) return noProcede(estado, 'Ese tamaño no es de los que se miden.');
  const medida = calcular(estado, kib);
  const siguiente: Estado = { ...estado, medidas: estado.medidas.with(cual, medida), ultima: kib };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'medida', medida, piezas: cambiadas(estado, siguiente) }],
  };
}

function ponerCache(estado: Estado, nivel: number, cache: Cache): Transicion<Estado, Suceso> {
  const defecto = defectoDeCache(cache);
  if (defecto !== null) return noProcede(estado, defecto);
  const { caches } = estado;
  if (nivel === caches.length && nivel < MAS_CACHES)
    return otraMaquina(estado, `Hay una ${nombreDe(nivel)} de ${tamano(cache.kib)}.`, {
      caches: [...caches, cache],
    });
  if (caches[nivel] === undefined)
    return noProcede(estado, 'Las cachés van seguidas, sin dejar un hueco, y aquí caben tres.');
  return otraMaquina(estado, `La ${nombreDe(nivel)} mide ahora ${tamano(cache.kib)}.`, {
    caches: caches.with(nivel, cache),
  });
}

function quitarCache(estado: Estado, nivel: number): Transicion<Estado, Suceso> {
  if (estado.caches[nivel] === undefined) return noProcede(estado, 'No hay ninguna caché en ese sitio.');
  if (estado.caches.length === 1)
    return noProcede(estado, 'Es la única que queda, y hace falta al menos una.');
  return otraMaquina(estado, `Se quita la ${nombreDe(nivel)}. Las de detrás suben un puesto.`, {
    caches: estado.caches.filter((_, cual) => cual !== nivel),
  });
}

function ponerMemoria(estado: Estado, ciclos: number): Transicion<Estado, Suceso> {
  const defecto = defectoDeCiclos(ciclos);
  return defecto === null
    ? otraMaquina(estado, `La memoria tarda ahora ${enCiclos(ciclos)}.`, { memoria: ciclos })
    : noProcede(estado, defecto);
}

function ponerTlb(estado: Estado, tlb: Tlb | null): Transicion<Estado, Suceso> {
  if (tlb === null) return otraMaquina(estado, 'Ya no hay TLB, y traducir sale gratis.', { tlb });
  if (!Number.isInteger(tlb.entradas) || tlb.entradas < 1)
    return noProcede(estado, 'Una TLB tiene por lo menos una entrada.');
  const defecto = defectoDeCiclos(tlb.ciclos);
  return defecto === null
    ? otraMaquina(estado, `En la TLB caben ahora ${numeroEscrito(tlb.entradas)} traducciones.`, { tlb })
    : noProcede(estado, defecto);
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'medir':
      return medir(estado, accion.kib);
    case 'poner-cache':
      return ponerCache(estado, accion.nivel, accion.cache);
    case 'quitar-cache':
      return quitarCache(estado, accion.nivel);
    case 'poner-memoria':
      return ponerMemoria(estado, accion.ciclos);
    case 'poner-pagina':
      return otraMaquina(estado, `Las páginas miden ahora ${tamano(accion.kib)}.`, { pagina: accion.kib });
    case 'poner-tlb':
      return ponerTlb(estado, accion.tlb);
  }
}

function siguiente({ medidas }: Estado): Accion | null {
  const kib = TAMANOS[medidas.indexOf(null)];
  return kib === undefined ? null : { tipo: 'medir', kib };
}

export const conUnDecimal = escritor({ maximumFractionDigits: 1 });

export const nombreDe = (nivel: number): string => `L${nivel + 1}`;

export const tamano = (kib: number): string =>
  kib < 1024 ? `${kib} KiB` : `${conUnDecimal(kib / 1024)} MiB`;

export const enCiclos = (ciclos: number): string => {
  const escritos = conUnDecimal(ciclos);
  return `${escritos} ${escritos === '1' ? 'ciclo' : 'ciclos'}`;
};

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'medir':
      return `Da vueltas a una lista de ${tamano(accion.kib)}`;
    case 'poner-cache':
      return `Pone una ${nombreDe(accion.nivel)} de ${tamano(accion.cache.kib)}`;
    case 'quitar-cache':
      return `Quita la ${nombreDe(accion.nivel)}`;
    case 'poner-memoria':
      return `Pone la memoria a ${enCiclos(accion.ciclos)}`;
    case 'poner-pagina':
      return `Usa páginas de ${tamano(accion.kib)}`;
    case 'poner-tlb':
      return accion.tlb === null
        ? 'Quita la TLB'
        : `Pone una TLB de ${numeroEscrito(accion.tlb.entradas)} entradas`;
  }
}

/** Cuántas de cada cien, sin decir que son cero ni que son todas cuando no lo son. */
function deCadaCien(parte: number): string {
  if (parte * 100 < 1) return 'menos de una';
  return parte * 100 > 99 ? 'más de 99' : String(Math.round(parte * 100));
}

/** Quién sirve cada línea: «De cada cien líneas, la L1 sirve 52 y la L2, 48». */
function procedencia({ servidas, kib }: Medida): string {
  const pisos = servidas.flatMap((cuantas, piso) => {
    const nombre = piso === servidas.length - 1 ? 'la memoria' : `la ${nombreDe(piso)}`;
    return cuantas === 0 ? [] : [{ nombre, sirve: deCadaCien(cuantas / (kib * LINEAS_POR_KIB)) }];
  });
  const [primero, ...resto] = pisos;
  const ultimo = resto.at(-1);
  if (primero === undefined || ultimo === undefined)
    return `Todas las líneas salen de ${primero?.nombre ?? 'la memoria'}.`;
  const enMedio = resto.slice(0, -1).map(({ nombre, sirve }) => `; ${nombre}, ${sirve}`);
  const coma = enMedio.length === 0 ? '' : ',';
  return `De cada cien líneas, ${primero.nombre} sirve ${primero.sirve}${enMedio.join('')}${coma} y ${ultimo.nombre}, ${ultimo.sirve}.`;
}

function narrarMedida(medida: Medida): string {
  const cuesta = `Con una lista de ${tamano(medida.kib)}, un salto cuesta ${enCiclos(medida.ciclos)}.`;
  return [
    cuesta,
    procedencia(medida),
    ...(medida.sinTraduccion === 0
      ? []
      : [`Y de cada cien saltos, a ${deCadaCien(medida.sinTraduccion)} les falta la traducción en la TLB.`]),
  ].join(' ');
}

const dePunto = (kib: number): IdPieza => `punto/${kib}`;
const deCache = (nivel: number): IdPieza => `cache/${nivel}`;

function examinarCache(estado: Estado, nivel: number): PiezaViva | null {
  const cache = estado.caches[nivel];
  if (cache === undefined) return null;
  const servidas = estado.ultima === null ? null : medidaDe(estado, estado.ultima)?.servidas[nivel];
  return {
    id: deCache(nivel),
    padre: null,
    nombre: nombreDe(nivel),
    valor: tamano(cache.kib),
    explicacion:
      servidas === null || servidas === undefined
        ? 'Todavía no se ha medido nada con ella.'
        : servidas === 0
          ? 'De la última lista no sirve ninguna línea.'
          : `En cada vuelta a la última lista sirve ${numeroEscrito(servidas)} líneas.`,
    cifras: [
      { nombre: 'Contesta en', valor: enCiclos(cache.ciclos), categoria: 'ilustracion' },
      { nombre: 'Vías', valor: numeroEscrito(cache.vias), categoria: 'ilustracion' },
      { nombre: 'Conjuntos', valor: numeroEscrito(conjuntosDe(cache)), categoria: 'ilustracion' },
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'espera',
        hacia: nivel + 1 < estado.caches.length ? deCache(nivel + 1) : 'memoria',
        explicacion: 'Lo que no tiene se lo pide a la siguiente.',
      },
    ],
  };
}

function examinarPunto(estado: Estado, kib: number): PiezaViva | null {
  if (!TAMANOS.includes(kib)) return null;
  const medida = medidaDe(estado, kib);
  return {
    id: dePunto(kib),
    padre: 'curva',
    nombre: `Lista de ${tamano(kib)}`,
    valor: medida === null ? 'sin medir' : enCiclos(medida.ciclos),
    explicacion:
      medida === null ? 'Todavía no se ha recorrido una lista de este tamaño.' : procedencia(medida),
    partes: [],
    relaciones: [],
  };
}

function examinarGrupo(estado: Estado, id: IdPieza): PiezaViva | null {
  const comun = { id, padre: null, partes: [], relaciones: [] };
  const { memoria, tlb, pagina, medidas } = estado;
  if (id === 'memoria')
    return {
      ...comun,
      nombre: 'La memoria',
      valor: enCiclos(memoria),
      explicacion: 'Tiene todas las líneas. Lo que no está en ninguna caché se paga entero.',
    };
  if (id === 'tlb' && tlb !== null)
    return {
      ...comun,
      nombre: 'La TLB',
      valor: `${numeroEscrito(tlb.entradas)} entradas`,
      explicacion: `Con páginas de ${tamano(pagina)} cubre ${tamano(tlb.entradas * pagina)}. En una lista mayor, a algunos saltos les falta la traducción y cuestan ${enCiclos(tlb.ciclos)} más.`,
    };
  if (id === 'curva')
    return {
      ...comun,
      nombre: 'La curva',
      valor: `${medidas.filter((medida) => medida !== null).length} de ${TAMANOS.length} medidas`,
      explicacion:
        'Lo que cuesta un salto según lo que ocupa la lista. Cada escalón es algo que se ha llenado: una caché o la TLB.',
      partes: TAMANOS.map(dePunto),
    };
  return null;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo = '', cual] = id.split('/');
  if (cual === undefined) return examinarGrupo(estado, id);
  if (!/^\d+$/u.test(cual)) return null;
  if (grupo === 'cache') return examinarCache(estado, Number(cual));
  return grupo === 'punto' ? examinarPunto(estado, Number(cual)) : null;
}

const piezas = ({ caches, tlb }: Estado): readonly IdPieza[] => [
  ...caches.map((_, nivel) => deCache(nivel)),
  'memoria',
  ...(tlb === null ? [] : ['tlb']),
  'curva',
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-curva-de-latencias',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'medida':
        return { texto: narrarMedida(suceso.medida), piezas: suceso.piezas };
      case 'otra-maquina':
        return {
          texto: `${suceso.cambio} Lo que se había medido era de otra máquina, y se borra.`,
          piezas: suceso.piezas,
        };
      case 'no-procede':
        return { texto: suceso.motivo };
    }
  },
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada línea de la lista la sirve un solo piso',
      seCumple: ({ medidas }) =>
        medidas.every(
          (medida) =>
            medida === null ||
            medida.servidas.reduce((suma, cuantas) => suma + cuantas, 0) === medida.kib * LINEAS_POR_KIB,
        ),
    },
    {
      nombre: 'un salto no cuesta menos que el piso más rápido ni más que el más lento con su traducción',
      seCumple: ({ medidas, caches, memoria, tlb }) => {
        const pisos = [...caches.map(({ ciclos }) => ciclos), memoria];
        const margen = 1e-9;
        return medidas.every(
          (medida) =>
            medida === null ||
            (medida.ciclos >= Math.min(...pisos) - margen &&
              medida.ciclos <= Math.max(...pisos) + (tlb?.ciclos ?? 0) + margen),
        );
      },
    },
  ],
};
