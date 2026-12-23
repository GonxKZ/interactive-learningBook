/**
 * Motores que repiten paso a paso el trabajo de una etapa.
 *
 * Al empezar, la etapa hace su trabajo de verdad y deja apuntado cada suceso. Esa lista es el guion. Cada paso
 * aplica el suceso siguiente a lo que se ve, así que lo que enseña el instrumento es lo que hizo el
 * analizador, en su orden.
 */
import type { IdMotor, IdPieza } from '../compartido/identificadores.ts';
import type { Invariante, Motor, Narracion, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import { trozoDe, type Tramo } from './posicion.ts';

/** El contrato común, más la frase corta con la que se anuncia una acción antes de hacerla. */
export type MotorDeL<Configuracion, Estado, Accion, Suceso> = Motor<Configuracion, Estado, Accion, Suceso> & {
  readonly describir: (accion: Accion, estado: Estado) => string;
};

export interface EstadoDeGuion<Vista, Suceso> {
  /** Todo lo que hace la etapa con este programa, en orden. */
  readonly guion: readonly Suceso[];
  /** Cuántos sucesos se han aplicado ya. */
  readonly hechos: number;
  readonly vista: Vista;
}

/** `salir` avanza de una vez hasta terminar lo último que se ha abierto: una regla, un ámbito, un nodo. */
export type AccionDeGuion = 'paso' | 'salir';

/** No quedaba nada por hacer. */
export interface Acabado {
  readonly tipo: 'acabado';
}

export interface Etapa<Configuracion, Vista, Suceso> {
  readonly id: IdMotor;
  /** Hace el trabajo entero y devuelve el guion y lo que se ve antes del primer paso. */
  readonly preparar: (configuracion: Configuracion) => {
    readonly guion: readonly Suceso[];
    readonly vista: Vista;
  };
  readonly aplicar: (vista: Vista, suceso: Suceso) => Vista;
  /** 1 si el suceso abre algo que después se cierra, -1 si lo cierra y 0 si nada de eso. */
  readonly nivel: (suceso: Suceso) => -1 | 0 | 1;
  /** Lo último que está abierto, como se dice en una frase; `null` si no hay nada. */
  readonly abierto: (vista: Vista) => string | null;
  /** Qué va a pasar, en pocas palabras y sin punto. */
  readonly anunciar: (suceso: Suceso, vista: Vista) => string;
  readonly narrar: (suceso: Suceso) => Narracion;
  readonly piezas: (vista: Vista) => readonly IdPieza[];
  readonly examinar: (vista: Vista, id: IdPieza) => PiezaViva | null;
  readonly invariantes: readonly Invariante<Vista>[];
}

export type MotorDeGuion<Configuracion, Vista, Suceso> = MotorDeL<
  Configuracion,
  EstadoDeGuion<Vista, Suceso>,
  AccionDeGuion,
  Suceso | Acabado
>;

const esAcabado = (suceso: object): suceso is Acabado => 'tipo' in suceso && suceso.tipo === 'acabado';

export function motorDeGuion<Configuracion, Vista, Suceso extends object>(
  etapa: Etapa<Configuracion, Vista, Suceso>,
): MotorDeGuion<Configuracion, Vista, Suceso> {
  type Estado = EstadoDeGuion<Vista, Suceso>;

  /** Los sucesos de una acción: uno, o todos hasta que se cierre lo que estaba abierto. */
  const tramoDe = ({ guion, hechos }: Estado, accion: AccionDeGuion): readonly Suceso[] => {
    const quedan = guion.slice(hechos);
    if (accion === 'paso') return quedan.slice(0, 1);
    let nivel = 0;
    const cierre = quedan.findIndex((suceso) => {
      nivel += etapa.nivel(suceso);
      return nivel < 0;
    });
    return cierre === -1 ? quedan : quedan.slice(0, cierre + 1);
  };

  return {
    id: etapa.id,

    iniciar: (configuracion) => ({ ...etapa.preparar(configuracion), hechos: 0 }),

    reducir: (estado, accion) => {
      const sucesos = tramoDe(estado, accion);
      if (sucesos.length === 0) return { estado, sucesos: [{ tipo: 'acabado' }] };
      const vista = sucesos.reduce(etapa.aplicar, estado.vista);
      return { estado: { ...estado, hechos: estado.hechos + sucesos.length, vista }, sucesos };
    },

    siguiente: ({ guion, hechos }) => (hechos < guion.length ? 'paso' : null),

    describir: (accion, { guion, hechos, vista }) => {
      const siguiente = guion[hechos];
      if (siguiente === undefined) return 'No queda nada por hacer';
      if (accion === 'paso') return etapa.anunciar(siguiente, vista);
      const abierto = etapa.abierto(vista);
      return abierto === null ? 'Seguir hasta el final' : `Seguir hasta acabar con ${abierto}`;
    },

    narrar: (suceso) =>
      esAcabado(suceso) ? { texto: 'Ya ha terminado: no queda nada por hacer.' } : etapa.narrar(suceso),

    piezas: ({ vista }) => etapa.piezas(vista),
    examinar: ({ vista }, id) => etapa.examinar(vista, id),

    invariantes: [
      {
        nombre: 'nunca se han dado más pasos de los que hay',
        seCumple: ({ guion, hechos }) => hechos >= 0 && hechos <= guion.length,
      },
      ...etapa.invariantes.map(({ nombre, seCumple }) => ({
        nombre,
        seCumple: ({ vista }: Estado) => seCumple(vista),
      })),
    ],
  };
}

/** Una pieza con lo que casi ninguna tiene puesto a vacío. */
export const pieza = (
  datos: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> &
    Partial<Pick<PiezaViva, 'padre' | 'partes' | 'relaciones'>>,
): PiezaViva => ({ padre: null, partes: [], relaciones: [], ...datos });

/** El número de una pieza numerada: el 12 de `nodo-12`. `null` si no es de esa familia. */
export function numeroDe(id: IdPieza, familia: string): number | null {
  const cifras = id.startsWith(`${familia}-`) ? id.slice(familia.length + 1) : '';
  return /^(?:0|[1-9]\d*)$/u.test(cifras) ? Number(cifras) : null;
}

const LARGO = 40;
/** Un trozo del programa en una sola línea y sin pasarse de largo, para nombrarlo dentro de una frase. */
export function citar(texto: string, tramo: Tramo): string {
  const letras = Array.from(trozoDe(texto, tramo).replace(/\s+/gu, ' '));
  if (letras.length <= LARGO) return letras.join('');
  // Con un acento grave dentro no se puede escribir como código, y se leería un paréntesis sin cerrar.
  const [antesDelAcento = ''] = letras
    .slice(0, LARGO - 1)
    .join('')
    .split('`');
  return `${antesDelAcento}…`;
}
