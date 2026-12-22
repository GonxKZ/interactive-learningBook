/** El comprobador de tipos, juicio a juicio (`ins-comprobador-de-tipos-de-l`). */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../laboratorios/nucleo/motor.ts';
import { analizarSintaxis } from './sintactico.ts';
import { comprobarTipos, seSostiene, type Premisa } from './comprobador.ts';
import { codigo, type ErrorDeL } from './errores.ts';
import { motorDeGuion, numeroDe, pieza, type MotorDeGuion } from './guion.ts';
import { partirEnFichas } from './lexico.ts';
import { examinarError, idsDeErrores } from './piezas-de-error.ts';
import { decirPosicion, trozoDe, type Tramo } from './posicion.ts';
import { REGLAS_DE_TIPO, type NombreDeRegla } from './reglas-de-tipo.ts';
import { resolverNombres } from './resolutor.ts';
import { escribirTipoDeL } from './tipos.ts';

/** Un juicio con todo escrito, listo para enseñarlo. */
export interface JuicioEscrito {
  readonly regla: NombreDeRegla;
  readonly nodo: number;
  readonly tramo: Tramo;
  /** El trozo del programa del que habla. */
  readonly trozo: string;
  readonly premisas: readonly Premisa[];
  /** `null` si es de una sentencia o una declaración, que no tienen tipo. */
  readonly tipo: string | null;
  readonly seSostiene: boolean;
}

export type SucesoDeComprobacion =
  | { readonly tipo: 'entra'; readonly nodo: number; readonly trozo: string }
  | { readonly tipo: 'apunta'; readonly simbolo: number; readonly nombre: string; readonly deTipo: string }
  | { readonly tipo: 'juicio'; readonly juicio: JuicioEscrito }
  | { readonly tipo: 'error'; readonly error: ErrorDeL };

export interface VistaDeTipos {
  readonly texto: string;
  /** Γ: los nombres que ya se conocen, con su tipo. */
  readonly conocidos: readonly { readonly simbolo: number; readonly nombre: string; readonly tipo: string }[];
  /** Los nodos en los que se ha entrado y que esperan a los de dentro, de fuera adentro. */
  readonly esperan: readonly { readonly nodo: number; readonly trozo: string }[];
  readonly juicios: readonly JuicioEscrito[];
  readonly errores: readonly ErrorDeL[];
}

const LARGO = 40;
function citar(texto: string, tramo: Tramo): string {
  const letras = Array.from(trozoDe(texto, tramo).replace(/\s+/gu, ' '));
  return letras.length > LARGO ? `${letras.slice(0, LARGO - 1).join('')}…` : letras.join('');
}

function aplicar(vista: VistaDeTipos, suceso: SucesoDeComprobacion): VistaDeTipos {
  switch (suceso.tipo) {
    case 'entra':
      return { ...vista, esperan: [...vista.esperan, { nodo: suceso.nodo, trozo: suceso.trozo }] };
    case 'apunta': {
      const { simbolo, nombre, deTipo } = suceso;
      return { ...vista, conocidos: [...vista.conocidos, { simbolo, nombre, tipo: deTipo }] };
    }
    case 'juicio':
      return { ...vista, esperan: vista.esperan.slice(0, -1), juicios: [...vista.juicios, suceso.juicio] };
    case 'error':
      return { ...vista, errores: [...vista.errores, suceso.error] };
  }
}

function concluir({ trozo, tipo, seSostiene: vale, regla }: JuicioEscrito): string {
  const { nombre } = REGLAS_DE_TIPO[regla];
  if (!vale) return `La regla de ${nombre} no se puede aplicar a ${codigo(trozo)}.`;
  return tipo === null
    ? `Regla de ${nombre}: ${codigo(trozo)} está bien.`
    : `Regla de ${nombre}: ${codigo(trozo)} es ${codigo(tipo)}.`;
}

function contar(suceso: SucesoDeComprobacion): string {
  switch (suceso.tipo) {
    case 'entra':
      return `Entra en ${codigo(suceso.trozo)}.`;
    case 'apunta':
      return `Apunta que ${codigo(suceso.nombre)} es ${codigo(suceso.deTipo)}.`;
    case 'juicio': {
      const { premisas } = suceso.juicio;
      const fallan = premisas.filter(({ seCumple }) => !seCumple).map(({ texto }) => texto);
      const porque = fallan.length === 0 ? '' : ` Falla esto: ${fallan.join('; ')}.`;
      return `${concluir(suceso.juicio)}${porque}`;
    }
    case 'error':
      return suceso.error.mensaje;
  }
}

function anunciar(suceso: SucesoDeComprobacion): string {
  switch (suceso.tipo) {
    case 'entra':
      return `Entrar en ${codigo(suceso.trozo)}`;
    case 'apunta':
      return `Apuntar el tipo de ${codigo(suceso.nombre)}`;
    case 'juicio':
      return `Aplicar la regla de ${REGLAS_DE_TIPO[suceso.juicio.regla].nombre} a ${codigo(suceso.juicio.trozo)}`;
    case 'error':
      return 'Avisar de un error';
  }
}

function examinarJuicio({ juicios }: VistaDeTipos, id: IdPieza, numero: number): PiezaViva | null {
  const juicio = juicios.find(({ nodo }) => nodo === numero);
  if (juicio === undefined) return null;
  const { regla, tipo, tramo, premisas, seSostiene: vale } = juicio;
  const { nombre, enunciado } = REGLAS_DE_TIPO[regla];
  const hechos = new Set(juicios.map(({ nodo }) => nodo));
  const apoyos = premisas.flatMap(({ nodo, texto }): readonly RelacionViva[] =>
    nodo === null || nodo === numero || !hechos.has(nodo)
      ? []
      : [{ tipo: 'necesita', hacia: `juicio-${nodo}`, explicacion: `De ahí sale que ${texto}.` }],
  );
  return pieza({
    id,
    nombre: `Regla de ${nombre}`,
    valor: vale ? (tipo === null ? 'está bien' : codigo(tipo)) : 'no se puede aplicar',
    explicacion: `${enunciado} Aquí se mira ${codigo(juicio.trozo)}.`,
    cifras: [{ nombre: 'empieza en', valor: decirPosicion(tramo.inicio), categoria: 'implementacion' }],
    relaciones: apoyos,
  });
}

function examinar(vista: VistaDeTipos, id: IdPieza): PiezaViva | null {
  const { conocidos, esperan } = vista;
  if (id === 'conocidos') {
    return pieza({
      id,
      nombre: 'Nombres con su tipo',
      valor: String(conocidos.length),
      explicacion: 'Lo que el comprobador sabe hasta ahora. En los libros esta lista se llama Γ, gamma.',
      partes: conocidos.map(({ simbolo }) => `conocido-${simbolo}`),
    });
  }
  const deConocido = numeroDe(id, 'conocido');
  const conocido = conocidos.find(({ simbolo }) => simbolo === deConocido);
  if (conocido !== undefined) {
    return pieza({
      id,
      padre: 'conocidos',
      nombre: `Nombre ${codigo(conocido.nombre)}`,
      valor: codigo(conocido.tipo),
      explicacion: 'Cada vez que aparezca este nombre tendrá este tipo.',
    });
  }
  const deEspera = numeroDe(id, 'espera');
  const lugar = esperan.findIndex(({ nodo }) => nodo === deEspera);
  const espera = esperan[lugar];
  if (espera !== undefined) {
    const dentro = esperan[lugar + 1];
    return pieza({
      id,
      nombre: 'Trozo por comprobar',
      valor: codigo(espera.trozo),
      explicacion: 'Se ha entrado en él, y espera a que se comprueben sus partes.',
      relaciones:
        dentro === undefined
          ? []
          : [{ tipo: 'espera', hacia: `espera-${dentro.nodo}`, explicacion: 'Es una de sus partes.' }],
    });
  }
  const deJuicio = numeroDe(id, 'juicio');
  if (deJuicio !== null) return examinarJuicio(vista, id, deJuicio);
  return examinarError(vista.errores, id);
}

function preparar({ fuente }: { readonly fuente: string }): {
  readonly guion: readonly SucesoDeComprobacion[];
  readonly vista: VistaDeTipos;
} {
  const lexico = partirEnFichas(fuente);
  const { texto } = lexico;
  const { programa, errores: deSintaxis } = analizarSintaxis(lexico);
  const mal = [...lexico.errores, ...deSintaxis];
  const guion: SucesoDeComprobacion[] = [];
  const nombres = resolverNombres(programa);
  if (mal.length === 0) {
    comprobarTipos({ texto, programa, nombres }, (suceso) => {
      if (suceso.tipo === 'error') guion.push(suceso);
      else if (suceso.tipo === 'entra') {
        guion.push({ tipo: 'entra', nodo: suceso.nodo, trozo: citar(texto, suceso.tramo) });
      } else if (suceso.tipo === 'apunta') guion.push({ ...suceso, deTipo: escribirTipoDeL(suceso.deTipo) });
      else {
        const { juicio } = suceso;
        const tipo = juicio.tipo === null ? null : escribirTipoDeL(juicio.tipo);
        const trozo = citar(texto, juicio.tramo);
        guion.push({ tipo: 'juicio', juicio: { ...juicio, tipo, trozo, seSostiene: seSostiene(juicio) } });
      }
    });
  }
  const errores = mal.length === 0 ? nombres.errores : mal;
  return { guion, vista: { texto, conocidos: [], esperan: [], juicios: [], errores } };
}

export const motorDeTipos: MotorDeGuion<{ readonly fuente: string }, VistaDeTipos, SucesoDeComprobacion> =
  motorDeGuion({
    id: 'ins-comprobador-de-tipos-de-l',
    preparar,
    aplicar,
    nivel: ({ tipo }) => (tipo === 'entra' ? 1 : tipo === 'juicio' ? -1 : 0),
    abierto: ({ esperan }) => {
      const ultimo = esperan.at(-1);
      return ultimo === undefined ? null : codigo(ultimo.trozo);
    },
    anunciar,
    narrar: (suceso) => ({ texto: contar(suceso) }),
    piezas: ({ esperan, juicios, errores }) => [
      'conocidos',
      ...esperan.map(({ nodo }) => `espera-${nodo}`),
      ...juicios.map(({ nodo }) => `juicio-${nodo}`),
      ...idsDeErrores(errores),
    ],
    examinar,
    invariantes: [
      {
        nombre: 'un nodo se juzga una sola vez',
        seCumple: ({ juicios }) => new Set(juicios.map(({ nodo }) => nodo)).size === juicios.length,
      },
      {
        nombre: 'nada espera por un trozo que ya se ha juzgado',
        seCumple: ({ esperan, juicios }) => {
          const juzgados = new Set(juicios.map(({ nodo }) => nodo));
          return esperan.every(({ nodo }) => !juzgados.has(nodo));
        },
      },
      {
        nombre: 'un juicio se sostiene si se cumplen todas sus premisas',
        seCumple: ({ juicios }) =>
          juicios.every((juicio) => juicio.seSostiene === juicio.premisas.every(({ seCumple }) => seCumple)),
      },
    ],
  });
