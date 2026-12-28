/**
 * Varios hilos en el mismo árbol. Cada uno da un paso cada vez, y si quiere un pestillo que tiene otro se queda esperando.
 * Los cuatro protocolos son los del capítulo: sin nada, en cangrejo, con optimismo y con la de la derecha.
 */
import {
  avisar,
  caminoA,
  crear,
  esHoja,
  esSegura,
  hijoPara,
  letraNueva,
  meter,
  mitades,
  paginaDe,
  pisos,
  RAIZ,
  recortar,
} from './arbol.ts';
import type { Arbol } from './arbol.ts';

export const PROTOCOLOS = ['nada', 'cangrejo', 'optimista', 'derecha'] as const;
export type Protocolo = (typeof PROTOCOLOS)[number];
export type Modo = 'leer' | 'escribir';

export interface Configuracion {
  readonly protocolo: Protocolo;
  readonly arbol: Arbol;
  readonly buscan: readonly number[];
  readonly mete: number;
  /** Quién avanza en cada paso mientras nadie elija. Son los nombres de los hilos. */
  readonly guion: readonly string[];
}

/** Lo que va a hacer un hilo en su próximo paso. */
type Fase =
  | 'baja'
  | 'suelta-arriba'
  | 'lee'
  | 'pasa'
  | 'mete'
  | 'crea'
  | 'recorta'
  | 'sube'
  | 'avisa'
  | 'suelta'
  | 'otra-vez'
  | 'acabado';

export interface Hilo {
  readonly id: string;
  readonly que: 'busca' | 'mete';
  readonly clave: number;
  readonly fase: Fase;
  /** La página a la que va, o en la que está. */
  readonly pagina: string;
  /** Las que hay por encima, desde la raíz. */
  readonly camino: readonly string[];
  /** Los pestillos que tiene, en el orden en que los cogió. */
  readonly tiene: readonly string[];
  /** Si va cogiendo los de escritura desde arriba. */
  readonly aLoSeguro: boolean;
  /** La página que ha creado y la clave que la separa, mientras no se lo diga a la de arriba. */
  readonly nueva: { readonly id: string; readonly separa: number } | null;
  readonly encontrada: boolean | null;
  /** Los pasos que han dado otros mientras él no podía seguir. */
  readonly esperado: number;
}

export interface Estado {
  readonly protocolo: Protocolo;
  readonly arbol: Arbol;
  readonly hilos: readonly Hilo[];
  readonly guion: readonly string[];
  /** Dónde quedará cada página cuando se haya partido lo que haya que partir. Es para dejarle sitio desde el principio. */
  readonly sitios: readonly (readonly string[])[];
}

export interface Accion {
  readonly tipo: 'avanza';
  readonly hilo: string;
}

export type Suceso = {
  readonly hilo: string;
  readonly quien: string;
  /** Los hilos y las páginas a los que esto les cambia algo. */
  readonly cambian: { readonly hilos: readonly string[]; readonly paginas: readonly string[] };
} & QueOcurre;
type QueOcurre =
  | {
      readonly tipo: 'coge';
      readonly pagina: string;
      readonly modo: Modo;
      /** Por dónde sigue, si no es una hoja. */
      readonly hijo: string | null;
      readonly llena: boolean;
    }
  | { readonly tipo: 'mira'; readonly pagina: string; readonly hijo: string }
  | { readonly tipo: 'suelta'; readonly paginas: readonly string[] }
  | {
      readonly tipo: 'lee';
      readonly pagina: string;
      readonly clave: number;
      readonly esta: boolean;
      readonly deVerdad: boolean;
    }
  | { readonly tipo: 'pasa'; readonly pagina: string; readonly hasta: number; readonly derecha: string }
  | { readonly tipo: 'mete'; readonly pagina: string; readonly clave: number }
  | { readonly tipo: 'crea'; readonly pagina: string; readonly nueva: string }
  | { readonly tipo: 'recorta'; readonly pagina: string }
  | {
      readonly tipo: 'avisa';
      readonly pagina: string;
      readonly nueva: string;
      readonly separa: number;
      readonly seParte: boolean;
    }
  | { readonly tipo: 'otra-vez'; readonly pagina: string }
  | { readonly tipo: 'espera'; readonly pagina: string }
  | { readonly tipo: 'no-procede' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export const quienEs = ({ que, clave }: Pick<Hilo, 'que' | 'clave'>): string => `el que ${que} la ${clave}`;

/* — Empezar ———————————————————————————————————————————————————————————————————————— */

const DEL_QUE_METE = 'mete';
const delQueBusca = (cual: number): string => `busca-${cual + 1}`;

function hiloNuevo(id: string, que: Hilo['que'], clave: number): Hilo {
  return {
    id,
    que,
    clave,
    fase: 'baja',
    pagina: RAIZ,
    camino: [],
    tiene: [],
    aLoSeguro: false,
    nueva: null,
    encontrada: null,
    esperado: 0,
  };
}

/** Sin pestillos en los nodos no tiene nada que hacer al bajar, y empieza con la hoja ya encontrada. */
function elQueMete({ protocolo, arbol, mete }: Configuracion): Hilo {
  const hilo = hiloNuevo(DEL_QUE_METE, 'mete', mete);
  if (protocolo === 'cangrejo') return { ...hilo, aLoSeguro: true };
  if (protocolo === 'optimista') return hilo;
  const camino = caminoA(arbol, mete);
  const pagina = camino.at(-1) ?? RAIZ;
  const enLaHoja = { ...hilo, pagina, camino: camino.slice(0, -1) };
  if (protocolo === 'derecha') return enLaHoja;
  return { ...enLaHoja, fase: esSegura(arbol, paginaDe(arbol, pagina)) ? 'mete' : 'crea' };
}

/** Las páginas que habrá al final, haciendo solo lo del que mete. */
function sitiosDe(arbol: Arbol, clave: number): readonly (readonly string[])[] {
  const camino = [...caminoA(arbol, clave)];
  let actual = arbol;
  let suya: number | null = clave;
  for (let pagina = camino.pop(); pagina !== undefined; pagina = camino.pop()) {
    const cabe =
      suya === null
        ? paginaDe(actual, pagina).claves.length <= actual.caben
        : esSegura(actual, paginaDe(actual, pagina));
    const arriba = camino.at(-1);
    if (cabe || arriba === undefined) break;
    const nueva = letraNueva(actual);
    const { separa } = mitades(actual, pagina, suya);
    actual = avisar(recortar(crear(actual, pagina, suya), pagina, suya), arriba, separa, nueva);
    suya = null;
  }
  return pisos(actual);
}

export function iniciar(configuracion: Configuracion): Estado {
  const { protocolo, arbol, buscan, mete, guion } = configuracion;
  return {
    protocolo,
    arbol,
    hilos: [
      ...buscan.map((clave, cual) => hiloNuevo(delQueBusca(cual), 'busca', clave)),
      elQueMete(configuracion),
    ],
    guion,
    sitios: sitiosDe(arbol, mete),
  };
}

/* — Los pestillos —————————————————————————————————————————————————————————————————— */

/** Cómo coge cada uno sus páginas. El que mete con optimismo lee las de arriba, y la hoja la coge para escribir. */
export function modoDe(
  { protocolo, arbol }: Pick<Estado, 'protocolo' | 'arbol'>,
  hilo: Hilo,
  pagina: string,
): Modo {
  if (hilo.que === 'busca') return 'leer';
  return protocolo === 'optimista' && !hilo.aLoSeguro && !esHoja(paginaDe(arbol, pagina))
    ? 'leer'
    : 'escribir';
}

/** Los que tienen cogida una página, y para qué. */
export const quienesTienen = (
  estado: Estado,
  pagina: string,
): readonly { readonly hilo: Hilo; readonly modo: Modo }[] =>
  estado.hilos
    .filter(({ tiene }) => tiene.includes(pagina))
    .map((hilo) => ({ hilo, modo: modoDe(estado, hilo, pagina) }));

/** La página cuyo pestillo quiere coger en el próximo paso. */
export function quiere({ protocolo }: Estado, { fase, pagina, camino }: Hilo): string | null {
  if (protocolo === 'nada') return null;
  if (fase === 'baja') return pagina;
  return fase === 'sube' ? (camino.at(-1) ?? RAIZ) : null;
}

/** Si otro la tiene de una manera que no deja. Para leer caben varios, y para escribir, uno solo. */
export function espera(estado: Estado, hilo: Hilo): string | null {
  const pagina = quiere(estado, hilo);
  if (pagina === null) return null;
  const modo = modoDe(estado, hilo, pagina);
  const estorba = quienesTienen(estado, pagina).some(
    (otro) => otro.hilo.id !== hilo.id && (modo === 'escribir' || otro.modo === 'escribir'),
  );
  return estorba ? pagina : null;
}

/* — Un paso de un hilo ————————————————————————————————————————————————————————————— */

interface Hecho {
  readonly arbol?: Arbol;
  readonly hilo: Partial<Hilo>;
  readonly ocurre: QueOcurre;
}

/** Lo que hace en la página que acaba de coger, o adónde va después. */
function yaAhi(arbol: Arbol, hilo: Hilo): Partial<Hilo> {
  const pagina = paginaDe(arbol, hilo.pagina);
  if (!esHoja(pagina))
    return { fase: 'baja', pagina: hijoPara(pagina, hilo.clave), camino: [...hilo.camino, pagina.id] };
  if (hilo.que === 'busca') return { fase: 'lee' };
  return { fase: esSegura(arbol, pagina) ? 'mete' : 'crea' };
}

function bajar({ protocolo, arbol }: Estado, hilo: Hilo): Hecho {
  const pagina = paginaDe(arbol, hilo.pagina);
  const hijo = esHoja(pagina) ? null : hijoPara(pagina, hilo.clave);
  if (protocolo === 'nada')
    return hijo === null
      ? leer(arbol, hilo)
      : {
          hilo: { ...yaAhi(arbol, hilo), ...(esHoja(paginaDe(arbol, hijo)) ? { fase: 'lee' } : {}) },
          ocurre: { tipo: 'mira', pagina: pagina.id, hijo },
        };
  const tiene = [...hilo.tiene, pagina.id];
  const segura = esSegura(arbol, pagina);
  const ocurre: QueOcurre = {
    tipo: 'coge',
    pagina: pagina.id,
    modo: modoDe({ protocolo, arbol }, hilo, pagina.id),
    hijo,
    llena: hilo.que === 'mete' && !segura,
  };
  if (protocolo === 'derecha') {
    if (hijo !== null) return { hilo: { tiene, fase: 'suelta-arriba' }, ocurre };
    const seHaIdo = hilo.que === 'busca' && hilo.clave >= pagina.hasta;
    return { hilo: { tiene, ...(seHaIdo ? { fase: 'pasa' } : yaAhi(arbol, hilo)) }, ocurre };
  }
  // El que va a lo seguro solo suelta las de arriba si lo que se parta aquí no puede llegar a ellas.
  const sueltaArriba = hilo.tiene.length > 0 && (!hilo.aLoSeguro || segura);
  if (sueltaArriba) return { hilo: { tiene, fase: 'suelta-arriba' }, ocurre };
  if (hilo.que === 'mete' && !hilo.aLoSeguro && hijo === null && !segura)
    return { hilo: { tiene, fase: 'otra-vez' }, ocurre };
  return { hilo: { tiene, ...yaAhi(arbol, hilo) }, ocurre };
}

function leer(arbol: Arbol, hilo: Hilo): Hecho {
  const { claves } = paginaDe(arbol, hilo.pagina);
  const esta = claves.includes(hilo.clave);
  return {
    hilo: { encontrada: esta, fase: hilo.tiene.length > 0 ? 'suelta' : 'acabado' },
    ocurre: {
      tipo: 'lee',
      pagina: hilo.pagina,
      clave: hilo.clave,
      esta,
      deVerdad: arbol.paginas.some((una) => una.hijos === null && una.claves.includes(hilo.clave)),
    },
  };
}

/** Suelta todas menos la última que cogió, y sigue. */
function soltarArriba(estado: Estado, hilo: Hilo): Hecho {
  const { arbol, protocolo } = estado;
  if (protocolo === 'derecha')
    return { hilo: { tiene: [], ...yaAhi(arbol, hilo) }, ocurre: { tipo: 'suelta', paginas: hilo.tiene } };
  const pagina = paginaDe(arbol, hilo.pagina);
  const noCabe = hilo.que === 'mete' && !hilo.aLoSeguro && esHoja(pagina) && !esSegura(arbol, pagina);
  return {
    hilo: { tiene: hilo.tiene.slice(-1), ...(noCabe ? { fase: 'otra-vez' } : yaAhi(arbol, hilo)) },
    ocurre: { tipo: 'suelta', paginas: hilo.tiene.slice(0, -1) },
  };
}

/** La clave que se mete al partir una hoja. En un nodo ya está puesta. */
const laQueEntra = (arbol: Arbol, { pagina, clave }: Hilo): number | null =>
  esHoja(paginaDe(arbol, pagina)) ? clave : null;

function avisarArriba(estado: Estado, hilo: Hilo): Hecho {
  const { nueva, camino, tiene } = hilo;
  const arriba = camino.at(-1) ?? RAIZ;
  if (nueva === null) return { hilo: {}, ocurre: { tipo: 'no-procede' } };
  const arbol = avisar(estado.arbol, arriba, nueva.separa, nueva.id);
  const seParte = paginaDe(arbol, arriba).claves.length > arbol.caben;
  return {
    arbol,
    hilo: seParte
      ? { fase: 'crea', pagina: arriba, camino: camino.slice(0, -1), nueva: null }
      : { fase: tiene.length > 0 ? 'suelta' : 'acabado', nueva: null },
    ocurre: { tipo: 'avisa', pagina: arriba, nueva: nueva.id, separa: nueva.separa, seParte },
  };
}

function hacer(estado: Estado, hilo: Hilo): Hecho {
  const { arbol, protocolo } = estado;
  const { pagina, clave, tiene } = hilo;
  switch (hilo.fase) {
    case 'baja':
      return bajar(estado, hilo);
    case 'suelta-arriba':
      return soltarArriba(estado, hilo);
    case 'lee':
      return leer(arbol, hilo);
    case 'pasa': {
      const { hasta, derecha } = paginaDe(arbol, pagina);
      return {
        hilo: { tiene: [], fase: 'baja', pagina: derecha ?? pagina },
        ocurre: { tipo: 'pasa', pagina, hasta, derecha: derecha ?? pagina },
      };
    }
    case 'mete':
      return {
        arbol: meter(arbol, pagina, clave),
        hilo: { fase: tiene.length > 0 ? 'suelta' : 'acabado' },
        ocurre: { tipo: 'mete', pagina, clave },
      };
    case 'crea': {
      const entra = laQueEntra(arbol, hilo);
      const nueva = { id: letraNueva(arbol), separa: mitades(arbol, pagina, entra).separa };
      return {
        arbol: crear(arbol, pagina, entra),
        hilo: { nueva, fase: 'recorta' },
        ocurre: { tipo: 'crea', pagina, nueva: nueva.id },
      };
    }
    case 'recorta':
      return {
        arbol: recortar(arbol, pagina, laQueEntra(arbol, hilo)),
        hilo: { fase: protocolo === 'derecha' ? 'sube' : 'avisa' },
        ocurre: { tipo: 'recorta', pagina },
      };
    // Con la de la derecha se suelta la hoja antes de coger la de arriba, y entonces son dos pasos.
    case 'sube': {
      const arriba = hilo.camino.at(-1) ?? RAIZ;
      if (tiene.length > 0 && !tiene.includes(arriba))
        return { hilo: { tiene: [] }, ocurre: { tipo: 'suelta', paginas: tiene } };
      return {
        hilo: { tiene: [arriba], fase: 'avisa' },
        ocurre: { tipo: 'coge', pagina: arriba, modo: 'escribir', hijo: null, llena: false },
      };
    }
    case 'avisa':
      return avisarArriba(estado, hilo);
    case 'otra-vez':
      return {
        hilo: { tiene: [], camino: [], pagina: RAIZ, fase: 'baja', aLoSeguro: true },
        ocurre: { tipo: 'otra-vez', pagina },
      };
    case 'suelta':
      return { hilo: { tiene: [], fase: 'acabado' }, ocurre: { tipo: 'suelta', paginas: tiene } };
    case 'acabado':
      return { hilo: {}, ocurre: { tipo: 'no-procede' } };
  }
}

/** Cómo está cada uno, dicho en dos o tres palabras. */
export function comoEsta(estado: Estado, hilo: Hilo): string {
  const { fase, pagina, que, camino, encontrada } = hilo;
  const ocupada = espera(estado, hilo);
  if (ocupada !== null) return `espera a la ${ocupada}`;
  switch (fase) {
    case 'baja':
      return `va a la ${pagina}`;
    case 'lee':
      return estado.protocolo === 'nada' ? `va a la ${pagina}` : `en la ${pagina}`;
    case 'suelta-arriba':
    case 'pasa':
    case 'mete':
    case 'crea':
    case 'recorta':
    case 'otra-vez':
      return `en la ${pagina}`;
    case 'sube':
    case 'avisa':
      return `va a avisar a la ${camino.at(-1) ?? RAIZ}`;
    case 'suelta':
      return 'le falta soltar';
    case 'acabado':
      if (que === 'mete') return 'ya la ha metido';
      return encontrada === true ? 'la ha encontrado' : 'dice que no está';
  }
}

function queCambia(antes: Estado, ahora: Estado): Suceso['cambian'] {
  const deLaPagina = (estado: Estado, id: string): string => {
    const pagina = estado.arbol.paginas.find((una) => una.id === id);
    return JSON.stringify([pagina, quienesTienen(estado, id).map(({ hilo, modo }) => [hilo.id, modo])]);
  };
  const distinto = (uno: Hilo, i: number): boolean => {
    const era = antes.hilos[i];
    return (
      era === undefined ||
      comoEsta(antes, era) !== comoEsta(ahora, uno) ||
      era.tiene.join() !== uno.tiene.join() ||
      era.esperado !== uno.esperado
    );
  };
  return {
    hilos: ahora.hilos.filter(distinto).map(({ id }) => id),
    paginas: ahora.arbol.paginas
      .map(({ id }) => id)
      .filter((id) => deLaPagina(antes, id) !== deLaPagina(ahora, id)),
  };
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, { hilo: cual }: Accion): Paso {
  const hilo = estado.hilos.find(({ id }) => id === cual);
  const nada = { hilos: [], paginas: [] };
  if (hilo === undefined)
    return { estado, sucesos: [{ tipo: 'no-procede', hilo: cual, quien: 'nadie', cambian: nada }] };
  const quien = quienEs(hilo);
  const ocupada = espera(estado, hilo);
  if (ocupada !== null)
    return { estado, sucesos: [{ tipo: 'espera', pagina: ocupada, hilo: cual, quien, cambian: nada }] };
  const { arbol = estado.arbol, hilo: cambios, ocurre } = hacer(estado, hilo);
  if (ocurre.tipo === 'no-procede')
    return { estado, sucesos: [{ ...ocurre, hilo: cual, quien, cambian: nada }] };
  const [tocaba, ...guion] = estado.guion;
  const ahora: Estado = {
    ...estado,
    arbol,
    hilos: estado.hilos.map((uno) =>
      uno.id === cual
        ? { ...uno, ...cambios }
        : { ...uno, esperado: uno.esperado + (espera(estado, uno) === null ? 0 : 1) },
    ),
    // Si se elige a otro, la historia ya es otra.
    guion: tocaba === cual ? guion : [],
  };
  return { estado: ahora, sucesos: [{ ...ocurre, hilo: cual, quien, cambian: queCambia(estado, ahora) }] };
}

const pueden = (estado: Estado): readonly Hilo[] =>
  estado.hilos.filter((hilo) => hilo.fase !== 'acabado' && espera(estado, hilo) === null);

export const alternativas = (estado: Estado): readonly Accion[] =>
  pueden(estado).map(({ id }) => ({ tipo: 'avanza', hilo: id }));

/** El que diga el guion, y si no puede o ya se ha acabado, el primero que pueda. */
export function siguiente(estado: Estado): Accion | null {
  const [tocaba] = estado.guion;
  const quienes = pueden(estado);
  const hilo = quienes.find(({ id }) => id === tocaba) ?? quienes[0];
  return hilo === undefined ? null : { tipo: 'avanza', hilo: hilo.id };
}
