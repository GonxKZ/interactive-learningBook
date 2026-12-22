/**
 * Un banco de DRAM con su búfer de fila: qué hace con cada petición y cuánto tarda. Todo son cuentas con las
 * esperas de una DDR3, sin reloj ni azar.
 */
import type { Transicion } from '../../laboratorios/nucleo/motor.ts';
import type {
  Accion,
  Atendida,
  Configuracion,
  Estado,
  FilaAbierta,
  Golpeo,
  Golpes,
  Motivo,
  Peticion,
  Suceso,
  Tiempos,
} from './tipos.ts';

export const FILAS = 32_768;
export const FILAS_POR_SUBARRAY = 512;
/** Lo menos que se midió: aperturas de una fila que bastan para cambiar un bit de la de al lado. */
export const UMBRAL = 139_000;
export const COLA_MAXIMA = 24;

/** Kim y otros (2012), tabla 1, redondeados. */
export const DDR3: Tiempos = { abrir: 15, leer: 15, cerrar: 15, rellenar: 35 };

type Paso = Transicion<Estado, Suceso>;

export const existe = (fila: number): boolean => Number.isInteger(fila) && fila >= 0 && fila < FILAS;

export const subarrayDe = (fila: number): number => Math.floor(fila / FILAS_POR_SUBARRAY);

/** Lo que pasa entre dos aperturas de un mismo banco, si no se hace otra cosa que abrir, leer y cerrar: tRC. */
export const entreAperturas = ({ abrir, leer, cerrar, rellenar }: Tiempos): number =>
  Math.max(abrir + leer, rellenar) + cerrar;

/** Las filas que la apertura de esta estropea. Entre dos subarrays hay una hilera de amplificadores, y ahí no llega. */
export const vecinasDe = (fila: number): readonly number[] =>
  [fila - 1, fila + 1].filter((otra) => existe(otra) && subarrayDe(otra) === subarrayDe(fila));

/** La fila que ocupa el búfer que necesita esta otra. */
export function enSuBufer({ configuracion, abiertas }: Estado, fila: number): FilaAbierta | undefined {
  if (configuracion.bufer === 'uno-por-banco') return abiertas[0];
  return abiertas.find((abierta) => subarrayDe(abierta.fila) === subarrayDe(fila));
}

export function iniciar(configuracion: Configuracion): Estado {
  return {
    configuracion,
    momento: 0,
    pendientes: configuracion.cola.map((fila, lugar) => ({ numero: lugar + 1, fila, llego: 0 })),
    atendidas: [],
    abiertas: [],
    aperturas: 0,
    encargo: null,
    ultimoCierre: null,
    repasos: 0,
    proximoRepaso: configuracion.refresco?.cada ?? null,
    golpes: [],
    estropeadas: [],
  };
}

const noProcede = (estado: Estado, motivo: Motivo, fila: number | null = null): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo, fila }],
});

const porFila = (a: { readonly fila: number }, b: { readonly fila: number }): number => a.fila - b.fila;

/** Abre unas filas tantas veces cada una. Al abrirse se rellenan, y sus vecinas reciben los golpes. */
function golpearVecinas(
  { golpes, estropeadas }: Estado,
  filas: readonly number[],
  veces: number,
): Pick<Estado, 'golpes' | 'estropeadas'> & { readonly rotas: readonly Golpes[] } {
  const cuantos = new Map(golpes.map((golpe) => [golpe.fila, golpe.cuantos]));
  for (const vecina of filas.flatMap(vecinasDe)) cuantos.set(vecina, (cuantos.get(vecina) ?? 0) + veces);
  for (const fila of filas) cuantos.delete(fila);
  const nuevos = [...cuantos].map(([fila, total]): Golpes => ({ fila, cuantos: total })).sort(porFila);
  const rotas = nuevos.filter(({ fila, cuantos: total }) => total >= UMBRAL && !estropeadas.includes(fila));
  return {
    golpes: nuevos,
    estropeadas: [...estropeadas, ...rotas.map(({ fila }) => fila)].sort((a, b) => a - b),
    rotas,
  };
}

const estropeadas = (rotas: readonly Golpes[]): readonly Suceso[] =>
  rotas.map(({ fila, cuantos }): Suceso => ({ tipo: 'estropeada', fila, golpes: cuantos }));

/*
 * Atender a la primera de la cola es cerrar la fila que le estorba, abrir la suya y leer, sin nada en medio. Si el
 * banco hace otra cosa que lleve tiempo, el encargo se suelta: lo que iba hecho pasa a ser espera.
 */

/** Cerrar la fila que ocupa el búfer que quiere la primera es empezar a atenderla. */
function alCerrar(estado: Estado, fila: number): Estado['encargo'] {
  const [primera] = estado.pendientes;
  if (primera === undefined || primera.fila === fila) return null;
  return enSuBufer(estado, primera.fila)?.fila === fila ? { desde: estado.momento, caso: 'conflicto' } : null;
}

/** Abrir la suya también, y sigue con lo que hubiera empezado. */
const alAbrir = ({ encargo, momento, pendientes }: Estado, fila: number): Estado['encargo'] =>
  pendientes[0]?.fila === fila ? (encargo ?? { desde: momento, caso: 'vacio' }) : null;

function cerrar(estado: Estado, fila: number): Paso {
  const abierta = estado.abiertas.find((otra) => otra.fila === fila);
  if (abierta === undefined) return noProcede(estado, 'no-esta-abierta', fila);
  const { tiempos } = estado.configuracion;
  const empieza = Math.max(estado.momento, abierta.desde + tiempos.rellenar);
  return {
    estado: {
      ...estado,
      momento: empieza + tiempos.cerrar,
      abiertas: estado.abiertas.filter((otra) => otra !== abierta),
      encargo: alCerrar(estado, fila),
      ultimoCierre: empieza - abierta.desde,
    },
    sucesos: [{ tipo: 'cerrada', fila, espera: empieza - estado.momento }],
  };
}

function abrir(estado: Estado, fila: number): Paso {
  if (!existe(fila)) return noProcede(estado, 'no-hay-tal-fila');
  const ocupa = enSuBufer(estado, fila);
  if (ocupa?.fila === fila) return noProcede(estado, 'ya-esta-abierta', fila);
  if (ocupa !== undefined) return noProcede(estado, 'bufer-ocupado', ocupa.fila);
  const { rotas, ...vecinas } = golpearVecinas(estado, [fila], 1);
  return {
    estado: {
      ...estado,
      ...vecinas,
      momento: estado.momento + estado.configuracion.tiempos.abrir,
      abiertas: [...estado.abiertas, { fila, desde: estado.momento }].sort(porFila),
      aperturas: estado.aperturas + 1,
      encargo: alAbrir(estado, fila),
    },
    sucesos: [{ tipo: 'abierta', fila }, ...estropeadas(rotas)],
  };
}

function leer(estado: Estado): Paso {
  const [primera, ...pendientes] = estado.pendientes;
  if (primera === undefined) return noProcede(estado, 'cola-vacia');
  if (enSuBufer(estado, primera.fila)?.fila !== primera.fila) {
    return noProcede(estado, 'fila-sin-abrir', primera.fila);
  }
  const momento = estado.momento + estado.configuracion.tiempos.leer;
  const { desde, caso } = estado.encargo ?? { desde: estado.momento, caso: 'acierto' };
  const atendida: Atendida = { ...primera, caso, espero: desde - primera.llego, tardo: momento - desde };
  return {
    estado: {
      ...estado,
      momento,
      pendientes,
      atendidas: [...estado.atendidas, atendida],
      encargo: null,
    },
    sucesos: [{ tipo: 'leida', atendida }],
  };
}

function repasar(estado: Estado): Paso {
  const { tiempos, refresco } = estado.configuracion;
  if (refresco === null || estado.proximoRepaso === null) return noProcede(estado, 'nadie-repasa');
  const { abiertas, momento, proximoRepaso } = estado;
  const todasRellenas = Math.max(momento, ...abiertas.map(({ desde }) => desde + tiempos.rellenar));
  const acaba = todasRellenas + (abiertas.length > 0 ? tiempos.cerrar : 0) + refresco.dura;
  // Si se adelanta, el siguiente conserva su hora. Si llega tarde, los que ya han pasado no se hacen.
  const saltos = Math.max(0, Math.floor((acaba - proximoRepaso) / refresco.cada) + 1);
  return {
    estado: {
      ...estado,
      momento: acaba,
      encargo: null,
      abiertas: [],
      repasos: estado.repasos + 1,
      proximoRepaso: proximoRepaso + saltos * refresco.cada,
      golpes: [],
    },
    sucesos: [
      {
        tipo: 'repasadas',
        cerradas: abiertas.map(({ fila }) => fila),
        rellenadas: estado.configuracion.golpeo === null ? [] : estado.golpes.map(({ fila }) => fila),
      },
    ],
  };
}

/** Las veces que se puede abrir cada una de las dos filas antes de que toque repasar, sin pasar de la tanda. */
function golpesQueCaben({ configuracion, momento, proximoRepaso }: Estado, { tanda }: Golpeo): number {
  if (proximoRepaso === null) return tanda;
  const deCadaUna = 2 * entreAperturas(configuracion.tiempos);
  return Math.max(0, Math.min(tanda, Math.floor((proximoRepaso - momento) / deCadaUna)));
}

function golpear(estado: Estado): Paso {
  const { golpeo, tiempos } = estado.configuracion;
  if (golpeo === null) return noProcede(estado, 'nadie-golpea');
  const [ocupa] = estado.abiertas;
  if (ocupa !== undefined) return noProcede(estado, 'bufer-ocupado', ocupa.fila);
  const veces = golpesQueCaben(estado, golpeo);
  if (veces === 0) return noProcede(estado, 'toca-repasar');
  const { rotas, ...golpeadas } = golpearVecinas(estado, golpeo.filas, veces);
  return {
    estado: {
      ...estado,
      ...golpeadas,
      momento: estado.momento + 2 * veces * entreAperturas(tiempos),
      aperturas: estado.aperturas + 2 * veces,
      encargo: null,
    },
    sucesos: [
      {
        tipo: 'golpeadas',
        filas: golpeo.filas,
        veces,
        vecinas: golpeo.filas.flatMap(vecinasDe).filter((fila) => !golpeo.filas.includes(fila)),
      },
      ...estropeadas(rotas),
    ],
  };
}

function adelantar(estado: Estado, numero: number): Paso {
  const peticion = estado.pendientes.find((otra) => otra.numero === numero);
  if (peticion === undefined) return noProcede(estado, 'no-esta-en-la-cola');
  if (peticion === estado.pendientes[0]) return noProcede(estado, 'ya-es-la-primera', peticion.fila);
  return {
    estado: {
      ...estado,
      pendientes: [peticion, ...estado.pendientes.filter((otra) => otra !== peticion)],
      encargo: null,
    },
    sucesos: [{ tipo: 'adelantada', peticion }],
  };
}

function pedir(estado: Estado, fila: number): Paso {
  if (!existe(fila)) return noProcede(estado, 'no-hay-tal-fila');
  if (estado.pendientes.length >= COLA_MAXIMA) return noProcede(estado, 'cola-llena', fila);
  const numero = estado.atendidas.length + estado.pendientes.length + 1;
  const peticion: Peticion = { numero, fila, llego: estado.momento };
  return {
    estado: { ...estado, pendientes: [...estado.pendientes, peticion] },
    sucesos: [{ tipo: 'pedida', peticion }],
  };
}

export function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'cerrar':
      return cerrar(estado, accion.fila);
    case 'abrir':
      return abrir(estado, accion.fila);
    case 'leer':
      return leer(estado);
    case 'repasar':
      return repasar(estado);
    case 'golpear':
      return golpear(estado);
    case 'adelantar':
      return adelantar(estado, accion.peticion);
    case 'pedir':
      return pedir(estado, accion.fila);
  }
}

/** El programa que golpea lo deja cuando ha conseguido cambiar algo o cuando ha visto pasar sus repasos. */
const sigueGolpeando = ({ repasos, estropeadas: rotas }: Estado, golpeo: Golpeo): boolean =>
  rotas.length === 0 && repasos < golpeo.repasos;

export function siguiente(estado: Estado): Accion | null {
  const { golpeo } = estado.configuracion;
  if (golpeo !== null && sigueGolpeando(estado, golpeo)) {
    const [ocupa] = estado.abiertas;
    if (ocupa !== undefined) return { tipo: 'cerrar', fila: ocupa.fila };
    return { tipo: golpesQueCaben(estado, golpeo) === 0 ? 'repasar' : 'golpear' };
  }
  const [primera] = estado.pendientes;
  if (primera === undefined) return null;
  if (estado.proximoRepaso !== null && estado.momento >= estado.proximoRepaso) return { tipo: 'repasar' };
  const ocupa = enSuBufer(estado, primera.fila);
  if (ocupa === undefined) return { tipo: 'abrir', fila: primera.fila };
  return ocupa.fila === primera.fila ? { tipo: 'leer' } : { tipo: 'cerrar', fila: ocupa.fila };
}
