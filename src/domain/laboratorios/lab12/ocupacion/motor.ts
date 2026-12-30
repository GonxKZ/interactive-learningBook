/**
 * El motor de la mesa `ocupacion`. Se pone un kernel en un SM, se le mandan unos bloques y se ve cuántos entran y qué
 * hacen los cuatro planificadores en cada ciclo. Después se cambia algo y se compara con lo que tardó antes.
 */
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { ADA } from './almacen.ts';
import { cuentasDe, resumir } from './lanzamiento.ts';
import type { Lanzamiento, Puesto } from './lanzamiento.ts';
import { examinar, raices } from './piezas.ts';
import { BLOQUES, MAS_REGISTROS, claveDe, compilado, encargoDe, existe, repartoDe } from './programa.ts';
import type { Programa } from './programa.ts';
import { anunciar, narrar } from './textos.ts';
import type { Motivo, SucesoDeOcupacion } from './textos.ts';
import { TIEMPOS, alFinal, empezar, haAcabado, seguir } from './turnos.ts';
import type { EnMarcha } from './turnos.ts';

export type AccionDeOcupacion =
  /** Pone otro kernel, con los registros que le da el compilador. */
  | { readonly tipo: 'poner'; readonly programa: Programa }
  /** Cambia los registros que usa cada hilo, sin cambiar lo que hace. */
  | { readonly tipo: 'registros'; readonly registros: number }
  /** Manda al SM unos bloques, desde el principio. */
  | { readonly tipo: 'mandar'; readonly bloques: number }
  | { readonly tipo: 'seguir'; readonly hasta: 'un-ciclo' | 'un-bloque' | 'el-final' };

export interface ConfiguracionDeOcupacion {
  readonly programa: Programa;
  /** Si no se dan, los que le puso el compilador. */
  readonly registros?: number;
  readonly bloques: number;
  /** Lo que se hará solo, por orden, si el lector no toca nada. */
  readonly guion: readonly AccionDeOcupacion[];
}

export interface EstadoDeOcupacion extends Puesto {
  readonly sm: EnMarcha;
  readonly guion: readonly AccionDeOcupacion[];
  /** Lo que ha tardado cada lanzamiento que ha llegado al final. */
  readonly hechos: readonly Lanzamiento[];
}

export type MotorDeOcupacion = Motor<
  ConfiguracionDeOcupacion,
  EstadoDeOcupacion,
  AccionDeOcupacion,
  SucesoDeOcupacion
>;

const desdeElPrincipio = ({ programa, registros, bloques }: Puesto): Puesto & { readonly sm: EnMarcha } => ({
  programa,
  registros,
  bloques,
  sm: empezar(encargoDe(programa, registros, bloques)),
});

const entre = (n: number, menos: number, mas: number): boolean =>
  Number.isInteger(n) && n >= menos && n <= mas;

/** Por qué no se puede hacer algo, o `null` si se puede. */
function impedimento(estado: EstadoDeOcupacion, accion: AccionDeOcupacion): Motivo | null {
  const { programa, registros, bloques, sm } = estado;
  switch (accion.tipo) {
    case 'poner':
      if (!existe(accion.programa)) return 'no-existe';
      return claveDe(accion.programa) === claveDe(programa) ? 'ya-esta' : null;
    case 'registros':
      if (programa.tope !== null) return 'con-tope';
      if (!entre(accion.registros, 1, MAS_REGISTROS)) return 'no-hay-tantos';
      if (accion.registros < compilado(programa).registros) return 'hacen-falta';
      return accion.registros === registros ? 'ya-esta' : null;
    case 'mandar':
      if (!entre(accion.bloques, 1, BLOQUES)) return 'no-tantos-bloques';
      return accion.bloques === bloques && sm.ciclo === 0 ? 'ya-esta' : null;
    case 'seguir':
      return haAcabado(sm) ? 'ha-acabado' : null;
  }
}

/** Lo primero del guion que se puede hacer ahora, y en qué lugar está. */
function pendiente(
  estado: EstadoDeOcupacion,
): { readonly accion: AccionDeOcupacion; readonly n: number } | null {
  for (const [n, accion] of estado.guion.entries())
    if (impedimento(estado, accion) === null) return { accion, n };
  return null;
}

function correr(
  estado: EstadoDeOcupacion,
  hasta: 'un-ciclo' | 'un-bloque' | 'el-final',
): Transicion<EstadoDeOcupacion, SucesoDeOcupacion> {
  const { programa, registros, bloques, sm: antes, hechos } = estado;
  const encargo = encargoDe(programa, registros, bloques);
  const sm =
    hasta === 'el-final'
      ? alFinal(encargo, TIEMPOS)
      : seguir(antes, encargo, TIEMPOS, hasta === 'un-ciclo' ? 1 : hasta);
  const deUno: readonly SucesoDeOcupacion[] =
    hasta === 'un-ciclo' ? [{ tipo: 'ciclo', ciclo: sm.ciclo, turnos: sm.ultimos.at(-1) ?? [] }] : [];
  const acaban = sm.acaban.flatMap((ciclo, bloque) =>
    ciclo !== null && antes.acaban[bloque] === null ? [bloque] : [],
  );
  if (!haAcabado(sm)) {
    const salen: SucesoDeOcupacion = {
      tipo: 'acaban',
      ciclo: sm.ciclo,
      acaban,
      entran: Array.from({ length: sm.entrados - antes.entrados }, (_, n) => antes.entrados + n),
      fuera: bloques - sm.entrados,
    };
    return { estado: { ...estado, sm }, sucesos: acaban.length === 0 ? deUno : [...deUno, salen] };
  }
  const lanzamiento = resumir(estado, sm);
  return {
    estado: { ...estado, sm, hechos: [...hechos, lanzamiento] },
    sucesos: [...deUno, { tipo: 'final', lanzamiento, antes: hechos.at(-1) ?? null }],
  };
}

function aplicar(
  estado: EstadoDeOcupacion,
  accion: AccionDeOcupacion,
): Transicion<EstadoDeOcupacion, SucesoDeOcupacion> {
  if (accion.tipo === 'seguir') return correr(estado, accion.hasta);
  const puesto: Puesto = {
    programa: accion.tipo === 'poner' ? accion.programa : estado.programa,
    registros: ((): number => {
      if (accion.tipo === 'poner') return compilado(accion.programa).registros;
      return accion.tipo === 'registros' ? accion.registros : estado.registros;
    })(),
    bloques: accion.tipo === 'mandar' ? accion.bloques : estado.bloques,
  };
  const { programa, registros, bloques } = estado;
  return {
    estado: { ...estado, ...desdeElPrincipio(puesto) },
    sucesos: [{ tipo: 'cambia', que: accion.tipo, antes: { programa, registros, bloques }, ahora: puesto }],
  };
}

export const motorDeOcupacion: MotorDeOcupacion = {
  id: 'lab12/ocupacion',
  iniciar: ({ programa, registros = compilado(programa).registros, bloques, guion }) => ({
    ...desdeElPrincipio({ programa, registros, bloques }),
    guion,
    hechos: [],
  }),
  reducir: (estado, accion) => {
    const porque = impedimento(estado, accion);
    if (porque !== null) {
      return { estado, sucesos: [{ tipo: 'no-procede', porque, programa: estado.programa }] };
    }
    const previsto = pendiente(estado);
    const { estado: despues, sucesos } = aplicar(estado, accion);
    const guion =
      previsto !== null && mismoDato(previsto.accion, accion)
        ? estado.guion.slice(previsto.n + 1)
        : estado.guion;
    return { estado: { ...despues, guion }, sucesos };
  },
  siguiente: (estado) => {
    const previsto = pendiente(estado);
    if (previsto !== null) return previsto.accion;
    return haAcabado(estado.sm) ? null : { tipo: 'seguir', hasta: 'el-final' };
  },
  describir: anunciar,
  narrar,
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'los registros de los warps que hay dentro caben en su parte del SM',
      seCumple: ({ programa, registros, bloques, sm }) => {
        // De cada bloque hay un warp en cada parte.
        const dentro = sm.entrados - sm.acaban.filter((ciclo) => ciclo !== null).length;
        return (
          sm.entrados <= bloques &&
          dentro * repartoDe(programa, registros).porWarp <= ADA.registros / ADA.partes
        );
      },
    },
    {
      nombre: 'nada de lo que viene de camino tarda más que la cola de la memoria y una lectura juntas',
      seCumple: ({ sm }) =>
        sm.warps.every(({ leidos, tabla }) =>
          [...leidos, ...tabla].every((en) => en >= 0 && en <= sm.ciclo + TIEMPOS.cola + TIEMPOS.lectura),
        ),
    },
    {
      nombre: 'cada parte del SM hace una sola cosa en cada ciclo',
      seCumple: ({ sm }) =>
        sm.partes.every((suyos) => Object.values(suyos).reduce((suma, uno) => suma + uno, 0) === sm.ciclo),
    },
    {
      nombre: 'al acabar se han hecho todas las cuentas, y ninguna dos veces',
      seCumple: (estado) => {
        const [hechas, todas] = [estado.sm.lanzadas.cuenta, cuentasDe(estado)];
        return haAcabado(estado.sm) ? hechas === todas : hechas < todas;
      },
    },
  ],
};
