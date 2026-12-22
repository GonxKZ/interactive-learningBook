/** Un acceso a memoria y, si la MMU no puede terminarlo, lo que hace el sistema operativo para arreglarlo. */
import {
  contiene,
  marcoEn,
  nombrar,
  paginaDelObjeto,
  procesoLlamado,
  usosDeMarcos,
  regionDe,
} from './consultas.ts';
import { acabar, cambiarMarco, cambiarProceso, soltarSobrantes, tomarMarco, type Paso } from './marcos.ts';
import type {
  AccesoHecho,
  Enchufe,
  EstadoDeFallos,
  Fallo,
  Marco,
  OrdenDeAcceso,
  Origen,
  Senal,
  SucesoDeFallos,
  RegionReservada,
} from './tipos.ts';

export const CEROS = 'ceros';
/** Las que caben en la última tabla de x86-64. */
const LINEAS_POR_TABLA = 512;

const apuntarHecho = (
  estado: EstadoDeFallos,
  { tipo, proceso, pagina }: OrdenDeAcceso,
  resto: Partial<AccesoHecho>,
): EstadoDeFallos => ({
  ...estado,
  enCurso: null,
  cuentas: { ...estado.cuentas, accesos: estado.cuentas.accesos + 1 },
  hechos: [
    ...estado.hechos,
    { proceso, pagina, clase: tipo, contenido: null, fallo: null, origen: null, senal: null, ...resto },
  ],
});

/** La MMU deja pasar: se lee o se escribe en el marco. */
function usar(
  estado: EstadoDeFallos,
  orden: OrdenDeAcceso,
  { marco }: Enchufe,
  tras: { readonly origen: Origen; readonly mayor: boolean } | null,
): Paso {
  const pagina = nombrar(estado, orden.proceso, orden.pagina);
  const antes = marco === null ? null : marcoEn(estado, marco);
  const escrito =
    orden.tipo === 'escribir' && marco !== null
      ? cambiarMarco(estado, marco, (uno) => ({ ...uno, contenido: orden.contenido, sucio: true }))
      : estado;
  const contenido = marco === null ? CEROS : (marcoEn(escrito, marco)?.contenido ?? CEROS);
  const fallo = tras === null ? null : tras.mayor ? 'mayor' : 'menor';
  return {
    estado: apuntarHecho(escrito, orden, { contenido, fallo, origen: tras?.origen ?? null }),
    sucesos: [
      {
        tipo: 'acceso-directo',
        pagina,
        clase: orden.tipo,
        marco,
        contenido,
        trasFallo: tras !== null,
        cambia:
          orden.tipo === 'escribir' &&
          (antes?.contenido !== contenido || (antes.cache !== null && !antes.sucio)),
      },
    ],
  };
}

export function empezarAcceso(estado: EstadoDeFallos, orden: OrdenDeAcceso): Paso {
  const enchufe = procesoLlamado(estado, orden.proceso)?.tabla[orden.pagina];
  if (enchufe !== undefined && (orden.tipo === 'leer' || enchufe.escribible))
    return usar(estado, orden, enchufe, null);
  const porPermiso = enchufe !== undefined;
  return {
    estado: { ...estado, enCurso: { orden, fase: 'region', origen: null, marco: null, porPermiso } },
    sucesos: [
      { tipo: 'falla', pagina: nombrar(estado, orden.proceso, orden.pagina), clase: orden.tipo, porPermiso },
    ],
  };
}

const enLaCache = (
  estado: EstadoDeFallos,
  { objeto }: RegionReservada,
  pagina: number,
): number | undefined => (objeto === null ? undefined : estado.cache[objeto]?.[pagina]);

/** De dónde va a salir el marco, según la región y lo que ya hubiera en la tabla. */
function elegirOrigen(
  estado: EstadoDeFallos,
  region: RegionReservada,
  { tipo, proceso, pagina }: OrdenDeAcceso,
): Origen {
  const { objeto, compartida, archivo } = region;
  const enchufe = procesoLlamado(estado, proceso)?.tabla[pagina];
  const esPropia =
    enchufe !== undefined && enchufe.marco !== null && marcoEn(estado, enchufe.marco)?.cache === null;
  if (tipo === 'escribir' && (esPropia || (compartida && enchufe !== undefined))) {
    const usos = usosDeMarcos(estado).get(enchufe.marco ?? -1) ?? 0;
    return compartida || usos <= 1 ? 'propia' : 'copia';
  }
  if (objeto === null) return tipo === 'leer' ? 'ceros-prestada' : 'a-cero';
  const estaEnLaCache = enLaCache(estado, region, paginaDelObjeto(region, pagina)) !== undefined;
  if (!estaEnLaCache) return archivo === null ? 'a-cero' : 'disco';
  return compartida || tipo === 'leer' ? 'cache' : 'copia';
}

function mandarSenal(
  estado: EstadoDeFallos,
  orden: OrdenDeAcceso,
  senal: Senal,
  porque: 'sin-region' | 'solo-lectura' | 'fuera-del-archivo',
): Paso {
  const pagina = nombrar(estado, orden.proceso, orden.pagina);
  return {
    estado: apuntarHecho(acabar(estado, orden.proceso, senal).estado, orden, { senal }),
    sucesos: [{ tipo: 'senal', pagina, clase: orden.tipo, senal, porque }],
  };
}

function buscarRegion(estado: EstadoDeFallos, fallo: Fallo): Paso {
  const { orden } = fallo;
  const region = regionDe(procesoLlamado(estado, orden.proceso), orden.pagina);
  if (region === undefined) return mandarSenal(estado, orden, 'SIGSEGV', 'sin-region');
  if (orden.tipo === 'escribir' && !region.escribir)
    return mandarSenal(estado, orden, 'SIGSEGV', 'solo-lectura');
  const largo = region.archivo === null ? null : (estado.disco[region.archivo.nombre]?.length ?? 0);
  if (largo !== null && paginaDelObjeto(region, orden.pagina) >= largo) {
    return mandarSenal(estado, orden, 'SIGBUS', 'fuera-del-archivo');
  }
  const origen = elegirOrigen(estado, region, orden);
  const enchufado = procesoLlamado(estado, orden.proceso)?.tabla[orden.pagina]?.marco ?? null;
  return {
    estado: { ...estado, enCurso: { ...fallo, fase: 'marco', origen } },
    sucesos: [
      {
        tipo: 'region-encontrada',
        pagina: nombrar(estado, orden.proceso, orden.pagina),
        que: origen,
        porPermiso: fallo.porPermiso,
        deArchivo:
          region.archivo !== null &&
          (enchufado === null || (marcoEn(estado, enchufado)?.cache ?? null) !== null),
      },
    ],
  };
}

const propio = (contenido: string): Marco => ({ contenido, cache: null, sucio: false });

/** Trae a la caché una página de un archivo. */
export function traerDelDisco(
  estado: EstadoDeFallos,
  objeto: string,
  pagina: number,
  quien: string | null,
): ReturnType<typeof tomarMarco> {
  const contenido = estado.disco[objeto]?.[pagina] ?? CEROS;
  const tomado = tomarMarco(estado, { contenido, cache: { objeto, pagina }, sucio: false }, quien);
  const { cuentas } = tomado.estado;
  return {
    ...tomado,
    estado: { ...tomado.estado, cuentas: { ...cuentas, lecturasDeDisco: cuentas.lecturasDeDisco + 1 } },
  };
}

function conseguirMarco(estado: EstadoDeFallos, fallo: Fallo, origen: Origen): Paso {
  const { orden } = fallo;
  const { proceso, pagina } = orden;
  const region = regionDe(procesoLlamado(estado, proceso), pagina);
  if (region === undefined) return { estado: { ...estado, enCurso: null }, sucesos: [] };
  const delObjeto = paginaDelObjeto(region, pagina);
  const { marco: enchufado = null } = procesoLlamado(estado, proceso)?.tabla[pagina] ?? {};
  const enCache = enLaCache(estado, region, delObjeto) ?? null;
  const copiaPrivada = orden.tipo === 'escribir' && !region.compartida;

  let actual = estado;
  let sucesos: readonly SucesoDeFallos[] = [];
  let marco: number | null = null;
  let desde: number | null = null;
  if (origen === 'cache') marco = enCache;
  if (origen === 'propia') marco = enchufado;
  if (origen === 'disco' && region.objeto !== null) {
    const traido = traerDelDisco(actual, region.objeto, delObjeto, proceso);
    ({ estado: actual, sucesos, marco } = traido);
    if (marco === null) return morirSinMarco(actual, orden, sucesos);
  }
  if (origen === 'a-cero') {
    const cache = region.objeto === null ? null : { objeto: region.objeto, pagina: delObjeto };
    const tomado = tomarMarco(actual, { contenido: CEROS, cache, sucio: false }, proceso);
    ({ estado: actual, sucesos, marco } = tomado);
    if (marco === null) return morirSinMarco(actual, orden, sucesos);
    actual = { ...actual, cuentas: { ...actual.cuentas, aCero: actual.cuentas.aCero + 1 } };
  }
  if (origen === 'copia' || (origen === 'disco' && copiaPrivada)) {
    desde = marco ?? enchufado ?? enCache;
    const contenido = desde === null ? CEROS : (marcoEn(actual, desde)?.contenido ?? CEROS);
    const tomado = tomarMarco(actual, propio(contenido), proceso, desde);
    actual = tomado.estado;
    sucesos = [...sucesos, ...tomado.sucesos];
    if (tomado.marco === null) return morirSinMarco(actual, orden, sucesos);
    ({ marco } = tomado);
    actual = cambiarProceso(actual, proceso, (antes) => ({ ...antes, copias: antes.copias + 1 }));
    actual = { ...actual, cuentas: { ...actual.cuentas, copias: actual.cuentas.copias + 1 } };
  }
  const delArchivo = region.archivo === null ? null : { nombre: region.archivo.nombre, pagina: delObjeto };
  return {
    estado: { ...actual, enCurso: { ...fallo, fase: 'enchufar', marco } },
    sucesos: [
      ...sucesos,
      {
        tipo: 'marco-conseguido',
        pagina: nombrar(estado, proceso, pagina),
        origen,
        marco,
        desde,
        delArchivo,
      },
    ],
  };
}

/** El proceso que pedía el marco es el que ha tenido que terminar. */
const morirSinMarco = (
  estado: EstadoDeFallos,
  orden: OrdenDeAcceso,
  sucesos: readonly SucesoDeFallos[],
): Paso => ({ estado: apuntarHecho(estado, orden, { senal: 'SIGKILL' }), sucesos });

/**
 * Las vecinas que Linux enchufa de paso al leer de un archivo, si ya están en la memoria. Mira `alrededor`
 * páginas seguidas desde donde empieza el grupo de la que falla o, si la región empieza después, desde el
 * principio de la región, y no pasa de la tabla de páginas en la que está.
 */
function vecinasDe(
  estado: EstadoDeFallos,
  region: RegionReservada,
  { proceso, pagina, tipo }: OrdenDeAcceso,
): readonly number[] {
  const { alrededor } = estado.configuracion;
  if (tipo !== 'leer' || region.objeto === null || alrededor <= 1) return [];
  const tabla = procesoLlamado(estado, proceso)?.tabla ?? {};
  const primera = Math.max(pagina - (pagina % alrededor), region.inicio);
  const otraTabla = pagina - (pagina % LINEAS_POR_TABLA) + LINEAS_POR_TABLA;
  return Array.from({ length: alrededor }, (_, i) => primera + i).filter(
    (vecina) =>
      vecina !== pagina &&
      vecina < otraTabla &&
      contiene(region, vecina) &&
      tabla[vecina] === undefined &&
      enLaCache(estado, region, paginaDelObjeto(region, vecina)) !== undefined,
  );
}

function enchufar(estado: EstadoDeFallos, fallo: Fallo, origen: Origen): Paso {
  const { orden, marco } = fallo;
  const { proceso, pagina, tipo } = orden;
  const region = regionDe(procesoLlamado(estado, proceso), pagina);
  if (region === undefined) return { estado: { ...estado, enCurso: null }, sucesos: [] };
  /** Con un archivo, la primera escritura tiene que avisar para apuntar que la página ha cambiado. */
  const alLeer = region.escribir && region.compartida && region.archivo === null;
  const escribible = tipo === 'escribir' || alLeer;
  const mayor = origen === 'disco';
  const vecinas = vecinasDe(estado, region, orden);
  const nuevas = Object.fromEntries(
    vecinas.map((vecina): readonly [number, Enchufe] => [
      vecina,
      { marco: enLaCache(estado, region, paginaDelObjeto(region, vecina)) ?? null, escribible: alLeer },
    ]),
  );
  const enchufado = cambiarProceso(estado, proceso, (antes) => ({
    ...antes,
    tabla: { ...antes.tabla, ...nuevas, [pagina]: { marco, escribible } },
    menores: antes.menores + (mayor ? 0 : 1),
    mayores: antes.mayores + (mayor ? 1 : 0),
    regiones:
      tipo === 'escribir' && !region.compartida
        ? antes.regiones.map((una) => (una === region ? { ...una, conPropias: true } : una))
        : antes.regiones,
  }));
  /** Si para encontrar el marco ha tenido que terminar quien compartía la página vieja, ya no es de nadie. */
  const { estado: sinSobras } = soltarSobrantes(enchufado);
  const { cuentas } = sinSobras;
  return {
    estado: {
      ...sinSobras,
      cuentas: {
        ...cuentas,
        menores: cuentas.menores + (mayor ? 0 : 1),
        mayores: cuentas.mayores + (mayor ? 1 : 0),
      },
      enCurso: { ...fallo, fase: 'repetir' },
    },
    sucesos: [
      {
        tipo: 'enchufa',
        pagina: nombrar(estado, proceso, pagina),
        marco,
        escribible,
        mayor,
        vecinas: vecinas.map((vecina) => nombrar(estado, proceso, vecina)),
      },
    ],
  };
}

export function seguirFallo(estado: EstadoDeFallos, fallo: Fallo): Paso {
  const { orden, fase } = fallo;
  const origen = fallo.origen ?? 'a-cero';
  switch (fase) {
    case 'region':
      return buscarRegion(estado, fallo);
    case 'marco':
      return conseguirMarco(estado, fallo, origen);
    case 'enchufar':
      return enchufar(estado, fallo, origen);
    case 'repetir': {
      const enchufe = procesoLlamado(estado, orden.proceso)?.tabla[orden.pagina] ?? {
        marco: null,
        escribible: false,
      };
      return usar(estado, orden, enchufe, { origen, mayor: origen === 'disco' });
    }
  }
}
