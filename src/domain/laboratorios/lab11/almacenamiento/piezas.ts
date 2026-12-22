/** Todo lo que se puede tocar en la mesa `lab11/almacenamiento`, y lo que contesta. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, enumerar, numero } from '../comun/texto.ts';
import { RAIZ, bytesDe, paginaDe } from './arbol.ts';
import type { Apunte, Arbol, Pagina } from './arbol.ts';
import { filtroRecordado } from './bloom.ts';
import { buscarCelda } from './comun.ts';
import type { Celda, Escritura } from './comun.ts';
import { amplificaciones, bytesDeEscritura, bytesEnDisco, bytesUtiles } from './estado.ts';
import type { EstadoDeAlmacen } from './estado.ts';
import { bytesDeTabla, cabenEn, paginasDeTabla, rangoDe, sobrantes } from './lsm.ts';
import type { Lsm, Tabla } from './lsm.ts';
import { bytes } from './narracion.ts';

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
  cifra('Lleva los cambios hasta el apunte', numero(lsn), 'los de después hay que rehacerlos');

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
    return {
      ...comun,
      valor: 'rota',
      explicacion:
        'Se fue la luz mientras se escribía. Una mitad es nueva y la otra es vieja, la suma de comprobación no cuadra y no se puede usar nada de ella.',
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

function examinarMarco(arbol: Arbol, id: number): PiezaViva | null {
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
            explicacion: sucia
              ? 'Salió de ahí, pero ha cambiado. Hasta que se escriba, el disco tiene lo viejo.'
              : 'Es igual que la del disco. Se puede soltar sin escribir nada.',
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
      ? 'Tiene cambios que en el disco solo están en el registro. Si se va la luz, habrá que rehacerlos.'
      : 'Se trajo del disco para no tener que volver a leerla.',
    ...(sucia ? { termino: 'pagina-sucia' } : {}),
    cifras: [hastaDonde(pagina)],
    partes: pagina.tipo === 'hoja' ? pagina.celdas.map(({ clave }) => `marco-${id}-clave-${clave}`) : [],
    relaciones: [
      ...copia,
      ...relacionesDePagina(pagina, 'marco', (hijo) => arbol.cache.some((otro) => otro.pagina.id === hijo)),
    ],
  };
}

function examinarCelda(padre: string, donde: string, celda: Celda, ultima: Escritura | undefined): PiezaViva {
  const alDia = ultima !== undefined && ultima.version <= celda.version;
  return {
    ...DEL_ARBOL,
    id: `${padre}-clave-${celda.clave}`,
    padre,
    nombre: `Clave ${celda.clave} ${donde}`,
    valor: `versión ${celda.version}`,
    explicacion: alDia
      ? 'Es lo último que se ha escrito con esta clave.'
      : 'Es una versión vieja: la nueva está en memoria o en el registro.',
    partes: [],
  };
}

/* ── Registro ──────────────────────────────────────────────────────────────────────────────────────── */

const idDeApunte = (dato: Apunte | Escritura): string => `apunte-${'lsn' in dato ? dato.lsn : dato.version}`;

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
      : 'Dice qué se cambió. Cuando el cliente recibe su respuesta, esto ya está en el disco.',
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
    explicacion:
      registro.length === 0
        ? 'Está vacío: todo lo que decía está ya en su sitio.'
        : 'Se escribe siempre por el final, un apunte detrás de otro. Después de un corte se lee entero para rehacer lo que se perdió de la memoria.',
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
    explicacion: `Cada clave de la tabla encendió ${cuantos(funciones, 'bit')}. Si al buscar una hay alguno apagado, seguro que no está y no se lee nada. Si están todos encendidos, casi siempre está, pero hay que mirarlo.`,
    partes: [],
  };
}

function examinarEscritura(
  estado: EstadoDeAlmacen,
  padre: string,
  id: string,
  donde: string,
  escritura: Escritura,
): PiezaViva {
  const ultima = buscarCelda(estado.confirmadas, escritura.clave);
  const vieja = ultima !== undefined && ultima.version > escritura.version;
  return {
    ...DEL_LSM,
    id,
    padre,
    nombre: `Clave ${escritura.clave} ${donde}`,
    ...(escritura.borra ? { ingles: 'tombstone', termino: 'entrada-de-borrado' } : {}),
    valor: dato(escritura),
    explicacion: vieja
      ? 'Ya no vale, porque hay otra más nueva por encima. Ocupa sitio hasta que una fusión la quite.'
      : escritura.borra
        ? 'Una lápida: dice que la clave se borró. Tapa las versiones que queden más abajo, y no se puede quitar hasta que no quede ninguna.'
        : 'Es la que vale: por encima no hay otra más nueva.',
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
        ? `Sus tablas se pisan, así que hay que mirar en todas, de la más nueva a la más antigua. Cuando junta ${caben}, se funden y bajan.`
        : 'Sus tablas no se pisan, así que para cada clave solo hay que mirar en una. Cuando pasa de las que caben, baja la que guarda la escritura más antigua.',
    partes: ids.map((id) => `tabla-${id}`),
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
    explicacion:
      'Copias de las páginas que se han usado hace poco. Todo se lee y se cambia aquí. Cuando no caben más, sale la que lleva más tiempo sin usarse, y si tiene cambios hay que escribirla antes.',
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
    explicacion:
      'Lo que hay aquí sigue estando cuando se va la luz. Se lee y se escribe por páginas enteras.',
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

function examinarClientes({ confirmadas, equivocadas, pedidos }: EstadoDeAlmacen): PiezaViva {
  const vivas = confirmadas.filter(({ borra }) => !borra).length;
  return {
    ...DEL_REGISTRO,
    id: 'clientes',
    padre: null,
    nombre: 'Los clientes',
    ingles: 'clients',
    valor: `${cuantos(vivas, 'clave guardada', 'claves guardadas')}, ${cuantos(pedidos.length, 'petición', 'peticiones')} esperando`,
    explicacion:
      equivocadas.length === 0
        ? 'Lo que se les ha confirmado ya no se puede perder, aunque se vaya la luz.'
        : `Han recibido ${cuantos(equivocadas.length, 'respuesta equivocada', 'respuestas equivocadas')}.`,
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
      return clase === 'marco' ? examinarMarco(datos, id) : null;
    }
    const enMemoria = datos.cache.find((marco) => marco.pagina.id === id)?.pagina;
    const pagina = clase === 'pagina' ? datos.disco[id] : clase === 'marco' ? enMemoria : null;
    const celda = pagina?.tipo === 'hoja' ? buscarCelda(pagina.celdas, clave) : undefined;
    const ultima = buscarCelda(estado.confirmadas, clave);
    const donde = clase === 'pagina' ? `en la página ${id}` : `en la página ${id} de la memoria`;
    return celda === undefined ? null : examinarCelda(`${clase}-${id}`, donde, celda, ultima);
  }
  if (clase === 'nivel') return clave === null ? examinarNivel(estado, datos, id) : null;
  if (clase === 'nueva') {
    const escritura = buscarCelda(datos.memtable, id);
    return escritura === undefined || clave !== null || !luz
      ? null
      : examinarEscritura(estado, 'memtable', `nueva-${id}`, 'en memoria', escritura);
  }
  const tabla = datos.archivos[id];
  if (tabla === undefined) return null;
  if (clase === 'filtro') return clave === null ? examinarFiltro(estado, tabla) : null;
  if (clase !== 'tabla') return null;
  if (clave === null) return examinarTabla(estado, datos, tabla);
  const escritura = buscarCelda(tabla.celdas, clave);
  return escritura === undefined
    ? null
    : examinarEscritura(estado, `tabla-${id}`, `tabla-${id}-clave-${clave}`, `en la tabla ${id}`, escritura);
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
