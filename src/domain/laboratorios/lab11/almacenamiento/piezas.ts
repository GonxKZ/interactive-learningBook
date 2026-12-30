/** Todo lo que se puede tocar en la mesa `lab11/almacenamiento`, y lo que contesta. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, enumerar, numero } from '../comun/texto.ts';
import { RAIZ, adelantadas, buscarEnArbol, hojasCon, bytesDe, paginaDe, sinApuntar } from './arbol.ts';
import type { Apunte, Arbol, Pagina } from './arbol.ts';
import { filtroRecordado } from './bloom.ts';
import { buscarCelda } from './comun.ts';
import type { Celda, Escritura, Regla } from './comun.ts';
import {
  amplificaciones,
  atiende,
  bytesDeEscritura,
  bytesEnDisco,
  bytesUtiles,
  incumplidas,
} from './estado.ts';
import type { EstadoDeAlmacen } from './estado.ts';
import { bytesDeTabla, cabenEn, paginasDeTabla, porAntiguedad, rangoDe, sobrantes } from './lsm.ts';
import type { Lsm, Tabla } from './lsm.ts';
import { bytes, lasPaginas } from './narracion.ts';

const cifra = (nombre: string, valor: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'ilustracion',
  ...(matiz === undefined ? {} : { matiz }),
});

const BASE = { categoria: 'implementacion', relaciones: [] } as const;
const DEL_ARBOL = { ...BASE, capitulo: 'motor-de-almacenamiento' } as const;
const DEL_LSM = { ...BASE, capitulo: 'arboles-lsm' } as const;
const DEL_REGISTRO = { ...BASE, capitulo: 'registro-y-recuperacion' } as const;

/** Las claves de un renglón: «12, 17 y 23», o las dos puntas si son muchas. */
function claves(celdas: readonly { readonly clave: number }[]): string {
  const [primera] = celdas;
  const ultima = celdas.at(-1);
  if (primera === undefined || ultima === undefined) return 'vacía';
  return celdas.length <= 8
    ? enumerar(celdas.map(({ clave }) => String(clave)))
    : `${celdas.length} claves, de la ${primera.clave} a la ${ultima.clave}`;
}

const dato = ({ version, borra }: Escritura): string =>
  borra ? `lápida, versión ${version}` : `versión ${version}`;

/* ── Páginas ───────────────────────────────────────────────────────────────────────────────────────── */

function relacionesDePagina(
  pagina: Pagina,
  sitio: 'marco' | 'pagina',
  hay: (id: number) => boolean,
): readonly RelacionViva[] {
  if (pagina.tipo === 'hoja') return [];
  return pagina.hijos.filter(hay).map((hijo, orden) => ({
    tipo: 'apunta',
    hacia: `${sitio}-${hijo}`,
    explicacion:
      orden === 0
        ? `Por aquí se va a las claves menores que ${pagina.claves[0] ?? 0}.`
        : `Por aquí se va a las claves desde la ${pagina.claves[orden - 1] ?? 0}.`,
  }));
}

/** El número del último apunte que lleva una página. Al rehacer, los anteriores ya no hacen falta. */
const hastaDonde = ({ lsn }: Pagina): Cifra =>
  cifra('Lleva los cambios hasta el apunte', numero(lsn), 'tras un corte se rehacen los de después');

const estaEnteraEnElRegistro = ({ registro }: Arbol, id: number): boolean =>
  registro.some((apunte) => apunte.tipo === 'paginas' && apunte.paginas.some((pagina) => pagina.id === id));

function examinarPagina(estado: EstadoDeAlmacen, arbol: Arbol, id: number): PiezaViva | null {
  const pagina = arbol.disco[id];
  if (pagina === undefined) return null;
  const { medidas } = estado.escena;
  const enMemoria = arbol.cache.find((marco) => marco.pagina.id === id);
  const comun = {
    ...DEL_ARBOL,
    id: `pagina-${id}`,
    padre: 'datos',
    nombre: `Página ${id}`,
    ingles: 'page',
    cifras: [cifra('Ocupa', bytes(medidas.pagina), 'esté llena o no')],
  } as const;
  if (pagina === null) {
    const deDondeSaleLaDeMemoria = estaEnteraEnElRegistro(arbol, id)
      ? 'La de memoria ya se ha rehecho con la copia del registro.'
      : 'La de memoria empezó vacía, porque no había ninguna copia entera.';
    return {
      ...comun,
      valor: 'rota',
      explicacion: `Se fue la luz mientras se escribía y solo llegó una parte. La suma de comprobación no cuadra, y no se puede usar nada de ella.${enMemoria?.sucia === true ? ` ${deDondeSaleLaDeMemoria}` : ''}`,
      partes: [],
    };
  }
  return {
    ...comun,
    cifras: [...comun.cifras, hastaDonde(pagina)],
    valor: pagina.tipo === 'hoja' ? claves(pagina.celdas) : `lleva a ${pagina.hijos.length} páginas`,
    explicacion:
      (pagina.tipo === 'hoja'
        ? 'Una hoja del árbol, con las claves en orden y su valor al lado. Se lee y se escribe entera: el disco no sabe cambiar un trozo.'
        : 'Una página de dentro del árbol. No guarda valores: dice por cuál de sus hijas seguir según la clave.') +
      (enMemoria?.sucia === true ? ' La copia que hay en memoria es más nueva.' : ''),
    partes: pagina.tipo === 'hoja' ? pagina.celdas.map(({ clave }) => `pagina-${id}-clave-${clave}`) : [],
    relaciones: relacionesDePagina(pagina, 'pagina', (hijo) => arbol.disco[hijo] !== undefined),
  };
}

/** Dónde están los cambios de una página que el disco no tiene, y qué pasaría con ellos si se fuera la luz. */
function loQueFaltaPorGuardar({ confirmadas }: EstadoDeAlmacen, arbol: Arbol, id: number): string {
  const suyos = sinApuntar(arbol, id);
  if (suyos.length === 0) {
    // Para rehacer un cambio hace falta una página sana en la que ponerlo.
    const sana = (arbol.disco[id] ?? null) !== null || estaEnteraEnElRegistro(arbol, id);
    return sana
      ? 'Tiene cambios que en el disco solo están en el registro. Si se va la luz, habrá que rehacerlos.'
      : 'Sus cambios están en el registro, pero la página del disco está rota y no hay ninguna copia entera. Si se va la luz, no habrá dónde rehacerlos.';
  }
  const avisados = suyos.some(
    ({ escritura: { clave, version } }) => (buscarCelda(confirmadas, clave)?.version ?? 0) >= version,
  );
  return `Tiene cambios que todavía no están en ningún disco. Si se va la luz ahora, se pierden, ${avisados ? 'y a los clientes ya se les ha dicho que estaban guardados' : 'pero todavía no se le ha contestado a nadie'}.`;
}

/** En qué se parece la copia de memoria a la del disco. */
function comoEsLaDelDisco(enDisco: Pagina | null, sucia: boolean): string {
  if (enDisco === null) {
    return sucia
      ? 'La del disco está rota. Cuando se escriba esta, volverá a estar entera.'
      : 'La del disco está rota, y de ella no se ha podido leer ninguna clave.';
  }
  return sucia
    ? 'Salió de ahí, pero ha cambiado. Hasta que se escriba, el disco tiene lo viejo.'
    : 'Es igual que la del disco. Se puede soltar sin escribir nada.';
}

function examinarMarco(estado: EstadoDeAlmacen, arbol: Arbol, id: number): PiezaViva | null {
  const marco = arbol.cache.find(({ pagina }) => pagina.id === id);
  if (marco === undefined) return null;
  const { pagina, sucia } = marco;
  const enDisco = arbol.disco[id];
  const copia: readonly RelacionViva[] =
    enDisco === undefined
      ? []
      : [
          {
            tipo: 'copia',
            hacia: `pagina-${id}`,
            explicacion: comoEsLaDelDisco(enDisco, sucia),
          },
        ];
  return {
    ...DEL_ARBOL,
    id: `marco-${id}`,
    padre: 'cache',
    nombre: `Página ${id} en memoria`,
    ingles: sucia ? 'dirty page' : 'clean page',
    valor: `${sucia ? 'con cambios' : 'sin cambios'}, ${pagina.tipo === 'hoja' ? claves(pagina.celdas) : `lleva a ${pagina.hijos.length} páginas`}`,
    explicacion: sucia
      ? loQueFaltaPorGuardar(estado, arbol, id)
      : 'Se guarda aquí para no tener que volver a leerla del disco.',
    ...(sucia ? { termino: 'pagina-sucia' } : {}),
    cifras: [hastaDonde(pagina)],
    partes: pagina.tipo === 'hoja' ? pagina.celdas.map(({ clave }) => `marco-${id}-clave-${clave}`) : [],
    relaciones: [
      ...copia,
      ...relacionesDePagina(pagina, 'marco', (hijo) => arbol.cache.some((otro) => otro.pagina.id === hijo)),
    ],
  };
}

/** Si lo último que se confirmó de una clave está en el registro, sin rehacer todavía. */
const porRehacer = (estado: EstadoDeAlmacen, { clave, version }: Escritura): boolean => {
  const { registro }: { readonly registro: readonly (Apunte | Escritura)[] } = estado.datos;
  if (atiende(estado)) return false;
  const quedan = estado.tarea?.tipo === 'recupera' ? estado.tarea.apuntes : registro.length;
  return registro.slice(registro.length - quedan).some((dato) => {
    const escritura = 'lsn' in dato ? dato.escritura : dato;
    return escritura.clave === clave && escritura.version === version;
  });
};

/** En qué página del disco está ya una versión de una clave. Al partirse una hoja pueden cambiar de página. */
const paginaCon = (arbol: Arbol, clave: number, version: number): number | null =>
  hojasCon(arbol, clave).find((una) => una.version === version)?.id ?? null;

/** Lo último que hay de una clave en las hojas, valga o no la raíz. La copia de memoria tapa la del disco. */
function enLasHojas({ cache, disco }: Arbol, clave: number): number {
  const deMemoria = cache.map(({ pagina }) => pagina);
  const delDisco = Object.values(disco).filter((una) => !deMemoria.some(({ id }) => id === una?.id));
  const versiones = [...deMemoria, ...delDisco].flatMap((una) =>
    una?.tipo === 'hoja' ? (buscarCelda(una.celdas, clave)?.version ?? []) : [],
  );
  return Math.max(0, ...versiones);
}

/** Si lo que dice una copia de una clave es lo último, y si no, dónde está lo último. */
function comoEstaLaCopia(estado: EstadoDeAlmacen, arbol: Arbol, { clave, version }: Celda): string {
  const { tarea } = estado;
  const ultima = buscarCelda(estado.confirmadas, clave);
  // A medio recuperar, la raíz puede seguir rota y no llevar a la hoja que ya tiene lo último.
  const enHojas = atiende(estado) ? 0 : enLasHojas(arbol, clave);
  const yaEsta = ultima !== undefined && enHojas >= ultima.version;
  const ahora = buscarEnArbol(arbol, clave)?.version ?? (yaEsta ? enHojas : undefined);
  if (ahora !== undefined && ahora > version) {
    const otra = paginaCon(arbol, clave, ahora);
    return `Es una versión vieja: la nueva está en ${otra === null ? 'memoria' : `la página ${otra}`}.`;
  }
  if (ahora === undefined && tarea?.tipo === 'confirma' && tarea.escritura.clave === clave) {
    return 'En memoria ya se ha quitado, pero al disco no ha llegado nada de eso.';
  }
  if (ultima === undefined || ultima.version < version) {
    return 'Es lo último que se ha escrito con esta clave, y a quien lo pidió no se le ha contestado.';
  }
  if (ultima.version === version) return 'Es lo último que se ha escrito con esta clave.';
  if (porRehacer(estado, ultima)) {
    return 'Es una versión vieja: lo último está en el registro y falta rehacerlo.';
  }
  return ultima.borra && ahora === undefined
    ? 'Es una versión vieja: la clave se ha borrado, y el disco todavía la tiene.'
    : 'Es una versión vieja, pero no hay otra: lo último que se confirmó se ha perdido.';
}

function examinarCelda(
  estado: EstadoDeAlmacen,
  arbol: Arbol,
  padre: string,
  donde: string,
  celda: Celda,
): PiezaViva {
  return {
    ...DEL_ARBOL,
    id: `${padre}-clave-${celda.clave}`,
    padre,
    nombre: `Clave ${celda.clave} ${donde}`,
    valor: `versión ${celda.version}`,
    explicacion: comoEstaLaCopia(estado, arbol, celda),
    partes: [],
  };
}

/* ── Registro ──────────────────────────────────────────────────────────────────────────────────────── */

const idDeApunte = (dato: Apunte | Escritura): string => `apunte-${'lsn' in dato ? dato.lsn : dato.version}`;

const sinApuntarAntes = ({ escena }: EstadoDeAlmacen): boolean =>
  escena.quitadas.includes('apuntar-antes-de-contestar');

/** Por qué no hay nada en el registro. */
function estaVacio(estado: EstadoDeAlmacen): string {
  const { datos } = estado;
  if (sinApuntarAntes(estado)) {
    return 'Está vacío. A los clientes se les contesta sin apuntar nada aquí, y lo que se borre de la memoria no se podrá rehacer.';
  }
  return datos.clase === 'arbol' && datos.porEscribir.length > 0
    ? 'Está vacío. El último cambio está solo en memoria, y falta apuntarlo.'
    : 'Está vacío: no hay nada que rehacer.';
}

/** El último apunte que falta en el registro y que alguna página del disco ya lleva. Solo pasa sin su regla. */
function loQueNoSabe({ datos }: EstadoDeAlmacen): string | null {
  if (datos.clase === 'lsm') return null;
  const paginas = adelantadas(datos);
  if (paginas.length === 0) return null;
  const ultimo = Math.max(...paginas.map(({ lsn }) => lsn));
  const suyas = paginas.filter(({ lsn }) => lsn === ultimo).map(({ id }) => id);
  return `no sabe nada del apunte ${ultimo}, que ya ${suyas.length === 1 ? 'lleva' : 'llevan'} ${lasPaginas(suyas)}`;
}

function comoEstaElRegistro(estado: EstadoDeAlmacen): string {
  const falta = loQueNoSabe(estado);
  if (estado.datos.registro.length === 0) {
    return falta === null ? estaVacio(estado) : `Está vacío, y ${falta}.`;
  }
  const dice =
    'Se escribe siempre por el final, un apunte detrás de otro. Después de un corte se lee entero para rehacer lo que se perdió de la memoria.';
  return falta === null ? dice : `${dice} Ahora ${falta}.`;
}

function examinarApunte(estado: EstadoDeAlmacen, apunte: Apunte | Escritura): PiezaViva {
  const { medidas } = estado.escena;
  const escritura = 'lsn' in apunte ? apunte.escritura : apunte;
  const entera = 'lsn' in apunte && apunte.tipo === 'paginas';
  const cuesta =
    'lsn' in apunte ? bytesDe(apunte, medidas) : medidas.cabeceraDeApunte + bytesDeEscritura(apunte, medidas);
  return {
    ...DEL_REGISTRO,
    id: idDeApunte(apunte),
    padre: 'registro',
    nombre: `Apunte ${'lsn' in apunte ? apunte.lsn : apunte.version}`,
    ingles: 'log record',
    valor: `clave ${escritura.clave}, ${dato(escritura)}`,
    explicacion: entera
      ? `Lleva ${apunte.paginas.length === 1 ? 'la página entera' : `las ${cuantos(apunte.paginas.length, 'página')} enteras`} y no solo el cambio. Si ${apunte.paginas.length === 1 ? 'la página' : 'alguna'} se queda a medio escribir en su sitio, se puede recuperar desde aquí.`
      : `Dice qué se cambió. ${sinApuntarAntes(estado) ? 'Sin su regla, al cliente se le contesta sin esperar a que esto llegue al disco.' : 'Cuando el cliente recibe su respuesta, esto ya está en el disco.'}`,
    cifras: [cifra('Ocupa', bytes(cuesta))],
    partes: [],
  };
}

function examinarRegistro(estado: EstadoDeAlmacen): PiezaViva {
  const { registro } = estado.datos;
  return {
    ...DEL_REGISTRO,
    id: 'registro',
    padre: 'disco',
    nombre: 'Registro',
    ingles: 'write-ahead log',
    termino: 'registro-de-escritura-anticipada',
    valor: cuantos(registro.length, 'apunte'),
    explicacion: comoEstaElRegistro(estado),
    partes: registro.map(idDeApunte),
  };
}

/* ── Tablas ────────────────────────────────────────────────────────────────────────────────────────── */

const nivelDe = ({ manifiesto }: Lsm, id: number): number => manifiesto.findIndex((ids) => ids.includes(id));

function examinarTabla(estado: EstadoDeAlmacen, lsm: Lsm, tabla: Tabla): PiezaViva {
  const { forma, medidas } = estado.escena;
  const nivel = nivelDe(lsm, tabla.id);
  const lapidas = tabla.celdas.filter(({ borra }) => borra).length;
  return {
    ...DEL_LSM,
    id: `tabla-${tabla.id}`,
    padre: nivel === -1 ? 'sueltas' : `nivel-${nivel}`,
    nombre: `Tabla ${tabla.id}`,
    ingles: 'SSTable',
    termino: 'sstable',
    valor: claves(tabla.celdas),
    explicacion:
      nivel === -1
        ? 'Está escrita, pero la lista de tablas que valen no la nombra. Si se va la luz ahora, al volver se borra.'
        : `Un archivo ordenado que no cambia nunca. Va de la clave ${rangoDe(tabla).join(' a la ')}. Para cambiar algo de lo que dice se escribe una versión más nueva en otra tabla.`,
    cifras: [
      cifra(
        'Ocupa',
        bytes(bytesDeTabla(tabla, forma, medidas)),
        cuantos(paginasDeTabla(tabla, forma), 'página'),
      ),
      ...(lapidas === 0 ? [] : [cifra('Lápidas', numero(lapidas))]),
    ],
    partes: [
      ...(forma.bitsPorClave === 0 ? [] : [`filtro-${tabla.id}`]),
      ...tabla.celdas.map(({ clave }) => `tabla-${tabla.id}-clave-${clave}`),
    ],
  };
}

function examinarFiltro(estado: EstadoDeAlmacen, tabla: Tabla): PiezaViva | null {
  const { bitsPorClave } = estado.escena.forma;
  if (bitsPorClave === 0) return null;
  const { bits, funciones } = filtroRecordado(tabla.celdas, bitsPorClave);
  return {
    ...DEL_LSM,
    id: `filtro-${tabla.id}`,
    padre: `tabla-${tabla.id}`,
    nombre: `Filtro de la tabla ${tabla.id}`,
    ingles: 'Bloom filter',
    termino: 'filtro-de-bloom',
    valor: `${numero(bits.filter(Boolean).length)} de ${cuantos(bits.length, 'bit')} encendidos`,
    explicacion: `Cada clave de la tabla encendió ${cuantos(funciones, 'bit')}. Si al buscar una hay alguno apagado, seguro que no está y no se lee nada. Si están todos encendidos, puede que esté o puede que no, y hay que leer la página para saberlo.`,
    partes: [],
  };
}

/** Si una escritura de un LSM sigue valiendo, y si no, qué hay por encima. */
function comoEstaLaEscritura(
  estado: EstadoDeAlmacen,
  lsm: Lsm,
  { clave, version, borra }: Escritura,
  tabla: number | null,
): string {
  if (tabla !== null && nivelDe(lsm, tabla) === -1) {
    return 'Su tabla no está en la lista de las que valen, y nadie la lee.';
  }
  const hayOtra = [lsm.memtable, ...porAntiguedad(lsm).map(({ celdas }) => celdas)].some(
    (celdas) => (buscarCelda(celdas, clave)?.version ?? 0) > version,
  );
  if (hayOtra) {
    return 'Ya no vale, porque hay otra más nueva por encima. Ocupa sitio hasta que una fusión la quite.';
  }
  const ultima = buscarCelda(estado.confirmadas, clave);
  if (ultima !== undefined && ultima.version > version) {
    if (porRehacer(estado, ultima)) return 'Ya no vale: hay otra más nueva en el registro, sin leer todavía.';
    return ultima.borra
      ? 'Ya no tendría que valer, pero nada la tapa: la lápida se tiró. Quien pregunte por la clave la encontrará.'
      : 'Ya no tendría que valer, pero nada la tapa: la versión más nueva se ha perdido.';
  }
  return borra
    ? 'Una lápida: dice que la clave se borró. Tapa las versiones que queden más abajo. Si se quita antes que ellas, la clave vuelve.'
    : 'Es la que vale: por encima no hay otra más nueva.';
}

function examinarEscritura(
  estado: EstadoDeAlmacen,
  lsm: Lsm,
  tabla: number | null,
  id: string,
  donde: string,
  escritura: Escritura,
): PiezaViva {
  return {
    ...DEL_LSM,
    id,
    padre: tabla === null ? 'memtable' : `tabla-${tabla}`,
    nombre: `Clave ${escritura.clave} ${donde}`,
    ...(escritura.borra ? { ingles: 'tombstone', termino: 'entrada-de-borrado' } : {}),
    valor: dato(escritura),
    explicacion: comoEstaLaEscritura(estado, lsm, escritura, tabla),
    partes: [],
  };
}

function examinarNivel(estado: EstadoDeAlmacen, lsm: Lsm, nivel: number): PiezaViva | null {
  const ids = lsm.manifiesto[nivel];
  if (ids === undefined) return null;
  const { forma } = estado.escena;
  const caben = forma.politica === 'tamanos' ? forma.razon : cabenEn(nivel, forma);
  return {
    ...DEL_LSM,
    id: `nivel-${nivel}`,
    padre: 'disco',
    nombre: `Nivel ${nivel}`,
    ingles: `level ${nivel}`,
    valor: `${numero(ids.length)} de ${cuantos(caben, 'tabla')}`,
    explicacion:
      nivel === 0 || forma.politica === 'tamanos'
        ? `Sus tablas se pueden pisar, así que hay que mirar en todas, de la más nueva a la más antigua. Cuando junta ${caben}, se funden y bajan.`
        : 'Sus tablas no se pisan, así que para cada clave solo hay que mirar en una. Cuando pasa de las que caben, baja la que guarda la escritura más antigua.',
    // Sin su regla, un archivo se puede borrar mientras la lista lo sigue nombrando.
    partes: ids.filter((id) => lsm.archivos[id] !== undefined).map((id) => `tabla-${id}`),
  };
}

/* ── Lo de primer nivel ────────────────────────────────────────────────────────────────────────────── */

const veces = (valor: number | null): string => (valor === null ? 'todavía nada' : numero(valor, 1));

function examinarCuentas(estado: EstadoDeAlmacen): PiezaViva {
  const { escritura, lectura, espacio } = amplificaciones(estado);
  const { cuentas } = estado;
  return {
    ...DEL_ARBOL,
    id: 'cuentas',
    padre: null,
    nombre: 'Las tres cuentas',
    valor: `${veces(escritura)} al escribir, ${veces(lectura)} al leer, ${veces(espacio)} de sitio`,
    explicacion:
      'Lo que cuesta en el disco cada cosa que pide un cliente: bytes escritos por cada byte suyo, páginas leídas por cada consulta y bytes ocupados por cada byte que vale.',
    cifras: [
      cifra('Han escrito los clientes', bytes(cuentas.deUsuario)),
      cifra('Escrito en el registro', bytes(cuentas.enElRegistro)),
      cifra('Escrito en los datos', bytes(cuentas.enLosDatos)),
      cifra('Leído antes de poder escribir', cuantos(cuentas.leidasAlEscribir, 'página')),
      cifra(
        'Leído para contestar',
        cuantos(cuentas.leidasAlConsultar, 'página'),
        cuantos(cuentas.consultas, 'consulta'),
      ),
      cifra('Ocupado', bytes(bytesEnDisco(estado)), `${bytes(bytesUtiles(estado))} útiles`),
    ],
    partes: [],
  };
}

function examinarMemoria(estado: EstadoDeAlmacen): PiezaViva {
  const { datos, luz } = estado;
  const parte = datos.clase === 'arbol' ? 'cache' : 'memtable';
  return {
    ...DEL_ARBOL,
    id: 'memoria',
    padre: null,
    nombre: 'Memoria',
    ingles: 'RAM',
    valor: luz ? 'encendida' : 'apagada',
    explicacion: luz
      ? 'Es rápida y se borra cuando se va la luz.'
      : 'No hay luz: todo lo que tenía se ha borrado.',
    partes: luz ? [parte] : [],
  };
}

function examinarCache(estado: EstadoDeAlmacen, { cache }: Arbol): PiezaViva | null {
  if (!estado.luz) return null;
  return {
    ...DEL_ARBOL,
    id: 'cache',
    padre: 'memoria',
    nombre: 'Páginas en memoria',
    ingles: 'buffer pool',
    termino: 'buffer-pool',
    valor: `${numero(cache.length)}, y caben ${numero(estado.escena.marcos)}`,
    explicacion: `Copias de las páginas que se han usado hace poco. Todo se lee y se cambia aquí. Cuando no caben más, sale la que lleva más tiempo sin usarse, y si tiene cambios hay que escribirla antes.${cache.length > estado.escena.marcos ? ' Ahora hay de más: saldrán al ir a leer otra.' : ''}`,
    partes: cache.map(({ pagina }) => `marco-${pagina.id}`),
  };
}

function examinarMemtable(estado: EstadoDeAlmacen, { memtable }: Lsm): PiezaViva | null {
  if (!estado.luz) return null;
  return {
    ...DEL_LSM,
    id: 'memtable',
    padre: 'memoria',
    nombre: 'Escrituras nuevas',
    ingles: 'memtable',
    termino: 'memtable',
    valor: `${numero(memtable.length)} de ${numero(estado.escena.forma.enMemoria)}`,
    explicacion:
      'Lo último que se ha escrito, en orden de clave. Cuando se llena, va entero a una tabla del nivel 0.',
    partes: memtable.map(({ clave }) => `nueva-${clave}`),
  };
}

function examinarDatos({ luz }: EstadoDeAlmacen, arbol: Arbol): PiezaViva {
  const ids = Object.keys(arbol.disco);
  const raiz = paginaDe(arbol, RAIZ);
  return {
    ...DEL_ARBOL,
    id: 'datos',
    padre: 'disco',
    nombre: 'Páginas del árbol',
    ingles: 'B+-tree',
    valor: cuantos(ids.length, 'página'),
    explicacion:
      raiz?.tipo === 'rama'
        ? 'La página 1 es la raíz. Desde ella se llega a cualquier clave bajando por las demás.'
        : `La página 1 es la raíz${luz ? ', y de momento cabe todo en ella' : ''}.`,
    partes: ids.map((id) => `pagina-${id}`),
  };
}

function examinarDisco(estado: EstadoDeAlmacen): PiezaViva {
  const { datos } = estado;
  return {
    ...DEL_ARBOL,
    id: 'disco',
    padre: null,
    nombre: 'Disco',
    ingles: 'disk',
    valor: bytes(bytesEnDisco(estado)),
    explicacion: `Lo que hay aquí sigue estando cuando se va la luz. ${datos.clase === 'arbol' ? 'Las páginas se leen y se escriben enteras' : 'Las tablas se leen y se escriben por páginas enteras'}, y al registro se le va añadiendo por el final.`,
    partes:
      datos.clase === 'arbol'
        ? ['registro', 'datos']
        : ['registro', ...datos.manifiesto.map((_, nivel) => `nivel-${nivel}`), 'sueltas'],
  };
}

function examinarSueltas(lsm: Lsm): PiezaViva {
  const ids = sobrantes(lsm);
  return {
    ...DEL_LSM,
    id: 'sueltas',
    padre: 'disco',
    nombre: 'Tablas que no están en la lista',
    ingles: 'obsolete files',
    valor: ids.length === 0 ? 'ninguna' : enumerar(ids.map(String)),
    explicacion:
      'Las que se acaban de escribir y todavía no valen, y las que ya no valen y todavía no se han borrado. Una lista aparte, el manifiesto, dice cuáles cuentan.',
    partes: ids.map((id) => `tabla-${id}`),
  };
}

/** Qué puede pasar sin cada regla, y en qué motor. */
const SIN_ELLA: Readonly<
  Record<Regla, { readonly motores: readonly EstadoDeAlmacen['datos']['clase'][]; readonly riesgo: string }>
> = {
  'apuntar-antes-de-contestar': {
    motores: ['arbol', 'lsm'],
    riesgo:
      'Se les contesta sin haber apuntado nada en el disco. Si se va la luz, lo último que se les confirmó se puede perder.',
  },
  'apuntar-antes-de-escribir-la-pagina': {
    motores: ['arbol'],
    riesgo:
      'Una página puede llegar al disco antes que su apunte. Si entonces se va la luz, el número de ese apunte se vuelve a dar, y otro cambio de la misma página puede darse por hecho sin estarlo. Y si la hoja se estaba partiendo, se puede perder la mitad que no llegó.',
  },
  'guardar-la-pagina-entera': {
    motores: ['arbol'],
    riesgo: 'Si se va la luz a mitad de escribir una página, se pueden perder todas las claves que tenía.',
  },
  'estrenar-antes-de-tirar': {
    motores: ['lsm'],
    riesgo:
      'Las tablas viejas se borran antes de que valgan las nuevas. Si se va la luz entre una cosa y otra, se pierde lo que llevaban.',
  },
  'guardar-las-lapidas': {
    motores: ['lsm'],
    riesgo: 'Una lápida se puede tirar antes de tiempo, y entonces puede volver lo que estaba borrado.',
  },
};

const LAS_CLAVES = 6;
const lasClaves = (escrituras: readonly Escritura[]): string =>
  escrituras.length > LAS_CLAVES
    ? `${numero(escrituras.length)} claves`
    : `${escrituras.length === 1 ? 'la clave' : 'las claves'} ${enumerar(escrituras.map(({ clave }) => String(clave)))}`;

/** Qué se puede prometer a los clientes, y qué se ha incumplido ya. */
function loPrometido(estado: EstadoDeAlmacen): string {
  const { datos, escena, tarea } = estado;
  const faltan = incumplidas(estado);
  // Si se borran las tablas viejas antes de tiempo, lo que falta puede estar en las nuevas, que van a valer.
  const nuevas =
    tarea?.tipo === 'obra' && tarea.hecho !== 'estrenadas'
      ? tarea.plan.salen.flatMap(({ celdas }) => celdas)
      : [];
  const enElAire = faltan.filter((una) => nuevas.some(({ version }) => version === una.version));
  const perdidas = faltan.filter((una) => !una.borra && !enElAire.includes(una));
  const vuelven = faltan.filter((una) => una.borra && !enElAire.includes(una));
  const mal = [
    ...(enElAire.length === 0
      ? []
      : [
          `Lo último que se les confirmó de ${lasClaves(enElAire)} solo está en tablas que todavía no valen. Si se va la luz ahora, se pierde.`,
        ]),
    ...(perdidas.length === 0
      ? []
      : [`Se ha perdido lo último que se les confirmó de ${lasClaves(perdidas)}.`]),
    ...(vuelven.length === 0
      ? []
      : [`Se había borrado ${lasClaves(vuelven)}, y ${vuelven.length === 1 ? 'ha vuelto' : 'han vuelto'}.`]),
  ];
  if (mal.length > 0) return mal.join(' ');
  const riesgos = escena.quitadas.flatMap((regla) =>
    SIN_ELLA[regla].motores.includes(datos.clase) ? [SIN_ELLA[regla].riesgo] : [],
  );
  return riesgos.length === 0
    ? 'Lo que se les ha confirmado ya no se puede perder, aunque se vaya la luz.'
    : riesgos.join(' ');
}

function examinarClientes(estado: EstadoDeAlmacen): PiezaViva {
  const { confirmadas, equivocadas, pedidos } = estado;
  const vivas = confirmadas.filter(({ borra }) => !borra).length;
  return {
    ...DEL_REGISTRO,
    id: 'clientes',
    padre: null,
    nombre: 'Los clientes',
    ingles: 'clients',
    valor: `${cuantos(vivas, 'clave guardada', 'claves guardadas')}, ${cuantos(pedidos.length, 'petición', 'peticiones')} esperando`,
    explicacion: `${loPrometido(estado)}${equivocadas.length === 0 ? '' : ` Han recibido ${cuantos(equivocadas.length, 'respuesta equivocada', 'respuestas equivocadas')}.`}`,
    partes: [],
  };
}

export const piezasDeAlmacen = (): readonly string[] => ['clientes', 'cuentas', 'memoria', 'disco'];

const CON_NUMERO = /^(pagina|marco|tabla|filtro|nivel|apunte|nueva)-(\d+)(?:-clave-(\d+))?$/u;

function examinarNumerada(
  estado: EstadoDeAlmacen,
  clase: string,
  id: number,
  clave: number | null,
): PiezaViva | null {
  const { datos, luz } = estado;
  if (clase === 'apunte') {
    const { registro }: { readonly registro: readonly (Apunte | Escritura)[] } = datos;
    const apunte = registro.find((uno) => idDeApunte(uno) === `apunte-${id}`);
    return apunte === undefined ? null : examinarApunte(estado, apunte);
  }
  if (datos.clase === 'arbol') {
    if (clave === null) {
      if (clase === 'pagina') return examinarPagina(estado, datos, id);
      return clase === 'marco' ? examinarMarco(estado, datos, id) : null;
    }
    const enMemoria = datos.cache.find((marco) => marco.pagina.id === id)?.pagina;
    const pagina = clase === 'pagina' ? datos.disco[id] : clase === 'marco' ? enMemoria : null;
    const celda = pagina?.tipo === 'hoja' ? buscarCelda(pagina.celdas, clave) : undefined;
    const donde = clase === 'pagina' ? `en la página ${id}` : `en la página ${id} de la memoria`;
    return celda === undefined ? null : examinarCelda(estado, datos, `${clase}-${id}`, donde, celda);
  }
  if (clase === 'nivel') return clave === null ? examinarNivel(estado, datos, id) : null;
  if (clase === 'nueva') {
    const escritura = buscarCelda(datos.memtable, id);
    return escritura === undefined || clave !== null || !luz
      ? null
      : examinarEscritura(estado, datos, null, `nueva-${id}`, 'en memoria', escritura);
  }
  const tabla = datos.archivos[id];
  if (tabla === undefined) return null;
  if (clase === 'filtro') return clave === null ? examinarFiltro(estado, tabla) : null;
  if (clase !== 'tabla') return null;
  if (clave === null) return examinarTabla(estado, datos, tabla);
  const escritura = buscarCelda(tabla.celdas, clave);
  return escritura === undefined
    ? null
    : examinarEscritura(estado, datos, id, `tabla-${id}-clave-${clave}`, `en la tabla ${id}`, escritura);
}

export function examinarPieza(estado: EstadoDeAlmacen, id: string): PiezaViva | null {
  const { datos } = estado;
  switch (id) {
    case 'clientes':
      return examinarClientes(estado);
    case 'cuentas':
      return examinarCuentas(estado);
    case 'memoria':
      return examinarMemoria(estado);
    case 'disco':
      return examinarDisco(estado);
    case 'registro':
      return examinarRegistro(estado);
    case 'cache':
      return datos.clase === 'arbol' ? examinarCache(estado, datos) : null;
    case 'datos':
      return datos.clase === 'arbol' ? examinarDatos(estado, datos) : null;
    case 'memtable':
      return datos.clase === 'lsm' ? examinarMemtable(estado, datos) : null;
    case 'sueltas':
      return datos.clase === 'lsm' ? examinarSueltas(datos) : null;
    default: {
      const partes = CON_NUMERO.exec(id);
      if (partes?.[1] === undefined) return null;
      const [, clase, numerada, clave] = partes;
      return examinarNumerada(estado, clase, Number(numerada), clave === undefined ? null : Number(clave));
    }
  }
}
