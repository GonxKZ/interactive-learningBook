/**
 * Lo que se puede preguntar a una pieza de cualquier simulación: cómo está, con qué se relaciona y qué paso
 * la dejó así. Sale todo de `examinar` y de la historia; las mesas no escriben nada para esto.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { estadoEn } from './pista.ts';
import type { Pista } from './pista.ts';

/** Una relación de la pieza, leída desde ella. */
export interface VinculoVivo {
  /** `sale` si la declara ella; `llega` si la declara la otra. */
  readonly sentido: 'sale' | 'llega';
  readonly otra: IdPieza;
  /** Cómo se llama la otra ahora. `null` si está en otra lámina. */
  readonly nombre: string | null;
  readonly relacion: RelacionViva;
}

export interface Examinador<Estado> {
  readonly examinar: (estado: Estado, id: IdPieza) => PiezaViva | null;
  readonly haCambiado: (antes: Estado, ahora: Estado, id: IdPieza) => boolean;
  /** Todas las piezas que existen, cada una detrás de la que la contiene. */
  readonly todas: (estado: Estado) => readonly PiezaViva[];
  readonly vinculos: (estado: Estado, id: IdPieza) => readonly VinculoVivo[];
}

/**
 * Examina recordando lo ya examinado. Un dibujo pregunta por cada pieza en cada paso, y la mitad de las
 * veces por un estado que ya se vio: como los estados no cambian, la respuesta tampoco.
 */
export function crearExaminador<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
): Examinador<Estado> {
  const vistos = new WeakMap<object, Map<IdPieza, PiezaViva | null>>();

  const examinar = (estado: Estado, id: IdPieza): PiezaViva | null => {
    if (typeof estado !== 'object' || estado === null) return motor.examinar(estado, id);
    const suyas = vistos.get(estado) ?? new Map<IdPieza, PiezaViva | null>();
    vistos.set(estado, suyas);
    const recordada = suyas.get(id);
    if (recordada !== undefined) return recordada;
    const pieza = motor.examinar(estado, id);
    suyas.set(id, pieza);
    return pieza;
  };

  const todas = (estado: Estado): readonly PiezaViva[] => {
    const vistas = new Set<IdPieza>();
    const recorrer = (ids: readonly IdPieza[]): readonly PiezaViva[] =>
      ids.flatMap((id) => {
        if (vistas.has(id)) return [];
        vistas.add(id);
        const pieza = examinar(estado, id);
        return pieza === null ? [] : [pieza, ...recorrer(pieza.partes)];
      });
    return recorrer(motor.piezas(estado));
  };

  return {
    examinar,
    haCambiado: (antes, ahora, id) => haCambiado(examinar(antes, id), examinar(ahora, id)),
    todas,
    vinculos: (estado, id) => {
      const pieza = examinar(estado, id);
      if (pieza === null) return [];
      const salen = pieza.relaciones.map((relacion): VinculoVivo => ({
        sentido: 'sale',
        otra: relacion.hacia,
        nombre: relacion.enLamina === undefined ? (examinar(estado, relacion.hacia)?.nombre ?? null) : null,
        relacion,
      }));
      const llegan = todas(estado).flatMap((otra) =>
        otra.id === id
          ? []
          : otra.relaciones
              .filter(({ hacia, enLamina }) => hacia === id && enLamina === undefined)
              .map((relacion): VinculoVivo => ({
                sentido: 'llega',
                otra: otra.id,
                nombre: otra.nombre,
                relacion,
              })),
      );
      return [...salen, ...llegan];
    },
  };
}

/** Un paso que dejó distinta a una pieza. */
export interface Origen {
  readonly paso: number;
  /** Lo que se hizo: «El hilo 1 suma uno». */
  readonly accion: string;
  /** Lo decidió el lector. */
  readonly propio: boolean;
  /** Lo que le pasó a la pieza, contado por el motor. */
  readonly textos: readonly string[];
}

/** Lo que cuenta el motor de una pieza en un paso. Si no dice de cuál habla, vale para todas. */
function textosDe<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  sucesos: readonly Suceso[],
  id: IdPieza,
): readonly string[] {
  const narraciones = sucesos.map((suceso) => motor.narrar(suceso));
  const suyas = narraciones.filter(({ piezas }) => piezas?.includes(id) === true);
  return (suyas.length === 0 ? narraciones : suyas).map(({ texto }) => texto);
}

function origenEn<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  pista: Pista<Configuracion, Estado, Accion, Suceso>,
  id: IdPieza,
  paso: number,
): Origen | null {
  const dado = pista.pasos[paso - 1];
  if (dado === undefined) return null;
  const antes = estadoEn(pista, paso - 1);
  if (!haCambiado(motor.examinar(antes, id), motor.examinar(dado.estado, id))) return null;
  return {
    paso,
    accion: motor.describir(dado.accion, antes),
    propio: dado.propio,
    textos: textosDe(motor, dado.sucesos, id),
  };
}

/** El último paso que la dejó como está en `paso`; `null` si está así desde la partida. */
export function origenDePieza<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  pista: Pista<Configuracion, Estado, Accion, Suceso>,
  id: IdPieza,
  paso: number,
): Origen | null {
  for (let uno = Math.min(paso, pista.pasos.length); uno > 0; uno -= 1) {
    const origen = origenEn(motor, pista, id, uno);
    if (origen !== null) return origen;
  }
  return null;
}

/** Todos los pasos que la han cambiado hasta `paso`, en orden. */
export function historiaDePieza<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  pista: Pista<Configuracion, Estado, Accion, Suceso>,
  id: IdPieza,
  paso: number,
): readonly Origen[] {
  return pista.pasos.slice(0, paso).flatMap((_, lugar) => origenEn(motor, pista, id, lugar + 1) ?? []);
}
