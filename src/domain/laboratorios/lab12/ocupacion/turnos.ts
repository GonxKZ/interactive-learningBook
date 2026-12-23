/**
 * Un SM trabajando, ciclo a ciclo.
 *
 * Cada hilo guarda en registros una tabla de resultados, y en cada paso le suma algo a cada uno. En un producto de
 * matrices, lo que suma es el producto de un número de A por uno de B, que antes hay que leer de la memoria
 * compartida: uno de A por fila de la tabla y uno de B por columna. Los números de un paso se piden mientras se
 * hacen las cuentas del anterior, que es como lo ordena el compilador. Si no hay registros para toda la tabla,
 * algunos resultados se recuperan en cada paso y se vuelven a guardar. Van a la memoria de la tarjeta, y vuelven de la
 * caché por el mismo camino que lo que se lee de la compartida.
 *
 * En cada ciclo, el planificador de cada parte del SM mira qué warps suyos tienen lista su próxima instrucción y lanza
 * la del bloque que entró antes. Si todos están esperando un dato, ese ciclo se pierde. Un warp lanza sus instrucciones
 * en orden. Cada bloque pone un warp en cada parte, así que no hace falta decidir entre dos del mismo. El bloque que no
 * cabe espera fuera a que acabe otro.
 */

/** Lo que tarda cada cosa en esta GPU, en ciclos. */
export interface Tiempos {
  /** Desde que se lanza una multiplicación con suma hasta que otra puede usar su resultado. */
  readonly cuenta: number;
  /** Desde que la memoria atiende una lectura hasta que se puede usar el dato. */
  readonly lectura: number;
  /** Cada cuánto empieza la memoria a atender lo que pide un warp: un número, o un resultado que no cabía. */
  readonly traer: number;
  /** Lo que la ocupa guardar un resultado que no cabe en los registros, que tiene que salir del SM. */
  readonly guardar: number;
  /** Ciclos de trabajo que puede tener pendientes la memoria. Con más, no admite otra petición. */
  readonly cola: number;
}

/** El trabajo de cada warp. */
export interface Trabajo {
  /** Filas y columnas de la tabla de resultados de cada hilo. Cada uno es una cadena de cuentas. */
  readonly filas: number;
  readonly columnas: number;
  /** Si en cada paso hay que leer los números que se multiplican. */
  readonly lee: boolean;
  /** Resultados que no caben en los registros: van y vienen de la memoria en cada paso. */
  readonly derramados: number;
  readonly pasos: number;
}

/** Lo que se le manda a un SM. */
export interface Encargo {
  readonly trabajo: Trabajo;
  /** Bloques que tiene que hacer, de cuatro warps cada uno. */
  readonly bloques: number;
  /** Los que caben a la vez. */
  readonly caben: number;
}

/** Cuántos números lee un warp para cada paso. */
export const lecturasDe = ({ filas, columnas, lee }: Trabajo): number => (lee ? filas + columnas : 0);

export type Clase = 'lee' | 'recupera' | 'cuenta' | 'guarda';

export interface Instruccion {
  readonly clase: Clase;
  /** El paso para el que trabaja. Una lectura puede ser del paso siguiente al que se está calculando. */
  readonly paso: number;
  /** Cuál de los números leídos, o cuál de los resultados de la tabla, por filas. */
  readonly cual: number;
}

function escribir(trabajo: Trabajo): readonly Instruccion[] {
  const { filas, columnas, derramados, pasos } = trabajo;
  const [cuentas, lecturas] = [filas * columnas, lecturasDe(trabajo)];
  const todas = (clase: Clase, paso: number, cuantas: number, desde = 0): Instruccion[] =>
    Array.from({ length: cuantas }, (_, n) => ({ clase, paso, cual: desde + n }));
  const elPaso = (paso: number): Instruccion[] => {
    const queLeer = paso + 1 < pasos ? lecturas : 0;
    return [
      ...todas('recupera', paso, derramados, cuentas - derramados),
      ...todas('cuenta', paso, cuentas).flatMap((una) => {
        // Las lecturas se reparten entre las cuentas, para que ni unas ni otras tengan que esperar.
        const [antes, ahora] = [una.cual, una.cual + 1].map((n) => Math.floor((n * queLeer) / cuentas));
        return [una, ...todas('lee', paso + 1, (ahora ?? 0) - (antes ?? 0), antes)];
      }),
      ...todas('guarda', paso, derramados, cuentas - derramados),
    ];
  };
  return [...todas('lee', 0, lecturas), ...Array.from({ length: pasos }, (_, paso) => elPaso(paso)).flat()];
}

const ESCRITAS = new Map<string, readonly Instruccion[]>();

/** Todo lo que lanza un warp, en orden. Es lo mismo para todos los warps de un kernel, así que se escribe una vez. */
export function instruccionesDe(trabajo: Trabajo): readonly Instruccion[] {
  const { filas, columnas, lee, derramados, pasos } = trabajo;
  const clave = [filas, columnas, lee, derramados, pasos].join(' ');
  const suyas = ESCRITAS.get(clave) ?? escribir(trabajo);
  ESCRITAS.set(clave, suyas);
  return suyas;
}

export interface Warp {
  /** Cuántas instrucciones ha lanzado ya. */
  readonly lanzadas: number;
  /** En qué ciclo estará listo cada número leído: los de los pasos pares y después los de los impares. */
  readonly leidos: readonly number[];
  /** En qué ciclo estará listo cada resultado de la tabla. */
  readonly tabla: readonly number[];
}

/**
 * Lo que puede tener parado a un warp: un dato que viene de la memoria, el resultado de su cuenta anterior, o que la
 * memoria no admita más peticiones.
 */
export type Espera = 'lectura' | 'cuenta' | 'cola';

/** Lo que ha hecho una parte del SM en un ciclo: lanzar una instrucción de un warp, o esperar a algo. */
export type Turno = { readonly warp: number; readonly clase: Clase } | { readonly espera: Espera | 'nadie' };

/** Los ciclos de una parte del SM, según lo que ha hecho en ellos. */
export type Ciclos = Readonly<Record<'lanza' | Espera | 'nadie', number>>;

export interface EnMarcha {
  readonly ciclo: number;
  /** Todos los warps, también los que esperan fuera. El warp `n` es del bloque `n / 4` y va a la parte `n mod 4`. */
  readonly warps: readonly Warp[];
  /** Los bloques que han entrado hasta ahora. Entran por orden. */
  readonly entrados: number;
  /** En qué ciclo ha acabado cada bloque, o `null` si no ha acabado. */
  readonly acaban: readonly (number | null)[];
  /** Ciclo en el que la memoria queda libre para atender otra petición. */
  readonly memoriaLibre: number;
  /** La parte que tiene preferencia para pedirle algo. Se la van pasando. */
  readonly preferente: number;
  readonly lanzadas: Readonly<Record<Clase, number>>;
  readonly partes: readonly Ciclos[];
  /** Lo que han hecho las cuatro partes en los últimos ciclos. */
  readonly ultimos: readonly (readonly Turno[])[];
}

/**
 * Lo que mide `pruebas/lab12/ocupacion/tiempos.cu` en la GPU de la máquina del libro, salvo dos valores. Guardar
 * cuesta 4 ciclos con un SM trabajando y unos 10 con los 36 a la vez: 7,5 es con lo que tardan lo mismo que en la tarjeta
 * los kernels que guardan. La cola no se puede ver desde un programa, y se ha elegido igual.
 */
export const TIEMPOS: Tiempos = {
  cuenta: 4,
  lectura: 24,
  traer: 2,
  guardar: 7.5,
  cola: 24,
};

const ESPERAS: Readonly<Record<Espera | 'nadie', Turno>> = {
  cuenta: { espera: 'cuenta' },
  lectura: { espera: 'lectura' },
  cola: { espera: 'cola' },
  nadie: { espera: 'nadie' },
};

export const PARTES = 4;
/** Ciclos que se recuerdan para poder enseñarlos. */
export const RECUERDA = 48;

const veces = <T>(cuantas: number, hacer: (n: number) => T): readonly T[] =>
  Array.from({ length: cuantas }, (_, n) => hacer(n));

export const empezar = ({ trabajo, bloques, caben }: Encargo): EnMarcha => ({
  ciclo: 0,
  warps: veces(bloques * PARTES, () => ({
    lanzadas: 0,
    leidos: veces(2 * lecturasDe(trabajo), () => 0),
    tabla: veces(trabajo.filas * trabajo.columnas, () => 0),
  })),
  entrados: Math.min(bloques, caben),
  acaban: veces(bloques, () => null),
  memoriaLibre: 0,
  preferente: 0,
  lanzadas: { lee: 0, recupera: 0, cuenta: 0, guarda: 0 },
  partes: veces(PARTES, () => ({ lanza: 0, lectura: 0, cuenta: 0, cola: 0, nadie: 0 })),
  ultimos: [],
});

/** ¿Han acabado todos los bloques? */
export const haAcabado = ({ acaban }: EnMarcha): boolean => acaban.every((ciclo) => ciclo !== null);

/** Lo próximo que va a lanzar un warp, desde qué ciclo puede y a qué espera. `null` si ha acabado. */
export function proxima(
  { warps, memoriaLibre }: EnMarcha,
  trabajo: Trabajo,
  { cola }: Tiempos,
  n: number,
): { readonly instruccion: Instruccion; readonly en: number; readonly por: Espera } | null {
  const warp = warps[n];
  const instruccion = warp && instruccionesDe(trabajo)[warp.lanzadas];
  if (warp === undefined || instruccion === undefined) return null;
  return { instruccion, ...listo(warp, instruccion, trabajo, memoriaLibre - cola) };
}

/** Desde qué ciclo está lo que necesita una instrucción, sin contar con la cola de la memoria. */
function cuandoEsta({ leidos, tabla }: Warp, { clase, paso, cual }: Instruccion, trabajo: Trabajo): number {
  if (clase === 'lee' || clase === 'recupera') return 0;
  const anterior = tabla[cual] ?? 0;
  if (clase === 'guarda' || !trabajo.lee) return anterior;
  return Math.max(anterior, datosDe(leidos, paso, cual, trabajo));
}

/** Cuándo llega el último de los dos números que se multiplican en una cuenta. */
function datosDe(
  leidos: readonly number[],
  paso: number,
  cual: number,
  { filas, columnas }: Trabajo,
): number {
  const suyos = (paso % 2) * (filas + columnas);
  return Math.max(
    leidos[suyos + Math.floor(cual / columnas)] ?? 0,
    leidos[suyos + filas + (cual % columnas)] ?? 0,
  );
}

/** Desde qué ciclo se puede lanzar una instrucción, y qué es lo último que espera. */
function listo(
  warp: Warp,
  instruccion: Instruccion,
  trabajo: Trabajo,
  /** Desde qué ciclo admite la memoria otra petición. */
  admite: number,
): { readonly en: number; readonly por: Espera } {
  const { clase, paso, cual } = instruccion;
  const en = cuandoEsta(warp, instruccion, trabajo);
  if (clase !== 'cuenta') return en > admite ? { en, por: 'cuenta' } : { en: admite, por: 'cola' };
  // Un resultado que no cabe en los registros se acaba de recuperar: se espera a la memoria.
  const derramado = cual >= trabajo.filas * trabajo.columnas - trabajo.derramados;
  const esperaDatos = trabajo.lee && datosDe(warp.leidos, paso, cual, trabajo) === en;
  return { en, por: derramado || esperaDatos ? 'lectura' : 'cuenta' };
}

/** Hasta dónde se deja correr el SM: unos ciclos, hasta que acabe algún bloque, o hasta que no quede ninguno. */
export type Hasta = number | 'un-bloque' | 'el-final';

export function seguir(sm: EnMarcha, { trabajo }: Encargo, tiempos: Tiempos, hasta: Hasta): EnMarcha {
  const instrucciones = instruccionesDe(trabajo);
  const lecturas = lecturasDe(trabajo);
  const warps = sm.warps.map((warp) => ({ ...warp, leidos: [...warp.leidos], tabla: [...warp.tabla] }));
  const lanzadas = { ...sm.lanzadas };
  const partes = sm.partes.map((suyos) => ({ ...suyos }));
  const acaban = [...sm.acaban];
  const ultimos: (readonly Turno[])[] = [];
  let { ciclo, memoriaLibre, preferente, entrados } = sm;
  /** Bloques que han acabado en este ciclo. */
  let recientes = 0;
  /** Si todas las partes esperan, el primer ciclo en el que alguna podrá lanzar algo. */
  let despierta = Number.POSITIVE_INFINITY;

  // Lo que espera cada warp solo cambia cuando lanza algo, salvo el sitio en la cola, que cambia para todos a la vez.
  const pide = new Uint8Array(warps.length);
  const hecho = new Float64Array(warps.length);
  const mirar = (n: number, warp: Warp): void => {
    const suya = instrucciones[warp.lanzadas];
    pide[n] = suya === undefined || suya.clase === 'cuenta' ? 0 : 1;
    hecho[n] = suya === undefined ? Number.POSITIVE_INFINITY : cuandoEsta(warp, suya, trabajo);
  };
  warps.forEach((warp, n) => {
    mirar(n, warp);
  });

  const pedir = (cada: number): number => {
    const atendida = Math.max(ciclo, memoriaLibre);
    memoriaLibre = atendida + cada;
    return atendida + tiempos.lectura;
  };

  const lanzar = (n: number, warp: (typeof warps)[number], { clase, paso, cual }: Instruccion): void => {
    if (clase === 'lee') warp.leidos[(paso % 2) * lecturas + cual] = pedir(tiempos.traer);
    else if (clase === 'recupera') warp.tabla[cual] = pedir(tiempos.traer);
    else if (clase === 'cuenta') warp.tabla[cual] = ciclo + tiempos.cuenta;
    else pedir(tiempos.guardar);
    lanzadas[clase] += 1;
    warp.lanzadas += 1;
    mirar(n, warp);
    if (warp.lanzadas < instrucciones.length) return;
    const bloque = Math.floor(n / PARTES);
    const suyos = warps.slice(bloque * PARTES, (bloque + 1) * PARTES);
    if (suyos.every((uno) => uno.lanzadas === instrucciones.length)) {
      acaban[bloque] = ciclo + 1;
      recientes += 1;
    }
  };

  /** Qué espera una parte en la que ningún warp puede lanzar nada. */
  const loQueEspera = (parte: number): Turno => {
    const admite = memoriaLibre - tiempos.cola;
    let primero = -1;
    let cuanto = Number.POSITIVE_INFINITY;
    for (let n = parte; n < entrados * PARTES; n += PARTES) {
      const suyo = hecho[n] ?? 0;
      const en = pide[n] === 1 && suyo < admite ? admite : suyo;
      if (en < cuanto) [primero, cuanto] = [n, en];
    }
    despierta = Math.min(despierta, cuanto);
    const warp = warps[primero];
    const suya = warp && instrucciones[warp.lanzadas];
    if (warp === undefined || suya === undefined) return ESPERAS.nadie;
    return ESPERAS[listo(warp, suya, trabajo, admite).por];
  };

  /** De los warps de una parte que tienen algo listo, el del bloque que entró antes. */
  const turnoDe = (parte: number): Turno => {
    const cerrada = memoriaLibre - tiempos.cola > ciclo;
    for (let n = parte; n < entrados * PARTES; n += PARTES) {
      if ((hecho[n] ?? 0) > ciclo || (cerrada && pide[n] === 1)) continue;
      const warp = warps[n];
      const suya = warp && instrucciones[warp.lanzadas];
      if (warp === undefined || suya === undefined) continue;
      lanzar(n, warp, suya);
      if (suya.clase !== 'cuenta') preferente = (parte + 1) % PARTES;
      return { warp: n, clase: suya.clase };
    }
    return loQueEspera(parte);
  };

  const fin = typeof hasta === 'number' ? ciclo + hasta : Number.POSITIVE_INFINITY;
  let faltan = acaban.filter((uno) => uno === null).length;
  while (ciclo < fin && faltan > 0) {
    recientes = 0;
    despierta = Number.POSITIVE_INFINITY;
    // Las cuatro partes van a la vez, pero solo hay una memoria: se atiende antes a la que tiene la preferencia.
    const primera = preferente;
    const turnos: Turno[] = [];
    for (let n = 0; n < PARTES; n += 1) {
      const parte = (primera + n) % PARTES;
      turnos[parte] = turnoDe(parte);
    }
    // Hasta que despierte alguna, todos los ciclos son iguales a este: se pasan de una vez.
    const iguales = turnos.every((turno) => 'espera' in turno)
      ? Math.max(1, Math.min(fin, Math.ceil(despierta)) - ciclo)
      : 1;
    for (let parte = 0; parte < PARTES; parte += 1) {
      const [suyos, turno] = [partes[parte], turnos[parte]];
      if (suyos !== undefined && turno !== undefined)
        suyos['espera' in turno ? turno.espera : 'lanza'] += iguales;
    }
    for (let n = Math.min(iguales, RECUERDA); n > 0; n -= 1) ultimos.push(turnos);
    // Se tira lo viejo de vez en cuando, y no en cada ciclo.
    if (ultimos.length > 20 * RECUERDA) ultimos.splice(0, ultimos.length - RECUERDA);
    ciclo += iguales;
    faltan -= recientes;
    entrados = Math.min(acaban.length, entrados + recientes);
    if (hasta === 'un-bloque' && recientes > 0) break;
  }
  return {
    ciclo,
    warps,
    entrados,
    acaban,
    memoriaLibre,
    preferente,
    lanzadas,
    partes,
    ultimos: [...sm.ultimos, ...ultimos].slice(-RECUERDA),
  };
}

const FINALES = new Map<string, EnMarcha>();

/**
 * Cómo acaba un encargo. No hay azar: pasa siempre por los mismos estados, se pare donde se pare, así que el final se
 * calcula una vez y se guarda. Algunos son más de cien mil ciclos.
 */
export function alFinal(encargo: Encargo, tiempos: Tiempos): EnMarcha {
  const clave = JSON.stringify([encargo, tiempos]);
  const final = FINALES.get(clave) ?? seguir(empezar(encargo), encargo, tiempos, 'el-final');
  FINALES.set(clave, final);
  return final;
}
