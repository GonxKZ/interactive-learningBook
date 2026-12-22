/** Lo que un proceso le pide al sistema operativo: reservar, bifurcarse, devolver memoria y terminar. */
import {
  comprometeUna,
  comprometidas,
  contiene,
  estaVivo,
  libresEn,
  nombrar,
  procesoLlamado,
  proximaOrden,
} from './consultas.ts';
import { empezarAcceso, seguirFallo, traerDelDisco } from './fallo.ts';
import { acabar, cambiarProceso, recuperables, soltarSobrantes, tomarMarco, type Paso } from './marcos.ts';
import type {
  Enchufe,
  EstadoDeFallos,
  MotivoDeNoProceder,
  Orden,
  Proceso,
  Region,
  RegionReservada,
} from './tipos.ts';
import { PAGINA_MAXIMA, PAGINAS_MAXIMAS_POR_REGION } from './tipos.ts';

export const noProcede = (estado: EstadoDeFallos, motivo: MotivoDeNoProceder): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

const esPagina = (pagina: number): boolean =>
  Number.isSafeInteger(pagina) && pagina >= 0 && pagina <= PAGINA_MAXIMA;

/** Con el nombre de una región se la señala en el dibujo, así que solo lleva letras sin tilde, cifras y guiones. */
const NOMBRE_DE_REGION = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const NOMBRE_DE_PROCESO = /^[A-Z]$/u;

function porQueNoCabe(
  estado: EstadoDeFallos,
  { regiones }: Proceso,
  region: Region,
): MotivoDeNoProceder | null {
  const { inicio, paginas, archivo } = region;
  if (!NOMBRE_DE_REGION.test(region.nombre)) return 'nombre-imposible';
  const cabe = Number.isSafeInteger(paginas) && paginas > 0 && paginas <= PAGINAS_MAXIMAS_POR_REGION;
  if (!cabe || !esPagina(inicio) || !esPagina(inicio + paginas - 1)) return 'region-imposible';
  if (archivo !== null && estado.disco[archivo.nombre] === undefined) return 'archivo-desconocido';
  if (archivo !== null && !esPagina(archivo.desde)) return 'region-imposible';
  if (regiones.some(({ nombre }) => nombre === region.nombre)) return 'nombre-usado';
  const pisa = regiones.some((otra) => inicio < otra.inicio + otra.paginas && otra.inicio < inicio + paginas);
  return pisa ? 'region-encima' : null;
}

/**
 * ¿Se puede prometer esta memoria? Cada trozo es una región. En el modo habitual de Linux se mira si cada uno
 * cabría él solo en la memoria, y no lo que ya se haya prometido.
 */
function sePuedePrometer(estado: EstadoDeFallos, trozos: readonly number[]): boolean {
  const total = estado.marcos.length;
  switch (estado.configuracion.compromiso) {
    case 'siempre':
      return true;
    case 'segun':
      return trozos.every((paginas) => paginas <= total);
    case 'nunca':
      return trozos.reduce((suma, paginas) => suma + paginas, comprometidas(estado)) <= total;
  }
}

const sinCompromiso = (
  estado: EstadoDeFallos,
  proceso: Proceso,
  paginas: number,
  para: 'mmap' | 'fork',
): Paso => ({
  estado,
  sucesos: [
    {
      tipo: 'sin-compromiso',
      proceso: proceso.nombre,
      paginas,
      prometidas: estado.configuracion.compromiso === 'nunca' ? comprometidas(estado) : null,
      limite: estado.marcos.length,
      para,
    },
  ],
});

function reservar(estado: EstadoDeFallos, proceso: Proceso, region: Region): Paso {
  const motivo = porQueNoCabe(estado, proceso, region);
  if (motivo !== null) return noProcede(estado, motivo);
  const nuevas = comprometeUna(region);
  if (!sePuedePrometer(estado, [nuevas])) return sinCompromiso(estado, proceso, nuevas, 'mmap');
  const creadas = estado.creadas + (region.compartida && region.archivo === null ? 1 : 0);
  const objeto = region.archivo?.nombre ?? (region.compartida ? `#${creadas}` : null);
  const reservada: RegionReservada = { ...region, objeto, conPropias: false };
  return {
    estado: cambiarProceso({ ...estado, creadas }, proceso.nombre, (antes) => ({
      ...antes,
      regiones: [...antes.regiones, reservada].toSorted((una, otra) => una.inicio - otra.inicio),
    })),
    sucesos: [{ tipo: 'reserva', proceso: proceso.nombre, region, comprometidas: nuevas }],
  };
}

const lineasDe = (region: Region, tabla: Proceso['tabla']): readonly (readonly [number, Enchufe])[] =>
  Object.entries(tabla)
    .map(([pagina, enchufe]) => [Number(pagina), enchufe] as const)
    .filter(([pagina]) => contiene(region, pagina));

/**
 * Crea un hijo con las mismas regiones. Solo se copian las líneas de las regiones en las que ya hay páginas
 * propias: las demás se pueden volver a llenar igual que se llenaron.
 */
function bifurcar(estado: EstadoDeFallos, padre: Proceso, hijo: string): Paso {
  if (!NOMBRE_DE_PROCESO.test(hijo)) return noProcede(estado, 'nombre-imposible');
  if (procesoLlamado(estado, hijo) !== undefined) return noProcede(estado, 'nombre-usado');
  const trozos = padre.regiones.filter(({ compartida }) => !compartida).map(comprometeUna);
  if (!sePuedePrometer(estado, trozos)) {
    const paginas = trozos.reduce((suma, uno) => suma + uno, 0);
    return sinCompromiso(estado, padre, paginas, 'fork');
  }
  const { fork, protegerAlCopiar } = estado.configuracion;
  const lineas = padre.regiones
    .filter(({ conPropias }) => conPropias)
    .flatMap((region) => lineasDe(region, padre.tabla));
  const sinApuntar = padre.regiones
    .filter((region) => !region.conPropias && lineasDe(region, padre.tabla).length > 0)
    .map(({ nombre }) => nombre);
  /** El contenido que hay que copiar ya; `null` si basta con apuntar al mismo marco. */
  const paraCopiar = ({ marco }: Enchufe): string | null => {
    const lleno = marco === null ? null : estado.marcos[marco];
    return fork === 'todo' && lleno?.cache === null ? lleno.contenido : null;
  };
  const hacenFalta = lineas.filter(([, enchufe]) => paraCopiar(enchufe) !== null).length;
  const hay = libresEn(estado) + recuperables(estado).length;
  if (hacenFalta > hay) {
    return { estado, sucesos: [{ tipo: 'fork-sin-sitio', proceso: padre.nombre, hacenFalta, hay }] };
  }
  let actual = estado;
  let sucesos: Paso['sucesos'] = [];
  let protegidas = 0;
  const compartidos = new Set<number>();
  const delPadre: Record<string, Enchufe> = { ...padre.tabla };
  const delHijo: Record<string, Enchufe> = {};
  for (const [pagina, enchufe] of lineas) {
    const contenido = paraCopiar(enchufe);
    if (contenido !== null) {
      const tomado = tomarMarco(actual, { contenido, cache: null, sucio: false }, padre.nombre);
      actual = tomado.estado;
      sucesos = [...sucesos, ...tomado.sucesos];
      delHijo[pagina] = { marco: tomado.marco, escribible: enchufe.escribible };
      continue;
    }
    const protege = protegerAlCopiar && enchufe.escribible;
    const linea = protege ? { ...enchufe, escribible: false } : enchufe;
    if (protege) protegidas += 1;
    if (enchufe.marco !== null) compartidos.add(enchufe.marco);
    delHijo[pagina] = linea;
    delPadre[pagina] = linea;
  }
  const nacido: Proceso = {
    nombre: hijo,
    regiones: padre.regiones,
    tabla: delHijo,
    menores: 0,
    mayores: 0,
    copias: 0,
    senal: null,
  };
  const conHijo = cambiarProceso(actual, padre.nombre, (antes) => ({
    ...antes,
    tabla: delPadre,
    copias: antes.copias + hacenFalta,
  }));
  return {
    estado: {
      ...conHijo,
      procesos: [...conHijo.procesos, nacido],
      cuentas: { ...conHijo.cuentas, copias: conHijo.cuentas.copias + hacenFalta },
    },
    sucesos: [
      ...sucesos,
      {
        tipo: 'bifurca',
        proceso: padre.nombre,
        hijo,
        copiadas: hacenFalta,
        compartidas: compartidos.size,
        protegidas,
        sinApuntar,
      },
    ],
  };
}

/** Quita unas líneas de la tabla y deja libres los marcos que se queden sin nadie. */
function desenchufar(
  estado: EstadoDeFallos,
  nombre: string,
  quitar: (pagina: number) => boolean,
): { readonly estado: EstadoDeFallos; readonly libres: readonly number[] } {
  return soltarSobrantes(
    cambiarProceso(estado, nombre, (antes) => ({
      ...antes,
      tabla: Object.fromEntries(Object.entries(antes.tabla).filter(([pagina]) => !quitar(Number(pagina)))),
    })),
  );
}

function olvidar(
  estado: EstadoDeFallos,
  { proceso, pagina, cuantas }: Extract<Orden, { tipo: 'olvidar' }>,
): Paso {
  if (!esPagina(pagina) || !Number.isSafeInteger(cuantas) || cuantas < 1)
    return noProcede(estado, 'pagina-imposible');
  const seOlvida = (una: number): boolean => una >= pagina && una < pagina + cuantas;
  const quitadas = Object.keys(procesoLlamado(estado, proceso)?.tabla ?? {})
    .map(Number)
    .filter(seOlvida)
    .toSorted((una, otra) => una - otra)
    .map((una) => nombrar(estado, proceso, una));
  const { estado: sin, libres } = desenchufar(estado, proceso, seOlvida);
  return {
    estado: sin,
    sucesos: [{ tipo: 'olvida', pagina: nombrar(estado, proceso, pagina), cuantas, quitadas, libres }],
  };
}

function soltar(estado: EstadoDeFallos, proceso: Proceso, nombre: string): Paso {
  const region = proceso.regiones.find((una) => una.nombre === nombre);
  if (region === undefined) return noProcede(estado, 'region-desconocida');
  const sinRegion = cambiarProceso(estado, proceso.nombre, (antes) => ({
    ...antes,
    regiones: antes.regiones.filter((una) => una !== region),
  }));
  const { estado: sin, libres } = desenchufar(sinRegion, proceso.nombre, (pagina) =>
    contiene(region, pagina),
  );
  return { estado: sin, sucesos: [{ tipo: 'suelta', proceso: proceso.nombre, region: nombre, libres }] };
}

function leerDeFuera(estado: EstadoDeFallos, archivo: string, pagina: number): Paso {
  if (estado.disco[archivo]?.[pagina] === undefined) return noProcede(estado, 'archivo-desconocido');
  const marco = estado.cache[archivo]?.[pagina];
  if (marco !== undefined) {
    return { estado, sucesos: [{ tipo: 'lee-de-fuera', archivo, pagina, marco, estaba: true }] };
  }
  const traido = traerDelDisco(estado, archivo, pagina, null);
  if (traido.marco === null) return { estado: traido.estado, sucesos: traido.sucesos };
  return {
    estado: traido.estado,
    sucesos: [
      ...traido.sucesos,
      { tipo: 'lee-de-fuera', archivo, pagina, marco: traido.marco, estaba: false },
    ],
  };
}

export function empezar(estado: EstadoDeFallos, orden: Orden): Paso {
  if (orden.tipo === 'leer-de-fuera') return leerDeFuera(estado, orden.archivo, orden.pagina);
  const proceso = procesoLlamado(estado, orden.proceso);
  if (proceso === undefined) return noProcede(estado, 'proceso-desconocido');
  if (!estaVivo(proceso)) return noProcede(estado, 'proceso-terminado');
  switch (orden.tipo) {
    case 'reservar':
      return reservar(estado, proceso, orden.region);
    case 'leer':
    case 'escribir':
      return esPagina(orden.pagina) ? empezarAcceso(estado, orden) : noProcede(estado, 'pagina-imposible');
    case 'fork':
      return bifurcar(estado, proceso, orden.hijo);
    case 'olvidar':
      return olvidar(estado, orden);
    case 'soltar':
      return soltar(estado, proceso, orden.region);
    case 'terminar': {
      const { estado: sinEl, libres } = acabar(estado, proceso.nombre, null);
      return { estado: sinEl, sucesos: [{ tipo: 'termina', proceso: proceso.nombre, libres }] };
    }
  }
}

export function paso(estado: EstadoDeFallos): Paso {
  if (estado.enCurso !== null) return seguirFallo(estado, estado.enCurso);
  const proxima = proximaOrden(estado);
  if (proxima === null) return noProcede(estado, 'nada-que-hacer');
  return empezar({ ...estado, empezadas: proxima.posicion + 1 }, proxima.orden);
}

/** Todos los pasos de una orden, seguidos. */
export function ordenEntera(estado: EstadoDeFallos): Paso {
  const primero = paso(estado);
  if (primero.sucesos.some(({ tipo }) => tipo === 'no-procede')) return primero;
  let { estado: actual, sucesos } = primero;
  while (actual.enCurso !== null) {
    const siguiente = seguirFallo(actual, actual.enCurso);
    actual = siguiente.estado;
    sucesos = [...sucesos, ...siguiente.sucesos];
  }
  return { estado: actual, sucesos: sucesos.map((suceso) => ({ ...suceso, deUnaVez: true })) };
}

export function mandar(estado: EstadoDeFallos, orden: Orden): Paso {
  return estado.enCurso === null ? empezar(estado, orden) : noProcede(estado, 'a-medias');
}
