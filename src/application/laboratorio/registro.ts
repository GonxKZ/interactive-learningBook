/**
 * El registro de laboratorios e instrumentos, que nadie escribe a mano.
 *
 * Cada laboratorio tiene su portada en `labNN/laboratorio.ts` y cada mesa vive en su carpeta,
 * `labNN/<mesa>/mesa.ts`; un instrumento, en `ins-…/instrumento.ts`. Todos exportan por defecto: la
 * portada tal cual y las mesas envueltas con `registrar`. La interfaz encuentra esos archivos con
 * `import.meta.glob` y entrega aquí lo que exporta cada uno, por su ruta. Este módulo los ordena,
 * comprueba que la carpeta, la ficha y la portada dicen lo mismo y explica lo que no encaja.
 *
 * La carpeta `comun/` de un laboratorio guarda lo que comparten sus mesas y no es una mesa.
 */
import {
  LABORATORIOS,
  esIdInstrumento,
  esIdLaboratorio,
  esNombreEstable,
} from '#dominio/compartido/identificadores.ts';
import type { IdInstrumento, IdLaboratorio, IdMesa, IdMotor } from '#dominio/compartido/identificadores.ts';
import type { FichaDeMesa, Laboratorio, MesaRegistrada } from '#dominio/laboratorios/nucleo/motor.ts';
import { faltasDeTexto } from './texto.ts';

/** Lo que exporta por defecto cada archivo de la convención, por su ruta. */
export interface Modulos {
  /** De `…/laboratorios/labNN/laboratorio.ts`. */
  readonly portadas: Readonly<Record<string, unknown>>;
  /** De `…/laboratorios/labNN/<mesa>/mesa.ts`. */
  readonly mesas: Readonly<Record<string, unknown>>;
  /** De `…/instrumentos/ins-…/instrumento.ts`. */
  readonly instrumentos: Readonly<Record<string, unknown>>;
}

export interface LaboratorioRegistrado {
  readonly portada: Laboratorio;
  /** Sus mesas, en el orden de la portada. */
  readonly mesas: ReadonlyMap<IdMesa, MesaRegistrada>;
}

export interface Registro {
  /** Los laboratorios por orden, de `lab01` a `lab12`. */
  readonly laboratorios: ReadonlyMap<IdLaboratorio, LaboratorioRegistrado>;
  /** Los instrumentos por orden alfabético. */
  readonly instrumentos: ReadonlyMap<IdInstrumento, MesaRegistrada>;
  /** Lo que no encaja, cada cosa en una frase que dice dónde está. Vacío si todo encaja. */
  readonly defectos: readonly string[];
}

/** La carpeta de lo que comparten las mesas de un laboratorio. */
const COMUN = 'comun';

const PRIMER_LABORATORIO = LABORATORIOS[0];
const ULTIMO_LABORATORIO = LABORATORIOS[LABORATORIOS.length - 1] ?? PRIMER_LABORATORIO;

interface PortadaLeida {
  readonly id: string;
  readonly titulo: string;
  readonly resumen: string;
  readonly mesas: readonly string[];
  readonly previstas: readonly string[];
}

/** Una lista en la que todo son textos; `null` si no lo es. */
function leerNombres(valor: unknown): readonly string[] | null {
  if (!Array.isArray(valor)) return null;
  const nombres = valor.filter((nombre): nombre is string => typeof nombre === 'string');
  return nombres.length === valor.length ? nombres : null;
}

function leerPortada(valor: unknown): PortadaLeida | null {
  if (typeof valor !== 'object' || valor === null) return null;
  if (!('id' in valor && 'titulo' in valor && 'resumen' in valor && 'mesas' in valor)) return null;
  const { id, titulo, resumen } = valor;
  if (typeof id !== 'string' || typeof titulo !== 'string' || typeof resumen !== 'string') return null;
  const mesas = leerNombres(valor.mesas);
  const previstas = leerNombres('previstas' in valor ? (valor.previstas ?? []) : []);
  return mesas === null || previstas === null ? null : { id, titulo, resumen, mesas, previstas };
}

/** Si un valor es lo que devuelve `registrar`. Lo demás de la ficha lo comprueba el arnés. */
export function esMesaRegistrada(valor: unknown): valor is MesaRegistrada {
  if (typeof valor !== 'object' || valor === null) return false;
  if (!('usar' in valor && 'ficha' in valor) || typeof valor.usar !== 'function') return false;
  const { ficha } = valor;
  return typeof ficha === 'object' && ficha !== null && 'id' in ficha && typeof ficha.id === 'string';
}

/** Las últimas `cuantas` carpetas de una ruta antes del archivo. */
function carpetas(ruta: string, cuantas: number): readonly string[] {
  return ruta.split('/').slice(-1 - cuantas, -1);
}

const noEsLaboratorio = (carpeta: string): string =>
  `La carpeta «${carpeta}» no es un laboratorio: van de ${PRIMER_LABORATORIO} a ${ULTIMO_LABORATORIO}`;

const noEsMesa = (archivo: string): string =>
  `«${archivo}» no exporta por defecto una mesa envuelta con registrar`;

const esComun = `«${COMUN}» es la carpeta de lo que comparten las mesas de un laboratorio, no una mesa`;

const nombreInestable = (nombre: string): string => `«${nombre}» no es un nombre estable para una mesa`;

export function registrarModulos({ portadas, mesas, instrumentos }: Modulos): Registro {
  const defectos: string[] = [];
  const anotar = (defecto: string): void => {
    if (!defectos.includes(defecto)) defectos.push(defecto);
  };

  const leidas = new Map<IdLaboratorio, Laboratorio>();
  for (const [ruta, valor] of Object.entries(portadas)) {
    const [carpeta = ''] = carpetas(ruta, 1);
    if (!esIdLaboratorio(carpeta)) {
      anotar(noEsLaboratorio(carpeta));
      continue;
    }
    const portada = leerPortada(valor);
    if (portada === null) {
      anotar(`«${carpeta}/laboratorio.ts» no exporta por defecto la portada del laboratorio`);
      continue;
    }
    if (portada.id !== carpeta) anotar(`La portada de la carpeta «${carpeta}» dice ser de «${portada.id}»`);
    for (const falta of faltasDeTexto(portada.titulo, 'rotulo')) anotar(`El título de «${carpeta}» ${falta}`);
    for (const falta of faltasDeTexto(portada.resumen, 'frase'))
      anotar(`El resumen de «${carpeta}» ${falta}`);
    for (const lista of [portada.mesas, portada.previstas]) {
      lista.forEach((nombre, posicion) => {
        if (nombre === COMUN) anotar(esComun);
        else if (!esNombreEstable(nombre)) anotar(nombreInestable(nombre));
        else if (lista.indexOf(nombre) !== posicion) {
          anotar(`La portada de «${carpeta}» nombra dos veces la mesa «${nombre}»`);
        }
      });
    }
    const [primera, ...resto] = portada.mesas;
    if (primera === undefined) {
      anotar(`La portada de «${carpeta}» no nombra ninguna mesa`);
      continue;
    }
    leidas.set(carpeta, {
      id: carpeta,
      titulo: portada.titulo,
      resumen: portada.resumen,
      mesas: [primera, ...resto],
      previstas: portada.previstas,
    });
  }

  const encontradas = new Map<IdLaboratorio, Map<string, MesaRegistrada>>();
  for (const [ruta, valor] of Object.entries(mesas)) {
    const [laboratorio = '', nombre = ''] = carpetas(ruta, 2);
    if (nombre === COMUN) anotar(esComun);
    else if (!esIdLaboratorio(laboratorio)) anotar(noEsLaboratorio(laboratorio));
    else if (!esNombreEstable(nombre)) anotar(nombreInestable(nombre));
    else if (!esMesaRegistrada(valor)) anotar(noEsMesa(`${laboratorio}/${nombre}/mesa.ts`));
    else {
      const id = `${laboratorio}/${nombre}`;
      if (valor.ficha.id !== id) anotar(`La mesa de la carpeta «${id}» dice ser «${valor.ficha.id}»`);
      const delLaboratorio = encontradas.get(laboratorio) ?? new Map<string, MesaRegistrada>();
      encontradas.set(laboratorio, delLaboratorio.set(nombre, valor));
    }
  }

  const laboratorios = new Map<IdLaboratorio, LaboratorioRegistrado>();
  for (const id of LABORATORIOS) {
    const portada = leidas.get(id);
    const suyas = encontradas.get(id) ?? new Map<string, MesaRegistrada>();
    if (portada === undefined) {
      if (suyas.size > 0) anotar(`Hay mesas en «${id}», pero falta su portada, «${id}/laboratorio.ts»`);
      continue;
    }
    const previstas = new Set(portada.previstas);
    const ordenadas = new Map<IdMesa, MesaRegistrada>();
    for (const nombre of portada.mesas) {
      const mesa = suyas.get(nombre);
      if (mesa !== undefined) ordenadas.set(`${id}/${nombre}`, mesa);
      else if (nombre !== COMUN && esNombreEstable(nombre)) {
        anotar(`La portada de «${id}» nombra la mesa «${nombre}», pero no existe «${id}/${nombre}/mesa.ts»`);
      }
    }
    for (const nombre of suyas.keys()) {
      const estaEnMesas = portada.mesas.includes(nombre);
      if (previstas.has(nombre)) {
        const cambio = estaEnMesas ? 'quítala de «previstas»' : 'pásala de «previstas» a «mesas»';
        anotar(`La mesa «${id}/${nombre}» ya está hecha: ${cambio} en «${id}/laboratorio.ts»`);
      } else if (!estaEnMesas) {
        anotar(`La mesa «${id}/${nombre}» no está en la lista de mesas de «${id}/laboratorio.ts»`);
      }
    }
    laboratorios.set(id, { portada, mesas: ordenadas });
  }

  const registrados: (readonly [IdInstrumento, MesaRegistrada])[] = [];
  for (const [ruta, valor] of Object.entries(instrumentos)) {
    const [carpeta = ''] = carpetas(ruta, 1);
    if (!esIdInstrumento(carpeta)) {
      anotar(`La carpeta «${carpeta}» no es un instrumento: los instrumentos se llaman «ins-…»`);
    } else if (!esMesaRegistrada(valor)) anotar(noEsMesa(`${carpeta}/instrumento.ts`));
    else {
      if (valor.ficha.id !== carpeta)
        anotar(`El instrumento de la carpeta «${carpeta}» dice ser «${valor.ficha.id}»`);
      registrados.push([carpeta, valor]);
    }
  }
  registrados.sort(([uno], [otro]) => uno.localeCompare(otro, 'es'));

  return { laboratorios, instrumentos: new Map(registrados), defectos };
}

/** Las portadas y las fichas, que es lo que el contenido necesita para nombrar y enlazar. */
export function fichasDelRegistro({ laboratorios, instrumentos }: Registro): {
  readonly laboratorios: ReadonlyMap<IdLaboratorio, Laboratorio>;
  readonly mesas: ReadonlyMap<IdMotor, FichaDeMesa>;
} {
  const mesas = new Map<IdMotor, FichaDeMesa>();
  for (const { mesas: suyas } of laboratorios.values()) {
    for (const [id, mesa] of suyas) mesas.set(id, mesa.ficha);
  }
  for (const [id, instrumento] of instrumentos) mesas.set(id, instrumento.ficha);
  return {
    laboratorios: new Map([...laboratorios].map(([id, { portada }]) => [id, portada])),
    mesas,
  };
}

export interface EscenaEncontrada {
  readonly mesa: IdMesa;
  readonly escena: string;
}

export interface EscenaPrevista {
  /** La mesa, que está por hacer. Hasta que llegue no se sabe si tendrá esa escena. */
  readonly prevista: IdMesa;
}

export interface EscenaPerdida {
  /** Por qué no se encuentra, con lo que habría que escribir. */
  readonly error: string;
}

const escenasDe = (mesa: MesaRegistrada): readonly string[] =>
  mesa.usar(({ escenarios }) => escenarios.map(({ id }) => id));

/** «a», «a» o «b», «a», «b» o «c». */
function enumerar(opciones: readonly string[]): string {
  const ultima = opciones.at(-1) ?? '';
  return opciones.length < 2 ? ultima : `${opciones.slice(0, -1).join(', ')} o ${ultima}`;
}

/**
 * La escena que pide un capítulo: «cache/libre» siempre vale; «cuatro-recorridos» vale si ninguna
 * otra mesa del laboratorio tiene una escena con ese nombre. Sin escena, la primera de la primera mesa.
 * Las de una mesa prevista solo se encuentran con su mesa delante.
 */
export function buscarEscena(
  { portada, mesas }: LaboratorioRegistrado,
  cita?: string,
): EscenaEncontrada | EscenaPrevista | EscenaPerdida {
  const { previstas = [] } = portada;
  const todas = [...mesas].flatMap(([mesa, registrada]) =>
    escenasDe(registrada).map((escena): EscenaEncontrada => ({ mesa, escena })),
  );
  if (cita === undefined) return todas[0] ?? { error: `«${portada.id}» no tiene ninguna escena` };
  const partes = cita.split('/');
  const [nombre = '', escena] = partes;
  if (partes.length > 2) {
    return { error: `«${cita}» no es una escena: se escribe «mesa/escena» o solo «escena»` };
  }
  if (escena === undefined) {
    const candidatas = todas.filter((una) => una.escena === nombre);
    const [unica, ...otras] = candidatas;
    if (unica === undefined) {
      const formas = previstas.map((prevista) => `«${prevista}/${cita}»`);
      const pista = formas.length === 0 ? '' : `. Si es de una mesa prevista, escribe ${enumerar(formas)}`;
      return { error: `En «${portada.id}» no hay ninguna escena que se llame «${cita}»${pista}` };
    }
    if (otras.length === 0) return unica;
    const formas = candidatas.map(({ mesa }) => `«${mesa.slice(portada.id.length + 1)}/${cita}»`);
    return { error: `«${cita}» está en varias mesas de «${portada.id}»: escribe ${enumerar(formas)}` };
  }
  const mesa: IdMesa = `${portada.id}/${nombre}`;
  if (!mesas.has(mesa) && previstas.includes(nombre)) return { prevista: mesa };
  if (!mesas.has(mesa)) return { error: `«${portada.id}» no tiene ninguna mesa que se llame «${nombre}»` };
  return (
    todas.find((una) => una.mesa === mesa && una.escena === escena) ?? {
      error: `La mesa «${mesa}» no tiene ninguna escena que se llame «${escena}»`,
    }
  );
}

/** La escena de un instrumento que pide un capítulo; sin escena, la primera. */
export function buscarEscenaDeInstrumento(
  instrumento: MesaRegistrada,
  cita?: string,
): { readonly escena: string } | EscenaPerdida {
  const escenas = escenasDe(instrumento);
  const escena = cita ?? escenas[0];
  if (escena !== undefined && escenas.includes(escena)) return { escena };
  return { error: `«${instrumento.ficha.id}» no tiene ninguna escena que se llame «${cita ?? ''}»` };
}
