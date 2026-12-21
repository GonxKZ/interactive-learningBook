/** El estado de la mesa `enteros`, lo que se puede hacer con ella y lo que ocurre al hacerlo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Signo } from '../comun/bits.ts';
import type { Cuenta, Final, Movimiento, OperacionDeEnteros } from './cuenta.ts';
import type { AnchuraC, NombreDeTipo } from './lenguaje.ts';
import type { Banderas } from './maquina.ts';
import type { VeredictoC } from './veredicto.ts';

export interface ConfiguracionDeEnteros {
  readonly anchura: AnchuraC;
  /** Anchura de destino al extender o truncar; si no se da, se elige la más corriente. */
  readonly hasta?: AnchuraC;
  readonly operacion: OperacionDeEnteros;
  readonly a: bigint;
  readonly b: bigint;
  /** Con qué signo leería C cada operando. A la máquina le da igual. */
  readonly signoA: Signo;
  readonly signoB: Signo;
}

export interface EstadoDeEnteros {
  readonly anchura: AnchuraC;
  readonly anchuraResultado: AnchuraC;
  readonly operacion: OperacionDeEnteros;
  readonly a: bigint;
  readonly b: bigint;
  readonly signoA: Signo;
  readonly signoB: Signo;
  readonly cuenta: Cuenta;
  /** `null` mientras la cuenta no ha terminado. */
  readonly final: Final | null;
  /** Las que había al empezar, porque algunas instrucciones no las tocan. */
  readonly banderasAntes: Banderas;
  readonly banderas: Banderas;
  readonly veredicto: VeredictoC;
}

export type Operando = 'a' | 'b';

export type AccionDeEnteros =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'completar' }
  | { readonly tipo: 'reiniciar' }
  | { readonly tipo: 'alternar-bit'; readonly operando: Operando; readonly posicion: number }
  | { readonly tipo: 'escribir'; readonly operando: Operando; readonly texto: string }
  | {
      readonly tipo: 'cambiar-operacion';
      readonly operacion: OperacionDeEnteros;
      readonly hasta?: AnchuraC | undefined;
    }
  | { readonly tipo: 'cambiar-signo'; readonly operando: Operando; readonly signo: Signo };

/** Todo lo que hace falta para contar cómo ha acabado una cuenta. */
export interface CuentaTerminada {
  readonly operacion: OperacionDeEnteros;
  readonly anchura: AnchuraC;
  readonly anchuraResultado: AnchuraC;
  readonly a: bigint;
  readonly b: bigint;
  readonly final: Final;
  readonly banderas: Banderas;
}

type Hecho =
  | {
      readonly tipo: 'movimiento';
      readonly operacion: OperacionDeEnteros;
      readonly anchura: AnchuraC;
      readonly movimiento: Movimiento;
    }
  | { readonly tipo: 'terminada'; readonly cuenta: CuentaTerminada }
  | { readonly tipo: 'lenguaje'; readonly veredicto: VeredictoC }
  | {
      readonly tipo: 'operando-cambiado';
      readonly operando: Operando;
      /** El bit que se ha pulsado, o `null` si se ha escrito el número entero. */
      readonly posicion: number | null;
      readonly patron: bigint;
      readonly anchura: AnchuraC;
      /** Lo que se escribió, si no cabía. */
      readonly recortado: bigint | null;
    }
  | { readonly tipo: 'operacion-elegida'; readonly operacion: OperacionDeEnteros }
  | { readonly tipo: 'tipo-cambiado'; readonly operando: Operando; readonly nombre: NombreDeTipo }
  | { readonly tipo: 'desde-el-principio' }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

export type SucesoDeEnteros = Hecho & { readonly piezas?: readonly IdPieza[] };
