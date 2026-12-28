/**
 * Contar visitantes distintos con unos cuantos registros. Cada paso deja pasar a uno, a miles o a un grupo entero, o junta
 * unos cuantos registros de dos días.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { BITS_DEL_HASH, errorTipico, estimar, hashDe, leer } from './registros.ts';
import type { Registros } from './registros.ts';
import {
  A_LA_VEZ,
  DE_UN_DIA,
  DEL_GRUPO,
  distintosDe,
  elUltimo,
  erroresDe,
  GRUPOS,
  HASTA,
  juntados,
  losDosDias,
  pasosDe,
  PRIMEROS,
  registrosDe,
  REPITEN,
  seAcabo,
  seguidos,
  tipicoDe,
} from './visitas.ts';
import type { Configuracion, Estado } from './visitas.ts';

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso = { readonly piezas: readonly IdPieza[] } & (
  | {
      readonly tipo: 'pasa';
      readonly registro: number;
      readonly ceros: number;
      /** Lo que tenía apuntado antes. */
      readonly habia: number;
      readonly vuelve: boolean;
    }
  | { readonly tipo: 'pasan-muchos'; readonly distintos: number; readonly dice: number }
  | { readonly tipo: 'grupo'; readonly dice: number; readonly error: number }
  | { readonly tipo: 'junta'; readonly desde: number; readonly hasta: number }
  | { readonly tipo: 'compara'; readonly iguales: boolean; readonly dice: number }
  | { readonly tipo: 'acabado' }
);

export const loQueDice = (registros: Registros): number => Math.round(estimar(registros));
export const porCiento = (parte: number): string => `${numeroEscrito(Math.round(100 * parte))} %`;
/** «+12 %», «−3 %». */
export const errorEscrito = (error: number): string =>
  `${Math.round(100 * error) > 0 ? '+' : ''}${porCiento(error)}`;
const deMasODeMenos = (error: number): string => {
  const entero = Math.round(100 * error);
  return entero === 0 ? 'clavado' : `un ${porCiento(Math.abs(error))} de ${entero > 0 ? 'más' : 'menos'}`;
};
const enCeros = (cuantos: number): string => (cuantos === 1 ? 'un cero' : `${String(cuantos)} ceros`);

/** «Al registro 10, un 5»: a cuál va y lo que le tocaría apuntar. */
export const loQueLeToca = (registro: number, ceros: number): string =>
  `al registro ${String(registro)}, un ${String(ceros + 1)}`;

/** «5 bits hasta el primer uno», contándolo: es lo que se apunta. */
const hastaElUno = (ceros: number): string =>
  ceros === 0 ? 'el primer bit ya es un uno' : `${String(ceros + 1)} bits hasta el primer uno`;

export const idDeRegistro = (cual: number): IdPieza => `registro-${String(cual)}`;

const losRegistros = ({ bits }: Estado): readonly IdPieza[] => seguidos(2 ** bits).map(idDeRegistro);
const piezas = (estado: Estado): readonly IdPieza[] =>
  ({
    pasan: [...losRegistros(estado), 'hash', 'distintos', 'estimacion'],
    grupos: ['registros', 'estimacion', 'errores', 'tipico'],
    dias: [...losRegistros(estado), 'lunes', 'martes', 'juntos', 'todos'],
  })[estado.modo];

type Dicho = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'>;

function decirRegistro(estado: Estado, cual: number): Dicho {
  const nombre = `El registro ${String(cual)}`;
  if (estado.modo === 'dias') {
    const { lunes, martes } = losDosDias(estado);
    const [uno, otro] = [lunes[cual] ?? 0, martes[cual] ?? 0];
    const junto = cual < juntados(estado);
    return {
      nombre,
      valor: `${String(uno)} y ${String(otro)}${junto ? `, queda ${String(Math.max(uno, otro))}` : ''}`,
      explicacion: junto
        ? 'Queda el mayor, porque la racha más larga de los dos días es la más larga de uno de ellos.'
        : 'Lo que apuntó el lunes y lo que apuntó el martes.',
    };
  }
  const apunta = registrosDe(estado)[cual] ?? 0;
  if (apunta === 0) return { nombre, valor: 'vacío', explicacion: 'Todavía no le ha tocado nadie.' };
  return {
    nombre,
    valor: String(apunta),
    explicacion:
      apunta === 1
        ? 'El que le ha tocado no traía ningún cero. Se apunta uno más que los ceros, para distinguirlo de uno vacío.'
        : `La racha más larga que le ha llegado es de ${enCeros(apunta - 1)}, y se apunta uno más. Tantos ceros seguidos salen una vez de cada ${numeroEscrito(2 ** (apunta - 1))}.`,
  };
}

function decirHash(estado: Estado): Dicho {
  const nombre = 'El hash del último';
  const quien = elUltimo(estado);
  if (quien === null)
    return {
      nombre,
      valor: estado.hechos === 0 ? 'nadie todavía' : 'muchos a la vez',
      explicacion:
        estado.hechos === 0
          ? `Cuando pase alguien se verán aquí los ${String(BITS_DEL_HASH)} bits de su hash.`
          : 'Pasan muchos de golpe, y con cada uno se hace lo mismo que con los primeros.',
    };
  const { registro, ceros } = leer(hashDe(quien), estado.bits);
  return {
    nombre,
    valor: loQueLeToca(registro, ceros),
    explicacion:
      'Los cuatro primeros bits dicen a qué registro va. De los demás solo importa cuántos hay hasta el primer uno, contándolo a él. Eso es lo que se apunta.',
  };
}

function decirEstimacion(estado: Estado): Dicho {
  const registros = registrosDe(estado);
  const distintos = distintosDe(estado);
  return {
    nombre: 'Lo que dice el aparato',
    valor: numeroEscrito(loQueDice(registros)),
    explicacion:
      distintos === 0
        ? 'Con los registros vacíos, nadie.'
        : `Sale de los ${String(registros.length)} registros y de nada más. Son ${numeroEscrito(distintos)}, y se queda ${deMasODeMenos(estimar(registros) / distintos - 1)}.`,
  };
}

function decirDeLosGrupos(estado: Estado, id: string): Dicho | null {
  const cuantos = 2 ** estado.bits;
  const formula = errorTipico(cuantos);
  const errores = erroresDe(estado);
  if (id === 'registros')
    return {
      nombre: `Los ${String(cuantos)} registros`,
      valor:
        estado.hechos === 0
          ? 'vacíos'
          : `de ${String(Math.min(...registrosDe(estado)))} a ${String(Math.max(...registrosDe(estado)))}`,
      explicacion: 'Lo que ha apuntado cada uno con el último grupo. Con el siguiente se empieza de cero.',
    };
  if (id === 'errores') {
    const dentro = errores.filter((error) => Math.abs(error) <= formula).length;
    return {
      nombre: 'Lo que se aparta con cada grupo',
      valor:
        errores.length === 0
          ? 'ninguno todavía'
          : `${String(dentro)} de ${String(errores.length)} en la franja`,
      explicacion: `La franja es lo que da la fórmula, un ${porCiento(formula)} por arriba y otro por abajo. Dos de cada tres tendrían que caer dentro.`,
    };
  }
  if (id === 'tipico')
    return {
      nombre: 'El error típico',
      valor: errores.length === 0 ? 'sin medir' : porCiento(tipicoDe(estado)),
      explicacion: `Es la raíz de la media de los cuadrados de los errores. La fórmula da un ${porCiento(formula)} con ${String(cuantos)} registros.`,
    };
  return null;
}

function decirDeLosDias(estado: Estado, id: string): Dicho | null {
  const { lunes, martes, todos } = losDosDias(estado);
  const dice = (registros: Registros): string => `dice ${numeroEscrito(loQueDice(registros))}`;
  const van = juntados(estado);
  const faltan = van < 2 ** estado.bits;
  switch (id) {
    case 'lunes':
      return {
        nombre: 'El del lunes',
        valor: dice(lunes),
        explicacion: `Ese día vinieron ${numeroEscrito(DE_UN_DIA)} personas.`,
      };
    case 'martes':
      return {
        nombre: 'El del martes',
        valor: dice(martes),
        explicacion: `Vinieron otras ${numeroEscrito(DE_UN_DIA)}, y ${String(REPITEN)} ya habían venido el lunes.`,
      };
    case 'juntos':
      return {
        nombre: 'Los dos juntos',
        valor: faltan ? `${String(van)} de ${String(2 ** estado.bits)} registros` : dice(registrosDe(estado)),
        explicacion: faltan
          ? 'En cada registro se queda el mayor de los dos.'
          : `En los dos días hubo ${numeroEscrito(distintosDe(estado))} personas distintas. Si se sumara lo que dice cada uno, las que repiten contarían dos veces.`,
      };
    case 'todos':
      return {
        nombre: 'Uno que los viera a todos',
        valor: seAcabo(estado) ? dice(todos) : 'para el final',
        explicacion: 'Sirve para comparar. Por él pasan los dos días seguidos, sin juntar nada.',
      };
    default:
      return null;
  }
}

function decir(estado: Estado, id: IdPieza): Dicho | null {
  const cual = losRegistros(estado).indexOf(id);
  if (cual >= 0) return decirRegistro(estado, cual);
  if (id === 'hash') return decirHash(estado);
  if (id === 'estimacion') return decirEstimacion(estado);
  if (id === 'distintos')
    return {
      nombre: 'Los que han pasado',
      valor: `${numeroEscrito(distintosDe(estado))} distintos`,
      explicacion:
        'Lo sabemos nosotros, que los hacemos pasar. El aparato no lo tiene apuntado en ningún sitio.',
    };
  return estado.modo === 'dias' ? decirDeLosDias(estado, id) : decirDeLosGrupos(estado, id);
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (!piezas(estado).includes(id)) return null;
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

type SinPiezas<Uno> = Uno extends unknown ? Omit<Uno, 'piezas'> : never;
function loQuePasa(antes: Estado, ahora: Estado): SinPiezas<Suceso> {
  const registros = registrosDe(ahora);
  const dice = loQueDice(registros);
  if (ahora.modo === 'grupos') return { tipo: 'grupo', dice, error: erroresDe(ahora).at(-1) ?? 0 };
  if (ahora.modo === 'dias') {
    const [desde, hasta] = [juntados(antes), juntados(ahora)];
    if (desde < hasta) return { tipo: 'junta', desde, hasta: hasta - 1 };
    const { todos } = losDosDias(ahora);
    return { tipo: 'compara', dice, iguales: todos.every((apunta, cual) => apunta === registros[cual]) };
  }
  const quien = elUltimo(ahora);
  if (quien === null) return { tipo: 'pasan-muchos', distintos: distintosDe(ahora), dice };
  const { registro, ceros } = leer(hashDe(quien), ahora.bits);
  return {
    tipo: 'pasa',
    registro,
    ceros,
    habia: registrosDe(antes)[registro] ?? 0,
    vuelve: PRIMEROS.slice(0, antes.hechos).includes(quien),
  };
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'pasa': {
      const { registro, ceros, habia, vuelve } = suceso;
      const trae = `al registro ${String(registro)} y ${ceros === 0 ? '' : 'hay '}${hastaElUno(ceros)}`;
      if (vuelve)
        return `Vuelve uno que ya había pasado. Su hash es el mismo, va otra vez ${trae}, y no cambia nada.`;
      const apunta = ceros + 1;
      if (habia === 0) return `Va ${trae}. Estaba vacío y se apunta un ${String(apunta)}.`;
      return apunta > habia
        ? `Va ${trae}. Había un ${String(habia)} y se apunta un ${String(apunta)}.`
        : `Va ${trae}. Le tocaría un ${String(apunta)}, pero había un ${String(habia)} y se queda.`;
    }
    case 'pasan-muchos':
      return `Ya han pasado ${numeroEscrito(suceso.distintos)} distintos. El aparato dice ${numeroEscrito(suceso.dice)}.`;
    case 'grupo':
      return `Pasan otros ${numeroEscrito(DEL_GRUPO)}. El aparato dice ${numeroEscrito(suceso.dice)}, ${deMasODeMenos(suceso.error)}.`;
    case 'junta':
      return `De los registros ${String(suceso.desde)} a ${String(suceso.hasta)} se queda el mayor de los dos días.`;
    case 'compara':
      return suceso.iguales
        ? `Los registros son los mismos que los de uno que los viera a todos. Los dos dicen ${numeroEscrito(suceso.dice)}.`
        : 'Los registros no son los de uno que los viera a todos.';
    case 'acabado':
      return 'Ya no queda nada por hacer.';
  }
}

function describir(estado: Estado): string {
  const { modo, hechos } = estado;
  if (seAcabo(estado)) return 'Ya ha acabado';
  if (modo === 'grupos') return `Pasa el grupo ${String(hechos + 1)} de ${String(GRUPOS)}`;
  if (modo === 'dias')
    return hechos === pasosDe(estado) - 1 ? 'Se compara' : `Se juntan otros ${String(A_LA_VEZ)} registros`;
  const hasta = HASTA[hechos - PRIMEROS.length];
  return hasta === undefined ? 'Pasa otro' : `Pasan más, hasta ${numeroEscrito(hasta)}`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-hyperloglog',
  iniciar: ({ modo, bits }) => ({ modo, bits, hechos: 0 }),
  reducir: (antes) => {
    if (seAcabo(antes)) return { estado: antes, sucesos: [{ tipo: 'acabado', piezas: [] }] };
    const estado = { ...antes, hechos: antes.hechos + 1 };
    const cambian = piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
    return { estado, sucesos: [{ ...loQuePasa(antes, estado), piezas: cambian }] };
  },
  siguiente: (estado) => (seAcabo(estado) ? null : { tipo: 'seguir' }),
  describir: (_, estado) => describir(estado),
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'ningún registro apunta más ceros de los que caben',
      seCumple: (estado) =>
        registrosDe(estado).every((apunta) => apunta >= 0 && apunta <= BITS_DEL_HASH - estado.bits + 1),
    },
    {
      nombre: 'al juntar dos quedan los registros de uno que los hubiera visto a todos',
      exigible: (estado) => estado.modo === 'dias' && seAcabo(estado),
      seCumple: (estado) => {
        const { todos } = losDosDias(estado);
        return registrosDe(estado).every((apunta, cual) => apunta === todos[cual]);
      },
    },
  ],
};
