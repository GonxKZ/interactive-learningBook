/** La puerta común a las cinco maneras de ejecutar un programa: sin nada y con cada protección. */
import { capacidadesVacias, ejecutarConCapacidades } from './capacidades.ts';
import type { EstadoDeCapacidades } from './capacidades.ts';
import { ejecutarConGeneraciones, generacionesVacias } from './generaciones.ts';
import type { EstadoDeGeneraciones } from './generaciones.ts';
import type { Hecho, Resultado } from './hechos.ts';
import { INICIADA_VACIA, ejecutarConValores } from './iniciada.ts';
import type { EstadoDeIniciada } from './iniciada.ts';
import { NADA_VACIO, ejecutarSinNada } from './nada.ts';
import type { EstadoDeNada } from './nada.ts';
import { escribirCuenta, leerCuenta, seLiberaCon, siguienteCuenta } from './programa.ts';
import type { Cuenta, Instruccion, Sencilla } from './programa.ts';
import { ejecutarConSombra, sombraVacia } from './sombra.ts';
import type { EstadoDeSombra } from './sombra.ts';

export type EleccionDeProteccion =
  | { readonly clase: 'nada' }
  /** AddressSanitizer. */
  | { readonly clase: 'sombra'; readonly cuarentena: boolean }
  /** MemorySanitizer. */
  | { readonly clase: 'valores' }
  /** Handles con generación. */
  | { readonly clase: 'generaciones'; readonly bits: number; readonly retira: boolean }
  /** CHERI, con revocación si `barrerCon` dice con cuántos bytes liberados se barre. */
  | { readonly clase: 'capacidades'; readonly barrerCon: number | null };

export type Memoria =
  | { readonly clase: 'nada'; readonly estado: EstadoDeNada }
  | { readonly clase: 'sombra'; readonly estado: EstadoDeSombra }
  | { readonly clase: 'valores'; readonly estado: EstadoDeIniciada }
  | { readonly clase: 'generaciones'; readonly estado: EstadoDeGeneraciones }
  | { readonly clase: 'capacidades'; readonly estado: EstadoDeCapacidades };

export function crearMemoria(eleccion: EleccionDeProteccion): Memoria {
  switch (eleccion.clase) {
    case 'nada':
      return { clase: 'nada', estado: NADA_VACIO };
    case 'sombra':
      return { clase: 'sombra', estado: sombraVacia(eleccion.cuarentena) };
    case 'valores':
      return { clase: 'valores', estado: INICIADA_VACIA };
    case 'generaciones':
      return { clase: 'generaciones', estado: generacionesVacias(eleccion.bits, eleccion.retira) };
    case 'capacidades':
      return { clase: 'capacidades', estado: capacidadesVacias(eleccion.barrerCon) };
  }
}

/** Lo que hace falta saber de quien ejecuta la instrucción, además de la instrucción. */
export interface Quien {
  /** Cómo se llamará el bloque que se pida. */
  readonly bloque: string;
  /** El bloque que cree tener la variable que se usa. */
  readonly propio: string | null;
}

function ejecutarSencilla(memoria: Memoria, instruccion: Sencilla, quien: Quien): Resultado<Memoria> {
  switch (memoria.clase) {
    case 'nada': {
      const { estado, hechos, final } = ejecutarSinNada(memoria.estado, instruccion, quien);
      return { estado: { clase: 'nada', estado }, hechos, final };
    }
    case 'sombra': {
      const { estado, hechos, final } = ejecutarConSombra(memoria.estado, instruccion, quien);
      return { estado: { clase: 'sombra', estado }, hechos, final };
    }
    case 'valores': {
      const { estado, hechos, final } = ejecutarConValores(memoria.estado, instruccion, quien);
      return { estado: { clase: 'valores', estado }, hechos, final };
    }
    case 'generaciones': {
      const { estado, hechos, final } = ejecutarConGeneraciones(memoria.estado, instruccion, quien);
      return { estado: { clase: 'generaciones', estado }, hechos, final };
    }
    case 'capacidades': {
      const { estado, hechos, final } = ejecutarConCapacidades(memoria.estado, instruccion, quien);
      return { estado: { clase: 'capacidades', estado }, hechos, final };
    }
  }
}

/** `tomar` y `soltar` leen la cuenta y la cambian. Si `soltar` la deja a cero, libera el bloque. */
function llevarLaCuenta(memoria: Memoria, instruccion: Cuenta, quien: Quien): Resultado<Memoria> {
  const leida = ejecutarSencilla(memoria, leerCuenta(instruccion), quien);
  const [lectura] = leida.hechos;
  if (lectura?.tipo !== 'lee') return leida;
  const { variable } = instruccion;
  const ahora = siguienteCuenta(instruccion, lectura.valor);
  const escrita = ejecutarSencilla(memoria, escribirCuenta(instruccion, ahora), quien);
  const cuenta: Hecho = { tipo: 'cuenta', variable, antes: lectura.valor, ahora, de: lectura.de };
  if (!seLiberaCon(instruccion, ahora)) return { ...escrita, hechos: [cuenta] };
  const liberada = ejecutarSencilla(escrita.estado, { tipo: 'liberar', variable }, quien);
  return { ...liberada, hechos: [cuenta, ...liberada.hechos] };
}

/** Ejecuta una instrucción con la protección que tenga esa memoria. */
export function ejecutar(memoria: Memoria, instruccion: Instruccion, quien: Quien): Resultado<Memoria> {
  return instruccion.tipo === 'tomar' || instruccion.tipo === 'soltar'
    ? llevarLaCuenta(memoria, instruccion, quien)
    : ejecutarSencilla(memoria, instruccion, quien);
}
